// What a creature leaves behind: a shape and a colour, kept in one number. Three bits for the shape, then the colour plus one: 0 stands for the ribbon that warms up with the speed.
import { TINTS } from '../beast/kit';
import type { C2 } from './ink';

/** Ribbon alone, sparks, hearts, confetti, music, embers. The order never changes: saved creatures refer to it. */
export const TRAILS = 6;
export const shapeOf = (t: number) => (t & 7) % TRAILS;
/** Number of its colour in `TINTS`, -1 when it follows the speed. */
export const colourOf = (t: number) => Math.min(TINTS.length, t >> 3) - 1;
export const trailOf = (shape: number, colour: number) => shape | ((colour + 1) << 3);
/** Colours of the bits and pieces when the player has not picked any. */
const OWN = [['#ffffff'], ['#ffe45c', '#fff'], ['#ff7aa8', '#ff4f6d'], ['#ff5d6c', '#4aa8ff', '#ffc93c', '#4fd08a', '#b78bff'], ['#5fd3f3', '#b78bff'], ['#ff8a3c', '#ffe45c']];
export function puffCols(t: number): string[] { const q = TINTS[colourOf(t)]; return q ? [q.a, q.c, q.a, q.b] : OWN[shapeOf(t)]; }
/** Colour of the ribbon, or `heat` when it follows the speed. */
export const ribbonCol = (t: number, heat: string) => TINTS[colourOf(t)]?.a ?? heat;

/** One of the bits and pieces, centred on (0,0). */
export function bit(c: C2, shape: number, r: number, spin: number) {
  c.beginPath();
  if (shape === 1) for (let q = 0; q < 8; q++) { const a = (q * Math.PI) / 4 + spin, z = q % 2 ? r * 0.45 : r * 1.2; c.lineTo(Math.cos(a) * z, Math.sin(a) * z); }
  else if (shape === 2) { c.moveTo(0, r); c.bezierCurveTo(-r * 1.8, -r * 0.4, -r * 0.7, -r * 1.5, 0, -r * 0.4); c.bezierCurveTo(r * 0.7, -r * 1.5, r * 1.8, -r * 0.4, 0, r); }
  else if (shape === 3) { c.save(); c.rotate(spin); c.rect(-r * 0.8, -r * 0.4, r * 1.6, r * 0.8); c.restore(); }
  else if (shape === 4) { c.ellipse(0, r * 0.6, r * 0.7, r * 0.5, -0.3, 0, 7); c.rect(r * 0.45, -r * 1.4, r * 0.3, r * 2); }
  else c.arc(0, 0, r, 0, 7);
  c.fill();
}
/** A trail waving down from (0,0), for the menus. */
export function drawTrail(c: C2, trail: number, t: number, len: number, w: number) {
  const n = 22, at = (i: number) => Math.sin(t * 6 - i * 0.42) * w * 0.9 * Math.min(1, i / 6), col = ribbonCol(trail, ['#ffe45c', '#ff8a3c', '#ff4fa0'][Math.floor(t * 0.8) % 3]), shape = shapeOf(trail), cols = puffCols(trail);
  c.save(); c.globalAlpha = 0.65; c.fillStyle = col; c.beginPath();
  for (let i = 0; i < n; i++) c.lineTo(at(i) - w * (1 - i / n), (i / n) * len); for (let i = n; i-- > 0;) c.lineTo(at(i) + w * (1 - i / n), (i / n) * len); c.fill(); c.globalAlpha = 1;
  if (shape) for (let i = 0; i < 9; i++) { const f = (i / 9 + t * 0.35) % 1; c.save(); c.globalAlpha = Math.min(1, (1 - f) * 2); c.fillStyle = cols[i % cols.length]; c.translate(at(f * n) + Math.sin(i * 7.3) * w * 1.5, f * len); bit(c, shape, w * (0.62 - 0.25 * f), t * 3 + i); c.restore(); }
  c.restore();
}
