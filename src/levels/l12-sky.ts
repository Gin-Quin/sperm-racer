// Level 12, the sky after the last wall: a long glide seen from the side. Thumb down, the nose goes down and speed builds up; thumb up, speed turns into height. The furthest one wins.
// No display in here: rivals and synthetic players fly by the very same rules. Lengths are in metres, 14.4 units of the track each, so that the dial tells the same speed as before.
const { min, max, abs, sin, cos, exp, floor, hypot, PI } = Math, clamp = (v: number, a = 0, b = 1) => min(b, max(a, v));
export const METRE = 14.4;
/** Weight, how hard wings pull, and what the air takes: a little with speed, and a lot from open wings (`DRAG`), next to nothing from folded ones (`SLEEK`). */
const G = 42, WING = 0.0082, AIR = 0.00045, DRAG = 9.5, SLEEK = 2;
/** The clock up there runs a little ahead of the race's. */
export const TEMPO = 1.2;
/** Steepest dive and steepest climb. */
const DOWN = -1.12, UP = 0.92;
/** The air gets too thin to climb any further up there: whatever speed is left goes into distance, and the arrows stay within reach. */
const ROOF = 265;
/** Wings get tired: the air takes a little more with every second spent up there. That is what ends a flight, sooner or later. */
const tired = (g: Glide) => min(5, 1 + (max(0, g.t - g.wind) / 7.2) ** 1.7);

// ------------------------------------------------------------------ what floats up there
/** One pink arrow. `line`: the ribbon it belongs to. */
export interface Dart { id: number; x: number; h: number; a: number; line: number }
/** A cloud to bounce on, `w` metres to each side; a column of warm air, `w` to each side, up to `h`; a wall of second thoughts that only opens for those who dive straight at it; a ring to loop in. */
export interface Puff { id: number; k: 'cloud' | 'warm' | 'doubt' | 'loop'; x: number; h: number; w: number }
export interface Sky { darts: Dart[]; puffs: Puff[]; /** Built up to there. */ upto: number; lines: number }
/** Half the thickness of a wall, and how far from its middle it still stops people. */
export const WALL = 16, TALL = 105;

function ribbon(s: Sky, from: [number, number], low: [number, number], to: [number, number]) {
  // Two halves of a wave: down, then up again. Arrows every 21 metres along the curve.
  const line = s.lines++, half = (a: [number, number], b: [number, number], u: number): [number, number] => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * (u * u * (3 - 2 * u))];
  let [px, ph] = from, run = 21; for (let i = 1; i <= 240; i++) {
    const u = i / 120, [x, h] = u <= 1 ? half(from, low, u) : half(low, to, u - 1), d = hypot(x - px, h - ph); run += d; if (run >= 21) { run -= 21; s.darts.push({ id: s.darts.length, x, h, a: Math.atan2(h - ph, x - px), line }); } px = x; ph = h;
  }
}
const sort = (s: Sky) => { s.darts.sort((a, b) => a.x - b.x); };
const puff = (s: Sky, k: Puff['k'], x: number, h: number, w: number) => { s.puffs.push({ id: s.puffs.length, k, x, h, w }); };
/** The first kilometre is laid out by hand; after that the same ideas come back, further and further apart, without an end. */
export function makeSky(): Sky {
  const s: Sky = { darts: [], puffs: [], upto: 0, lines: 0 };
  ribbon(s, [62, 138], [232, 44], [410, 170]); ribbon(s, [330, 236], [455, 120], [560, 150]);
  puff(s, 'cloud', 640, 58, 34);
  ribbon(s, [735, 176], [860, 66], [985, 160]);
  puff(s, 'doubt', 1130, 104, WALL); ribbon(s, [1050, 150], [1160, 92], [1235, 104]);
  puff(s, 'warm', 1345, 210, 30);
  puff(s, 'loop', 1500, 84, 32);
  s.upto = 1600; sort(s); return s;
}
/** Goes on building ahead of x. The same sky for everybody, race after race. */
export function reach(s: Sky, x: number) {
  while (s.upto < x + 900) {
    const n = Math.round((s.upto - 1600) / 420), y = s.upto, far = 1 + n * 0.05; switch (n % 4) {
      case 0: ribbon(s, [y + 5, 112], [y + 65, 52], [y + 115, 78]); ribbon(s, [y + 230, 120], [y + 300, 50], [y + 365, 84]); break;
      case 1: puff(s, 'cloud', y + 70, 56, 30); puff(s, 'warm', y + 250, 190, 26 / far); break;
      case 2: ribbon(s, [y + 60, 170], [y + 170, 80], [y + 270, 100]); puff(s, 'doubt', y + 190, 100, WALL); break;
      default: puff(s, 'cloud', y + 60, 60, 26); puff(s, 'loop', y + 250, 82, 32);
    }
    s.upto += 420; sort(s);
  }
}

// ------------------------------------------------------------------ one flight
/** Somebody in the air. `s`: speed, `a`: slope. `free`: past the first rise, from where the thumb counts. `v0`: how fast it left. `run`: arrows in a row, `last`: when the last one was. `ring`: the loop under way, from 0 to 1. */
export interface Glide { t: number; x: number; h: number; s: number; a: number; free: boolean; dive: boolean; s0: number; run: number; last: number; most: number; got: Set<number>; hit: Set<number>; ring: { p: Puff; u: number; s: number } | null; down: boolean; top: number; low: number; peak: number; flap: number; seed: number; /** Arrows left behind for good. */ past: number; /** Seconds before the wings begin to tire. */ wind: number; /** Has already bounced on the grass. */ soft: boolean; /** No dive before that: time to get one's breath back. */ rest: number;
  /** Rivals and synthetic players: how good they are, from 0 to 1, and what they have made up their mind to do. */ q: number; think: number; plan: number; back: Glide | null }
/** Speed at the edge below which the take-off is worth nothing, and how much more is needed to do well. */
const EDGE = 900, MORE = 1100;
/** `v`: speed at the edge, in units of the track. `n`: arrows left on the ramp, up to 10: the first ones there get the most. */
export const lift = (v: number, n: number) => { const p = 1 - exp(-max(0, v - EDGE) / MORE); return 98 + 48 * p + 1.8 * n; };
/** Seconds before the wings begin to tire: what a good take-off is really worth. */
const breath = (v: number, n: number) => 0.6 + 5 * (1 - exp(-max(0, v - EDGE) / MORE)) + 0.3 * n;
export const takeOff = (v: number, n: number, q = 0.5, seed = 0): Glide => ({ t: 0, x: 0, h: 0, s: lift(v, n), a: 1.3, free: false, dive: false, s0: lift(v, n), run: 0, last: -9, most: 0, got: new Set(), hit: new Set(), ring: null, down: false, top: 0, low: 0, peak: 0, flap: 0, seed, past: 0, wind: breath(v, n), soft: false, rest: 0, q, think: 0, plan: 0, back: null });
export type Tell = (k: 'dart' | 'cloud' | 'warm' | 'burst' | 'bonk' | 'ring' | 'ringed' | 'skim' | 'free' | 'soft' | 'splash', a: number, x: number, h: number) => void;
/** One step. Everything a flight does is in here, whoever flies. */
export function fly(g: Glide, sky: Sky, dt: number, tell?: Tell) {
  if (g.down) return; dt *= TEMPO; g.t += dt; reach(sky, g.x);
  if (g.ring) { // round and round, once: hands off
    const { p } = g.ring; g.ring.u += dt * max(80, g.ring.s) / (2 * PI * p.w); const u = min(1, g.ring.u), f = -PI / 2 + u * 2 * PI; g.x = p.x + cos(f) * p.w; g.h = p.h + sin(f) * p.w; g.a = u >= 1 ? 0.12 : f + PI / 2; g.top = max(g.top, g.h);
    if (u >= 1) { g.s = g.ring.s + 24 / tired(g); g.ring = null; tell?.('ringed', 0, g.x, g.h); } return;
  }
  if (g.t < g.rest) g.dive = false; const c = cos(g.a), up = sin(g.a), x0 = g.x, h0 = g.h;
  if (!g.free) { g.a -= (G * c * dt) / g.s; g.s -= (G * up + AIR * 0.5 * g.s * g.s) * dt; if (g.s * sin(g.a) < 16) { g.free = true; tell?.('free', 0, g.x, g.h); } }
  else if (g.dive) { g.a += (DOWN - g.a) * (1 - exp(-4.2 * dt)); g.s -= (G * up + tired(g) * (SLEEK + AIR * g.s * g.s)) * dt; }
  else { const turn = (WING * g.s * g.s - G * c) / g.s; g.a = min(max(UP, g.a), g.a + clamp(turn, -1.7, 2.1) * dt); g.s -= (G * up + tired(g) * (DRAG + AIR * g.s * g.s)) * dt; }
  if (g.free) g.a = clamp(g.a, DOWN, UP * max(-0.1, min(1, (ROOF - g.h) / 90))); g.s = max(g.free ? 34 : 24, g.s); if (g.flap > 0) { g.flap -= dt; g.h += (7 / tired(g)) * dt; }
  g.x += g.s * cos(g.a) * dt; g.h += g.s * sin(g.a) * dt; g.top = max(g.top, g.h); g.peak = max(g.peak, g.s);
  if (g.free) {
    const { darts } = sky; while (g.past < darts.length && darts[g.past].x < g.x - 40) g.past++;
    for (let i = g.past; i < darts.length && darts[i].x < g.x + 40; i++) { const d = darts[i]; if (g.got.has(d.id)) continue; const off = d.h - g.h; if (hypot(d.x - g.x, off) > 22) { if (abs(off) < 40 && d.x > g.x) g.h += off * 1.1 * dt * (g.dive === d.a < 0 ? 1 : 0.3); continue; } g.h += off * 0.12; g.got.add(d.id); g.run = g.t - g.last < 1.6 ? g.run + 1 : 1; g.most = max(g.most, g.run); g.last = g.t; g.s += (3.2 + 0.4 * min(20, g.run)) / (0.55 + g.s / 170) / tired(g) ** 1.25; g.a += (clamp(d.a, DOWN, UP) - g.a) * 0.16; tell?.('dart', g.run, d.x, d.h); }
    for (const p of sky.puffs) {
      if (p.x < g.x - 160 || p.x > g.x + 160) continue; const dx = abs(g.x - p.x);
      if (p.k === 'warm') { if (dx < p.w && g.h < p.h && !g.dive) { g.h += (62 / tired(g)) * dt * clamp((p.h - g.h) / 40); g.s += max(0, 66 - g.s) * 1.6 * dt; if (!g.hit.has(p.id)) { g.hit.add(p.id); tell?.('warm', 0, g.x, g.h); } } continue; }
      if (g.hit.has(p.id)) continue;
      if (p.k === 'cloud') { if (dx < p.w + 9 && h0 >= p.h && g.h < p.h + 9 && g.a < 0) { const deep = clamp(-g.a / 0.95); g.hit.add(p.id); g.h = p.h + 9; g.a = 0.55 + 0.35 * deep; g.s = g.s * (0.78 + 0.2 * deep) + (16 + 18 * deep) / tired(g); g.dive = false; tell?.('cloud', deep, g.x, p.h); } }
      else if (p.k === 'doubt') { if (x0 < p.x - p.w && g.x >= p.x - p.w || dx < p.w) { if (abs(g.h - p.h) > TALL) continue; g.hit.add(p.id); if (g.dive || g.s > 92) { g.s += 24 / tired(g); tell?.('burst', 0, g.x, g.h); } else { g.s *= 0.62; g.a = min(g.a, -0.1); tell?.('bonk', 0, g.x, g.h); } } }
      else if (hypot(g.x - p.x, g.h - (p.h - p.w)) < 24 && g.a > -0.75 && g.s > 62) { g.hit.add(p.id); g.ring = { p, u: 0, s: g.s }; tell?.('ring', 0, g.x, g.h); return; }
    }
    // Skimming the grass, wings flat: the bravest place of all.
    if (g.h < 15 && g.a > -0.35 && g.s > 48) { g.s += 16 * exp(-g.low * 1.6) * dt; g.low += dt; tell?.('skim', g.low, g.x, g.h); }
  }
  // The first fall is forgiven, early on: the grass is soft, and everybody has to learn.
  if (g.h <= 0 && g.t > 0.5 && g.t < 11 && !g.soft) { g.soft = true; g.rest = g.t + 1.3; g.h = 1; g.a = 0.78; g.s = max(96, g.s * 0.8); g.dive = false; tell?.('soft', 0, g.x, 0); return; }
  if (g.h <= 0 && g.t > 0.5) { g.h = 0; g.down = true; tell?.('splash', 0, g.x, 0); }
}

// ------------------------------------------------------------------ whoever flies by itself
const copy = (g: Glide): Glide => ({ ...g, got: new Set(g.got), hit: new Set(g.hit), ring: g.ring ? { ...g.ring } : null });
/** Seconds to wait, then seconds to dive. */
const IDEAS: [number, number][] = [[0, 0], [0, 0.35], [0, 0.7], [0, 1.1], [0, 1.6], [0.4, 0.6], [0.4, 1.2], [0.9, 0.6], [0.9, 1.2]];
/** Tries a few ideas in its head, then does the best one: sometimes late, sometimes something else. */
export function pilot(g: Glide, sky: Sky, dt: number, rng: () => number) {
  if (!g.free || g.ring) { g.dive = false; return; } if ((g.think -= dt) > 0) { if (g.plan > 0) { g.plan -= dt; g.dive = g.plan > 0; } else g.dive = false; return; }
  g.think = 0.16 + 0.3 * (1 - g.q); let best = -1e9, take = 0;
  for (const [wait, hold] of g.h > 25 ? IDEAS : IDEAS.slice(0, 1)) {
    if (wait && g.q < 0.5) break; const c = copy(g); let t = 0; for (; t < 3.1 && !c.down; t += 0.05) { c.dive = t >= wait && t < wait + hold; fly(c, sky, 0.05); }
    // Height and speed are the same thing; being on the ground is worth nothing.
    const w = (c.down ? c.x - g.x - 260 : (c.s * c.s) / 2 / G + c.h + 0.55 * (c.x - g.x)) + (rng() - 0.5) * 150 * (1 - g.q); if (w > best) { best = w; take = wait ? 0 : hold; }
  }
  g.plan = take; g.dive = take > 0;
}
/** The whole flight at once, for whoever lands out of sight. */
export function through(g: Glide, sky: Sky, rng: () => number) { for (let i = 0; i < 4000 && !g.down; i++) { pilot(g, sky, 0.03, rng); fly(g, sky, 0.03); } return g; }
