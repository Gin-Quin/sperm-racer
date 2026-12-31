// The tools every level of the story is made with: the track builder (`Tale`), its helpers, and what a level has to say about itself (`Chapter`).
// Same recipe everywhere: a new thing is met alone, with room around it; then twice, closer; then mixed with what is already known.
// Across the path, `u` goes from -1 (left bank) to 1 (right bank). Along it, `dy` counts from the start of the stretch.
// `level` comes first: it pulls in `generate` and `tracks`, which need each other, in the only order that works.
import { DS, type Kind, type LaneKind, type Level, type Zone } from '../level';
import { ease, G, type Frame } from '../generate';
import { Track } from '../tracks';
import { looksAt, type EggKind } from '../world';
import type { Tune, BossTune } from '../music/story';
import type { Bi } from '../i18n';
import type { Fight } from '../boss';
import type { Act } from '../acts';
import type { Race } from '../race';
import type { Lesson } from './lessons';

/** The pack: from the straggler to the strongest. `gap`: where they like to swim, ahead (+) or behind (-) the player. `wrist`: strokes per second against the Egg. `tie`: 1 if they wait for the player, 0 if they run their own race. `pace`: extra base speed. */
export interface Foes { n: number; hard: number; gap: [number, number]; wrist: [number, number]; tie: number; pace: number }
export interface Chapter {
  name: Bi; /** What awaits there, in one breath. */ line: Bi;
  /** What this level adds: explained before the first race on it. */ news: Lesson[];
  /** What stands for the level on its card. */ poster: Lesson;
  theme: number; /** Another place lends its scenery and its colours; the tune and the prize stay those of `theme`. */ dress?: number;
  /** Override the world's music. Use t.tune(n) to cue part n along the track. */ tune?: Tune;
  /** Override the Egg's music independently of its moves. Null keeps the course finale. */ score?: BossTune | null;
  len: number; diff: number; egg: EggKind; /** Resistance to ordinary strokes. */ shell: number;
  /** Health multiplier for both strokes and combos. Defaults to the one used in free races. */ hp?: number;
  /** This Egg never blows. */ calm?: boolean;
  /** What the Egg does to defend itself (see `boss.ts`). Without it, the usual habits of its kind. */ fight?: Fight; /** How to beat it, in a few words. */ how?: Bi; /** Its own name instead of the default. `soft`: it smiles on its portraits. */ host?: { n: Bi; soft?: boolean };
  foes: Foes;
  /** The track itself. */ lay(t: Tale): void;
  /** The signs of its forks can be read from the first race. Otherwise each path is a surprise, and says what it holds once it has been explored. */ signs?: boolean;
  /** What may be sprinkled between two stretches: never something that has not been explained yet. */ toys: string[];
  /** Where one of its own novelties can be seen on the track, for the pictures of the lessons and of the card. */ where?(l: Level, k: Lesson): [number, number] | null;
  /** Rules that only this level has (see `acts.ts`). Its pictures are in `art/`. */ act?(race: Race): Act;
  /** Nobody waits at the end: the finish is up to `act`. */ bare?: boolean;
  /** Not a level of the story: a race on the house, open once the last level is finished. */ bonus?: boolean;
  /** Kept for later: no track, no Egg, no rivals. */ locked?: boolean;
}
export const SOFT = ['hoops', 'babies'], WILD = ['hoops', 'babies', 'bumps', 'suds', 'strand', 'drift'];

/** One small path of a web. */
export interface Vein { w?: number; f?(g: G, len: number): void }
export type Us = number[];
export class Tale extends Track {
  constructor(l: Level, private toys: string[], signs = false) { super(l); this.secret = !signs; this.capsule = true; this.shields = 9; }
  /** Nothing is dropped at random here: every prize has its place. */
  override prize(g: G, u: number, dy: number, or: Kind | '' = '') { if (or) g.at(or, u, dy, 38); }
  override mood(k: 0 | 1, y = this.y) { const { theme, dress = theme, story } = this.w; this.zone('mood', y, y + 60, { look: { ...looksAt(dress)[k], id: `s${story!.id}.${k}` } }); }
  /** A stretch with nothing at all: time to breathe, and to look ahead. */
  bare(len: number, h = 230) { this.part(h, len, () => {}); }
  /** A bend, and what lies in it. */
  curve(d: number, h: number, len: number, f: (g: G) => void = () => {}) { this.bend2(d, len * 0.9); this.part(h, len, f); }
  /** A stretch where the level has a rule of its own: `n` tells them apart, the rest is free (see `Act` in `acts.ts`). */
  own(n: number, y0: number, y1: number, o: Partial<Zone> = {}) { return this.zone('own', y0, y1, { ...o, n }); }
  /** A web of small paths, side by side and all in sight, with a junction after each row where one can change over. Shares of the width go by `w` (1 by default).
   *  `h`: half width of the whole web, 120 to 620. A path must stay some 110 units wide. `wall`: thickness of the walls. `gap`: length of the junctions, 300 at least. */
  web(h: number, rows: { len: number; veins: Vein[] }[], { gap = 380, wall = 34, bend = 0 } = {}) {
    const start = this.grow(h); this.go(160); if (bend) this.bend2(bend, rows.reduce((s, r) => s + r.len + gap, 0) * 0.9);
    for (const { len, veins } of rows) {
      const y0 = Math.ceil(this.y / DS) * DS, y1 = y0 + Math.ceil(len / DS) * DS, D = Math.min(170, len * 0.3), sum = veins.reduce((s, v) => s + (v.w ?? 1), 0), p = (y: number) => ease((y - y0) / D) * ease((y1 - y) / D); let at = -1;
      const lanes = veins.map((v, i): Frame => { const a = at, b = (at += (2 * (v.w ?? 1)) / sum), l = i ? wall / 2 : 0, r = i < veins.length - 1 ? wall / 2 : 0; return { c: (y) => this.bend(y) + (h * (a + b)) / 2 + ((l - r) / 2) * p(y), h: (y) => (h * (b - a)) / 2 - ((l + r) / 2) * p(y) }; });
      if (veins.length > 1) this.split(y0, y1, lanes); veins.forEach((v, i) => v.f?.(new G(this, lanes[i], y0 + D * 0.7, y1 - y0 - D * 1.4, this.w.diff), y1 - y0 - D * 1.4)); this.y = y1; this.keys.push([y1, h]); this.go(gap);
    }
    this['full'].push([start, this.y]); return start;
  }
  /** What is left before the Egg: hoops on a straight line, then the last few toys. */
  done() {
    const left = Track.left = this.end - this.y;
    if (left > 900) { const len = left - 100; this.part(235, len - 360, (g) => { for (let y = 150; y < len - 400; y += 420) one(g, 'ring', 0.25 * Math.sin(y / 420), y, 40); }); }
    this.finish(); if (this.toys.length) this.sprinkle(this.toys, this['full']); this.bake();
  }
}
export const one = (g: G, k: Kind, u: number, dy: number, r: number, a = 0, b = 0, ph = 0) => g.at(k, u, dy, r, a, b, ph);
/** The same thing several times, `step` apart. */
export const row = (g: G, k: Kind, us: Us, dy: number, step: number, r: number) => us.forEach((u, i) => one(g, k, u, dy + i * step, r));
export const rings = (g: G, us: Us, dy: number, step: number) => row(g, 'ring', us, dy, step, 40);
export const kids = (g: G, u: number, dy: number, n = 3, du = 0) => { for (let i = 0; i < n; i++) one(g, 'baby', u + i * du, dy + i * 80, 15); };
export const letters = (g: G, ...at: [number, number][]) => { for (const [u, dy] of at) g.give('nuc', u, dy); };
/** Skittles for a giant. Everybody else finds wide gaps between them. */
export const skittles = (g: G, dy: number, rows: number, k: Kind = 'pillar', r = 42) => { for (let i = 0; i < rows; i++) for (const u of i % 2 ? [-0.75, -0.25, 0.25, 0.75] : [-0.5, 0, 0.5]) one(g, k, u, dy + i * 400, r); };
/** Two urchins and the gap between them, `gap` units from one centre to the other. */
export const needle = (g: G, u: number, dy: number, gap: number, r = 19) => { const w = gap / 2 / g.f.h(g.y + dy); one(g, 'spike', u - w, dy, r); one(g, 'spike', u + w, dy, r); };
/** A row of urchins growing out of one bank, over a share of the width. */
export const hedge = (g: G, side: number, dy: number, share: number) => { const h = g.f.h(g.y + dy), n = Math.floor((share * 2 * h) / 40); for (let i = 0; i < n; i++) one(g, 'spike', side * (1 - (14 + i * 40) / h), dy, 16); };
/** A chain of urchins from bank to bank, without a gap: dodge, or be slowed down. Needs a clear run-up, and some 1500 units before the next one. */
export const picket = (g: G, dy: number) => one(g, 'picket', 0, dy, 17);
/** Something crossing the whole path, over and over. */
export const cross = (g: G, k: 'spike' | 'bact', dy: number, reach = 0.5, speed = 1, ph = 0, u = 0) => one(g, k, u, dy, k === 'bact' ? 22 : 19, g.f.h(g.y + dy) * reach, speed, ph);
export const door = (g: G, dy: number, r: number, speed: number, ph = 0) => one(g, 'gate', 0, dy, r, g.f.h(g.y + dy) * 0.38, speed, ph);
export const weave = (a: number, n: number, ph = 0) => (q: number) => a * Math.sin(ph + q * n * Math.PI * 2);
/** Quiet path of a fork: hoops, and little else. */
export const calm = (k: LaneKind = 'calm') => ({ k, h: 170, f: (g: G, len: number) => { for (let y = 200; y < len - 100; y += 620) one(g, 'ring', 0.3 * Math.sin(y / 500), y, 40); } });
export const railway = (a = 0.4) => ({ k: 'turbo' as const, h: 170, f: (g: G, len: number) => { g.band('rail', 60, len - 60, 24, (q) => a * Math.sin((q * len) / 260)); } });
export const pipeway = (t: Tale) => ({ k: 'pipe' as const, h: 160, f: (g: G, len: number) => { g.pipe(0, 340, len + 700, () => t.bend(g.y + len + 700)); one(g, 'ring', 0, 130, 40); } });
/** Shuts one side of the last fork behind a skin. */
export const shut = (t: Tale, side: -1 | 1, ways = 2) => { const l = t.l.holes; l[l.length - (side < 0 ? ways - 1 : 1)].seal = side; };
/** A thing that only this level has: `a` tells them apart, `b` and `ph` are free. See `touch`, `scout` and `shuts` in `acts.ts`, and `thing` in `art/`. */
export const mine = (g: G, a: number, u: number, dy: number, r: number, b = 0, ph = 0) => g.at('own', u, dy, r, a, b, ph);
