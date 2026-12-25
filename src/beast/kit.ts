// What every body part is made of: a name, a boast, a place on the body and a drawing.
import type { Bi } from '../i18n';
import { toHex } from '../draw/colour';
import { INK, type Pen, type P } from '../draw/ink';

export const CATS = ['eyes', 'mouth', 'hair', 'top', 'hat', 'wear', 'arms', 'legs', 'wings', 'tail', 'skin', 'body', 'thing', 'aura'] as const;
export type Cat = (typeof CATS)[number];
export interface Tint { a: string; b: string; c: string }
/** `v` picks one of eight variations, `t` is the time for whatever moves. Paired parts draw their right side. */
export type Draw = (p: Pen, q: Tint, v: number, t: number) => void;
export interface Part { id: number; cat: Cat; n: Bi; /** Goes on the species card. */ d: Bi; rare: 1 | 2 | 3; draw: Draw; pair: boolean; back: boolean; /** Half size of its frame. */ box: [number, number]; /** Colours that suit it, any when empty. */ tints: number[] }

const rad = (d: number) => (d * Math.PI) / 180, make = (L: number, C: number, h: number): Tint => ({ a: toHex([L, C, rad(h)]), b: toHex([L - 0.17, C * 0.95, rad(h - 6)]), c: toHex([Math.min(0.97, L + 0.17), C * 0.42, rad(h + 14)]) });
/** 12 bright, 8 pastel, 6 deep and 6 special colours. The order never changes: saved creatures refer to it. */
export const TINTS: Tint[] = [
  ...[22, 48, 88, 118, 146, 172, 208, 240, 268, 300, 332, 2].map((h) => make(h === 88 ? 0.86 : h === 118 ? 0.84 : h === 48 ? 0.78 : 0.72, h === 88 ? 0.16 : 0.165, h)),
  ...[20, 70, 110, 150, 195, 245, 295, 345].map((h) => make(0.88, 0.075, h)), ...[25, 60, 145, 200, 265, 320].map((h) => make(0.5, 0.13, h)),
  { a: '#ffffff', b: '#cfc6e0', c: '#fff6e6' }, { a: '#41346b', b: '#2a2050', c: '#8f7fc4' }, { a: '#b9b3c9', b: '#8d86a3', c: '#e9e6f2' }, { a: '#a86a42', b: '#7c4a2b', c: '#e8b98f' }, { a: '#ffc93c', b: '#d9912a', c: '#fff0b0' }, { a: '#ff8fc4', b: '#7ed957', c: '#fff06a' },
];
export const SKIN_TONE = 12, WHITE = 26, BLACK = 27, GREY = 28, BROWN = 29, GOLD = 30;
export const W = '#fff', K = INK, RED = '#e8465a', DARK = '#6b1f3a', LEAF = '#5fc04a', WOOD = '#b8763f', STEEL = '#c3cad8', SUN = '#ffd84a', SKY = '#8fe3ff';
export const TAU = Math.PI * 2, { sin, cos, abs, max, min, floor } = Math;

type O = { r?: 1 | 2 | 3; pair?: boolean; back?: boolean; box?: [number, number]; tints?: number[] };
/** Shorthand used by the lists of parts. */
export const part = (id: number, cat: Cat, n: Bi, d: Bi, draw: Draw, o: O = {}): Part => ({ id, cat, n, d, draw, rare: o.r ?? 1, pair: o.pair ?? false, back: o.back ?? false, box: o.box ?? [30, 30], tints: o.tints ?? [] });

/** Pupils in eight moods. */
export function pupil(p: Pen, x: number, y: number, r: number, v: number, f = K) {
  const c = p.c;
  switch (v & 7) {
    case 0: p.dot(x, y, r, f); p.dot(x - r * 0.35, y - r * 0.4, r * 0.34, W); break;
    case 1: p.blob(x, y, r * 0.42, r * 1.25, { f, s: false }); break;
    case 2: p.blob(x, y, r * 1.35, r * 0.45, { f, s: false }); break;
    case 3: p.star(x, y, r * 1.35, { f, s: false }); break;
    case 4: p.shape([[x, y + r * 1.2], [x - r * 1.1, y], [x - r * 0.95, y - r * 0.8], [x - r * 0.4, y - r], [x, y - r * 0.4], [x + r * 0.4, y - r], [x + r * 0.95, y - r * 0.8], [x + r * 1.1, y]], { f: RED, s: false }); break;
    case 5: { const q: P[] = []; for (let i = 0; i < 13; i++) q.push([x + cos(i * 0.95) * i * r * 0.105, y + sin(i * 0.95) * i * r * 0.105]); p.line(q, max(1.4, r * 0.32), f); break; }
    case 6: p.line([[x - r * 0.8, y - r * 0.8], [x + r * 0.8, y + r * 0.8]], r * 0.55, f); p.line([[x + r * 0.8, y - r * 0.8], [x - r * 0.8, y + r * 0.8]], r * 0.55, f); break;
    default: p.dot(x, y, r * 1.35, f); p.dot(x - r * 0.45, y - r * 0.5, r * 0.5, W); p.dot(x + r * 0.5, y + r * 0.45, r * 0.25, W); c.globalAlpha = 1;
  }
}
/** Glides around slowly, as if looking for something. */
export const peek = (t: number, k = 1) => sin(t * 0.7) * k;
export const heart = (p: Pen, x: number, y: number, r: number, f: string, lw = 2) => p.shape([[x, y + r], [x - r * 0.9, y + r * 0.15], [x - r * 1.05, y - r * 0.55], [x - r * 0.5, y - r * 1.02], [x, y - r * 0.42], [x + r * 0.5, y - r * 1.02], [x + r * 1.05, y - r * 0.55], [x + r * 0.9, y + r * 0.15]], { f, lw });
export const flower = (p: Pen, x: number, y: number, r: number, f: string, heartC: string, n = 6, rot = 0) => { for (let i = 0; i < n; i++) { const a = rot + (i / n) * TAU; p.blob(x + cos(a) * r * 0.66, y + sin(a) * r * 0.66, r * 0.42, r * 0.34, { f, lw: 2, rot: a }); } p.blob(x, y, r * 0.38, r * 0.38, { f: heartC, lw: 2 }); };
