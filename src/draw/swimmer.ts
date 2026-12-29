// A racer on the track: the player's creature, pushed along by a flagellum.
import type { Genome } from '../../shared/genes';
import type { Skin } from '../../shared/protocol';
import { packBody, unpackBody, type Body } from '../../shared/beast';
import { drawBeast, reach } from '../beast/draw';
import { TINTS } from '../beast/kit';
import { CLADE_COLOR } from './clades';
import { INK, Pen, sprite, type C2, type P } from './ink';

export type Mood = 'go' | 'hurt' | 'sleep' | 'happy';
/** Body radius on the track, against 62 in the workshop. Usual box of a creature, and the most pixels its longest side may ask for (times the sharpness of the screen). */
const K = 0.285, BOX = 116, SHARP = 560;

const bodies = new Map<string, Body>();
/** Unpacked creatures, kept for as long as they race. */
export function bodyOf(pack: string): Body { let b = bodies.get(pack); if (!b) { if (bodies.size > 60) bodies.clear(); b = unpackBody(pack); bodies.set(pack, b); } return b; }
interface Room { x: number; y: number; w: number; h: number }
const rooms = new WeakMap<Body, Room>();
/** Box a creature is drawn in on the track, and its middle: larger than usual when parts were enlarged or moved away, so that nothing is cut off. */
function roomOf(b: Body): Room {
  let o = rooms.get(b); if (o) return o;
  const [l, t, r, d] = reach(b).map((v) => v * K), L = Math.min(-BOX / 2, l), T = Math.min(-BOX / 2 - 5, t), R = Math.max(BOX / 2, r), D = Math.max(BOX / 2 + 5, d);
  rooms.set(b, (o = { x: (L + R) / 2, y: (T + D) / 2, w: R - L, h: D - T })); return o;
}
/** How far a creature sticks out of the usual box. */
export const excess = (pack: string) => { const o = roomOf(bodyOf(pack)); return Math.max(0, Math.abs(o.x) + o.w / 2 - BOX / 2, Math.abs(o.y) + o.h / 2 - BOX / 2 - 5); };
/** The creature itself, without its aura: three drawings made once. */
export function beastSprite(c: C2, pack: string, boil: number, star = false, big = false) {
  const b = bodyOf(pack), o = roomOf(b), hi = Math.min(big ? 4 : star ? 1.6 : 1.1, SHARP / Math.max(o.w, o.h)); c.save(); c.translate(o.x, o.y);
  sprite(c, (big ? 'beast+' : star ? 'beast*' : 'beast|') + pack, o.w, o.h, boil, (p, x) => { x.translate(-o.x, -o.y); x.scale(K, K); drawBeast(x, b, { t: 1 + p.boil * 0.3, boil: p.boil, float: true, bare: true, noTail: true }); }, hi, !star && !big); c.restore();
}
/** The plainest creature there is. */
export const NAKED = packBody({ shape: 0, col: 11, seed: 1, home: 0, layers: [] });

export interface SwimOpts { skin: Skin; genome: Genome; phase: number; drive: number; lean?: number; rush?: number; mood?: Mood; t: number; boil: number; ghost?: boolean; /** The player's own: drawn finer. */ star?: boolean; /** Seen from very close, in the workshop. */ big?: boolean }

export function drawSwimmer(c: C2, o: SwimOpts) {
  const p = new Pen(c, 3, o.boil, INK, 0.5), q = TINTS[bodyOf(o.skin.pack).col], lean = o.lean ?? 0, mood = o.mood ?? 'go', g = o.genome;
  c.save(); if (o.ghost) c.globalAlpha *= 0.55;
  tail(p, o, q.a, lean); c.rotate(lean * 0.35);
  c.save(); c.scale(1.3, 1.3); behind(p, g, o); c.restore();
  // Stretched by speed, squashed by surprise.
  const s = mood === 'hurt' ? -0.12 : Math.min(3, o.rush ?? 0) * 0.03 + Math.sin(o.phase) * 0.025 * Math.min(1, o.drive); c.save(); c.scale(1 - s, 1 + s);
  if (mood === 'hurt') c.rotate(Math.sin(o.t * 30) * 0.12); if (mood === 'happy') c.rotate(Math.sin(o.t * 9) * 0.1);
  beastSprite(c, o.skin.pack, o.boil, o.star, o.big); c.restore();
  if (mood === 'sleep') { p.line([[14, -22], [22, -22], [14, -14], [22, -14]], 2.4); }
  c.restore();
}

function tailPts(o: SwimOpts, len: number, amp: number, x0: number, ph: number, lean: number, n = 11): P[] {
  const pts: P[] = [];
  for (let i = 0; i < n; i++) { const f = i / (n - 1); pts.push([x0 * (1 - f * 0.3) + Math.sin(o.phase + ph - f * 5.4) * amp * Math.pow(f, 0.7) - lean * f * f * 26, 12 + f * len]); }
  return pts;
}

/** The flagellum changes with the mutations of the creature. */
function tail(p: Pen, o: SwimOpts, col: string, lean: number) {
  const amp = 4 + 9 * Math.min(1.1, o.drive), g = o.genome.tail, k = g ? CLADE_COLOR[g.c] : null;
  const taper = (w: number) => (f: number) => w * Math.pow(1 - f, 0.8) + 1.6;
  switch (g?.c) {
    case 'octo':
      for (const [x, ph, l] of [[-7, 1.4, 54], [7, -1.4, 54], [0, 0, 72]] as const) {
        const q = tailPts(o, l, amp * 0.9, x, ph, lean); p.ribbon(q, taper(7), { f: k!.a, lw: 2.2 });
        for (let i = 2; i < 9; i += 2) p.dot(q[i][0], q[i][1], 1.4, k!.c);
      } break;
    case 'frog': {
      p.ribbon(tailPts(o, 60, amp, 0, 0, lean), taper(8), { f: col, lw: 2.4 });
      const kick = Math.sin(o.phase) * 5;
      for (const s of [-1, 1]) { const q = s * kick; p.limb([[s * 8, 9], [s * (21 + q * 0.4), 13 + q], [s * (14 + q * 0.4), 28 + q], [s * (23 + q * 0.3), 36 + q]], 4.8, k!.a, 2.1); }
      break;
    }
    case 'hen': {
      const q = tailPts(o, 54, amp, 0, 0, lean), e = q[q.length - 1];
      p.ribbon(q, taper(8), { f: col, lw: 2.4 });
      for (const a of [-0.55, 0, 0.55]) p.blob(e[0] + Math.sin(a) * 9, e[1] + Math.cos(a) * 9, 4, 10, { f: a ? k!.b : k!.c, lw: 2, rot: -a });
      const run = Math.sin(o.phase * 1.4) * 6;
      for (const s of [-1, 1]) { const y = 24 + s * run; p.line([[s * 7, 12], [s * 10, y], [s * 14, y + 3]], 2.8, '#e8842a'); p.line([[s * 10, y], [s * 6, y + 4]], 2.8, '#e8842a'); }
      break;
    }
    case 'cactus': {
      const q = tailPts(o, 66, amp * 0.8, 0, 0, lean); p.ribbon(q, (f) => 10 * (1 - f) + 2.4, { f: k!.a, lw: 2.4 });
      for (let i = 1; i < 10; i++) { const s = i % 2 ? 1 : -1; p.line([[q[i][0] + s * 3, q[i][1]], [q[i][0] + s * 9, q[i][1] + 2]], 1.8); }
      break;
    }
    case 'eel': {
      const q = tailPts(o, 74, amp * 1.1, 0, 0, lean); p.ribbon(q, taper(9), { f: k!.a, lw: 2.4 });
      const z = q.filter((_, i) => i % 2 === 0).map(([x, y], i) => [x + (i % 2 ? 3 : -3), y] as P); p.paint(p.edges(z, false), { s: k!.c, lw: 2.2 }); break;
    }
    case 'tardi': {
      p.ribbon(tailPts(o, 50, amp * 0.8, 0, 0, lean), taper(9), { f: col, lw: 2.4 });
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const w = Math.sin(o.phase * 1.2 + i * 2 + (s > 0 ? 1.5 : 0)) * 3; p.blob(s * (15 + w * 0.3), 3 + i * 9 + w * 0.5, 6, 4.2, { f: k!.a, lw: 2.1, rot: s * 0.4 }); }
      break;
    }
    case 'bread': {
      const q = tailPts(o, 66, amp * 0.65, 0, 0, lean); p.ribbon(q, (f) => 5 + 8 * Math.sin(Math.PI * Math.min(1, f * 0.9 + 0.14)), { f: k!.a, lw: 2.4, dots: k!.b, dr: 0.9 });
      for (let i = 2; i < 10; i += 2) p.line([[q[i][0] - 4, q[i][1] - 2], [q[i][0] + 4, q[i][1] + 2]], 2, k!.c); break;
    }
    default: p.ribbon(tailPts(o, 66, amp, 0, 0, lean), taper(9), { f: col, lw: 2.4 });
  }
}

/** Mutations of the head and the skin stick out from behind the creature. */
function behind(p: Pen, g: Genome, o: SwimOpts) {
  const h = g.head?.c, k = g.head ? CLADE_COLOR[g.head.c] : null;
  if (g.skin) { const s = CLADE_COLOR[g.skin.c]; p.blob(0, 0, 17.5, 18, { f: s.a, dots: s.b, dr: 1, lw: 2.2 }); }
  if (h === 'octo') p.blob(0, -9, 17, 17, { f: k!.a, lw: 2.4, dots: k!.b, dr: 1 });
  if (h === 'cactus') for (let i = 0; i < 9; i++) { const a = Math.PI + (i / 8) * Math.PI; p.line([[Math.cos(a) * 12, Math.sin(a) * 15], [Math.cos(a) * 21, Math.sin(a) * 23]], 2.6); }
  if (h === 'eel') for (const s of [-1, 1]) p.poly([[s * 11, -8], [s * 25, 2 + Math.sin(o.phase) * 2], [s * 11, 9]], { f: k!.c, lw: 2.2 });
  if (h === 'bread') for (const s of [-1, 1]) p.shape([[s * 4, -15], [s * 15, -21], [s * 22, -12], [s * 20, -4], [s * 16, -9], [s * 10, -11]], { f: k!.a, lw: 2.2, dots: k!.b, dr: 0.9 });
  if (h === 'hen') for (const [x, y] of [[-6, -16], [0, -19], [6, -16]]) p.blob(x, y, 4.4, 6, { f: k!.b, lw: 2 });
  if (h === 'frog') for (const s of [-1, 1]) p.blob(s * 10, -15, 6.6, 6.6, { f: k!.a, lw: 2.2 });
  if (h === 'tardi') p.blob(0, -4, 18, 18, { f: k!.a, lw: 2.4, dots: k!.b, dr: 1 });

}
