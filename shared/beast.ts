// A creature is an egg plus one layer per race won. It travels as a short string, six bytes per layer.
export interface Layer {
  /** Part drawn, its variant and its colour. */
  p: number; v: number; c: number;
  /** Position in a box of 300 x 320 centred on the body, size, and angle in radians. */
  x: number; y: number; s: number; r: number;
  flip: boolean; back: boolean; hide: boolean; /** Drawn on both sides of the body. */ pair: boolean;
}
export interface Egg { shape: number; col: number; seed: number; /** Habitat shown behind the creature: twice the theme, plus one for its second palette. */ home: number }
export interface Body extends Egg { layers: Layer[] }

export const MAX_LAYERS = 240, SHAPES = 8, COLS = 32, VARIANTS = 8, HOMES = 34;
export const MAX_PACK = (MAX_LAYERS + 1) * 8;
const STEP = 1.4, S0 = 0.16, SK = Math.log(3.2 / S0) / 63, TAU = Math.PI * 2;
const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);

const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
function b64(b: number[]): string {
  let o = ''; for (let i = 0; i < b.length; i += 3) { const n = (b[i] << 16) | (b[i + 1] << 8) | b[i + 2]; o += ABC[n >> 18] + ABC[(n >> 12) & 63] + ABC[(n >> 6) & 63] + ABC[n & 63]; } return o;
}
function un64(s: string): number[] {
  const o: number[] = []; for (let i = 0; i + 3 < s.length; i += 4) { const n = (ABC.indexOf(s[i]) << 18) | (ABC.indexOf(s[i + 1]) << 12) | (ABC.indexOf(s[i + 2]) << 6) | ABC.indexOf(s[i + 3]); o.push((n >> 16) & 255, (n >> 8) & 255, n & 255); } return o;
}

export function packBody(b: Body): string {
  const o = [1, b.shape & 255, b.col & 255, (b.seed >> 8) & 255, b.seed & 255, b.home & 255];
  for (const l of b.layers.slice(0, MAX_LAYERS)) {
    const s = clamp(Math.round(Math.log(clamp(l.s, S0, 3.2) / S0) / SK), 0, 63), r = Math.round((((l.r % TAU) + TAU) % TAU) / TAU * 64) & 63;
    o.push(l.p & 255, ((l.v & 7) << 5) | (l.c & 31), clamp(Math.round(l.x / STEP) + 128, 0, 255), clamp(Math.round(l.y / STEP) + 128, 0, 255), (s << 2) | (r >> 4), ((r & 15) << 4) | (l.flip ? 8 : 0) | (l.back ? 4 : 0) | (l.hide ? 2 : 0) | (l.pair ? 1 : 0));
  }
  return b64(o);
}
export function unpackBody(s: string): Body {
  const b = un64(s), out: Body = { shape: (b[1] ?? 0) % SHAPES, col: (b[2] ?? 0) % COLS, seed: ((b[3] ?? 0) << 8) | (b[4] ?? 0), home: (b[5] ?? 0) % HOMES, layers: [] };
  for (let i = 6; i + 5 < b.length && out.layers.length < MAX_LAYERS; i += 6) {
    const f = b[i + 5], r = ((b[i + 4] & 3) << 4) | (f >> 4);
    out.layers.push({ p: b[i], v: b[i + 1] >> 5, c: b[i + 1] & 31, x: (b[i + 2] - 128) * STEP, y: (b[i + 3] - 128) * STEP, s: S0 * Math.exp((b[i + 4] >> 2) * SK), r: (r / 64) * TAU, flip: !!(f & 8), back: !!(f & 4), hide: !!(f & 2), pair: !!(f & 1) });
  }
  return out;
}
/** The last level: a creature evolves no further. Those that went beyond before there was an end keep their looks. */
export const MAX_LEVEL = 50;
export const levelOfPack = (s: string) => Math.max(0, Math.min(MAX_LEVEL, Math.floor(s.length / 8) - 1));
/** What the server accepts. */
export const goodPack = (s: unknown): s is string => typeof s === 'string' && s.length >= 8 && s.length <= MAX_PACK && s.length % 8 === 0 && /^AQ[A-Za-z0-9_-]+$/.test(s);

/** What a creature has been up to since these things are counted. Races only, except for the wiggles. */
export interface Life { wiggles: number; km: number; /** Best pace against the Egg, in wiggles per second. */ rate: number; /** Headbutts that landed, and the longest chain. */ butts: number; chain: number; /** Eggs gone through, kind by kind, in the order of `EGGS`. */ eggs: number[] }
export const newLife = (): Life => ({ wiggles: 0, km: 0, rate: 0, butts: 0, chain: 0, eggs: [0, 0, 0, 0, 0] });
/** A creature as it is shown to other people. */
export interface Exhibit { id: string; name: string; born: number; wins: number; firsts: number; pack: string; /** Mutations (see genes.ts). Missing from showcases published before they became permanent. */ genes?: string; /** Best speed in a race, in km/h. Missing from showcases published before it was kept. */ fast?: number; /** Same thing. */ life?: Life }
export interface Shelf { owner: string; at: number; beasts: Exhibit[] }
export const MAX_EXHIBITS = 60;
/** Place of rival `i` out of `n` in the pecking order, from 0 (hopeless) to 1 (fearsome). One alone is a decent opponent. */
export const strength = (i: number, n: number) => (n > 1 ? i / (n - 1) : 0.6);
/** Rivals grow up with the player. The stronger they are (`f`, from 0 to 1), the more evolved they look. */
export const rivalLevel = (level: number, f: number) => Math.max(2, Math.min(34, Math.round(2 + Math.min(30, level) * (0.25 + 0.85 * f))));
