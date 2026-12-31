// 1. The Nursery. Where sperms are born by the million, watched over by nurse cells, until a thin membrane opens and everybody leaves at once.
// Nothing here can hurt: banks are cushions, round cells bounce away, letters come to you. In the middle, the great departure: everybody stops at the edge, sees the whole way down… and goes.
import { letters, mine, one, rings, type Chapter, type Tale } from './kit';
import { ease, G, mix, type Frame } from '../generate';
import { at, DS, type Ent, type Hole, type Zone } from '../level';
import type { Act } from '../acts';
import { STEERING, type Input, type Race, type Racer } from '../race';
import { looksAt, NURSERY, type Look } from '../world';

const { min, max, abs, sin, exp, sign, PI } = Math, clamp = (v: number, a = 0, b = 1) => min(b, max(a, v));

/** Things of this level: the membrane of the start, a round cell (`b`: which one), the great nurse, a cradle on the bank (`b`: which one), the veil one swims through, and the keeper asleep in the middle channel. */
export const FILM = 1, CELL = 2, NURSE = 3, CRADLE = 4, VEIL = 5, KEEPER = 6;
/** Its zones: the big start, the hall of the young cells, the edge, the three channels, the tunnel of light, the dive, and the wave it makes. */
export const START = 1, HALL = 2, EDGE = 3, CHANNELS = 4, TUNNEL = 5, DIVE = 6, WAVE = 7;
/** Round cells: a young one, a nourishing bubble, twins about to part, a tall drowsy one, four of them in one skin. The mother cell is a young one in a very large size. */
export const YOUNG = 0, BUBBLE = 1, TWINS = 2, TALL = 3, FOUR = 4;
/** The three channels, from left to right. A sleeping cell keeps the one in the middle. */
export const BENDS = 0, MIDDLE = 1, BUMPS = 2;
/** Length of a hump, and how high it throws people. */
export const HUMP = 640; const TOSS = 74;
/** Where a turn in the air starts: a smaller angle counts as a turn already over (see `twirl` in race.ts). */
const SPIN = 0.2;
/** Where the keeper's cushion starts to push people aside, before the way splits, and how wide it is. */
export const WEDGE = 280, CUSHION = 112;

/** Somebody on the way down. `hold`: standing at the edge, `n`: strokes given there, `chain`: hoops in a row, `got` and `all`: hoops caught and met, `spins`: turns in the air. */
export interface Rider { hold: boolean; t: number; wait: number; n: number; lane: number; chain: number; got: number; all: number; splash: number; hump: number; air: boolean; spins: number; done: boolean }
/** A round cell that has been sent flying. */
export interface Toy { x: number; y: number; z: number; vx: number; vy: number; vz: number; rot: number; turn: number; k: number; r: number; t: number }

export class Nursery implements Act {
  readonly own: Zone[]; readonly lip: number; readonly jump: number; readonly land: number; /** Where the way splits, and where the channels meet again. */ readonly fork: number; readonly join: number;
  readonly keeper: Ent; readonly walls: [Hole, Hole];
  riders = new Map<Racer, Rider>(); toys: Toy[] = [];
  /** Cells sent flying in a row, and when. */ pot = 0; potT = -9;
  /** When the keeper was pushed aside. */ opened = -9;
  /** The great splash: when, and the mark it got out of ten. */ landed = -9; mark = 0;
  private here: Zone | null = null; private through = false; private out = false;
  constructor(readonly race: Race) {
    const L = race.level; this.own = L.zones.filter((z) => z.k === 'own'); const z = (n: number) => this.own.find((q) => q.n === n)!;
    this.lip = z(CHANNELS).y0; this.join = z(CHANNELS).y1; this.jump = z(DIVE).y0; this.land = z(DIVE).y1; this.keeper = L.ents.find((e) => e.k === 'own' && e.a === KEEPER)!; this.fork = this.keeper.y;
    this.walls = L.holes.filter((h) => h.y0 === this.fork) as [Hole, Hole];
  }
  zone(y: number, n?: number) { for (const z of this.own) if (y >= z.y0 && y < z.y1 && (!n || z.n === n)) return z; return null; }
  /** Between the veil and the splash, this is another place altogether. */
  aloft(y: number) { return y >= this.zoneOf(EDGE).y0 && y < this.land; }
  zoneOf(n: number) { return this.own.find((z) => z.n === n)!; }
  get open() { return this.opened > -9; }

  step(dt: number) {
    const { race } = this, { me, level: L, t } = race; if (t <= 0 || race.eggPractice) return; if (!this.out) { this.out = true; race.ev('mine:go', me); }
    race.grace = max(race.grace, 1); // nobody shoves a beginner: rivals just race
    const z = me.dig > 0 ? null : this.zone(me.y); if (z !== this.here) { this.here = z; if (z) race.ev('mine:enter', me, z.n); }
    if (!this.through && me.y > this.zoneOf(EDGE).y0) { this.through = true; race.ev('mine:veil', me); }
    // The letters are as keen as the player is.
    const reach = max(430, me.v * 0.62); if (me.dig <= 0 && !me.hop) L.near(me.y - 30, me.y + reach, (e) => { if (e.k !== 'nuc') return; const dx = me.x - e.x, [a, b] = L.span(me.x, e.y), far = 1 - max(0, e.y - me.y) / reach; e.x = clamp(e.x + clamp(dx, -900 * dt, 900 * dt) * (0.35 + 0.65 * far), a + 24, b - 24); if (abs(dx) < 90 && abs(e.y - me.y) < 34) e.y = me.y; });
    for (const r of race.racers) { if (r.kind === 'net' || r.fin !== null) continue; this.cushion(r); const s = this.riders.get(r); if (s?.air) this.fly(r, s); }
    if (me.mega > 0 && z?.n === HALL && me.y < z.y1 - 500) me.mega = max(me.mega, 0.9); // a giant for as long as there is something to knock over
    for (const q of this.toys) { q.t += dt; q.vz -= 620 * dt; q.z += q.vz * dt; if (q.z < 0) { q.z = 0; q.vz *= -0.5; } q.x += q.vx * dt; q.y += q.vy * dt; q.rot += q.turn * dt; const [a, b] = [at(L.lo, q.y) + q.r, at(L.hi, q.y) - q.r]; if ((q.x < a && q.vx < 0) || (q.x > b && q.vx > 0)) q.vx *= -0.8; }
    if (this.toys.length) this.toys = this.toys.filter((q) => q.t < 1.5);
  }

  // ---------------------------------------------------------------- the keeper of the middle channel
  /** A cell sleeps across the way: left or right. Unless somebody rams it. */
  private cushion(r: Racer) {
    const y = this.fork, d = r.y - (y - WEDGE); if (d < 0 || r.y > y + 60 || r.hop) return; const cx = this.keeper.x, dx = r.x - cx, w = CUSHION * clamp(d / WEDGE) + 4; if (abs(dx) > w) return;
    if (r === this.race.me && (this.open || r.dash > 0 || r.strike || r.mega > 0)) { if (!this.open) { this.opened = this.race.t; r.strike = null; r.boost = max(r.boost, 1); this.race.gain(r, 0.2); this.race.freeze = 0.1; this.race.ev('mine:open', r, 0, '', cx, y); } r.tx = clamp(r.tx, cx - 60, cx + 60); return; }
    if (r.y > y) return; const s = sign(dx) || (r.tx >= cx ? 1 : -1); r.x = cx + s * w; r.tx = s * max(s * r.tx, s * cx + w + 26);
    if (r === this.race.me && !this.keeper.near) { this.keeper.near = true; this.race.ev('mine:shut', r, s, '', cx, y); }
  }
  shuts(y: number): [number, number][] {
    const [a, b] = this.walls, f = this.fork; if (y > f && y < a.y1) return [[at(a.lo, y - a.y0), at(b.hi, y - b.y0)]]; const d = y - (f - WEDGE); return d > 0 && y <= f ? [[this.keeper.x - CUSHION * clamp(d / WEDGE), this.keeper.x + CUSHION * clamp(d / WEDGE)]] : [];
  }

  // ---------------------------------------------------------------- the way down
  control(r: Racer, _dt: number, inp: Input): boolean {
    const s = this.riders.get(r); if (!s || (s.done && !s.air)) return false;
    if (s.hold) s.n += inp.strokes.length || (inp.auto && inp.tap ? 1 : 0); inp.still = 0; inp.moves = []; return false;
  }
  carry(r: Racer, dt: number): boolean {
    if (r.kind === 'net' || r.hop || r.pipe || r.y < this.lip || r.y >= this.land) return false;
    const { race } = this, { me, level: L } = race, steer = r === me ? STEERING : 1; let s = this.riders.get(r);
    if (!s) { const [a, b] = this.walls, y = r.y - a.y0; s = { hold: true, t: 0, wait: 0.55 + 0.5 * (1 - r.ai.skill) + 0.25 * r.ai.nerve, n: 0, lane: r.x < at(a.hi, y) ? BENDS : r.x > at(b.lo, y) ? BUMPS : MIDDLE, chain: 0, got: 0, all: 0, splash: 0, hump: 0, air: false, spins: 0, done: false }; this.riders.set(r, s); race.ev('mine:edge', r, s.lane); }
    if (s.done) return false; s.t += dt; r.brake = r.dash = r.stun = 0; r.strike = null; r.rubbing = false; r.inv = max(r.inv, 0.1);
    if (s.hold) { // toes over the edge
      r.v *= exp(-10 * dt); r.y += (this.lip + 16 - r.y) * (1 - exp(-9 * dt)); const [a, b] = L.span(r.x, r.y); r.tx = clamp(r.tx, a + 24, b - 24); r.x += (r.tx - r.x) * (1 - exp(-8 * steer * dt)); r.px = r.x; r.lean = 0;
      if (s.t < 0.55 || !(r === me ? s.n >= 5 || s.t > 1.35 : s.t > s.wait)) return true; s.hold = false; r.v = 260; if (r === me) race.gain(r, 0.1); race.ev('mine:drop', r, s.lane); return true;
    }
    const q = clamp((r.y - this.lip) / (this.jump - this.lip)), own = s.lane === MIDDLE && r.y < this.join ? 1.16 : s.lane === BUMPS && r.y < this.join ? 1.05 : 1;
    const want = (600 + 1080 * Math.pow(q, 0.75)) * own * (r === me ? 0.93 + 0.04 * min(3, r.rush) + 0.009 * min(20, s.chain) : (0.98 + 0.05 * r.ai.skill) * clamp(r.ai.pace, 0.88, 1.12));
    r.v += (want - r.v) * (1 - exp(-2.3 * dt)); const y0 = r.y, dy = r.v * dt, go = L.flow(r.x, y0) * dy; r.y += dy; r.x += go; r.tx += go;
    // The bends look after themselves: they swing you up the side and bring you back. The thumb only picks the line.
    const [a, b] = L.span(r.x, r.y), c = (a + b) / 2, h = (b - a) / 2 - 22, bend = (L.flow(c, r.y + 70) - L.flow(c, r.y - 70)) / 140, swing = clamp((-bend * r.v * r.v) / 42, -0.6 * h, 0.6 * h);
    r.tx = clamp(r.tx, c - h, c + h); r.x += (clamp(r.tx + swing, c - h, c + h) - r.x) * (1 - exp(-9 * steer * dt)); r.lean += (clamp(swing / h + (r.tx - r.x) / 160, -1, 1) - r.lean) * (1 - exp(-8 * dt)); r.px = r.x;
    if (abs(r.x - c) > h * 0.93 && s.t > s.splash) { s.splash = s.t + 0.45; race.ev('mine:side', r, sign(r.x - c)); }
    if (s.lane === BUMPS && r.y < this.join - 500) { const p = (r.y - this.lip - 500) / HUMP, n = Math.floor(p); r.z = p > 0 ? TOSS * sin(PI * (p - n)) : 0; if (n > s.hump && p > 0) { s.hump = n; race.ev('mine:hump', r, n); } } else if (r.z) r.z = max(0, r.z - 300 * dt);
    L.near(y0, r.y, (e) => {
      if (e.k !== 'ring' || e.y <= y0 || e.x < a || e.x > b) return; s.all++; if (abs(r.x - e.x) > e.r + 16) { if (r === me && s.chain > 2) race.ev('mine:slip', r, s.chain); s.chain = 0; return; }
      s.chain++; s.got++; r.v += 30; if (r !== me) return; e.tt = 1; race.gain(r, 0.05); race.ev('mine:hoop', r, s.chain, '', e.x, e.y);
    });
    if (r.y >= this.jump) { s.done = s.air = true; r.z = 0; r.hop = { y0: r.y, y1: this.land + (r === me ? 4 : 40 + 160 * r.ai.nerve), h: 330, v: clamp(r.v, 1450, 1900), vx: 0, k: 'fly' }; race.ev('mine:jump', r); }
    return true;
  }
  /** Wiggling in the air makes you spin, and that counts. */
  private fly(r: Racer, s: Rider) {
    const { race } = this, { me, t } = race, h = r.hop; if (h) { if (r.twirl <= 0 && h.y1 - r.y > 0.32 * h.v && t - r.lastStroke < 0.3 && r === me) { r.twirl = SPIN; s.spins++; race.ev('mine:spin', r, s.spins); } else if (r !== me && r.twirl <= 0 && sin(t * 3 + r.ai.wob) > 0.6) r.twirl = SPIN; return; }
    s.air = false; r.twirl = 0; if (r !== me) { race.ev('mine:plop', r); return; }
    // One mark: hoops caught on the way down, and turns in the air.
    const f = s.all ? s.got / s.all : 0; this.mark = clamp(Math.round(5 + 4 * f + 0.4 * min(5, s.spins)), 6, 10); this.landed = t; race.freeze = 0.12; race.gain(r, 0.15 + 0.25 * f); r.boost = max(r.boost, 1.6); race.ev('mine:splash', r, this.mark);
  }

  // ---------------------------------------------------------------- the rest of the nursery
  ground(r: Racer) {
    const z = this.zone(r.y); if (z?.n === START) return 1 + 0.32 * clamp((z.y1 - r.y) / 1800); if (z?.n === WAVE) return 1 + 0.5 * clamp((z.y1 - r.y) / 2600); return 1;
  }
  touch(r: Racer, e: Ent) {
    if (e.a !== CELL) return; const { race } = this, { me, t } = race, dx = r.x - e.x, dy = r.y - e.y, d = Math.hypot(dx, dy), big = r.mega > 0; if (d > e.r + r.st.radius * (big ? 2.4 : 0.8)) return;
    if (r !== me) { e.tt = t; return; } const s = sign(-dx) || 1;
    if (e.r > 100 && !big) { r.x -= s * min(6, e.r + 14 - d); r.tx = r.x - s * 40; if (!e.tt || t - e.tt > 0.5) race.ev('mine:boop', r, 1, '', e.x, e.y); e.tt = t; return; } // far too big to push, and just as soft
    e.dead = true; this.pot = t - this.potT < 1.1 ? this.pot + 1 : 1; this.potT = t; const p = big ? 1.5 : 0.9; if (this.toys.length > 22) this.toys.shift();
    if (e.r > 100) { this.divide(r, e); race.gain(r, 0.018); r.boost = max(r.boost, 0.25); race.ev('mine:mother', r, 0, '', e.x, e.y); return; }
    this.toys.push({ x: e.x, y: e.y, z: 6, vx: s * (120 + 260 * min(1, abs(dx) / e.r)) * p, vy: r.v * (big ? 1.05 : 0.8), vz: (big ? 360 : 230) + ((e.id * 37) % 90), rot: 0, turn: s * (3 + (e.id % 4)), k: e.b, r: e.r, t: 0 });
    race.gain(r, big ? 0.018 : 0.012); r.boost = max(r.boost, 0.25); race.ev('mine:boop', r, this.pot, '', e.x, e.y);
  }
  /** Only a giant can move the mother cell: she divides, and a dozen little ones bounce ahead. */
  private divide(r: Racer, e: Ent) {
    for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * PI + 0.26, far = i % 2 ? 1 : 0.55; this.toys.push({ x: e.x + sin(a) * e.r * 0.55 * far, y: e.y + Math.cos(a) * e.r * 0.55 * far, z: 20, vx: sin(a) * 300 * far, vy: r.v * 1.02 + Math.cos(a) * 240 * far, vz: 300 + ((i * 67) % 170), rot: 0, turn: sin(a) * 4, k: i % 3 ? YOUNG : TWINS, r: 40 + (i % 3) * 7, t: 0 }); }
  }
  scout(r: { x: number; y: number; v: number }, look: number, n: number, line: (i: number, y: number) => number, cost: number[]) {
    const big = (r as Racer).mega > 0; this.race.level.near(r.y + 6, r.y + look, (e) => { if (e.k !== 'own' || e.a !== CELL) return; for (let i = 0; i < n; i++) if (abs(line(i, e.y) - e.x) < e.r + 10) cost[i] += big ? -0.7 : e.r > 100 ? 1 : 0.1; });
  }
}

// ------------------------------------------------------------------ the track
/** The nursery changes colours along the way (see `NURSERY` in world.ts). */
const shade = (t: Tale, k: number, y = t.y) => { const look: Look = { ...looksAt(NURSERY)[k], id: `s0.${k}` }; t.zone('mood', y, y + 60, { look }); };
function lay(t: Tale) {
  const cell = (g: G, k: number, u: number, dy: number, r = 40) => mine(g, CELL, u, dy, r, k, u * 5 + dy);
  // Everybody behind the membrane. Then everybody at once.
  t.h = 560; t.keys = [[0, 560], [1100, 560]]; const first = new G(t, t.trunk, 0, 1100, 0); mine(first, FILM, 0, 330, 20); mine(first, NURSE, 0.48, 560, 26); for (const u of [-0.24, 0, 0.24]) one(first, 'ring', u, 760, 54); one(first, 'ring', 0, 1080, 54);
  t.part(560, 3300, (g) => { for (let i = 0; i < 10; i++) one(g, 'ring', 0.34 * sin(i * 0.62), i * 330, 54); for (let i = 0; i < 8; i++) cell(g, i % 5, (i % 2 ? 1 : -1) * (0.62 + 0.16 * (i % 3) * 0.5), 200 + i * 400, 40); mine(g, CRADLE, -1.16, 1500, 40, 0); }); t.own(START, 0, t.y);
  // Between the cushions: soft banks, bends that say where to go, and two islands to swim round.
  t.curve(-280, 185, 1500, (g) => { rings(g, [-0.3, -0.4, -0.3], 250, 430); }); t.curve(320, 185, 1500, (g) => { rings(g, [0.3, 0.4, 0.3], 250, 430); mine(g, CRADLE, -1.42, 700, 40, 1); });
  t.part(330, 2300, (g) => { g.isle(-0.34, 500, 250, 92); one(g, 'ring', 0.42, 500, 50); g.isle(0.34, 1450, 250, 92); one(g, 'ring', -0.42, 1450, 50); cell(g, YOUNG, 0.1, 980); cell(g, BUBBLE, -0.1, 2050); cell(g, TWINS, 0.6, 1950); });
  // Four letters nobody can miss, and a hall full of round things that bounce.
  t.part(135, 1500, (g) => letters(g, [0, 150], [-0.3, 560], [0.3, 970], [0, 1400])); shade(t, 1, t.y - 200);
  let a = t.y; t.part(520, 4300, (g) => {
    for (let i = 0; i < 8; i++) { const n = i % 2 ? 4 : 5; for (let k = 0; k < n; k++) cell(g, (i * 3 + k) % 5, ((k - (n - 1) / 2) * 0.36), i * 330, 42 + ((i + k) % 3) * 6); }
    cell(g, YOUNG, 0, 3150, 150); for (const u of [-0.62, 0.62]) one(g, 'ring', u, 3150, 50); rings(g, [0], 3850, 0);
  }); t.own(HALL, a, t.y);

  // The edge, behind a veil that hides it until the last moment.
  t.grow(300); a = t.y; { const g = new G(t, t.trunk, a, 900, 0); mine(g, VEIL, 0, 60, 30); } t.own(EDGE, a + 60, a + 2060); t.go(1300);
  const y0 = Math.ceil(t.y / DS) * DS, lip = y0 + 760, y1 = Math.ceil((lip + 7300) / DS) * DS, p = (y: number) => ease((y - y0) / 950) * ease((y1 - y) / 1200), edge = t.l.zones[t.l.zones.length - 1]; edge.y1 = lip;
  const lanes: Frame[] = [
    { c: (y) => t.bend(y) + mix(-200, -470 + 200 * sin(((y - lip) / 2500) * 2 * PI), p(y)), h: (y) => mix(100, 122, p(y)) },
    { c: (y) => t.bend(y), h: (y) => mix(100, 70, p(y)) },
    { c: (y) => t.bend(y) + mix(200, 440 + 55 * sin((y - lip) / 520), p(y)), h: (y) => mix(100, 122, p(y)) },
  ];
  t.split(y0, y1, lanes); mine(new G(t, t.trunk, y0, 900, 0), KEEPER, 0, 0, 60); const [left, mid, right] = lanes.map((f) => new G(t, f, lip, y1 - lip, 0));
  for (let i = 0; i < 16; i++) one(left, 'ring', 0.5 * sin(i * 0.95 + 0.4), 420 + i * 420, 44); for (let i = 0; i < 9; i++) one(right, 'ring', [0, 0.45, -0.45][i % 3], 500 + HUMP * (i + 0.5), 46); for (let i = 0; i < 9; i++) one(mid, 'ring', 0, 500 + i * 720, 44);
  t.y = y1; t.keys.push([y1, 300]); t.own(CHANNELS, lip, y1);
  // Everybody into the same tunnel of light, faster and faster, and off the end.
  t.grow(150); const y2 = t.y; for (const [d, len] of [[430, 1500], [-620, 1700], [420, 1500]] as const) { t.bend2(d, len * 0.95); t.part(150, len, (g) => { for (let i = 0; i < 3; i++) one(g, 'ring', sign(d) * [0.1, -0.4, -0.2][i], 160 + i * 480, 46); }); } t.own(TUNNEL, y2, t.y);
  t.part(210, 620, (g) => rings(g, [0], 300, 0)); a = t.y; t.grow(610); t.go(3100 - (t.y - a)); t.own(DIVE, a, t.y);

  // The great splash in the nourishing basin, and the wave that comes with it.
  a = t.y; shade(t, 2, a - 40); t.part(610, 5200, (g) => {
    for (const [u, k] of [[-0.6, YOUNG], [0.6, BUBBLE], [-0.75, TWINS], [0.75, TALL], [-0.55, FOUR], [0.55, YOUNG]] as const) cell(g, k, u, 700 + abs(u) * 900, 44); letters(g, [0, 1350], [-0.22, 1800], [0.22, 2250], [0, 2700]);
    for (let i = 0; i < 6; i++) for (let k = 0; k <= i; k++) cell(g, (i + k) % 5, (k - i / 2) * 0.27, 3130 + i * 190, 44); // a pyramid, for a giant
    rings(g, [0, 0.12], 4500, 400); mine(g, CRADLE, 1.14, 2100, 40, 2);
  }); t.own(WAVE, a, a + 3000);
  // The last bend, and the youngest of all the Eggs.
  shade(t, 3); t.curve(-240, 150, 1300, (g) => rings(g, [-0.3, -0.35, -0.2], 100, 420)); t.done();
}

/** One continuous wiggle across all three layers, without attacks or timed bursts. */
export const nursery: Chapter = {
  name: ['La Pouponnière', 'The Nursery'], line: ['Là où tout commence.', 'Where it all begins.'], news: ['bank', 'ring', 'letters'],
  theme: 0, dress: NURSERY, len: 51200, diff: 0, egg: 'plain', shell: 0.48, hp: 1.5, calm: true,
  host: { n: ['L’Ovule nouveau-né', 'The Newborn Egg'], soft: true },
  how: ['Frétille !', 'Wiggle!'],
  foes: { n: 5, hard: 0, gap: [-1000, 350], wrist: [2.4, 4.4], tie: 1, pace: 0 },
  poster: 'ring', toys: [], signs: true, lay, act: (race) => new Nursery(race),
  /** The first hoops, with the nurse next to them. */ where: (l, k) => (k === 'ring' ? [l.cx(690) + 118, 690] : null),
};
