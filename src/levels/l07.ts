// 7. The Lost Property Orbit. Everything round that has ever been lost is a planet here, and every planet is a sling: enter its ring, go round, flick up when the nose points at the sky.
// In the middle, the largest thing anybody has ever lost: a copper T as big as a station, whose only job was to let nobody through. Its arms throw everybody towards the Egg.
import type { Act, Hand } from '../acts';
import type { Step } from '../boss';
import type { G } from '../generate';
import { at, type Ent, type Zone } from '../level';
import type { Input, Race, Racer } from '../race';
import { looksAt } from '../world';
import { cross, letters, mine, needle, one, picket, rings, row, shut, weave, WILD, type Chapter, type Tale } from './kit';

const { min, max, abs, sin, cos, exp, sign, PI, hypot, atan2 } = Math, TURN = PI * 2, clamp = (v: number, a = 0, b = 1) => min(b, max(a, v));

/** Things of this level: a planet and its ring (`r`: the ring, `b`: which lost thing it is), a ball for the giant's game of billiards (`b`: which one), the satellite, and a tape right across the hall. */
export const WELL = 1, BALL = 2, SAT = 3, TAPE = 4;
/** Its zones: nothing weighs anything any more, then everything falls, and the hall of the satellite. */
export const FLOAT = 1, FALL = 2, HALL = 3;
/** Moves of the Egg, told by their `n`: it counts to three and falls asleep, or something goes past in front of it. */
export const NAP = 7, ECLIPSE = 15;

// ------------------------------------------------------------------ the sling
/** Speed on a ring. How far off, in seconds, a flick may be: perfect, and good. */
const ROUND = 860, SHARP = 0.062; const FAIR = 0.135;
/** Somebody going round a planet. `phi`: how far, 0 being the point where one faces straight up the track, then one full turn. `dir`: 1 if anticlockwise. `miss`: the pass spoilt by a flick at the wrong time. */
export interface Spin { e: Ent; phi: number; dir: number; rho: number; t: number; miss: number; early: boolean; q: number; plan?: { pass: number; err: number; no: boolean } }
export const speedOn = (chain: number) => ROUND + 45 * min(6, chain);

// ------------------------------------------------------------------ the satellite
/** Its three arms, and how fast they turn, in radians per second: clockwise, so the left side throws people forward. */
export const ARMS: { a: number; len: number }[] = [{ a: 0, len: 590 }, { a: PI / 2 + 0.12, len: 430 }, { a: -PI / 2 - 0.12, len: 430 }], SWING = 1.9;
export const armAt = (t: number, i: number) => 2.2 - SWING * t + ARMS[i].a;
/** How far it throws, and how close to the right moment a flick has to be, in radians. */
const THROW = 3300, HANDY = 0.32;
/** Somebody hanging on to an arm. */
export interface Hang { arm: number; rho: number; phi: number; t: number; plan?: { err: number; no: boolean } }

/** A ball on the move. */
export interface Ball { x: number; y: number; vx: number; vy: number; r: number; k: number; t: number; by: Racer | null; roll: number; /** Sent by a giant: everything it touches goes flying. */ hot: boolean }
/** How much the pack changes from one race to the next. */
const FORM = 0.45;
/** How much rivals at the Egg keep to the player's own progress. */
const PULL = 17, LEAD = 0.003; // tight: with 0.01 more lead, nobody but an expert gets on the podium
const wrap = (a: number) => a - TURN * Math.floor((a + PI) / TURN);

export class Orbit implements Act {
  readonly wells: Ent[] = []; readonly sat: Ent | null = null; readonly own: Zone[]; private here: Zone | null = null; /** Since when. */ since = 0;
  spins = new Map<Racer, Spin>(); hangs = new Map<Racer, Hang>(); balls: Ball[] = [];
  /** Perfect throws in a row. */ chain = 0; /** The last throw of the player: when, and how good. */ shot = { t: -9, q: 0 };
  /** Balls sent rolling in one go, and when the last one was. */ pot = 0; potT = -9;
  private last = new Map<Racer, Ent>(); private thrown = new Set<Racer>(); /** On their way to the next planet: a perfect throw cannot be spoilt in the air. */ private sure = new Map<Racer, Ent>(); private grip = new Map<Racer, number>(); private dark = false; private arm = new Map<Racer, number>();
  constructor(readonly race: Race) {
    const L = race.level; this.own = L.zones.filter((z) => z.k === 'own'); for (const e of L.ents) if (e.k === 'own') { if (e.a === WELL) this.wells.push(e); if (e.a === SAT) this.sat = e; } this.wells.sort((a, b) => a.y - b.y);
    const form = 1 + FORM * (Math.random() * 2 - 1); for (const r of race.racers) if (r.kind === 'bot') { r.ai.wrist *= form; r.ai.gap += (900 * (form - 1)) / FORM; } // some nights the whole pack has the wind behind it
  }
  zone(y: number) { for (const z of this.own) if (y >= z.y0 && y < z.y1) return z; return null; }
  /** Feet on the ground, and nobody holding it. */
  private free(r: Racer) { return r.fin === null && r.dig <= 0 && !r.hop && !r.pipe && !r.gun && r.kind !== 'net'; }

  step(dt: number) {
    const { race } = this, { me, t } = race; if (t <= 0) return; const z = me.dig > 0 ? null : this.zone(me.y);
    if (z !== this.here) { if (this.here) race.ev('mine:leave', me, this.here.n); this.here = z; this.since = t; if (z) race.ev('mine:enter', me, z.n); }
    for (const r of race.racers) {
      if (r.kind === 'net') continue; if (!this.grip.has(r)) this.grip.set(r, r.st.handling); const n = r.dig > 0 ? 0 : this.zone(r.y)?.n ?? 0; r.st.handling = this.grip.get(r)! * (n === FLOAT ? 0.42 : 1);
      if (this.free(r) && !this.spins.has(r) && !this.hangs.has(r)) { const up = n === FLOAT ? 34 + 14 * sin(t * 2.6 + r.phase * 0.02) : 0; r.z = abs(r.z - up) < 0.5 ? up : r.z + (up - r.z) * (1 - exp(-4 * dt)); }
      if (n === HALL) this.grab(r);
    }
    if (this.chain && !this.spins.has(me) && !me.hop && t - this.shot.t > 1.6) this.chain = 0;
    if (me.fin === null) for (const o of race.racers) if (o.kind === 'bot' && o.dig > 0 && o.fin === null) { // everybody goes round the same sun: whoever is ahead is held back, whoever is behind is pulled along
      const was = this.arm.get(o) ?? o.dig, d = o.dig - was, top = Math.floor(was * 3 + 1) / 3 - 0.004; if (d > 0 && o.dig < top) o.dig = min(top, was + d * clamp(1 + PULL * (me.dig + LEAD - o.dig), 0.12, 2.8)); this.arm.set(o, o.dig);
    }
    this.roll(dt); const d = race.duel, e = d.on && d.beat?.m === 'mash' && d.beat.n === ECLIPSE; if (e !== this.dark) { this.dark = e; race.ev(e ? 'mine:eclipse' : 'mine:dawn', me); }
  }

  control(r: Racer, _dt: number, inp: Input): boolean {
    const s = this.spins.get(r), h = this.hangs.get(r); if (!s && !h) return false;
    if (inp.moves.length) {
      if (s) { const pass = s.phi < PI ? 0 : 1, off = abs(s.phi - pass * TURN) / this.turn(r, s); if (s.miss !== pass && (pass || s.early)) { if (off < SHARP) this.launch(r, s, 2); else if (off < FAIR) this.launch(r, s, 1); else { s.miss = pass; this.race.ev('mine:soon', r); } } }
      else if (h && abs(h.phi) < HANDY) this.hurl(r, h, 2);
    }
    inp.moves = []; inp.still = 0; inp.dx = 0; return false;
  }
  carry(r: Racer, dt: number): boolean {
    const s = this.spins.get(r), h = this.hangs.get(r); if (!s && !h) { const e = this.sure.get(r); if (e) { if (r.hop) r.tx = r.x; else { this.sure.delete(r); if (!e.dead && r.mega <= 0) this.catch(r, e, r.x - e.x, r.y - e.y); } } return false; } let x: number, y: number, th: number;
    if (s) {
      const w = this.turn(r, s); s.phi += w * dt; s.rho += (s.e.r - s.rho) * (1 - exp(-14 * dt)); th = s.dir > 0 ? s.phi : PI - s.phi; x = s.e.x + s.rho * cos(th); y = s.e.y + s.rho * sin(th); r.v = w * s.e.r;
      this.pose(r, x, y, s.dir > 0 ? -s.phi : s.phi); const end = TURN + w * SHARP; if (r === this.race.me ? s.phi >= end : s.phi >= (s.q > 1 && s.early && r.ai.skill > 0.8 ? 0 : TURN)) this.launch(r, s, r === this.race.me ? 0 : s.q);
    } else {
      const g = h!, e = this.sat!, a = ARMS[g.arm], ang = armAt(this.race.t, g.arm); g.rho += (a.len * 0.9 - g.rho) * (1 - exp(-2.4 * dt)); g.phi += SWING * dt; x = e.x + g.rho * cos(ang); y = e.y + g.rho * sin(ang); r.v = SWING * g.rho;
      this.pose(r, x, y, g.phi); if (g.phi >= HANDY && this.race.t - g.t > 0.35) this.hurl(r, g, r === this.race.me ? 1 : r.ai.skill > 0.7 ? 2 : 1);
    }
    return true;
  }
  /** Radians per second on this ring. */
  turn(r: Racer, s: Spin) { return speedOn(r === this.race.me ? this.chain : 1) / s.e.r; }
  /** Holds a racer in the air, nose along its way. */
  private pose(r: Racer, x: number, y: number, a: number) { const L = this.race.level; r.x = clamp(x, at(L.lo, y) + 20, at(L.hi, y) - 20); r.y = y; r.tx = r.px = r.x; r.lean = 0; r.twirl = ((a % TURN) + TURN) % TURN || 0.001; r.z += (30 - r.z) * 0.2; r.inv = max(r.inv, 0.2); r.drive = max(r.drive, 0.6); }
  private drop(r: Racer) { r.brake = r.dash = r.stun = r.spin = 0; r.strike = null; r.rail = null; }

  private catch(r: Racer, e: Ent, dx: number, dy: number) {
    const { race } = this, dir = dx >= 0 ? 1 : -1, th = atan2(dy, dx), phi = dir > 0 ? wrap(th) : wrap(PI - th), k = r.bot ? r.ai.skill : 0;
    this.spins.set(r, { e, phi, dir, rho: hypot(dx, dy), t: race.t, miss: -1, early: phi < -0.3, q: Math.random() < 0.7 * k ? 2 : Math.random() < 0.6 ? 1 : 0 }); this.drop(r); this.last.set(r, e); race.ev('mine:catch', r, e.b, '', e.x, e.y);
  }
  private launch(r: Racer, s: Spin, q: number) {
    const { race } = this, { me, level: L } = race; this.spins.delete(r); r.twirl = 0; if (r === me) { this.chain = q === 2 ? this.chain + 1 : q ? this.chain : 0; this.shot = { t: race.t, q }; }
    const c = r === me ? this.chain : 1, next = q === 2 ? this.wells.find((w) => !w.dead && w.y > s.e.y + s.e.r && w.y < s.e.y + 1750) : undefined, v = [980, 1080, 1230 + 60 * min(6, c)][q]; let y1 = r.y + [360, 560, 1000][q], x1 = NaN;
    if (next) { this.sure.set(r, next); y1 = max(r.y + 160, next.y - next.r * 0.72); x1 = next.x + (sign(r.x - next.x) || 1) * next.r * 0.62; }
    const T = (y1 - r.y) / v; r.hop = { y0: r.y, y1, h: [46, 74, min(130, 40 + (y1 - r.y) * 0.09)][q], v, vx: Number.isNaN(x1) ? 0 : (x1 - L.bend(y1) - (r.x - L.bend(r.y))) / T, k: 'fly' };
    r.boost = max(r.boost, [0.6, 0.9, 1.3][q]); race.gain(r, [0.05, 0.1, 0.18][q]); if (r === me && q === 2) race.freeze = max(race.freeze, 0.045); race.ev('mine:sling', r, q, String(c), s.e.x, s.e.y);
  }

  /** An arm goes past: whoever is there hangs on. */
  private grab(r: Racer) {
    const e = this.sat; if (!e || this.thrown.has(r) || this.hangs.has(r) || !this.free(r)) return; const dx = r.x - e.x, dy = r.y - e.y, d = hypot(dx, dy); if (d > 612) return;
    if (d < e.r + 14) { r.x += (dx >= 0 ? 1 : -1) * (e.r + 14 - d); r.tx = r.x + (dx >= 0 ? 60 : -60); return; }
    const th = atan2(dy, dx), i = ARMS.findIndex((a, k) => { const q = wrap(th - armAt(this.race.t, k)); return d < a.len + 20 && abs(q) < 1.2 && abs(d * sin(q)) < 40; }); if (i < 0) return;
    let phi = wrap(PI - th); if (phi >= 1) phi -= TURN; /* just past the top: once more round */ this.hangs.set(r, { arm: i, rho: d, phi, t: this.race.t }); this.drop(r); r.mega = 0; this.race.ev('mine:grab', r, i, '', r.x, r.y);
  }
  private hurl(r: Racer, h: Hang, q: number) {
    const { race } = this, { level: L, me } = race, e = this.sat!; this.hangs.delete(r); this.thrown.add(r); r.twirl = 0; const y1 = e.y + THROW, c = L.cx(y1), w = L.hw(y1), v = (q === 2 ? 1950 : 1650) + 330 * min(2.4, race.t - h.t) /* the longer the ride, the harder the throw */, side = r.x < c - 120 ? -0.5 : r.x > c + 120 ? 0.5 : 0, x1 = c + w * side + (q === 2 ? 0 : 50 * (r.bot ? sin(r.ai.wob) : 1.3));
    r.hop = { y0: r.y, y1, h: q === 2 ? 270 : 210, v, vx: (x1 - L.bend(y1) - (r.x - L.bend(r.y))) / ((y1 - r.y) / v), k: 'fly' }; r.boost = max(r.boost, q === 2 ? 2 : 1.3); race.gain(r, q === 2 ? 0.4 : 0.22); if (r === me) { this.shot = { t: race.t, q }; race.freeze = 0.12; } race.ev('mine:hurl', r, q, '', r.x, r.y);
  }

  // ---------------------------------------------------------------- the billiards
  private send(e: Ent, vx: number, vy: number, by: Racer | null, hot = false) {
    const { race } = this; e.dead = true; if (hot && by) { vx *= 1.25; vy = max(vy, by.v * (1.15 + 0.5 * (((e.id * 0.618) % 1)))); } this.balls.push({ x: e.x, y: e.y, vx, vy, r: e.r, k: e.b, t: 0, by, roll: 0, hot }); if (by !== race.me) return; this.pot = race.t - this.potT < 1.1 ? this.pot + 1 : 1; this.potT = race.t; race.ev('mine:pot', by, this.pot, '', e.x, e.y);
  }
  private roll(dt: number) {
    const { race } = this, L = race.level, l = this.balls; if (!l.length) return;
    for (const b of l) {
      b.t += dt; const k = exp(-0.55 * dt); b.vx *= k; b.vy *= k; b.x += b.vx * dt; b.y += b.vy * dt; b.roll += (b.vx / b.r) * dt; const lo = at(L.lo, b.y) + b.r, hi = at(L.hi, b.y) - b.r; if (b.x < lo) { b.x = lo; b.vx = abs(b.vx) * 0.85; } if (b.x > hi) { b.x = hi; b.vx = -abs(b.vx) * 0.85; }
      L.near(b.y - 110, b.y + 110, (e) => { if (e.k !== 'own' || e.a !== BALL || e.dead) return; const dx = e.x - b.x, dy = e.y - b.y, d = hypot(dx, dy) || 1; if (d > e.r + b.r) return; const nx = dx / d, ny = dy / d, p = max(160, b.vx * nx + b.vy * ny); this.send(e, nx * p * 1.02, ny * p * 1.02, b.by, b.hot); b.vx -= nx * p * 0.85; b.vy -= ny * p * 0.85; });
      for (const r of race.racers) if (r !== b.by && r !== race.me && this.free(r) && b.t > 0.05 && abs(r.y - b.y) < b.r + 12 && abs(r.x - b.x) < b.r + 12 && hypot(b.vx, b.vy) > r.v + 80) race.hit(r, b.x, 'ball');
    }
    this.balls = l.filter((b) => b.t < 3 && b.y > race.me.y - 900);
  }

  // ---------------------------------------------------------------- what the ground does
  ground(r: Racer) {
    const z = this.zone(r.y); if (!z) return 1; if (z.n === FLOAT) return 0.8; if (z.n === FALL) return 1 + 0.5 * clamp((r.y - z.y0) / 700) * clamp((z.y1 + 100 - r.y) / 500); return 1.06;
  }
  touch(r: Racer, e: Ent, dt: number) {
    const { race } = this, { me } = race, dx = r.x - e.x, dy = r.y - e.y, d = hypot(dx, dy), rad = r.st.radius;
    if (e.a === TAPE) { if (r === me && !e.tt && dy > -6 && dy < 80) { e.tt = race.t; race.gain(r, 0.03); r.boost = max(r.boost, 0.25); race.ev('mine:tape', r, 0, '', r.x, e.y); } return; }
    if (e.a === BALL) {
      if (d > e.r + rad * (r.mega > 0 ? 2.1 : 0.9)) return; const big = r.mega > 0, p = max(500, r.v) * (big ? 1.5 : 1.12), nx = -dx / (d || 1); this.send(e, nx * p * 0.75, p * max(0.35, -dy / (d || 1)), r, big); if (big) { race.gain(r, 0.02); r.mega = max(r.mega, 0.5); } else r.v *= 0.93; return;
    }
    if (e.a !== WELL || !this.free(r) || r.strike || this.last.get(r) === e || race.t <= 0) return;
    if (r.mega > 0) { if (d < e.r * 0.5 + rad * 2) { e.dead = true; race.gain(r, 0.08); r.boost = max(r.boost, 0.6); this.balls.push({ x: e.x, y: e.y, vx: -dx * 9, vy: r.v * 1.7, r: e.r * 0.5, k: -1 - e.b, t: 0, by: r, roll: 0, hot: true }); race.ev('mine:smash', r, e.b, '', e.x, e.y); } return; }
    if (r.brake > 0 || dy > e.r * 0.5) return; if (d < e.r + 8) return this.catch(r, e, dx, dy);
    if (r === me && dy < 0 && abs(dx) < e.r + 50) r.tx -= sign(dx) * 150 * dt * clamp(1.2 + dy / 170);
  }
  scout(r: { x: number; y: number; v: number }, look: number, n: number, line: (i: number, y: number) => number, cost: number[]) {
    const big = (r as Racer).mega > 0; this.race.level.near(r.y + 6, r.y + look, (e) => {
      if (e.k !== 'own' || e.a === TAPE || e.a === SAT) return; const y = e.a === WELL ? e.y - e.r * 0.6 : e.y; if (y < r.y) return;
      for (let i = 0; i < n; i++) { const d = abs(line(i, y) - e.x); if (e.a === WELL) cost[i] += d < e.r * 0.85 ? -0.9 : min(0.5, d / 700); else cost[i] += d < e.r + 14 ? (big ? -0.8 : 0.5) : 0; }
    });
  }
  /** Going round, one has to feel when the nose points at the sky. */
  hand(inp: Input, sk: Hand, _dt: number, rng: () => number): boolean {
    const { me } = this.race, s = this.spins.get(me), h = this.hangs.get(me), err = () => (rng() + rng() - 1) * (0.035 + sk.jitter * 0.62);
    if (s) { s.plan ??= { pass: sk.react < 0.12 && s.phi < -0.8 ? 0 : 1, err: err(), no: rng() < 0.1 + sk.blunder * 1.3 }; if (!s.plan.no && (s.phi - s.plan.pass * TURN) / this.turn(me, s) >= s.plan.err) inp.moves.push('dash'); }
    else if (h) { h.plan ??= { err: err(), no: rng() < 0.1 + sk.blunder }; if (!h.plan.no && h.phi / SWING >= h.plan.err) inp.moves.push('dash'); }
    return false;
  }
}

// ------------------------------------------------------------------ the track
function lay(t: Tale) {
  let lost = 0; const flow = (g: G, r: number, a = 0, n = 1) => g.band('flow', 30, g.room - 30, r, weave(a, n));
  /** A planet: whatever comes next out of the lost property box. */
  const well = (g: G, u: number, dy: number, r = 104) => mine(g, WELL, u, dy, r, lost++);
  /** A triangle of balls. */
  const rack = (g: G, u: number, dy: number, rows: number, r = 34) => { const h = g.f.h(g.y + dy); for (let k = 0; k < rows; k++) for (let j = 0; j <= k; j++) mine(g, BALL, u + ((j - k / 2) * (r * 2 + 5)) / h, dy + k * (r * 1.78), r, (k * (k + 1)) / 2 + j); };
  // Countdown, launch tube, and out into the void.
  t.bare(420, 235); t.part(230, 700, (g) => rings(g, [0, 0], 200, 260)); t.curve(240, 90, 1700, (g) => flow(g, 46)); t.part(245, 2000, (g) => { for (const u of [-0.62, 0, 0.62]) t.cannon(g, u, 200, 1500, 90, u * 3); for (const u of [-0.5, 0.05, 0.55]) t.hoop(g, 950, u, 130); t.bulls(g, 1700, [-0.6, 0, 0.6], 78); });
  // The first planet is alone, right in the way. Then they come one after the other, a perfect throw apart.
  t.part(330, 5000, (g) => { well(g, 0, 620, 112); well(g, -0.38, 1700); well(g, 0.38, 2700); rings(g, [0], 3250, 0); well(g, -0.3, 3800, 92); letters(g, [0.62, 3000]); one(g, 'ring', 0.3, 4350, 40); letters(g, [-0.6, 4700]); });
  // Whirls are not planets: their eye makes one dizzy.
  t.curve(-320, 300, 2200, (g) => { one(g, 'whirl', 0, 450, 124, 1); one(g, 'whirl', -0.42, 1150, 118, -1); one(g, 'whirl', 0.42, 1800, 118, 1); });
  t.part(320, 1900, (g) => { one(g, 'rotor', 0, 450, 76, 0, 0.9); one(g, 'rotor', -0.5, 1200, 74, 0, 1.1); one(g, 'rotor', 0.5, 1200, 74, 0, -1.1); letters(g, [0, 1500]); });
  // The asteroid belt, then a lock one hardly fits through, twice.
  t.part(300, 2800, (g) => { for (let i = 0; i < 5; i++) { one(g, 'pillar', [-0.55, 0.4, 0, -0.62, 0.55, -0.1][i], 300 + i * 500, [46, 40, 52, 38, 48, 44][i]); if (i % 2) one(g, 'boulder', [0, -0.35, 0, 0.3, 0, 0.5][i], 420 + i * 500, 46); } letters(g, [0.72, 1300]); rings(g, [0.3, -0.45], 550, 1000); });
  t.curve(260, 64, 900, (g) => flow(g, 40)); t.part(210, 700, (g) => { one(g, 'rotor', 0, 350, 62, 0, 1.4); }); t.curve(-300, 64, 900, (g) => flow(g, 40));
  // Three ways: barrel to barrel, a string of small fast planets, or a pipe that sees nothing of all this.
  t.cut(430, 1500, [
    { k: 'guns', h: 168, f: (g, len) => { t.cannon(g, 0, 80, 1250, 100); t.hoop(g, 705, 0, 130); t.bulls(g, 1330, [0]); if (len > 2700) { t.cannon(g, 0, 1560, 1100, 100, 2); t.bulls(g, 2660, [0]); } } },
    { k: 'letters', h: 180, f: (g, len) => { for (let i = 0; 350 + i * 760 < len - 100; i++) well(g, i % 2 ? 0.2 : -0.2, 350 + i * 760, 84); letters(g, [-0.75, 1200]); } },
  ], -220);
  // The corridors of the station: small ways side by side, each with something for it and something against it.
  t.web(430, [
    { len: 1150, veins: [{ w: 0.8, f: (g, l) => { needle(g, 0.1, l * 0.3, 112, 15); g.band('rail', l * 0.45, l, 22, () => 0); } }, { w: 1.3, f: (g, l) => well(g, 0, l * 0.5, 88) }, { w: 0.9, f: (g, l) => cross(g, 'spike', l * 0.5, 0.5, 1.2) }, { w: 0.9, f: (g, l) => { g.band('flow', 0, l * 0.6, 50, () => 0); one(g, 'spike', 0.35, l * 0.85, 15); } }] },
    { len: 1250, veins: [{ w: 1.2, f: (g, l) => one(g, 'whirl', 0.15, l * 0.5, 92, 1) }, { w: 0.7, f: (g, l) => { g.band('flow', 0, l, 44, () => 0); } }, { w: 1.2, f: (g, l) => { one(g, 'rotor', 0, l * 0.5, 54, 0, 1.4); g.give('nuc', 0, l * 0.85); } }] },
    { len: 1200, veins: [{ f: (g, l) => { one(g, 'bumper', 0, l * 0.3, 26); one(g, 'bumper', 0.3, l * 0.75, 26); } }, { f: (g, l) => { g.band('rail', 0, l, 22, weave(0.3, 1.5)); one(g, 'spike', -0.45, l * 0.5, 15); } }, { w: 1.3, f: (g, l) => well(g, 0, l * 0.45, 88) }, { w: 0.8, f: (g, l) => { rings(g, [0], l * 0.5, 0); } }] },
  ], { gap: 400, wall: 40, bend: 240 });
  // A whole system at once: planets of all sizes, the big slow ones and the small fast ones.
  t.mood(1); t.part(480, 4300, (g) => { well(g, 0, 500, 140); well(g, -0.42, 1450, 84); well(g, 0.36, 1500, 112); one(g, 'whirl', 0, 2150, 130, 1); well(g, -0.32, 2900, 120); well(g, 0.4, 2850, 84); g.give('shield', 0, 3100); one(g, 'rotor', 0, 3700, 76, 0, 1.1); one(g, 'rotor', -0.6, 3700, 74, 0, -1.1); one(g, 'rotor', 0.6, 3700, 74, 0, -1.1); });
  // Nothing weighs anything any more. Then everything does.
  let a = t.part(400, 1500, (g) => { rings(g, [0, 0.3], 400, 500); row(g, 'bubble', [-0.5, 0.55], 700, 420, 40); }); t.own(FLOAT, a, t.y); a = t.y;
  t.curve(420, 250, 1400, (g) => { rings(g, [0], 800, 0); }); t.curve(-420, 190, 1500, (g) => { row(g, 'pillar', [0.5, -0.5], 500, 600, 40); }); t.part(420, 1500, (g) => { row(g, 'pillar', [0, -0.55, 0.45], 350, 420, 50); }); t.curve(300, 105, 1800, (g) => { letters(g, [0, 300], [0, 650], [0, 1000], [0, 1350], [0, 1700]); }); t.own(FALL, a, t.y);
  // The giant's billiards.
  t.part(500, 3400, (g) => { rack(g, 0, 260, 4); rack(g, -0.5, 1200, 3); rack(g, 0.45, 1500, 3); rack(g, 0, 2350, 5); });
  t.part(235, 1900, (g) => { rings(g, [0], 300, 0); picket(g, 1250); });
  t.cut(420, 1500, [
    { k: 'sealed', h: 150, f: (g, len) => { g.band('rail', 40, len - 40, 24, weave(0.34, 1.5)); g.give('nuc', 0, len * 0.8); } },
    { k: 'turbo', h: 120, f: (g, len) => { g.band('flow', 40, len - 40, 56, () => 0); for (let i = 0; 300 + i * 520 < len; i++) one(g, 'spike', i % 2 ? 0.62 : -0.62, 300 + i * 520, 16); } },
    { k: 'calm', h: 180, f: (g, len) => { for (let i = 0; 350 + i * 800 < len - 100; i++) well(g, i % 2 ? 0.2 : -0.2, 350 + i * 800, 96); } },
  ], 240); shut(t, -1, 3);
  // Do not enter. The largest hall there is, and the largest thing anybody ever lost.
  a = t.part(620, 6250, (g) => {
    mine(g, TAPE, 0, 700, 20); mine(g, TAPE, 0, 1150, 20); rings(g, [-0.55, 0.55], 1000, 0); mine(g, SAT, 0, 2500, 92); for (const u of [-0.62, 0.62]) g.band('flow', 3300, 5600, 90, () => u); t.hoop(g, 3500, -0.75, 250, 80); t.hoop(g, 4500, -0.62, 250, 80); t.bulls(g, 2500 + THROW, [-0.5, 0, 0.5], 92);
  }); t.own(HALL, a - 100, a + 2500 + THROW);
  // The exam: six planets in a row, and nothing else. Whoever finds the beat never touches the ground.
  t.mood(0); t.part(330, 5780, (g) => { [[-0.35, 112], [0.35, 100], [-0.4, 92], [0.3, 120], [-0.2, 78], [0.1, 104]].forEach(([u, r], i) => well(g, u, 500 + i * 920, r)); rings(g, [0.1, -0.1], 960, 1840); });
  // Straight for the sun.
  { const l = { ...looksAt(4)[0], id: 's6.sun', bg: '#c2502c', bg2: '#a53d28', deco: '#dd7030', deco2: '#f7a040', soft: '#ffd9a0' }; t.zone('mood', t.y, t.y + 60, { look: l }); }
  t.curve(-280, 92, 1900, (g) => flow(g, 48)); t.done();
}

const nap = (w = 1.35): Step => ({ m: 'mash', n: NAP, t: 2, w }), sun = (n = 1.15, w = 1.35): Step => ({ m: 'freeze', n, w }), eclipse: Step = { m: 'mash', n: ECLIPSE, t: 3.9, w: 1.5 };
export const orbit: Chapter = {
  name: ['L’Orbite des Objets Perdus', 'The Lost Property Orbit'], line: ['Ce qui monte redescend ailleurs.', 'What goes up comes down elsewhere.'], news: ['whirl', 'rotor', 'cannon'],
  theme: 4, len: 83400, diff: 0.33, egg: 'guard', shell: 1.58,
  host: { n: ['Sa Majesté le Soleil', 'His Majesty the Sun'], say: [['Un, deux, trois…', 'One, two, three…'], ['J’ai vu bouger une queue !', 'I saw a tail move!'], ['C’est moi qui brille, ici.', 'I do the shining around here.'], ['Qui a éteint ?!', 'Who turned me off?!']] },
  how: ['Bouge tant qu’il compte. Plus un geste quand il regarde.', 'Move while it counts. Not a twitch when it looks.'],
  fight: { first: 1.7, gain: 0.6, layers: [
    { calm: [1.7, 2.2], combos: [['goL', 'goR', sun()], [['turn', 1.6], 'up', sun()], ['goR', nap(), sun(1)]] },
    { calm: [1.5, 1.9], combos: [[nap(), 'goL', 'upR'], [['turn', 1.6], 'upL', 'goR', sun(1.2)], ['goR', 'goL', sun(0.9), 'up'], [sun(0.9), nap(), 'goL', 'up']] },
    { calm: [1.3, 1.7], pace: 0.92, combos: [[eclipse, sun(1), 'up'], ['goL', 'goR', 'goL', sun(1.1)], [['turn', 1.5], 'upR', nap(), sun(1)], [eclipse, 'goR', sun(1), 'upL']] },
  ], words: { turn: ['EN ORBITE !', 'INTO ORBIT!'], up: ['DÉCOLLE !', 'LIFT OFF!'], upL: ['DÉCOLLE !', 'LIFT OFF!'], upR: ['DÉCOLLE !', 'LIFT OFF!'] } },
  foes: { n: 9, hard: 0.35, gap: [-1200, 1900], wrist: [10.4, 15.6], tie: 1, pace: 0 },
  poster: 'whirl', toys: WILD, lay, act: (race) => new Orbit(race), where: (l, k) => { const e = k === 'cannon' && l.ents.find((q) => q.k === 'cannon'); return e ? [e.x, e.y] : null; },
};
