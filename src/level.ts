// Geometry of a track: a stream between two banks, split by islands into separate paths.
import { generate } from './generate';
import type { World } from './world';

export type Kind =
  | 'nuc' | 'gene' | 'shield' | 'ring' | 'dna' | 'bumper' | 'whirl' | 'baby' | 'crate'
  | 'bubble' | 'pillar' | 'spike' | 'geyser' | 'bact' | 'curtain' | 'gate' | 'rotor' | 'acid' | 'light' | 'macro' | 'boulder' | 'worm';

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

export type LaneKind = 'dna' | 'letters' | 'turbo' | 'capsule' | 'shield' | 'pinball' | 'pipe' | 'calm' | 'sealed';
/** A fork: where it splits, and what each path has to offer. */
export interface Fork { id: number; y: number; end: number; /** Where the mutation gates stand. */ gate: number; lanes: { k: LaneKind; x: number }[]; /** Mutations on offer, drawn when the player comes close. */ offers?: { slot: string; c: string; lv: number }[]; taken?: boolean }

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
  ents: Ent[] = []; bands: Band[] = []; holes: Hole[] = []; forks: Fork[] = [];
  start = 260; len: number; diff: number; seed: number;
  /** Bends of the stream, left bank, right bank. */
  mid: Float32Array; lo: Float32Array; hi: Float32Array;
  private buckets: Ent[][] = []; private holeAt: Hole[][] = []; private bandAt: Band[][] = [];
  private s = { a: 0, b: 0, da: 0, db: 0 };

  constructor(public world: World, public empty = false) {
    this.len = world.len; this.diff = world.diff; this.seed = world.seed;
    const n = Math.ceil((this.len + 5000) / DS);
    this.mid = new Float32Array(n); this.lo = new Float32Array(n); this.hi = new Float32Array(n);
    if (empty) for (let i = 0; i < n; i++) { const m = Math.sin((i * DS) / 900) * 18, h = 168 + Math.sin((i * DS) / 610) * 8; this.mid[i] = m; this.lo[i] = m - h; this.hi[i] = m + h; }
    else generate(this);
    for (const e of this.ents) (this.buckets[Math.floor(e.y / BUCKET)] ??= []).push(e);
    const spread = <T extends { y0: number; y1: number }>(l: T[], out: T[][]) => { for (const o of l) for (let b = Math.floor(o.y0 / WIDE); b <= Math.floor(o.y1 / WIDE); b++) (out[b] ??= []).push(o); };
    spread(this.holes, this.holeAt); spread(this.bands, this.bandAt);
  }

  cx(y: number) { return (at(this.lo, y) + at(this.hi, y)) / 2; }
  hw(y: number) { return (at(this.hi, y) - at(this.lo, y)) / 2; }
  bend(y: number) { return at(this.mid, y); }

  holesNear(y: number): readonly Hole[] { return this.holeAt[Math.floor(y / WIDE)] ?? NONE; }
  bandsNear(y: number): readonly Band[] { return this.bandAt[Math.floor(y / WIDE)] ?? NONE; }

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
    return s;
  }
  /** Banks of the path that contains x, or of the nearest one. */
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
  return (e.k === 'spike' || e.k === 'bact' || e.k === 'light') && e.a ? e.x + e.a * Math.sin(t * e.b + e.ph) : e.x;
}
export function entY(e: Ent, t: number): number {
  if (e.k === 'light') return e.y + 60 * Math.cos(t * e.b * 0.7 + e.ph);
  if (e.k === 'bact') return e.y + 9 * Math.sin(t * 2.3 + e.ph);
  return e.y;
}
/** 0 idle, 0..1 warning, 2 active. */
export function geyserState(e: Ent, t: number): number {
  const c = (((t + e.ph) % e.b) + e.b) % e.b;
  if (c < 0.75) return 2;
  return c > e.b - 0.75 ? (c - (e.b - 0.75)) / 0.75 : 0;
}
/** Centre of a gate's opening. The jaws slide from side to side but never shut: the opening is always 2r wide. */
export const gateX = (e: Ent, t: number) => e.x + e.a * Math.sin(t * e.b + e.ph);
/** Rings of a giant worm crossing a lake, there and back. `a` is how far its middle travels. */
export const WORM = 9;
export function wormAt(e: Ent, t: number, i: number): [number, number] {
  const q = t * e.b + e.ph - i * 0.085; return [e.x + e.a * Math.sin(q), e.y + 46 * Math.sin(q * 3.1 + i * 0.35)];
}
/** Speed of a boulder rolling towards the racers, and how far ahead it breaks loose. */
export const ROLL = 230, LOOSE = 1500;
