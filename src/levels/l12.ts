// 12. The Arrows of Love. The fastest level of all: pink arrows that carry whoever follows them, quicker and quicker, and the three snares that go with them.
//   Envy: arrows that go by two. The pair next door always shines more; the ones you leave for them turn green, and so do you.
//   Doubt: a wall right across the arrows. It only ever opens for those who do not hesitate.
//   Craving: a flower that spins you round. The first turn is a gift. The second one costs. Tear yourself away.
// Then the sprint, the Egg at the ramp, and the long glide of `l12-sky.ts`. Nobody waits at the end: the furthest one wins. The pictures are in `art/l12*.ts`.
import type { Act } from '../acts';
import type { G } from '../generate';
import { DS, type Ent, type Level } from '../level';
import type { Race, Racer } from '../race';
import { mulberry } from '../../shared/rng';
import { GARDEN, looksAt, type Look } from '../world';
import { cross, door, hedge, mine, needle, one, picket, row, shut, weave, type Chapter, type Tale } from './kit';
import { fly, makeSky, METRE, pilot, takeOff, through, type Glide, type Sky, type Tell } from './l12-sky';

const { min, max, abs, sin, cos, exp, floor, PI } = Math, clamp = (v: number, a = 0, b = 1) => min(b, max(a, v));

// ------------------------------------------------------------------ what lies on the track
/** One line of pink arrows, `xs` every `DS` units. `twin`: the line it goes with, if any: only one of the two can be yours. */
export interface Trail { id: number; k: 'trail'; y0: number; y1: number; r: number; xs: Float32Array; twin: Trail | null }
/** A wall across the path. `doors`: where arrows go through, open to those who believe in them. `gaps`: ways round it, for everybody else. */
export interface Wall { e: Ent; doors: { x: number; t: Trail | null }[]; gaps: [number, number][]; giant: boolean }
/** Everything this level lays that no other one knows about. */
export interface Love { trails: Trail[]; walls: Map<number, Wall>; /** The hall where the whole crowd falls in behind. */ swarm: [number, number]; near: Map<number, Trail[]> }
const laid = new WeakMap<Level, Love>();
export const loveOf = (l: Level): Love => laid.get(l) ?? { trails: [], walls: new Map(), swarm: [0, 0], near: new Map() };
/** What `Ent.a` stands for. */
export const WALL = 0, ROUND = 1;
/** Units between two arrows; half the way an arrow leaves through a wall; half its reach. */
export const STEP = 84; const DOOR = 64, REACH = 50;
export const trailX = (t: Trail, y: number) => { const f = clamp((y - t.y0) / DS, 0, t.xs.length - 1.001), i = floor(f); return t.xs[i] + (t.xs[i + 1] - t.xs[i]) * (f - i); };

type Line = (q: number) => number;
function trail(t: Tale, g: G, y0: number, y1: number, u: Line, r = REACH): Trail {
  const l = laid.get(t.l)!, n = Math.ceil((y1 - y0) / DS) + 1, xs = new Float32Array(n), a = g.y + y0; for (let i = 0; i < n; i++) xs[i] = g.X(u((i * DS) / (y1 - y0)), a + i * DS);
  const o: Trail = { id: l.trails.length, k: 'trail', y0: a, y1: a + (n - 1) * DS, r, xs, twin: null }; l.trails.push(o); return o;
}
const pair = (a: Trail, b: Trail) => { a.twin = b; b.twin = a; return [a, b] as const; };
/** Two lines that cross over and over. */
const braid = (t: Tale, g: G, y0: number, y1: number, a: number, n: number, c: Line = () => 0) => pair(trail(t, g, y0, y1, (q) => c(q) + a * cos(q * n * PI)), trail(t, g, y0, y1, (q) => c(q) - a * cos(q * n * PI)));
/** A wall at `dy`, its doors on the given arrows, and a way round on the sides asked for, `wide` units across. */
function wall(t: Tale, g: G, dy: number, on: (Trail | number)[], sides: number[], wide = 92, giant = false) {
  const y = g.y + dy, c = g.f.c(y), h = g.f.h(y), e = mine(g, WALL, 0, dy, 40), w: Wall = { e, giant, doors: on.map((d) => (typeof d === 'number' ? { x: c + d * h, t: null } : { x: trailX(d, y), t: d.twin ? d : null })), gaps: sides.map((s) => (s < 0 ? [c - h - 30, c - h + wide] : [c + h - wide, c + h + 30])) }; laid.get(t.l)!.walls.set(e.id, w); return w;
}
/** A flower to be spun by: radius `r`, `dir` 1 when it leaves on the right-hand side. */
const round = (g: G, u: number, dy: number, dir = 1, r = 122) => mine(g, ROUND, u, dy, r, dir);
/** Urchins on or beside a line, `off` units from its middle. */
const thorns = (t: Tale, g: G, l: Trail, ...at: [number, number][]) => { for (const [dy, off] of at) { const y = g.y + dy, c = g.f.c(y), h = g.f.h(y); one(g, 'spike', (trailX(l, y) + off - c) / h, dy, 18); } };

// ------------------------------------------------------------------ what a racer feels
/** `elan`: what the arrows give. Like rush, it has no ceiling: it only gets harder to come by. `run`: arrows in a row. `sour`: seconds spent on somebody else's. `best`: its fastest moment lately: whoever drops well below it is hesitating. */
export interface Heart { elan: number; on: Trail | null; off: number; run: number; mark: number; sure: Map<number, Trail>; held: number; sour: number; bit: number; best: number; hits: number; spin: Spin | null; free: Set<number>; went: Set<number> }
/** Being spun round. `a`: angle around the flower, `done`: turns so far, `leave`: made up its mind. */
export interface Spin { e: Ent; a: number; done: number; v: number; leave: boolean; wait: number }
const heart = (): Heart => ({ elan: 0, on: null, off: 9, run: 0, mark: 0, sure: new Map(), held: 0, sour: 0, bit: -9, best: 0, hits: 0, spin: null, free: new Set(), went: new Set() });
const key = (t: Trail) => min(t.id, t.twin?.id ?? t.id);
/** Is this line somebody else's, for this racer? */
export const green = (h: Heart, t: Trail) => !!t.twin && h.sure.get(key(t)) === t.twin;
export const push = (elan: number) => 1 + 0.25 * max(0, elan) ** 0.72;
/** From 0 to 1: how much a wall believes in somebody. */
export const trust = (h: Heart, r: Racer) => (r.brake > 0 || r.stun > 0 || r.v < 330 ? 0 : clamp((r.v / max(1, h.best) - 0.78) / 0.1));

// ------------------------------------------------------------------ the sprint and the sky
/** Length of the last dash, up to the ramp, and how many arrows wait on it: everyone who takes off uses one up. */
export const DASH = 12500, RAMP = 10;
export interface Finale extends Act {
  love: Love; hearts: Map<Racer, Heart>; /** Share of the crowd that has joined in, from 0 to 1. */ mass: number;
  /** Strokes per second of the thumb during the dash, smoothed, and how far into it the player is, from 0 to 1. */ rate: number; dash: number; from: number; edge: number;
  sky: Sky; flights: Map<Racer, Glide>; /** When the thumb counts for the first time up there. */ ready: number;
}
/** Where everybody has landed or will land, in metres, best first. Only known once the player is down. */
export const board = new WeakMap<Race, { r: Racer; d: number }[]>();

function act(race: Race): Finale {
  const L = race.level, me = race.me, love = loveOf(L), from = L.len - DASH, sky = makeSky(), rng = mulberry(race.level.seed + 5); let beat = 0, eye = 0, sure = true, fresh = false, eased = false, last = -9;
  const of = (r: Racer) => { let h = a.hearts.get(r); if (!h) a.hearts.set(r, (h = heart())); return h; };
  /** What the thumb is worth during the dash. It never stops growing. */
  const gallop = (rate: number) => 0.5 + 0.15 * max(0, rate) ** 0.8;
  const inSwarm = (r: Racer) => r.y > love.swarm[0] && r.y < love.swarm[1];
  /** The line underfoot: one's own first. */
  const under = (r: Racer, h: Heart): Trail | null => { let top: Trail | null = null, far = 1e9; for (const t of love.near.get(floor(r.y / 1000)) ?? []) { if (r.y < t.y0 || r.y > t.y1) continue; const d = abs(r.x - trailX(t, r.y)) + (green(h, t) ? 200 : 0); if (d < far && d % 200 < t.r && d - (green(h, t) ? 200 : 0) < t.r) { far = d; top = t; } } return top; };
  const skill = (r: Racer) => clamp((r.ai.wrist - 7.7) / 5, 0.05, 1);
  // Docking stops a racer. Keep its sprint speed, but award the best ramp to the first through the shell.
  const approach = new Map<Racer, number>();
  const launch = (r: Racer) => {
    const n = max(1, RAMP - a.flights.size), g = takeOff(approach.get(r)!, n, r === me ? 0.5 : skill(r), r.ai.wob % 7); a.flights.set(r, g);
    r.open = r.trial = r.brake = r.dash = r.twirl = r.stun = r.inv = r.spin = r.boost = r.whirl = 0; r.strike = null; r.drive = 1; r.z = 200; race.ev('mine:off', r, n); if (r === me) { fresh = false; last = -9; }
  };
  /** The player is down: nobody is waited for any more. Whoever is still up there, or still running, lands where it was going to. */
  const settle = () => {
    const all = race.racers.map((r) => { let g = a.flights.get(r), n = max(1, RAMP - a.flights.size); if (!g) { g = takeOff(approach.get(r) ?? 1500, n, skill(r)); a.flights.set(r, g); } if (r !== me) through(g, sky, rng); return { r, d: g.x }; }).sort((p, q) => q.d - p.d); board.set(race, all);
    const at = all.findIndex((q) => q.r === me); all.forEach((q, i) => { q.r.dig = 0; q.r.y = L.len + q.d * METRE; if (i < at) q.r.fin = race.t - 0.004 * (at - i); }); me.fin = race.t; me.z = 0; me.rank = at + 1;
    race.flown = all[at].d; race.short = at > 2 ? all[2].d - all[at].d : 0; race.freeze = 0.1; race.ev('finish', me);
  };
  const tell: Tell = (k, n, x, y) => race.ev('mine:sky', me, n, k, x, y);
  const a: Finale = {
    love, hearts: new Map(), mass: 0, rate: 0, dash: 0, from, edge: L.len, sky, flights: new Map(), ready: 0,
    step(dt) {
      const on = me.y > from && me.dig === 0 && me.fin === null && race.t > 0; if (on && !a.brawl) { a.brawl = true; race.ev('mine:dash', me); } if (!on) a.brawl = false;
      if (on && !a.flights.has(me)) { const now = 1 / max(me.beat, race.t - me.lastStroke); a.rate += (now - a.rate) * (1 - exp(-dt / 0.35)); a.dash = clamp((me.y - from) / DASH); race.peak = max(race.peak, a.rate); }
      if (inSwarm(me)) { const h = of(me); a.mass = min(1, a.mass + dt * (h.on ? 0.155 : 0.05)); }
    },
    control(r, dt, inp) {
      const g = a.flights.get(r), h = of(r); if (g) {
        if (inp.strokes.length) { last = race.t; g.flap = 0.25; r.lastStroke = race.t; } if (!inp.held || g.t - a.ready > 1.1) fresh = true;
        if (g.free && !a.ready) a.ready = g.t; if (g.soft && !eased) { eased = true; fresh = false; a.ready = g.t; } g.dive = g.free && fresh && !!inp.held && race.t - last > 0.28; r.drive = 0.6; return true;
      }
      if (h.spin) { if (inp.moves.length || (inp.auto && inp.tap)) h.spin.leave = true; r.drive = 1; if (inp.strokes.length) r.lastStroke = race.t; return true; }
      if (a.brawl) { inp.moves = []; inp.still = 0; inp.dx = 0; } return false;
    },
    carry(r, dt) {
      const g = a.flights.get(r); if (g) {
        if (g.down) { r.v = 0; return true; } if (r !== me) pilot(g, sky, dt, rng); fly(g, sky, dt, r === me ? tell : undefined);
        r.y = L.len + g.x * METRE; r.x = r.tx = r.px = L.cx(L.len); r.v = g.s * METRE; r.lean = 0; r.z = 200; if (g.down) { r.z = 0; if (r === me) settle(); } return true;
      }
      const h = of(r), s = h.spin; if (!s) return false;
      // Round and round. The way out is where the flower points up the track.
      const w = max(4.6, (s.v / s.e.r) * 0.62) * s.e.b, was = s.done; s.a += w * dt; s.done += (abs(w) * dt) / (2 * PI); s.wait += dt; const turn = (s.done - 0.25 + 9) % 1, out = (was - 0.25 + 9) % 1 > 0.85 && turn < 0.15; if (floor(s.done - 0.25) > floor(was - 0.25) && r === me) race.ev('mine:turn', r, floor(s.done + 0.75));
      if (r !== me && s.done > 0.1) s.leave = r.ai.skill > 0.5 + 0.4 * sin(s.e.id * 3 + r.ai.wob) || s.done > 1.2;
      const c = L.cx(s.e.y) - L.cx(s.e.y); r.x = s.e.x + c + cos(s.a) * s.e.r; r.y = s.e.y + sin(s.a) * s.e.r; r.tx = r.x; r.px = r.x; r.lean = clamp(-cos(s.a) * 0.9, -1, 1); r.inv = max(r.inv, 0.3); r.v = s.v;
      if (out && (s.leave || s.done > 3.1)) {
        const n = floor(s.done), sweet = [0.85, 0.7, 0.2, -0.6][min(3, n)]; h.elan = max(0, h.elan * (n > 2 ? 0.4 : 1) + sweet); r.v = s.v * [1.12, 1.05, 0.9, 0.6][min(3, n)]; h.best = r.v; if (n < 2) r.boost = max(r.boost, 1); if (n > 1) r.rush *= 0.8; h.spin = null; h.free.add(s.e.id); race.ev('mine:tear', r, n);
      } return true;
    },
    ground(r, dt) {
      const h = of(r), y = r.y, on = under(r, h), hall = inSwarm(r), mineToo = on && !green(h, on); if (r.hits !== h.hits) { h.hits = r.hits; h.elan *= 0.42; h.run = 0; h.best = r.v; }
      h.best = max(r.v, h.best * exp(-0.22 * dt)); h.on = on;
      if (on && mineToo) {
        if (on.twin && !h.sure.has(key(on)) && (h.held += dt) > 0.22) { h.sure.set(key(on), on); h.held = 0; race.ev('mine:mine', r); }
        h.elan += (0.62 * dt) / (1 + 0.5 * h.elan); h.sour = max(0, h.sour - 2 * dt); h.off = 0; race.gain(r, 0.07 * dt);
        // They carry sideways as well: following a curve is free, and the middle is never far.
        const x = trailX(on, y), to = (trailX(on, y + 30) - trailX(on, y - 30)) / 60, dx = (to - L.flow(r.x, y)) * r.v * dt * 0.9; r.x += dx; r.tx += dx + (x - r.tx) * (1 - exp(-1.5 * dt));
        const k = floor((y - on.y0) / STEP); if (k !== h.mark) { h.mark = k; h.run++; if (r === me) race.ev('mine:dart', r, h.run, '', x, y); }
      } else {
        h.off += dt; if (h.off > 0.9) h.run = 0; if (h.off > 0.35 && !hall && y < from) h.elan = max(0, h.elan - (0.16 + 0.2 * h.elan) * dt);
        if (on) { h.sour += dt; if (h.sour > 0.3 && race.t - h.bit > 1.2) { h.bit = race.t; h.elan *= 0.45; r.rush *= 0.75; race.ev('mine:bite', r); } }
      }
      if (hall) h.elan = max(h.elan, min(2.6, h.elan + dt), 0.4 + 2 * a.mass * (r === me ? 1 : 0.85));
      let f = push(h.elan * (r.bot ? 0.86 : 1)) * (on && !mineToo && h.sour > 0.3 ? 0.66 : 1) * (hall ? 1 + 0.45 * a.mass : 1); if (y < from) return f;
      // Straight on: the banks keep out of the way, and only the pace counts.
      r.tx += (L.cx(y) + (r === me ? 0 : clamp(r.tx - L.cx(y), -150, 150)) - r.tx) * 0.08; f = push(max(h.elan, 1.1 + 1.4 * clamp((y - from) / DASH)) * (r.bot ? 0.9 : 1));
      return f * gallop(r === me ? 1 / max(r.beat, race.t - r.lastStroke) : r.ai.wrist * (1 + 0.12 * sin(race.t * 1.7 + r.ai.nerve * 9)));
    },
    touch(r, e) {
      const h = of(r), dy = r.y - e.y, dx = r.x - e.x; if (e.a === ROUND) {
        if (h.spin || h.free.has(e.id) || dy > 0 || Math.hypot(dx, dy) > e.r + 6 || r.hop) return; const at = Math.atan2(dy, dx); h.spin = { e, a: at, done: (((e.b > 0 ? at + PI / 2 : -PI / 2 - at) / (2 * PI)) % 1), v: max(r.v, 520), leave: false, wait: 0 }; h.free.add(e.id); r.strike = null; r.dash = r.brake = r.stun = 0; race.ev('mine:round', r, 0, '', e.x, e.y); return;
      }
      if (abs(dy) > 15 || h.went.has(e.id)) return; h.went.add(e.id); const w = love.walls.get(e.id)!, half = w.giant ? DOOR + 190 * a.mass : DOOR; if (w.gaps.some(([p, q]) => r.x > p && r.x < q)) { if (r === me) race.ev('mine:round-it', r); return; }
      const d = w.doors.find((q) => abs(r.x - q.x) < half); if (d && !(d.t && green(h, d.t)) && (w.giant || trust(h, r) > 0.15 || r.mega > 0)) { h.elan += 0.4; r.boost = max(r.boost, 0.8); race.gain(r, 0.08); if (r === me || !e.tt) race.ev(w.giant ? 'mine:giant' : 'mine:trust', r, 0, '', d.x, e.y); if (r === me) { e.tt = race.t; e.b = d.x; } return; }
      if (race.hit(r, r.x, 'doubt')) { r.tx = r.x; race.ev('mine:doubt', r, 0, d ? 'late' : '', r.x, e.y); } else if (r.spin > 0 && r === me) race.ev('mine:doubt', r, 1);
    },
    scout(q, look, n, line, cost) {
      const r = q as Racer, h = a.hearts.get(r); if (!h) return; const y = r.y + look * 0.5; let near: Trail | null = null, far = 1e9;
      for (const t of love.near.get(floor(y / 1000)) ?? []) { if (y < t.y0 || y > t.y1) continue; const x = trailX(t, y); if (green(h, t)) { for (let i = 0; i < n; i++) if (abs(line(i, y) - x) < 62) cost[i] += 1.5; continue; } const d = abs(x - r.x) - (h.sure.get(key(t)) === t ? 400 : 0); if (d < far) { far = d; near = t; } }
      if (near) { const x = trailX(near, y); for (let i = 0; i < n; i++) { const d = abs(line(i, y) - x); cost[i] += d < 40 ? -1.1 : min(0.9, d / 260); } }
      L.near(r.y + 6, r.y + look * 1.25, (e) => {
        if (e.k !== 'own' || h.went.has(e.id)) return; if (e.a === ROUND) { if (!h.free.has(e.id)) for (let i = 0; i < n; i++) if (abs(line(i, e.y - e.r) - e.x) < e.r * 0.8) cost[i] -= r.bot && r.ai.skill < 0.5 ? 0 : 0.5; return; }
        const w = love.walls.get(e.id)!; for (let i = 0; i < n; i++) { const x = line(i, e.y); let d = 1e9; for (const g of w.gaps) d = min(d, x < g[0] + 24 ? g[0] + 24 - x : x > g[1] - 24 ? x - g[1] + 24 : 0); for (const o of w.doors) if (!(o.t && green(h, o.t))) d = min(d, max(0, abs(x - o.x) - DOOR + 26) - (o.t && h.sure.get(key(o.t)) === o.t ? 1 : 0)); if (d > 0) cost[i] += 2.2 + d * 0.01; }
      });
    },
    shuts(y, _, v) {
      const out: [number, number][] = []; L.near(y - 16, y + 16, (e) => {
        const w = e.k === 'own' && e.a === WALL && love.walls.get(e.id); if (!w) return; const open = [...w.gaps, ...(v > 330 ? w.doors.map((d) => [d.x - DOOR, d.x + DOOR] as [number, number]) : [])].sort((p, q) => p[0] - q[0]); let x = e.lo - 30; for (const [p, q] of open) { if (p > x) out.push([x, p]); x = max(x, q); } if (x < e.hi + 30) out.push([x, e.hi + 30]);
      }); return out;
    },
    arrive(r) {
      if (a.flights.has(r)) return true;
      approach.set(r, r.v);
      if (r === me) a.brawl = false;
      return false;
    },
    afterEgg(r) {
      if (r === me) a.brawl = true;
      launch(r);
    },
    waits: () => me.y > from,
    hand(inp, sk, dt, dice) {
      const h = of(me), g = a.flights.get(me); if (g) { g.q = clamp((sk.sprint - 4) / 5.2); pilot(g, sky, dt, dice); inp.held = g.dive; fresh = true; return true; }
      if (h.spin) { if (eye <= 0 && h.spin.done < 0.4) sure = dice() > sk.blunder * 2.2; eye = 1; if (h.spin.wait > sk.react * (sure ? 0.9 : 7) && dice() < 0.3) inp.moves.push('dash'); return true; } eye = 0;
      if (!a.brawl) return false; if ((beat -= dt) <= 0) { inp.strokes.push({ amp: 60, dt: 0 }); beat = (1 / sk.sprint) * (1 + (dice() - 0.5) * 2 * sk.jitter); } return true;
    },
  };
  return a;
}

// ------------------------------------------------------------------ the track
const shade = (t: Tale, k: number) => { const l: Look = { ...looksAt(GARDEN)[k], id: `s12.${k}` }; t.zone('mood', t.y, t.y + 60, { look: l }); };
const LAID: Line = () => 0;

function lay(t: Tale) {
  const love: Love = { trails: [], walls: new Map(), swarm: [0, 0], near: new Map() }; laid.set(t.l, love);
  const flow = (g: G, r = 60, a = 0, n = 1) => g.band('flow', 30, g.room - 30, r, weave(a, n)), rail = (g: G, a: number, n: number) => g.band('rail', 30, g.room - 30, 24, weave(a, n));
  const T = (g: G, y0: number, y1: number, u: Line = LAID, r?: number) => trail(t, g, y0, y1, u, r);

  // ============================================ I. Love at first sight: nothing but arrows, and how good they feel.
  t.bare(200, 235);
  t.part(235, 1700, (g) => { T(g, 60, 1700, weave(0.38, 1)); });
  t.curve(420, 215, 2400, (g) => { const l = T(g, 0, 2400, (q) => 0.45 * sin(q * PI * 2)); thorns(t, g, l, [900, 78], [1700, -78]); });
  // A field without an end, and one long wave from bank to bank.
  t.part(540, 5400, (g) => { const l = T(g, 0, 5400, weave(0.74, 2)); thorns(t, g, l, [1350, -120], [2030, 0], [2700, 120], [3380, 0], [4050, -120], [4720, 0]); });
  // A gut where two hardly fit side by side.
  t.part(96, 1800, (g) => { T(g, 0, 1800, weave(0.2, 2)); thorns(t, g, love.trails[love.trails.length - 1], [700, 62], [1300, -62]); });
  // Off the ground for a moment: the arrows go up, and come down again.
  t.part(330, 3300, (g) => { T(g, 0, 380, (q) => 0.3 * q); t.tramps(g, 420, [0.3], 700, 120, 60); for (const u of [-0.7, -0.35, 0, 0.35, 0.7]) one(g, 'spike', u, 780, 18); t.bulls(g, 1120, [0.3]); T(g, 1120, 1960, (q) => 0.3 - 0.7 * q); t.tramps(g, 2000, [-0.4], 700, 120, 60); one(g, 'worm', 0, 2350, 27, 220, 1.3); t.bulls(g, 2700, [-0.4]); T(g, 2700, 3300, (q) => -0.4 + 0.4 * q); });
  // The first wall, right across the arrows. There is plenty of room on either side: that is what doubt looks like.
  t.part(300, 3000, (g) => { const l = T(g, 0, 3000, weave(0.15, 1)); wall(t, g, 1900, [l], [-1, 1], 120); });
  t.part(260, 2100, (g) => { const l = T(g, 0, 2100, weave(0.42, 1.25)); thorns(t, g, l, [450, 0]); wall(t, g, 1350, [l], [-1, 1], 100); });

  // ============================================ II. Green eyes.
  shade(t, 1);
  t.part(340, 3400, (g) => { const [a, b] = pair(T(g, 200, 3400, (q) => -0.5 + 0.18 * sin(q * PI * 4)), T(g, 200, 3400, (q) => 0.5 + 0.18 * sin(q * PI * 4))); thorns(t, g, a, [1200, 0], [1850, 66], [2500, 0]); thorns(t, g, b, [1200, 0], [1850, -66], [2500, 0]); });
  t.curve(380, 150, 1800, (g) => { flow(g, 52); hedge(g, 1, 700, 0.42); hedge(g, -1, 1350, 0.42); });
  // They cross. Yours stays yours, whichever side it is on.
  t.part(400, 3600, (g) => { const [a, b] = braid(t, g, 0, 3600, 0.6, 3); for (const y of [1200, 2400]) one(g, 'spike', 0, y, 20); thorns(t, g, a, [1500, 70], [2700, -70]); thorns(t, g, b, [1500, -70], [2700, 70]); });
  // Six ways through the hedge. The arrows take the pretty one.
  t.web(470, [
    { len: 1500, veins: [{ w: 0.8, f: (g) => rail(g, 0.3, 1.5) }, { f: (g, l) => { needle(g, 0.1, l * 0.3, 112, 16); needle(g, -0.15, l * 0.75, 112, 16); } }, { w: 1.2, f: (g, l) => { T(g, 0, l, weave(0.45, 1.5)); cross(g, 'spike', l * 0.5, 0.55, 1.5); } }, { f: (g, l) => g.band('against', l * 0.2, l, 90, LAID) }, { w: 0.9, f: (g) => flow(g, 60) }] },
    { len: 1400, veins: [{ f: (g, l) => { one(g, 'spike', 0.4, l * 0.25, 16); one(g, 'spike', -0.4, l * 0.7, 16); } }, { w: 1.3, f: (g, l) => { T(g, 0, l, weave(-0.4, 1)); one(g, 'rotor', 0, l * 0.55, 54, 0, 1.4); } }, { w: 0.8, f: (g) => rail(g, -0.3, 1) }, { f: (g, l) => { cross(g, 'bact', l * 0.3, 0.4, 1.2); cross(g, 'bact', l * 0.8, 0.4, 1.2, 2); } }] },
  ], { gap: 420, bend: -300 });
  t.part(230, 1700, (g) => { T(g, 0, 700, LAID); picket(g, 1050); T(g, 1150, 1700, LAID); });
  // Envy and doubt together: two lines, two doors in the wall, and only one of them knows you.
  t.part(360, 4400, (g) => { const [a, b] = braid(t, g, 0, 4400, 0.52, 3); wall(t, g, 1300, [a, b], [-1, 1], 78); thorns(t, g, a, [2200, 0]); thorns(t, g, b, [2200, 0]); wall(t, g, 3300, [a, b], [-1, 1], 78); });

  // ============================================ III. The flower.
  shade(t, 2);
  t.part(420, 2700, (g) => { T(g, 0, 1130, (q) => -0.2 * sin(q * PI)); round(g, 0, 1300, 1, 128); T(g, 1310, 2700, (q) => 0.31 - 0.31 * q); });
  t.curve(-380, 120, 1900, (g) => { const l = T(g, 0, 1900, weave(0.32, 2)); thorns(t, g, l, [650, 74], [1250, -74]); });
  // From one to the next, like a thing that cannot be put down.
  t.part(480, 3800, (g) => { T(g, 0, 700, (q) => -0.45 * q); round(g, -0.42, 880, 1); T(g, 890, 1900, (q) => -0.16 + 0.55 * q); round(g, 0.42, 2080, -1); T(g, 2090, 3800, (q) => 0.16 - 0.16 * q); row(g, 'spike', [0.5, -0.6], 900, 1200, 20); one(g, 'worm', 0, 3200, 27, 300, 1.2); });
  t.cut(500, 1000, [
    { k: 'turbo', h: 125, f: (g, len) => { rail(g, 0.42, 2); for (let i = 0; i < 4; i++) one(g, 'spike', i % 2 ? 0.45 : -0.45, 40 + (len - 80) * (0.125 + i * 0.25), 16); } },
    { k: 'calm', h: 250, f: (g, len) => { T(g, 0, len * 0.42, LAID); round(g, 0, len * 0.42 + 150, -1, 112); T(g, len * 0.42 + 160, len, (q) => -0.44 + 0.44 * q); } },
    { k: 'wrong', h: 150, f: (g, len) => { flow(g, 60); for (let i = 0; 300 + i * 620 < len; i++) hedge(g, i % 2 ? 1 : -1, 300 + i * 620, 0.45); } },
  ], 240);
  // Craving, then doubt: straight out of the flower, straight into the wall.
  t.part(400, 4300, (g) => { T(g, 0, 700, (q) => 0.3 * q); round(g, 0.3, 880, 1); const l = T(g, 890, 2500, (q) => 0.62 - 0.72 * q); wall(t, g, 1900, [l], [-1], 90); round(g, 0.05, 2690, -1); const m = T(g, 2700, 4300, (q) => -0.26 + 0.3 * q); wall(t, g, 3650, [m], [1], 90); });

  // ============================================ IV. For once, everybody together.
  shade(t, 3); t.tune(2); { const y = t.y; t.part(620, 9300, (g) => { T(g, 0, 9300, (q) => 0.62 * sin(q * PI * 5) * (1 - q ** 3), 74); wall(t, g, 8500, [0], [-1, 1], 130, true); }); love.swarm = [y + 400, t.y]; }

  // ============================================ V. The maze. Whoever has been here before knows better than the arrows.
  shade(t, 4);
  t.curve(-300, 88, 1600, (g) => { flow(g, 44); });
  t.web(560, [
    { len: 1300, veins: [{ f: (g, l) => { T(g, 0, l, weave(0.4, 1)); one(g, 'bumper', 0.1, l * 0.55, 24); } }, { f: (g) => rail(g, 0.35, 1.5) }, { f: (g, l) => g.band('against', l * 0.3, l, 90, LAID) }, { f: (g, l) => { T(g, 0, l * 0.6, weave(-0.3, 0.5)); needle(g, 0, l * 0.8, 104, 15); } }, { f: (g, l) => { one(g, 'spike', 0.4, l * 0.2, 16); one(g, 'spike', -0.4, l * 0.7, 16); } }, { f: (g) => flow(g, 60) }] },
    { len: 1500, veins: [{ w: 0.8, f: (g, l) => { flow(g, 50); one(g, 'spike', 0.5, l * 0.5, 15); } }, { w: 1.4, f: (g, l) => { const p = T(g, 0, l, weave(0.35, 1)); wall(t, g, l * 0.62, [p], [-1], 76); } }, { w: 0.8, f: (g) => rail(g, 0.3, 1) }, { w: 1.4, f: (g, l) => { T(g, 0, l, weave(-0.42, 1.5)); cross(g, 'spike', l * 0.3, 0.6, 1.6); cross(g, 'spike', l * 0.75, 0.6, 1.6, 2.4); } }] },
    { len: 1300, veins: [{ f: (g, l) => { needle(g, 0.2, l * 0.25, 108, 15); needle(g, -0.2, l * 0.75, 108, 15); } }, { f: (g, l) => T(g, 0, l, weave(0.4, 1)) }, { f: (g) => rail(g, -0.35, 1.5) }, { f: (g, l) => { cross(g, 'bact', l * 0.25, 0.42, 1.3); cross(g, 'bact', l * 0.75, 0.42, 1.3, 2); } }, { f: (g, l) => { g.band('against', 0, l * 0.5, 90, LAID); g.band('flow', l * 0.55, l, 60, LAID); } }] },
  ], { gap: 440, bend: 300 }); shut(t, 1, 5);

  // ============================================ VI. Envy, doubt and craving, all at once: the hardest stretch there is.
  t.part(380, 5000, (g) => {
    const [a, b] = braid(t, g, 0, 1900, 0.5, 2); wall(t, g, 1250, [a, b], [-1], 74); thorns(t, g, a, [650, 0]); thorns(t, g, b, [650, 0]);
    round(g, 0, 2120, 1, 118); const [c, d] = pair(T(g, 2130, 5000, (q) => 0.31 + 0.25 * sin(q * PI * 3)), T(g, 2130, 5000, (q) => -0.31 + 0.25 * sin(q * PI * 3))); wall(t, g, 3100, [c, d], [1], 74); thorns(t, g, c, [2650, 62], [3750, 0], [4350, -62]); thorns(t, g, d, [2650, -62], [3750, 0], [4350, 62]);
  });
  t.part(110, 1900, (g) => { const l = T(g, 0, 1900, weave(0.35, 2.5)); thorns(t, g, l, [500, 70], [880, -70], [1260, 70], [1640, -70]); });
  t.part(470, 5200, (g) => {
    T(g, 0, 560, (q) => 0.35 * q); round(g, 0.35, 740, -1, 116); const [a, b] = braid(t, g, 760, 3300, 0.42, 3); wall(t, g, 1600, [a, b], [-1, 1], 74); thorns(t, g, a, [2050, 0], [2500, 66]); thorns(t, g, b, [2050, 0], [2500, -66]);
    round(g, 0, 3500, 1, 118); const l = T(g, 3510, 5200, (q) => 0.25 - 0.55 * sin(q * PI)); thorns(t, g, l, [3950, 0]); wall(t, g, 4400, [l], [1], 74); for (const u of [-0.6, 0.6]) one(g, 'rotor', u, 4850, 70, 0, u * 2);
  });
  t.part(215, 1500, (g) => { T(g, 0, 600, weave(0.3, 0.5)); picket(g, 1000); });
  // One wall after the other, and no time to think twice.
  t.part(290, 4160, (g) => { const [a, b] = braid(t, g, 0, 4160, 0.48, 4); for (const [i, y] of [780, 1820, 2860].entries()) wall(t, g, y, [a, b], [i % 2 ? 1 : -1], 72); for (const y of [1300, 2340, 3380]) { thorns(t, g, a, [y, 58]); thorns(t, g, b, [y, -58]); } });
  t.curve(-420, 105, 1700, (g) => { const l = T(g, 0, 1700, weave(-0.3, 2)); thorns(t, g, l, [600, 70], [1100, -70]); });

  // ============================================ VII. Nothing left to be afraid of.
  shade(t, 5); t.part(200, t.end - 780 - t.y, () => {}); t.done();
  for (const q of love.trails) for (let i = floor(q.y0 / 1000); i <= floor(q.y1 / 1000); i++) { const l = love.near.get(i); if (l) l.push(q); else love.near.set(i, [q]); }
}

export const arrows: Chapter = {
  name: ['Les Flèches de l’amour', 'The Arrows of Love'], line: ['Suis ton cœur, mais regarde où tu vas.', 'Follow your heart, but watch where you are going.'], news: ['arrows'],
  theme: 9, dress: GARDEN, tune: 5, len: 125800, diff: 0.95, egg: 'plain', shell: 1.55,
  host: { n: ['L’Ovule Cupidon', 'The Cupid Egg'] },
  how: ['Perce son cœur pour t’envoler !', 'Break through its heart to take flight!'],
  fight: { first: 2.4, gain: 0.44, layers: [
    { calm: [1.7, 2.1], combos: [['goL', 'upR', 'goR', 'upL', ['mash', 8]], [['beat', 3], 'goL', ['turn', 1.4], 'up', 'charge']] },
    { calm: [1.4, 1.8], pace: 0.94, combos: [[['turn', 1.5], 'goR', ['beat', 3], 'upL', 'charge'], [['mash', 9], 'goL', 'upR', 'goR', 'upL', 'up']] },
    { calm: [1.1, 1.5], pace: 0.86, combos: [[['beat', 3], 'goR', ['turn', 1.4], 'upL', ['mash', 9], 'charge'], [['turn', 1.5], 'goL', ['mash', 8], ['beat', 3], 'upR', 'charge']] },
  ], words: { beat: ['SUIS SON CŒUR !', 'FOLLOW ITS HEART!'], turn: ['TOURNE !', 'SPIN!'], charge: ['Tends l’arc…', 'Draw the bow…'] } },
  foes: { n: 9, hard: 0.95, gap: [-600, 900], wrist: [7.8, 10], tie: 0, pace: 0.16 },
  poster: 'arrows', toys: [], lay, act, where: (l, k) => { const q = k === 'arrows' && loveOf(l).trails[2]; return q ? [trailX(q, q.y0 + 1050), q.y0 + 1050] : null; },
};
