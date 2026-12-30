// Geometry of a track: a stream between two banks, split by islands into separate paths.
import { n2 } from '../shared/rng';
import { generate } from './generate';
import { compose } from './tracks';
import type { Look, World } from './world';

export type Kind =
  | 'nuc' | 'gene' | 'shield' | 'ring' | 'bumper' | 'whirl' | 'baby'
  | 'bubble' | 'pillar' | 'spike' | 'bact' | 'curtain' | 'gate' | 'rotor' | 'acid' | 'boulder' | 'worm' | 'picket'
  // Only on the circuits: see `stunts.ts`.
  | 'tramp' | 'hoop' | 'bull' | 'cannon' | 'juggle' | 'timer' | 'valve' | 'amp' | 'pane' | 'coin'
  // Belongs to one level of the story, told apart by `a`: see `acts.ts`.
  | 'own';

export interface Ent {
  id: number; k: Kind; x: number; y: number; r: number;
  ph: number; a: number; b: number;
  /** Banks of the path it sits in. */
  lo: number; hi: number;
  dead?: boolean; tt?: number; near?: boolean;
}

/** Something long that follows the stream: a current, a rail to ride, a pipe to be sucked into. */
export interface Band { id: number; k: 'flow' | 'against' | 'rail' | 'pipe'; y0: number; y1: number; r: number; xs: Float32Array; /** Share of a rail ridden so far. */ got: number; used?: boolean }

/** An island. `seal`: one of its two sides is shut by a thin skin until somebody breaks it. */
export interface Hole { id: number; y0: number; y1: number; lo: Float32Array; hi: Float32Array; seal: -1 | 0 | 1; open: boolean; islet: boolean }

export type LaneKind = 'letters' | 'turbo' | 'capsule' | 'shield' | 'pinball' | 'pipe' | 'calm' | 'sealed' | 'air' | 'guns' | 'wrong' | 'floor' | 'glass';
/** A fork: where it splits, and what each path has to offer. */
export interface Fork { id: number; y: number; end: number; /** Where the choice is made, and the signs go away. */ gate: number; lanes: { k: LaneKind; x: number; /** What its sign says, instead of the usual word. */ n?: [string, string] }[]; /** The signs say nothing until the player has been there: see `Level.way`. */ secret?: boolean }

/** A stretch of a circuit with a rule of its own: a flight, a tube full of travellers, the way round the gland, a dance floor, dancing walls, a mirror, a picture turned over, a chase, the belly of Josiane, the dark, a change of colours, and whatever belongs to one level of the story (`own`, told apart by `n`: see `acts.ts`). */
export type ZoneKind = 'fly' | 'tube' | 'gland' | 'dance' | 'eq' | 'mirror' | 'flip' | 'chase' | 'belly' | 'dark' | 'mood' | 'own';
export interface Zone {
  id: number; k: ZoneKind; y0: number; y1: number;
  /** Height of a flight, share of the width taken by dancing walls, smallest lead over Josiane. */ h: number;
  /** Speed of a flight, slowest pace of Josiane, turns of the traffic round the gland. */ v: number;
  /** Pattern or columns of a dance floor, travellers round the gland, seconds between two hiccups, step of the music. */ n: number;
  /** Middle of the gland, and radius of the way round it. */ x: number; r: number;
  lanes: Lane[]; look?: Look;
}
/** One lane of a tube. `v` below zero: straight at you. `ramps`: share of the giants, whose springy backs you can take off from. */
export interface Lane { xs: Float32Array; v: number; /** 0: nobody at all. */ gap: number; seed: number; ramps: number; /** Everybody turns round every so many seconds. */ flip?: number }
/** How far the travellers of a lane have come at time t, whether they go their usual way (1) or back (-1), and how far they are in their U-turn, from 0 to 1. */
export function laneRun(q: Lane, t: number): [number, number, number] {
  if (!q.flip) return [q.v * t, 1, 1]; const d = wrap(t, q.flip * 2), back = d >= q.flip, k = Math.min(1, (d % q.flip) / 0.32); return [q.v * (back ? 2 * q.flip - d : d), back ? -1 : 1, k * k * (3 - 2 * k)];
}
export const FOLK = ['chubby', 'lacto', 'mucus', 'giant', 'conga', 'pill'] as const;
/** Half width and half length of each traveller. */
export const SIZE: Record<(typeof FOLK)[number], [number, number]> = { chubby: [27, 42], lacto: [27, 48], mucus: [30, 56], giant: [33, 88], conga: [33, 96], pill: [31, 62] };
export interface Folk { id: number; k: (typeof FOLK)[number]; x: number; y: number; w: number; l: number; /** Forward speed, and heading in radians from straight ahead. */ v: number; a: number; /** Below 1 as it comes in or goes away: harmless. */ on: number; round: boolean }

/** Spacing of the samples that describe banks, islands and bands. */
export const DS = 20;
const BUCKET = 240, WIDE = 2400;

export const at = (a: Float32Array, y: number) => {
  const q = y / DS; if (q <= 0) return a[0]; const i = q | 0; if (i >= a.length - 1) return a[a.length - 1];
  return a[i] + (a[i + 1] - a[i]) * (q - i);
};
const slope = (a: Float32Array, y: number) => { const i = Math.max(0, Math.min(a.length - 2, (y / DS) | 0)); return (a[i + 1] - a[i]) / DS; };
export const bandX = (b: Band, y: number) => at(b.xs, y - b.y0);
/** Height of the slanted skin that shuts a sealed path. */
export const SKIN = 340;

export class Level {
  ents: Ent[] = []; bands: Band[] = []; holes: Hole[] = []; forks: Fork[] = []; zones: Zone[] = [];
  /** Clock of the race: some walls dance. */
  now = 0;
  /** Where a circuit looks its best, for its card. */
  peek = 0;
  start = 260; len: number; diff: number; seed: number;
  /** Bends of the stream, left bank, right bank. */
  mid: Float32Array; lo: Float32Array; hi: Float32Array;
  private buckets: Ent[][] = []; private holeAt: Hole[][] = []; private bandAt: Band[][] = [];
  private s = { a: 0, b: 0, da: 0, db: 0 }; private by: Partial<Record<ZoneKind, Zone[]>> = {};

  constructor(public world: World, public empty = false) {
    // A circuit is the same for ever: that is how you get to know it by heart. Its colours change along the way, hence the copy.
    if (world.circuit !== undefined || world.story) this.world = { ...world };
    this.len = world.len; this.diff = world.diff; this.seed = world.story ? 7300 + world.story.id : world.circuit === undefined ? world.seed : 4100 + world.circuit;
    const n = Math.ceil((this.len + 5000) / DS);
    this.mid = new Float32Array(n); this.lo = new Float32Array(n); this.hi = new Float32Array(n);
    if (empty) for (let i = 0; i < n; i++) { const m = Math.sin((i * DS) / 900) * 18, h = 168 + Math.sin((i * DS) / 610) * 8; this.mid[i] = m; this.lo[i] = m - h; this.hi[i] = m + h; }
    else if (world.story) world.story.lay(this); else if (world.circuit !== undefined) compose(this); else generate(this);
    for (const z of this.zones) (this.by[z.k] ??= []).push(z);
    for (const e of this.ents) (this.buckets[Math.floor(e.y / BUCKET)] ??= []).push(e);
    const spread = <T extends { y0: number; y1: number }>(l: T[], out: T[][]) => { for (const o of l) for (let b = Math.floor(o.y0 / WIDE); b <= Math.floor(o.y1 / WIDE); b++) (out[b] ??= []).push(o); };
    spread(this.holes, this.holeAt); spread(this.bands, this.bandAt);
  }

  cx(y: number) { return (at(this.lo, y) + at(this.hi, y)) / 2; }
  hw(y: number) { return (at(this.hi, y) - at(this.lo, y)) / 2; }
  bend(y: number) { return at(this.mid, y); }

  holesNear(y: number): readonly Hole[] { return this.holeAt[Math.floor(y / WIDE)] ?? NONE; }
  bandsNear(y: number): readonly Band[] { return this.bandAt[Math.floor(y / WIDE)] ?? NONE; }

  zone(k: ZoneKind, y: number): Zone | null { const l = this.by[k]; if (l) for (const z of l) if (y >= z.y0 && y < z.y1) return z; return null; }
  /** A bank as it is right now, dancing or not. */
  edge(side: number, y: number) { const x = at(side < 0 ? this.lo : this.hi, y), z = this.by.eq && this.zone('eq', y); return z ? x - side * eqOut(z, side, y, this.now) * 2 * this.hw(y) : x; }
  /** Every traveller between two heights, at a given time. */
  traffic(y0: number, y1: number, t: number, f: (c: Folk) => void) {
    for (const z of this.by.tube ?? []) if (z.y1 > y0 && z.y0 < y1) z.lanes.forEach((q, j) => {
      if (!q.gap) return; const [s, way, turn] = laneRun(q, t), v = q.v * way, turned = q.flip ? (1 - turn) * Math.PI : 0;
      const len = z.y1 - z.y0, n = Math.max(1, Math.floor(len / q.gap)), gap = len / n, a = Math.max(0, y0 - z.y0), b = Math.min(len, y1 - z.y0);
      for (let i = Math.floor((a - s) / gap) - 1; i <= Math.ceil((b - s) / gap); i++) {
        const k = ((i % n) + n) % n, o = i * gap + s + (n2(k, q.seed) - 0.5) * gap * 0.3, p = ((o % len) + len) % len; if (p < a || p > b) continue;
        const u = n2(k, q.seed + 7), kind = q.v > 700 ? 'pill' : u < q.ramps ? 'giant' : u < q.ramps + (1 - q.ramps) * 0.42 ? 'chubby' : u < q.ramps + (1 - q.ramps) * 0.68 ? 'lacto' : u < q.ramps + (1 - q.ramps) * 0.88 ? 'mucus' : 'conga', [w, l] = SIZE[kind];
        f({ id: z.id * 1e5 + j * 1e3 + k, k: kind, x: at(q.xs, p), y: z.y0 + p, w, l, v, a: Math.atan(slope(q.xs, p)) + (v < 0 ? Math.PI : 0) + turned, on: Math.min(1, p / 200, (len - p) / 200), round: false });
      }
    });
    for (const z of this.by.gland ?? []) if (z.y1 > y0 && z.y0 < y1) for (let i = 0; i < z.n; i++) {
      const a = (i / z.n) * Math.PI * 2 + z.v * t, y = (z.y0 + z.y1) / 2 + z.r * Math.sin(a); if (y < y0 || y > y1) continue; const k = FOLK[Math.floor(n2(i, z.id) * 3)], [w, l] = SIZE[k];
      f({ id: z.id * 1e5 + i, k, x: z.x + z.r * Math.cos(a), y, w, l, v: z.r * z.v * Math.cos(a), a: -a, on: 1, round: true });
    }
  }

  private banks(x: number, y: number) {
    const s = this.s; s.a = at(this.lo, y); s.b = at(this.hi, y); s.da = slope(this.lo, y); s.db = slope(this.hi, y);
    for (const h of this.holesNear(y)) {
      if (h.seal && !h.open && y > h.y0 - SKIN && y <= h.y0) { // sliding along the skin of a sealed path
        const f = (y - h.y0 + SKIN) / SKIN, nose = h.lo[0];
        if (h.seal < 0) { const e = s.a + (nose - s.a) * f; if (e > s.a) { s.da = (nose - s.a) / SKIN; s.a = e; } } else { const e = s.b + (nose - s.b) * f; if (e < s.b) { s.db = (nose - s.b) / SKIN; s.b = e; } }
        continue;
      }
      if (y <= h.y0 || y >= h.y1) continue;
      const p = at(h.lo, y - h.y0), q = at(h.hi, y - h.y0); if (q <= p) continue;
      const right = h.seal && !h.open ? h.seal < 0 : x > (p + q) / 2;
      if (right) { if (q > s.a) { s.a = q; s.da = slope(h.hi, y - h.y0); } } else if (p < s.b) { s.b = p; s.db = slope(h.lo, y - h.y0); }
    }
    const z = this.by.eq && this.zone('eq', y); if (z) { const w = s.b - s.a; s.a += eqOut(z, -1, y, this.now) * w; s.b -= eqOut(z, 1, y, this.now) * w; }
    return s;
  }
  /** Banks of the path that contains x, or of the nearest one. */
  /** Every path of every fork has a number, in order: which ones have been explored is kept in the save as bits. */
  way(f: Fork, lane: number) { let n = lane; for (const q of this.forks) { if (q === f) break; n += q.lanes.length; } return 1 << n; }
  get ways() { return this.forks.reduce((n, f) => n + f.lanes.length, 0); }
  span(x: number, y: number): [number, number] { const s = this.banks(x, y); return [s.a, s.b]; }
  /** How far the stream drifts sideways for each unit forward: it follows both banks. */
  flow(x: number, y: number): number {
    const s = this.banks(x, y), u = Math.max(0, Math.min(1, (x - s.a) / Math.max(1, s.b - s.a)));
    return Math.max(-1.1, Math.min(1.1, s.da + (s.db - s.da) * u));
  }

  near(y0: number, y1: number, f: (e: Ent) => void) {
    for (let b = Math.max(0, Math.floor(y0 / BUCKET)); b <= Math.floor(y1 / BUCKET); b++) {
      const l = this.buckets[b];
      if (l) for (const e of l) if (!e.dead && e.y >= y0 && e.y <= y1) f(e);
    }
  }
  add(k: Kind, x: number, y: number, r: number, a = 0, b = 0, ph = 0, lo = -1e4, hi = 1e4): Ent {
    const e: Ent = { id: this.ents.length, k, x, y, r, a, b, ph, lo, hi };
    this.ents.push(e);
    return e;
  }
  addLive(k: Kind, x: number, y: number, r: number, a = 0, b = 0, ph = 0) {
    const e = this.add(k, x, y, r, a, b, ph);
    (this.buckets[Math.floor(y / BUCKET)] ??= []).push(e);
    return e;
  }
}
const NONE: readonly never[] = [];

export function entX(e: Ent, t: number): number {
  return (e.k === 'spike' || e.k === 'bact') && e.a ? e.x + e.a * Math.sin(t * e.b + e.ph) : e.x;
}
export function entY(e: Ent, t: number): number {
  if (e.k === 'bact') return e.y + 9 * Math.sin(t * 2.3 + e.ph);
  return e.y;
}
/** Centre of a gate's opening. The jaws slide from side to side but never shut: the opening is always 2r wide. */
export const gateX = (e: Ent, t: number) => e.x + e.a * Math.sin(t * e.b + e.ph);
/** Rings of a giant worm crossing a lake, there and back. `a` is how far its middle travels. */
export const WORM = 9;
export function wormAt(e: Ent, t: number, i: number): [number, number] {
  const q = t * e.b + e.ph - i * 0.085; return [e.x + e.a * Math.sin(q), e.y + 46 * Math.sin(q * 3.1 + i * 0.35)];
}
/** The next picket line across the path that contains x, up to `d` further on. There is no gap in it: only a dodge gets through for free. */
export function picketAhead(l: Level, x: number, y: number, d: number): Ent | null {
  let e: Ent | null = null; l.near(y, y + d, (q) => { if (q.k === 'picket' && x > q.lo - 20 && x < q.hi + 20 && (!e || q.y < e.y)) e = q; }); return e;
}
/** Speed of a boulder rolling towards the racers, and how far ahead it breaks loose. */
export const ROLL = 230, LOOSE = 1500;

// ------------------------------------------------------------------ circuits
/** Length of a beat: 128 to the minute, like the tune of the drum machine. A thumb that wiggles in eighths swims at a good pace. */
export const BEAT = 60 / 128;
const wrap = (v: number, n: number) => ((v % n) + n) % n;
/** A thump on every beat, from 1 down to 0. */
export const thump = (t: number) => Math.pow(1 - wrap(t / BEAT, 1), 2.2);
/** Walls dancing like the bars of an equaliser: the way through winds along at the pace of a good swimmer. */
export const EQ_BAR = 84;
export function eqOut(z: Zone, side: number, y: number, t: number): number {
  const i = Math.floor((y - z.y0) / EQ_BAR), end = Math.min(1, (i * EQ_BAR) / 420, (z.y1 - z.y0 - (i + 1) * EQ_BAR) / 420); if (end <= 0) return 0;
  return end * (0.05 + z.h * (0.5 + 0.5 * Math.sin((t / (4 * BEAT)) * 6.283 - i * 0.47 + (side < 0 ? 0 : Math.PI))) + 0.035 * thump(t) * (0.4 + 0.6 * n2(i, side + 2)));
}
/** A loudspeaker: `a` is its side, `b` how many beats between two punches, `ph` its beat. From 0 (home) to 1 (all the way out). */
export function ampOut(e: Ent, t: number): number { const q = wrap(t / BEAT - e.ph, e.b); return q > e.b - 0.13 ? (q - e.b + 0.13) / 0.13 : q < 0.5 ? 1 : q < 0.85 ? 1 - (q - 0.5) / 0.35 : 0; }
/** Its front. `x` is as far as it goes. */
export const ampX = (e: Ent, t: number) => { const home = e.a < 0 ? e.lo : e.hi; return home + (e.x - home) * (0.13 + 0.87 * ampOut(e, t)); };
/** A juggled ball: its height. It only gets in the way as it comes down. */
export const jugZ = (e: Ent, t: number) => 175 * Math.abs(Math.sin(Math.PI * (t / e.b + e.ph)));
export const LOW = 52;
/** A cannon sways from side to side, from -1 to 1. `a`: how far it shoots, `b`: how far to the side at most. */
export const sway = (e: Ent, t: number) => Math.sin(t * 2.5 + e.ph);
/** A valve across the tube, from 0 (shut) to 1 (open). `a`: always open. */
export const barrier = (e: Ent, t: number) => (e.a ? 1 : Math.max(0, Math.min(1, 0.5 + 2.6 * Math.sin(t * 1.5 + e.ph))));
/** Dance floor: rows of tiles, some of which light up with every beat. */
export const TILE = 118;
export function lit(z: Zone, row: number, col: number, t: number): boolean {
  const b = Math.floor(t / BEAT), n = z.lanes.length || 5, tri = (v: number) => { const q = wrap(v, 2 * n - 2); return q < n ? q : 2 * n - 2 - q; };
  switch (z.n) {
    case 0: return Math.abs(col - tri(row - (b >> 1))) < 1; // a snake, easy to follow
    case 1: return (row + col + b) % 2 === 0; // a checkerboard that swaps on every beat
    case 2: { const m = (n - 1) / 2, w = wrap(row - b, 6); return Math.abs(Math.abs(col - m) - Math.abs(3 - w) * 0.66) < 0.6; } // diamonds coming to meet you
    default: return tri(row + b) === col || tri(row + b + n - 1) === col; // two snakes crossing
  }
}
