// 1. The Paddling Pool. Three hundred million beginners behind one rope, and a lifeguard who would like them to go in one at a time.
// Nothing here can hurt: banks are soft, floats squeak, letters come to you. In the middle, the giant water slide: everybody stops at the edge, looks down… and goes.
import { letters, mine, one, rings, type Chapter, type Tale } from './kit';
import { ease, G, mix, type Frame } from '../generate';
import { at, DS, type Ent, type Hole, type Zone } from '../level';
import type { Act } from '../acts';
import type { Input, Race, Racer } from '../race';
import type { Look } from '../world';

const { min, max, abs, sin, exp, sign, PI } = Math, clamp = (v: number, a = 0, b = 1) => min(b, max(a, v));

/** Things of this level: the starting rope, an inflatable (`b`: which one), the lifeguard (`b`: where), a rule of the pool (`b`: which one), the shower one walks through, and his chair between the two slides. */
export const ROPE = 1, FLOAT = 2, GUARD = 3, RULE = 4, SHOWER = 5, CHAIR = 6;
/** Its zones: the big start, the hall of inflatables, the top of the slide, the slide, the tunnel of light, the dive, and the wave it makes. */
export const START = 1, HALL = 2, DECK = 3, CHUTE = 4, TUNNEL = 5, DIVE = 6, WAVE = 7;
/** Inflatables. The duck comes in a very large size too. */
export const DUCK = 0, BUOY = 1, BALL = 2, FLAMINGO = 3, CROC = 4;
/** The three slides, from left to right. The one in the middle is for staff only. */
export const BENDS = 0, STAFF = 1, BUMPS = 2;
/** Length of a hump, and how high it throws people. */
export const HUMP = 640; const TOSS = 74;
/** Where the lifeguard's boards start to push people aside, before the way splits, and how wide they are. */
export const WEDGE = 280, BOARD = 112;

/** Bathing colours: morning, the hall, the deep end, and the last light. */
const look = (id: string, bg: string, bg2: string, deco: string, deco2: string, wall: string, wall2: string, soft: string): Look => ({ id: 's0.' + id, dark: false, bg, bg2, deco, deco2, wall, wall2, line: '#20123f', accent: '#ffc93c', danger: '#7a3ff2', danger2: '#c3a4ff', soft });
export const LOOKS = {
  morning: look('morning', '#b4eef4', '#98e2ec', '#7fd3e2', '#ffe9a0', '#ff8fb4', '#f46f9c', '#ffffff'),
  hall: look('hall', '#fff0b8', '#ffe594', '#ffd873', '#ffb9cf', '#38b8d0', '#239ab6', '#ffffff'),
  deep: look('deep', '#8fdcf6', '#72cdee', '#5bbce2', '#ffe08a', '#ff9a5c', '#f07c3c', '#ffffff'),
  late: look('late', '#ffd9e4', '#ffc6d8', '#ffb0c8', '#fff0b0', '#8a6bdc', '#7050c4', '#ffffff'),
};

/** Somebody on the slide. `hold`: standing at the edge, `n`: strokes given there, `chain`: hoops in a row, `got` and `all`: hoops caught and met, `spins`: turns in the air. */
export interface Rider { hold: boolean; t: number; wait: number; n: number; lane: number; chain: number; got: number; all: number; splash: number; hump: number; air: boolean; spins: number; done: boolean }
/** An inflatable that has been sent flying. `leak`: it lets its air out, and tours the whole pool. */
export interface Toy { x: number; y: number; z: number; vx: number; vy: number; vz: number; rot: number; turn: number; k: number; r: number; t: number; leak: boolean }

export class Pool implements Act {
  readonly own: Zone[]; readonly lip: number; readonly jump: number; readonly land: number; /** Where the way splits, and where the slides meet again. */ readonly fork: number; readonly join: number;
  readonly chair: Ent; readonly walls: [Hole, Hole];
  riders = new Map<Racer, Rider>(); toys: Toy[] = [];
  /** Inflatables sent flying in a row, and when. */ pot = 0; potT = -9;
  /** When the lifeguard was pushed down his own slide. */ staff = -9;
  /** The great splash: when, and marks out of ten. */ plouf = -9; marks: [number, number, number] = [0, 0, 0];
  private here: Zone | null = null; private wet = false; private out = false;
  constructor(readonly race: Race) {
    const L = race.level; this.own = L.zones.filter((z) => z.k === 'own'); const z = (n: number) => this.own.find((q) => q.n === n)!;
    this.lip = z(CHUTE).y0; this.join = z(CHUTE).y1; this.jump = z(DIVE).y0; this.land = z(DIVE).y1; this.chair = L.ents.find((e) => e.k === 'own' && e.a === CHAIR)!; this.fork = this.chair.y;
    this.walls = L.holes.filter((h) => h.y0 === this.fork) as [Hole, Hole];
  }
  zone(y: number, n?: number) { for (const z of this.own) if (y >= z.y0 && y < z.y1 && (!n || z.n === n)) return z; return null; }
  /** Between the shower and the splash, this is another place altogether. */
  aloft(y: number) { return y >= this.zoneOf(DECK).y0 && y < this.land; }
  zoneOf(n: number) { return this.own.find((z) => z.n === n)!; }
  get open() { return this.staff > -9; }

  step(dt: number) {
    const { race } = this, { me, level: L, t } = race; if (t <= 0) return; if (!this.out) { this.out = true; race.ev('mine:go', me); }
    race.grace = max(race.grace, 1); // nobody shoves a beginner: rivals just race
    const z = me.dig > 0 ? null : this.zone(me.y); if (z !== this.here) { this.here = z; if (z) race.ev('mine:enter', me, z.n); }
    if (!this.wet && me.y > this.zoneOf(DECK).y0) { this.wet = true; race.ev('mine:shower', me); }
    // The letters are as keen as the player is.
    const reach = max(430, me.v * 0.62); if (me.dig <= 0 && !me.hop) L.near(me.y - 30, me.y + reach, (e) => { if (e.k !== 'nuc') return; const dx = me.x - e.x, [a, b] = L.span(me.x, e.y), far = 1 - max(0, e.y - me.y) / reach; e.x = clamp(e.x + clamp(dx, -900 * dt, 900 * dt) * (0.35 + 0.65 * far), a + 24, b - 24); if (abs(dx) < 90 && abs(e.y - me.y) < 34) e.y = me.y; });
    for (const r of race.racers) { if (r.kind === 'net' || r.fin !== null) continue; this.boards(r); const s = this.riders.get(r); if (s?.air) this.fly(r, s); }
    if (me.mega > 0 && z?.n === HALL && me.y < z.y1 - 500) me.mega = max(me.mega, 0.9); // a giant for as long as there is something to knock over
    for (const q of this.toys) { q.t += dt; if (q.leak) { const f = min(1, 0.3 + q.t * 3) * (1 - exp(-10 * dt)); q.x += (me.x + sin(q.t * 5) * 285 - q.x) * f; q.y += (me.y + 40 + Math.cos(q.t * 5) * 440 - q.y) * f; q.z = 60; q.rot += 11 * dt; continue; } q.vz -= 620 * dt; q.z += q.vz * dt; if (q.z < 0) { q.z = 0; q.vz *= -0.5; } q.x += q.vx * dt; q.y += q.vy * dt; q.rot += q.turn * dt; const [a, b] = [at(L.lo, q.y) + q.r, at(L.hi, q.y) - q.r]; if ((q.x < a && q.vx < 0) || (q.x > b && q.vx > 0)) q.vx *= -0.8; }
    if (this.toys.length) this.toys = this.toys.filter((q) => q.t < (q.leak ? 2.6 : 1.5));
  }

  // ---------------------------------------------------------------- the lifeguard and his boards
  /** Nobody gets past the lifeguard: left or right. Unless somebody rams his chair. */
  private boards(r: Racer) {
    const y = this.fork, d = r.y - (y - WEDGE); if (d < 0 || r.y > y + 60 || r.hop) return; const cx = this.chair.x, dx = r.x - cx, w = BOARD * clamp(d / WEDGE) + 4; if (abs(dx) > w) return;
    if (r === this.race.me && (this.open || r.dash > 0 || r.strike || r.mega > 0)) { if (!this.open) { this.staff = this.race.t; r.strike = null; r.boost = max(r.boost, 1); this.race.gain(r, 0.2); this.race.freeze = 0.1; this.race.ev('mine:staff', r, 0, '', cx, y); } r.tx = clamp(r.tx, cx - 60, cx + 60); return; }
    if (r.y > y) return; const s = sign(dx) || (r.tx >= cx ? 1 : -1); r.x = cx + s * w; r.tx = s * max(s * r.tx, s * cx + w + 26);
    if (r === this.race.me && !this.chair.near) { this.chair.near = true; this.race.ev('mine:chair', r, s, '', cx, y); }
  }
  shuts(y: number): [number, number][] {
    const [a, b] = this.walls, f = this.fork; if (y > f && y < a.y1) return [[at(a.lo, y - a.y0), at(b.hi, y - b.y0)]]; const d = y - (f - WEDGE); return d > 0 && y <= f ? [[this.chair.x - BOARD * clamp(d / WEDGE), this.chair.x + BOARD * clamp(d / WEDGE)]] : [];
  }

  // ---------------------------------------------------------------- the slide
  control(r: Racer, _dt: number, inp: Input): boolean {
    const s = this.riders.get(r); if (!s || (s.done && !s.air)) return false;
    if (s.hold) s.n += inp.strokes.length || (inp.auto && inp.tap ? 1 : 0); inp.still = 0; inp.moves = []; return false;
  }
  carry(r: Racer, dt: number): boolean {
    if (r.kind === 'net' || r.hop || r.pipe || r.y < this.lip || r.y >= this.land) return false;
    const { race } = this, { me, level: L } = race; let s = this.riders.get(r);
    if (!s) { const [a, b] = this.walls, y = r.y - a.y0; s = { hold: true, t: 0, wait: 0.55 + 0.5 * (1 - r.ai.skill) + 0.25 * r.ai.nerve, n: 0, lane: r.x < at(a.hi, y) ? BENDS : r.x > at(b.lo, y) ? BUMPS : STAFF, chain: 0, got: 0, all: 0, splash: 0, hump: 0, air: false, spins: 0, done: false }; this.riders.set(r, s); race.ev('mine:edge', r, s.lane); }
    if (s.done) return false; s.t += dt; r.brake = r.dash = r.stun = 0; r.strike = null; r.rubbing = false; r.inv = max(r.inv, 0.1);
    if (s.hold) { // toes over the edge
      r.v *= exp(-10 * dt); r.y += (this.lip + 16 - r.y) * (1 - exp(-9 * dt)); const [a, b] = L.span(r.x, r.y); r.tx = clamp(r.tx, a + 24, b - 24); r.x += (r.tx - r.x) * (1 - exp(-8 * dt)); r.px = r.x; r.lean = 0;
      if (s.t < 0.55 || !(r === me ? s.n >= 5 || s.t > 1.35 : s.t > s.wait)) return true; s.hold = false; r.v = 260; if (r === me) race.gain(r, 0.1); race.ev('mine:drop', r, s.lane); return true;
    }
    const q = clamp((r.y - this.lip) / (this.jump - this.lip)), own = s.lane === STAFF && r.y < this.join ? 1.16 : s.lane === BUMPS && r.y < this.join ? 1.05 : 1;
    const want = (600 + 1080 * Math.pow(q, 0.75)) * own * (r === me ? 0.93 + 0.04 * min(3, r.rush) + 0.009 * min(20, s.chain) : (0.98 + 0.05 * r.ai.skill) * clamp(r.ai.pace, 0.88, 1.12));
    r.v += (want - r.v) * (1 - exp(-2.3 * dt)); const y0 = r.y, dy = r.v * dt, go = L.flow(r.x, y0) * dy; r.y += dy; r.x += go; r.tx += go;
    // The bends look after themselves: they swing you up the side and bring you back. The thumb only picks the line.
    const [a, b] = L.span(r.x, r.y), c = (a + b) / 2, h = (b - a) / 2 - 22, bend = (L.flow(c, r.y + 70) - L.flow(c, r.y - 70)) / 140, swing = clamp((-bend * r.v * r.v) / 42, -0.6 * h, 0.6 * h);
    r.tx = clamp(r.tx, c - h, c + h); r.x += (clamp(r.tx + swing, c - h, c + h) - r.x) * (1 - exp(-9 * dt)); r.lean += (clamp(swing / h + (r.tx - r.x) / 160, -1, 1) - r.lean) * (1 - exp(-8 * dt)); r.px = r.x;
    if (abs(r.x - c) > h * 0.93 && s.t > s.splash) { s.splash = s.t + 0.45; race.ev('mine:side', r, sign(r.x - c)); }
    if (s.lane === BUMPS && r.y < this.join - 500) { const p = (r.y - this.lip - 500) / HUMP, n = Math.floor(p); r.z = p > 0 ? TOSS * sin(PI * (p - n)) : 0; if (n > s.hump && p > 0) { s.hump = n; race.ev('mine:hump', r, n); } } else if (r.z) r.z = max(0, r.z - 300 * dt);
    L.near(y0, r.y, (e) => {
      if (e.k !== 'ring' || e.y <= y0 || e.x < a || e.x > b) return; s.all++; if (abs(r.x - e.x) > e.r + 16) { if (r === me && s.chain > 2) race.ev('mine:slip', r, s.chain); s.chain = 0; return; }
      s.chain++; s.got++; r.v += 30; if (r !== me) return; e.tt = 1; race.gain(r, 0.05); race.ev('mine:hoop', r, s.chain, '', e.x, e.y);
    });
    if (r.y >= this.jump) { s.done = s.air = true; r.z = 0; r.hop = { y0: r.y, y1: this.land + (r === me ? 4 : 40 + 160 * r.ai.nerve), h: 330, v: clamp(r.v, 1450, 1900), vx: 0, k: 'fly' }; race.ev('mine:jump', r); }
    return true;
  }
  /** Wiggling in the air makes you spin, and the jury loves that. */
  private fly(r: Racer, s: Rider) {
    const { race } = this, { me, t } = race, h = r.hop; if (h) { if (r.twirl <= 0 && h.y1 - r.y > 0.32 * h.v && t - r.lastStroke < 0.3 && r === me) { r.twirl = 0.02; s.spins++; race.ev('mine:spin', r, s.spins); } else if (r !== me && r.twirl <= 0 && sin(t * 3 + r.ai.wob) > 0.6) r.twirl = 0.02; return; }
    s.air = false; r.twirl = 0; if (r !== me) { race.ev('mine:plop', r); return; }
    // Three judges: one who counts, one who is easily pleased, and Granny.
    const f = s.all ? s.got / s.all : 0, a = clamp(Math.round(5 + 4 * f + 0.4 * min(5, s.spins)), 6, 10); this.marks = [this.open ? 0 : a, clamp(Math.round(7 + 2 * f + 0.4 * min(5, s.spins)), 7, 10), 10]; this.plouf = t; race.freeze = 0.12; race.gain(r, 0.15 + 0.25 * f); r.boost = max(r.boost, 1.6); race.ev('mine:plouf', r, a);
  }

  // ---------------------------------------------------------------- the rest of the pool
  ground(r: Racer) {
    const z = this.zone(r.y); if (z?.n === START) return 1 + 0.32 * clamp((z.y1 - r.y) / 1800); if (z?.n === WAVE) return 1 + 0.5 * clamp((z.y1 - r.y) / 2600); return 1;
  }
  touch(r: Racer, e: Ent) {
    if (e.a !== FLOAT) return; const { race } = this, { me, t } = race, dx = r.x - e.x, dy = r.y - e.y, d = Math.hypot(dx, dy), big = r.mega > 0; if (d > e.r + r.st.radius * (big ? 2.4 : 0.8)) return;
    if (r !== me) { e.tt = t; return; } const s = sign(-dx) || 1;
    if (e.r > 100 && !big) { r.x -= s * min(6, e.r + 14 - d); r.tx = r.x - s * 40; if (!e.tt || t - e.tt > 0.5) race.ev('mine:squeak', r, 1, '', e.x, e.y); e.tt = t; return; } // far too big to push, and just as soft
    e.dead = true; this.pot = t - this.potT < 1.1 ? this.pot + 1 : 1; this.potT = t; const p = big ? 1.5 : 0.9; if (this.toys.length > 22) this.toys.shift();
    this.toys.push({ x: e.x, y: e.y, z: 6, vx: s * (120 + 260 * min(1, abs(dx) / e.r)) * p, vy: r.v * (big ? 1.05 : 0.8), vz: (big ? 360 : 230) + ((e.id * 37) % 90), rot: 0, turn: s * (3 + (e.id % 4)), k: e.b, r: e.r, t: 0, leak: e.r > 100 });
    race.gain(r, big ? 0.018 : 0.012); r.boost = max(r.boost, 0.25); race.ev(e.r > 100 ? 'mine:duck' : 'mine:squeak', r, this.pot, '', e.x, e.y);
  }
  scout(r: { x: number; y: number; v: number }, look: number, n: number, line: (i: number, y: number) => number, cost: number[]) {
    const big = (r as Racer).mega > 0; this.race.level.near(r.y + 6, r.y + look, (e) => { if (e.k !== 'own' || e.a !== FLOAT) return; for (let i = 0; i < n; i++) if (abs(line(i, e.y) - e.x) < e.r + 10) cost[i] += big ? -0.7 : e.r > 100 ? 1 : 0.1; });
  }
}

// ------------------------------------------------------------------ the track
function lay(t: Tale) {
  t.l.world.look = LOOKS.morning; const mood = (k: keyof typeof LOOKS, y = t.y) => t.zone('mood', y, y + 60, { look: LOOKS[k] });
  const float = (g: G, k: number, u: number, dy: number, r = 40) => mine(g, FLOAT, u, dy, r, k, u * 5 + dy);
  // Everybody behind the rope. Then everybody at once.
  t.h = 560; t.keys = [[0, 560], [1100, 560]]; const first = new G(t, t.trunk, 0, 1100, 0); mine(first, ROPE, 0, 330, 20); mine(first, GUARD, 0, 540, 26); for (const u of [-0.24, 0, 0.24]) one(first, 'ring', u, 760, 54); one(first, 'ring', 0, 1080, 54);
  t.part(560, 3300, (g) => { for (let i = 0; i < 10; i++) one(g, 'ring', 0.34 * sin(i * 0.62), i * 330, 54); for (let i = 0; i < 8; i++) float(g, i % 5, (i % 2 ? 1 : -1) * (0.62 + 0.16 * (i % 3) * 0.5), 200 + i * 400, 40); mine(g, RULE, -1.16, 1500, 40, 0); }); t.own(START, 0, t.y);
  // The small end of the pool: soft banks, bends that say where to go, and two islands to swim round.
  t.curve(-280, 185, 1500, (g) => { rings(g, [-0.3, -0.4, -0.3], 250, 430); }); t.curve(320, 185, 1500, (g) => { rings(g, [0.3, 0.4, 0.3], 250, 430); mine(g, RULE, -1.42, 700, 40, 1); });
  t.part(330, 2300, (g) => { g.isle(-0.34, 500, 250, 92); one(g, 'ring', 0.42, 500, 50); g.isle(0.34, 1450, 250, 92); one(g, 'ring', -0.42, 1450, 50); float(g, DUCK, 0.1, 980); float(g, BUOY, -0.1, 2050); float(g, BALL, 0.6, 1950); });
  // Four letters nobody can miss, and a hall full of things that squeak.
  t.part(135, 1500, (g) => letters(g, [0, 150], [-0.3, 560], [0.3, 970], [0, 1400])); mood('hall', t.y - 200);
  let a = t.y; t.part(520, 4300, (g) => {
    for (let i = 0; i < 8; i++) { const n = i % 2 ? 4 : 5; for (let k = 0; k < n; k++) float(g, (i * 3 + k) % 5, ((k - (n - 1) / 2) * 0.36), i * 330, 42 + ((i + k) % 3) * 6); }
    float(g, DUCK, 0, 3150, 150); for (const u of [-0.62, 0.62]) one(g, 'ring', u, 3150, 50); rings(g, [0], 3850, 0);
  }); t.own(HALL, a, t.y);

  // The top of the giant slide. A shower first: rules are rules.
  t.grow(300); a = t.y; { const g = new G(t, t.trunk, a, 900, 0); mine(g, SHOWER, 0, 60, 30); } t.own(DECK, a + 60, a + 2060); t.go(1300);
  const y0 = Math.ceil(t.y / DS) * DS, lip = y0 + 760, y1 = Math.ceil((lip + 7300) / DS) * DS, p = (y: number) => ease((y - y0) / 950) * ease((y1 - y) / 1200), deck = t.l.zones[t.l.zones.length - 1]; deck.y1 = lip;
  const lanes: Frame[] = [
    { c: (y) => t.bend(y) + mix(-200, -470 + 200 * sin(((y - lip) / 2500) * 2 * PI), p(y)), h: (y) => mix(100, 122, p(y)) },
    { c: (y) => t.bend(y), h: (y) => mix(100, 70, p(y)) },
    { c: (y) => t.bend(y) + mix(200, 440 + 55 * sin((y - lip) / 520), p(y)), h: (y) => mix(100, 122, p(y)) },
  ];
  t.split(y0, y1, lanes); mine(new G(t, t.trunk, y0, 900, 0), CHAIR, 0, 0, 60); const [left, mid, right] = lanes.map((f) => new G(t, f, lip, y1 - lip, 0));
  for (let i = 0; i < 16; i++) one(left, 'ring', 0.5 * sin(i * 0.95 + 0.4), 420 + i * 420, 44); for (let i = 0; i < 9; i++) one(right, 'ring', [0, 0.45, -0.45][i % 3], 500 + HUMP * (i + 0.5), 46); for (let i = 0; i < 9; i++) one(mid, 'ring', 0, 500 + i * 720, 44);
  t.y = y1; t.keys.push([y1, 300]); t.own(CHUTE, lip, y1);
  // Everybody into the same tunnel of light, faster and faster, and off the end.
  t.grow(150); const y2 = t.y; for (const [d, len] of [[430, 1500], [-620, 1700], [420, 1500]] as const) { t.bend2(d, len * 0.95); t.part(150, len, (g) => { for (let i = 0; i < 3; i++) one(g, 'ring', sign(d) * [0.1, -0.4, -0.2][i], 160 + i * 480, 46); }); } t.own(TUNNEL, y2, t.y);
  t.part(210, 620, (g) => rings(g, [0], 300, 0)); a = t.y; t.grow(610); t.go(3100 - (t.y - a)); t.own(DIVE, a, t.y);

  // The biggest splash of the year, and the wave that comes with it.
  a = t.y; mood('deep', a - 40); t.part(610, 5200, (g) => {
    for (const [u, k] of [[-0.6, DUCK], [0.6, BUOY], [-0.75, BALL], [0.75, FLAMINGO], [-0.55, CROC], [0.55, DUCK]] as const) float(g, k, u, 700 + abs(u) * 900, 44); letters(g, [0, 1350], [-0.22, 1800], [0.22, 2250], [0, 2700]);
    for (let i = 0; i < 6; i++) for (let k = 0; k <= i; k++) float(g, (i + k) % 5, (k - i / 2) * 0.27, 3130 + i * 190, 44); // a pyramid, for a giant in need of a pyramid
    rings(g, [0, 0.12], 4500, 400); mine(g, RULE, 1.14, 2100, 40, 2);
  }); t.own(WAVE, a, a + 3000);
  // The big lane, straight for the trainee.
  mood('late'); t.curve(-240, 150, 1300, (g) => rings(g, [-0.3, -0.35, -0.2], 100, 420)); t.done();
}

/** Tickles, and soap bubbles to burst. */
export const bath: Chapter = {
  name: ['Le Petit Bain', 'The Paddling Pool'], line: ['On a pied partout.', 'You can touch the bottom everywhere.'], news: ['bank', 'ring', 'letters'],
  theme: 0, len: 51200, diff: 0, egg: 'plain', shell: 0.68, calm: true,
  host: { n: ['L’Ovule Stagiaire', 'The Trainee Egg'], say: [['C’est mon premier jour !', 'It is my first day!'], ['Euh… un par un ?', 'Er… one at a time?'], ['Page 3 : « Rester calme. »', 'Page 3: “Keep calm.”'], ['J’ai pied, au moins ?', 'Can I touch the bottom?']] },
  how: ['Frétille ! C’est son premier jour, à lui aussi.', 'Wiggle! It is its first day too.'],
  fight: { first: 1.5, layers: [
    { calm: [1.5, 1.8], combos: [[['mash', 7]]] },
    { calm: [1.4, 1.7], combos: [[['pop', 2]], ['goL', ['mash', 6]]] },
    { calm: [1.3, 1.6], combos: [['goR', ['pop', 2]], ['goL', ['mash', 7]]] },
  ], words: { mash: ['CHATOUILLE !', 'TICKLE!'], pop: ['ÉCLATE LES BULLES !', 'BURST THE BUBBLES!'] } },
  foes: { n: 5, hard: 0, gap: [-1000, 350], wrist: [2.4, 5.2], tie: 1, pace: 0 },
  poster: 'ring', toys: [], signs: true, lay, act: (race) => new Pool(race),
};
