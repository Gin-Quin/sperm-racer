// The bonus race, open once the last level is finished: The Home Straight. A whole level spent going up towards the light, faster and faster, past doormen who only step aside for those who charge at them.
// Nobody waits at the end: the track runs into the open air. Everybody takes off, flies, and lands in the grass of the opening film. The pictures are in `art/bonus.ts`.
import type { Act } from '../acts';
import type { G } from '../generate';
import type { Ent } from '../level';
import type { Race, Racer } from '../race';
import { looksAt, SHAFT, type Look } from '../world';
import { calm, cross, door, hedge, mine, needle, one, picket, rings, row, shut, weave, type Chapter, type Tale } from './kit';

const { min, max, abs, sin, exp, PI } = Math, clamp = (v: number, a = 0, b = 1) => min(b, max(a, v));

// ------------------------------------------------------------------ the doormen
/** What `Ent.a` stands for: one way through, two, three, or the boss, who stands right in the middle. */
export const ONE = 0, TWO = 1, THREE = 2, BOSS = 3;
/** Speed from which they start to worry, and how much each unit of speed widens the way. */
const BOLD = 440, FEAR = 0.15;
/** Half of the way they leave to somebody coming at speed v. Never less than `e.r`. */
export const gapOf = (e: Ent, v: number) => e.r + FEAR * max(0, v - BOLD);
/** Half of what the boss takes up, on the contrary: at 260 km/h, he is gone. */
export const bossOf = (e: Ent, v: number) => clamp(e.r - 0.27 * max(0, v - 480), 0, e.r);
/** Middles of the ways through. Some crews pace up and down, always at the same rate. */
export function waysOf(e: Ent, t: number): number[] {
  const m = (e.lo + e.hi) / 2, h = (e.hi - e.lo) / 2, d = e.b * sin(t * 1.15 + e.ph);
  return e.a === ONE ? [e.x + d] : e.a === TWO ? [m - h * 0.5 + d, m + h * 0.5 + d] : [m - h * 0.64 + d, m + d, m + h * 0.64 + d];
}
/** What is shut across the path for somebody coming at speed v, from left to right. */
export function barred(e: Ent, v: number, t: number): [number, number][] {
  if (e.a === BOSS) { const b = bossOf(e, v); return b > 0 ? [[e.x - b, e.x + b]] : []; }
  const out: [number, number][] = [], w = gapOf(e, v); let from = e.lo - 30; for (const x of waysOf(e, t)) { if (x - w > from) out.push([from, x - w]); from = max(from, x + w); } if (from < e.hi + 30) out.push([from, e.hi + 30]); return out;
}
/** A crew across the path. `r`: the least they leave, `drift`: how far they pace. */
const crew = (g: G, u: number, dy: number, r = 34, drift = 0, ph = 0, a = ONE) => mine(g, a, u, dy, r, drift, ph);

// ------------------------------------------------------------------ the sprint and the flight
/** Length of the last dash, up to the edge. */
export const DASH = 9000;
/** Length of the flight on the track: only there to tell who is ahead. */
export const AIR = 9000;
/** Speed at the edge below which the take-off is worth nothing, and how much more is needed to do well. */
const EDGE = 760, MORE = 900;
/** One flight. `p`: how good the take-off was, from 0 up to 1, never quite there. `T`: how long it lasts. `x`, `tx`: sideways, in units, 0 is straight on. `roll`: turns left to do on oneself. */
export interface Flight { t0: number; p: number; T: number; x: number; tx: number; lean: number; roll: number; seed: number; hop: number }
export interface Finale extends Act {
  /** Speed of the player as the doormen see it: smoothed, so that what is on the screen is what counts. */ nerve: number;
  flights: Map<Racer, Flight>;
  /** Strokes per second of the thumb during the dash, smoothed, and how far into it the player is, from 0 to 1. */ rate: number; dash: number;
  /** Crews passed in a row without a scratch. */ run: number;
  /** Height of the edge on the track, and where the dash begins. */ edge: number; from: number;
}
/** How far along its flight a racer is, from 0 to 1. */
export const along = (f: Flight, t: number) => clamp((t - f.t0) / f.T);

function act(race: Race): Finale {
  const L = race.level, me = race.me, from = L.len - DASH; let beat = 0;
  /** What the thumb is worth during the dash. It never stops growing. */
  const push = (rate: number) => 0.5 + 0.15 * max(0, rate) ** 0.8;
  const launch = (r: Racer) => {
    const p = 1 - exp(-max(0, r.v - EDGE) / MORE), f: Flight = { t0: race.t, p, T: 9.4 - 3 * p, x: clamp(r.x - L.cx(L.len), -150, 150), tx: 0, lean: 0, roll: 0, seed: r.bot ? r.ai.wob % 7 : 0, hop: 0 };
    f.tx = f.x; a.flights.set(r, f); r.brake = r.dash = r.twirl = r.stun = r.inv = r.spin = r.boost = 0; r.strike = null; r.drive = 1; race.ev('mine:off', r, p);
  };
  const a: Finale = {
    nerve: 0, flights: new Map(), rate: 0, dash: 0, run: 0, edge: L.len, from,
    step(dt) {
      a.nerve += (me.v - a.nerve) * (1 - exp(-dt / 0.12)); const on = me.y > from && me.fin === null && race.t > 0;
      if (on && !a.brawl) { a.brawl = true; race.ev('mine:dash', me); } if (!on) a.brawl = false;
      if (on && !a.flights.has(me)) { const now = 1 / max(me.beat, race.t - me.lastStroke); a.rate += (now - a.rate) * (1 - exp(-dt / 0.35)); a.dash = clamp((me.y - from) / DASH); race.peak = max(race.peak, a.rate); }
    },
    control(r, dt, inp) {
      const f = a.flights.get(r); if (!f) { if (a.brawl) { inp.moves = []; inp.still = 0; inp.dx = 0; } return false; }
      f.tx = clamp(f.tx + inp.dx * 1.5, -230, 230); if (inp.moves.length && f.roll <= 0) { f.roll = 1; race.ev('mine:roll', r); }
      if (inp.strokes.length) { r.drive = min(1.1, r.drive + 0.3); r.lastStroke = race.t; f.hop = 1; } r.drive = max(0.25, r.drive - 0.5 * dt); return true;
    },
    carry(r, dt) {
      const f = a.flights.get(r); if (!f) return false; const u = along(f, race.t), was = f.x;
      if (r.bot) f.tx = clamp(150 * sin(f.seed * 2.4) + 90 * sin(race.t * 0.7 + f.seed * 3), -230, 230);
      f.x += (f.tx - f.x) * (1 - exp(-2.6 * dt)); f.lean += (clamp((f.x - was) / dt / 260, -1, 1) - f.lean) * (1 - exp(-6 * dt)); f.roll = max(0, f.roll - dt / 0.8); f.hop = max(0, f.hop - dt / 0.5);
      r.y = L.len + AIR * u; r.x = r.tx = r.px = L.cx(L.len) + f.x; r.lean = f.lean; r.z = 200; r.rush = 1; r.v = 900 * abs(1 - 2 * u) ** 1.5;
      if (u >= 1) { r.fin = race.t; r.z = 0; if (r === me) race.freeze = 0.1; race.ev('finish', r); } return true;
    },
    ground(r) {
      const q = clamp(r.y / from), up = 1 + 0.15 * q * q; if (r.y < from) return up; // the light pulls harder and harder
      // Straight on: the banks keep out of the way, and only the pace counts.
      r.tx += (L.cx(r.y) + (r === me ? 0 : clamp(r.tx - L.cx(r.y), -150, 150)) - r.tx) * 0.08;
      const rate = r === me ? 1 / max(r.beat, race.t - r.lastStroke) : r.ai.wrist * (1 + 0.12 * sin(race.t * 1.7 + r.ai.nerve * 9)); return up * push(rate);
    },
    touch(r, e) {
      const dy = r.y - e.y; if (abs(dy) > 60) return; const v = r === me ? a.nerve : r.v, t = race.t, rad = r.st.radius;
      if (e.a === BOSS && r === me && !e.tt && bossOf(e, v) <= 0 && dy > -60) { e.tt = t; race.ev('mine:boss', r, 0, '', e.x, e.y); }
      if (abs(dy) < 15) for (const [p, q] of barred(e, v, t)) if (r.x > p - rad * 0.55 && r.x < q + rad * 0.55) {
        const left = p < e.lo ? 1e9 : r.x - p, right = q > e.hi ? 1e9 : q - r.x, out = left < right ? p - rad * 1.5 : q + rad * 1.5; // knocked towards the nearest way through, never stopped
        if (r.mega > 0) return; if (race.hit(r, r.x, 'crew')) { r.tx = out; if (r === me) { a.run = 0; race.ev('mine:held', r, e.a, '', e.x, e.y); } } return;
      }
      if (r !== me || dy < 15 || e.near) return; e.near = true; if (r.inv > 0) return;
      // Through: the closer to the middle, the better the push. Brushing past one of them is worth something as well.
      const w = gapOf(e, v), d = e.a === BOSS ? w : min(...waysOf(e, t).map((x) => abs(r.x - x))); a.run++; race.gain(r, 0.03 + (d < w * 0.35 ? 0.05 : 0)); if (d < w * 0.35) r.boost = max(r.boost, 0.4);
      race.ev('mine:through', r, a.run, d < w * 0.35 ? 'mid' : d > w - rad - 14 ? 'close' : '', e.x, e.y);
    },
    scout(r, look, n, line, cost) {
      const eta = (y: number) => race.t + (y - r.y) / max(200, r.v); L.near(r.y + 6, r.y + look, (e) => {
        if (e.k !== 'own') return; const v = r.v * 0.97, t = eta(e.y), shut = barred(e, v, t), ways = e.a === BOSS ? null : waysOf(e, t);
        for (let i = 0; i < n; i++) { const x = line(i, e.y), far = ways ? min(...ways.map((w) => abs(w - x))) : max(0, bossOf(e, v) + 30 - abs(x - e.x)); if (shut.some(([p, q]) => x > p - 20 && x < q + 20)) cost[i] += 2 + far * 0.012; else cost[i] += far * 0.002; }
      });
    },
    shuts(y, t, v) { const out: [number, number][] = []; L.near(y - 16, y + 16, (e) => { if (e.k === 'own') out.push(...barred(e, v, t)); }); return out; },
    arrive(r) { if (!a.flights.has(r)) launch(r); return true; },
    waits: () => me.y > from,
    hand(inp, sk, dt, rng) {
      if (!a.brawl) return false; if (a.flights.has(me)) { inp.dx = 3 * sin(race.t); return true; }
      if ((beat -= dt) <= 0) { inp.strokes.push({ amp: 60, dt: 0 }); beat = (1 / sk.sprint) * (1 + (rng() - 0.5) * 2 * sk.jitter); } return true;
    },
  };
  return a;
}

// ------------------------------------------------------------------ the track
/** The light grows along the way: from the bottom of the shaft to broad daylight. The first two shades come with the place. */
const shade = (t: Tale, k: number) => { const l: Look = { ...looksAt(SHAFT)[k], id: `s11.${k}` }; t.zone('mood', t.y, t.y + 60, { look: l }); };

function lay(t: Tale) {
  const rail = (g: G, a: number, n: number, y0: number, y1: number) => g.band('rail', y0, y1, 24, weave(a, n));
  const flow = (g: G, r = 60, a = 0, n = 1) => g.band('flow', 30, g.room - 30, r, weave(a, n));
  t.bare(420, 235);
  // The doormen, one crew at a time.
  t.part(235, 2700, (g) => { rings(g, [0, 0], 150, 260); crew(g, 0, 760, 40); one(g, 'ring', -0.4, 1150, 40); crew(g, -0.42, 1560, 38); one(g, 'ring', 0.4, 1950, 40); crew(g, 0.42, 2360, 38); });
  // A gut where two hardly fit side by side, flat out.
  t.curve(300, 92, 1700, (g) => { flow(g, 46); });
  // And all of a sudden, a hall without an end.
  t.part(560, 4300, (g) => {
    crew(g, 0, 420, 36, 0, 0, THREE); for (const u of [-0.55, 0.1, 0.6]) cross(g, 'spike', 1000, 0.2, 1.2, u * 4, u); one(g, 'worm', 0, 1700, 27, 330, 1); crew(g, 0, 2350, 34, 90, 1, THREE);
    row(g, 'boulder', [0.35, -0.35], 2800, 260, 52); one(g, 'whirl', -0.3, 3200, 130, 1); one(g, 'whirl', 0.3, 3200, 130, -1); crew(g, 0, 3900, 34, 0, 0, TWO);
  });
  // First web: a thread between needles, a quiet way against the stream, a crowded one.
  t.web(330, [
    { len: 1500, veins: [{ w: 0.8, f: (g, l) => { g.band('rail', 0, l, 22, weave(0.3, 1.5)); } }, { w: 1.2, f: (g, l) => { needle(g, 0.1, l * 0.25, 116, 16); needle(g, -0.2, l * 0.75, 116, 16); } }, { w: 1, f: (g, l) => { g.band('flow', 0, l, 60, () => 0); crew(g, 0, l * 0.55, 30); } }] },
    { len: 1200, veins: [{ f: (g, l) => crew(g, 0, l * 0.5, 30, 34) }, { f: (g, l) => g.band('against', 0, l, 90, () => 0) }, { f: (g, l) => { one(g, 'spike', 0.45, l * 0.3, 17); one(g, 'spike', -0.45, l * 0.8, 17); one(g, 'ring', 0, l * 0.55, 34); } }] },
    { len: 1500, veins: [{ w: 1.5, f: (g, l) => { for (let i = 0; i < 3; i++) cross(g, 'bact', l * (0.15 + i * 0.35), 0.45, 1.2, i * 2); } }, { w: 0.8, f: (g, l) => { g.band('rail', 0, l, 22, weave(-0.35, 1.5)); one(g, 'spike', 0.4, l * 0.5, 15); } }] },
  ], { gap: 400, bend: -260 });
  t.part(230, 1500, (g) => { rings(g, [0], 200, 0); picket(g, 1060); });
  shade(t, 1);
  // The guard of honour: at full speed, the crews open one after the other like a zip.
  t.part(215, 4100, (g) => { flow(g, 66, 0.22, 1.5); for (let i = 0; i < 12; i++) { const y = 500 + i * 300; crew(g, 0.22 * sin(((y - 30) / 4040) * 1.5 * PI * 2), y, 34); } });
  t.curve(340, 190, 1600, (g) => { row(g, 'spike', [-0.86, -0.86, -0.86, -0.86], 400, 240, 18); crew(g, 0.35, 1450, 34); });
  t.curve(-340, 190, 1600, (g) => { row(g, 'spike', [0.86, 0.86, 0.86, 0.86], 400, 240, 18); crew(g, -0.35, 1450, 34); });
  t.cut(480, 1500, [
    { k: 'turbo', h: 120, f: (g, len) => { g.band('rail', 40, len - 40, 24, weave(0.42, 2)); for (let i = 0; i < 4; i++) one(g, 'spike', i % 2 ? 0.42 : -0.42, 40 + (len - 80) * (0.125 + i * 0.25), 16); } },
    { k: 'calm', h: 200, f: (g, len) => { for (let i = 0; 300 + i * 620 < len; i++) crew(g, i % 2 ? 0.45 : -0.45, 300 + i * 620, 36, 40, i * 2); } },
  ], 220);
  // The second hall: everything turns, and the crews never stand still.
  t.part(600, 4900, (g) => {
    crew(g, 0, 380, 34, 110, 0, TWO); for (const u of [-0.6, 0, 0.6]) one(g, 'rotor', u, 1050, 78, 0, u ? 1.3 : -1.3); crew(g, 0, 1700, 34, 120, 2, THREE); one(g, 'worm', 0, 2350, 27, 360, -1.1); one(g, 'worm', 0, 2900, 27, 360, 1.1, 2);
    crew(g, 0, 3500, 34, 130, 4, TWO); for (const u of [-0.7, -0.35, 0, 0.35, 0.7]) one(g, 'pillar', u, 4050, 48); crew(g, 0.2, 4600, 40, 160, 1);
  });
  shade(t, 2);
  // The staircase: narrower at every step, with a crew on each landing.
  for (const [i, h] of [260, 200, 150, 110].entries()) t.part(h, 850, (g) => { one(g, 'spike', i % 2 ? 0.5 : -0.5, 200, 18); crew(g, i % 2 ? -0.35 : 0.35, 600, 33, i * 14, i * 2); });
  t.curve(280, 84, 1300, (g) => flow(g, 44));
  // Second web: five ways in, and the best one does not look like it.
  t.web(440, [
    { len: 1300, veins: [{ f: (g, l) => { one(g, 'spike', 0.4, l * 0.2, 15); one(g, 'spike', -0.4, l * 0.7, 15); } }, { f: (g, l) => crew(g, 0, l * 0.5, 28, 26) }, { f: (g, l) => g.band('against', l * 0.3, l, 90, () => 0) }, { f: (g, l) => { g.band('rail', 0, l, 22, weave(0.3, 1)); needle(g, 0, l * 0.5, 104, 14); } }, { f: (g, l) => one(g, 'bumper', 0, l * 0.5, 26) }] },
    { len: 1400, veins: [{ w: 0.9, f: (g, l) => { g.band('flow', 0, l, 60, () => 0); } }, { w: 1.3, f: (g, l) => { cross(g, 'spike', l * 0.3, 0.5, 1.4); cross(g, 'spike', l * 0.8, 0.5, 1.4, 2); } }, { w: 0.8, f: (g, l) => { crew(g, 0.1, l * 0.25, 28); crew(g, -0.1, l * 0.8, 28); } }] },
    { len: 1300, veins: [{ f: (g, l) => { g.band('rail', 0, l, 22, weave(0.35, 1.5)); } }, { f: (g, l) => { needle(g, 0.25, l * 0.2, 108, 15); needle(g, -0.25, l * 0.75, 108, 15); } }, { f: (g, l) => { crew(g, 0, l * 0.5, 29, 40, 1); one(g, 'ring', 0, l * 0.15, 34); } }, { f: (g, l) => { g.band('against', 0, l * 0.55, 90, () => 0); g.band('flow', l * 0.6, l, 60, () => 0); } }] },
  ], { gap: 420, bend: 280 }); shut(t, -1, 4);
  t.part(240, 2800, (g) => { picket(g, 800); one(g, 'ring', 0, 1140, 40); picket(g, 2250); });
  shade(t, 3);
  // S bends at full tilt.
  t.curve(340, 180, 1500, (g) => { row(g, 'spike', [-0.86, -0.86, -0.86], 420, 260, 18); needle(g, 0.3, 1330, 120); }); t.curve(-320, 175, 1500, (g) => { row(g, 'spike', [0.86, 0.86, 0.86], 420, 260, 18); crew(g, -0.2, 1330, 33); });
  t.cut(520, 1300, [
    { k: 'pinball', h: 165, f: (g, len) => { for (let i = 0; 200 + i * 420 < len; i++) one(g, 'bumper', i % 2 ? 0.48 : -0.48, 200 + i * 420, 32); } },
    { k: 'wrong', h: 150, f: (g, len) => { for (let i = 0; 250 + i * 520 < len; i++) hedge(g, i % 2 ? 1 : -1, 250 + i * 520, 0.5); g.band('flow', 40, len - 40, 60, () => 0); } },
    calm(),
  ], -240);
  // The last hall. The crews are close together now, and so is everybody.
  t.part(520, 3900, (g) => { crew(g, 0, 350, 34, 110, 1, THREE); crew(g, 0, 1000, 34, 110, 3, TWO); one(g, 'worm', 0, 1600, 27, 300, 1.2); door(g, 2200, 74, 0.9); crew(g, 0, 2800, 34, 120, 5, THREE); crew(g, 0, 3500, 34, 90, 0, TWO); });
  // The funnel: the track closes in, the crews come faster and faster. Whoever slows down is lost, whoever charges sees nothing but open doors.
  t.part(210, 1500, (g) => { for (let i = 0; i < 4; i++) crew(g, i % 2 ? 0.3 : -0.3, 200 + i * 400, 33); });
  t.part(150, 2500, (g) => { flow(g, 60); for (let i = 0, y = 250; y < 2400; i++, y += 330 - i * 14) crew(g, 0.2 * sin(i * 0.9), y, 32); });
  // And their boss.
  t.part(240, 1500, (g) => { rings(g, [0, 0], 250, 260); mine(g, BOSS, 0, 1180, 150); });
  shade(t, 4); t.part(200, t.end - 700 - t.y, () => {}); t.done();
}

export const sprint: Chapter = {
  name: ['La Dernière Ligne Droite', 'The Home Straight'], line: ['« Droite », c’est vite dit.', '“Straight” is a strong word.'], news: ['crew'],
  theme: 9, dress: SHAFT, len: 87400, diff: 0.9, egg: 'plain', shell: 1, bare: true, bonus: true, how: ['Fonce, et ne te retourne pas.', 'Charge, and do not look back.'],
  foes: { n: 9, hard: 0.9, gap: [-600, 900], wrist: [8, 10.5], tie: 0, pace: 0.16 },
  poster: 'crew', toys: [], lay, act, where: (l, k) => { const e = k === 'crew' && l.ents.find((q) => q.k === 'own'); return e ? [e.x, e.y] : null; },
};
