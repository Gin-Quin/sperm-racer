// A racer on the track: always a sperm, never the creature it comes from.
import type { Genome } from '../../shared/genes';
import type { Skin } from '../../shared/protocol';
import { packBody, unpackBody, type Body } from '../../shared/beast';
import { drawBody, reach } from '../beast/draw';
import { TINTS } from '../beast/kit';
import { flagellum, mutations, tilt, TRACK, type Swim } from '../beast/sperm';
import { INK, Pen, sprite, type C2 } from './ink';

export type Mood = 'go' | 'hurt' | 'sleep' | 'happy';
/** Usual box of a sperm without its flagellum, and the most pixels its longest side may ask for (times the sharpness of the screen). */
const BOX = 116, SHARP = 560;

const bodies = new Map<string, Body>();
/** Unpacked creatures, kept for as long as they race. */
export function bodyOf(pack: string): Body { let b = bodies.get(pack); if (!b) { if (bodies.size > 60) bodies.clear(); b = unpackBody(pack); bodies.set(pack, b); } return b; }
interface Room { x: number; y: number; w: number; h: number }
const rooms = new WeakMap<Body, Room>();
/** Box a sperm is drawn in on the track, and its middle: larger than usual when parts were enlarged or moved away, so that nothing is cut off. */
function roomOf(b: Body): Room {
  let o = rooms.get(b); if (o) return o;
  const [l, t, r, d] = reach(b, 'sperm').map((v) => v * TRACK), L = Math.min(-BOX / 2, l), T = Math.min(-BOX / 2 - 5, t), R = Math.max(BOX / 2, r), D = Math.max(BOX / 2 + 5, d);
  rooms.set(b, (o = { x: (L + R) / 2, y: (T + D) / 2, w: R - L, h: D - T })); return o;
}
/** How far a sperm sticks out of the usual box. */
export const excess = (pack: string) => { const o = roomOf(bodyOf(pack)); return Math.max(0, Math.abs(o.x) + o.w / 2 - BOX / 2, Math.abs(o.y) + o.h / 2 - BOX / 2 - 5); };
/** The body of the sperm, without its flagellum nor its aura: three drawings made once. */
export function spermSprite(c: C2, pack: string, boil: number, star = false, big = false) {
  const b = bodyOf(pack), o = roomOf(b), hi = Math.min(big ? 4 : star ? 1.6 : 1.1, SHARP / Math.max(o.w, o.h)); c.save(); c.translate(o.x, o.y);
  sprite(c, (big ? 'beast+' : star ? 'beast*' : 'beast|') + pack, o.w, o.h, boil, (p, x) => { x.translate(-o.x, -o.y); x.scale(TRACK, TRACK); drawBody(x, b, 'sperm', { t: 1 + p.boil * 0.3, boil: p.boil, bare: true }); }, hi, !star && !big); c.restore();
}
/** The plainest one there is. */
export const NAKED = packBody({ shape: 0, col: 11, seed: 1, home: 0, layers: [] });

export interface SwimOpts { skin: Skin; genome: Genome; phase: number; drive: number; lean?: number; rush?: number; mood?: Mood; t: number; boil: number; ghost?: boolean; /** The player's own: drawn finer. */ star?: boolean; /** Seen from very close, in the workshop. */ big?: boolean }

export function drawSwimmer(c: C2, o: SwimOpts) {
  const p = new Pen(c, 3, o.boil, INK, 0.5), q = TINTS[bodyOf(o.skin.pack).col], swim: Swim = { phase: o.phase, drive: o.drive, lean: o.lean ?? 0 }, mood = o.mood ?? 'go', g = o.genome;
  c.save(); if (o.ghost) c.globalAlpha *= 0.55;
  flagellum(p, g, q.a, swim); c.rotate(tilt(swim.lean));
  c.save(); c.scale(1.3, 1.3); mutations(p, g, swim); c.restore();
  // Stretched by speed, squashed by surprise.
  const s = mood === 'hurt' ? -0.12 : Math.min(3, o.rush ?? 0) * 0.03 + Math.sin(o.phase) * 0.025 * Math.min(1, o.drive); c.save(); c.scale(1 - s, 1 + s);
  if (mood === 'hurt') c.rotate(Math.sin(o.t * 30) * 0.12); if (mood === 'happy') c.rotate(Math.sin(o.t * 9) * 0.1);
  spermSprite(c, o.skin.pack, o.boil, o.star, o.big); c.restore();
  if (mood === 'sleep') { p.line([[14, -22], [22, -22], [14, -14], [22, -14]], 2.4); }
  c.restore();
}
