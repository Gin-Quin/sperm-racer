// The sperm: the body of the creature without its legs (see `forms.ts`), pushed along by a flagellum, and changed by mutations.
// Whatever is drawn here belongs to the sperm alone. The creature never shows any of it.
import type { Body } from '../../shared/beast';
import type { Clade, Genome } from '../../shared/genes';
import { CLADE_COLOR } from '../draw/clades';
import { INK, Pen, type C2, type P } from '../draw/ink';
import { drawBody, extent, type Edges, type Look } from './draw';
import { TINTS } from './kit';

/** Size of a body on the track, against the workshop. The flagellum and the mutations are drawn at the size of the track. */
export const TRACK = 0.285;
export interface Swim {
  /** Where the wave of the flagellum is. */ phase: number;
  /** Strength of the strokes, about 1 at full speed. */ drive: number;
  /** Leans to one side while turning. */ lean: number;
  /** Length of the flagellum, 1 on the track. */ long?: number;
}
/** How the body follows the flagellum, as an angle. */
export const tilt = (lean: number) => lean * 0.35;
/** How far each flagellum trails behind, tuft not included. */
const LENGTH: Record<Clade | 'none', number> = { none: 66, octo: 72, frog: 60, hen: 54, cactus: 66, eel: 74, tardi: 50, bread: 66 };

function wave(o: Swim, len: number, amp: number, x0: number, ph: number, n = 11): P[] {
  const pts: P[] = [];
  for (let i = 0; i < n; i++) { const f = i / (n - 1); pts.push([x0 * (1 - f * 0.3) + Math.sin(o.phase + ph - f * 5.4) * amp * Math.pow(f, 0.7) - o.lean * f * f * 26, 12 + f * len]); }
  return pts;
}

/** The flagellum, which changes with the mutations. `col`: colour of the body. */
export function flagellum(p: Pen, genome: Genome, col: string, o: Swim) {
  const amp = 4 + 9 * Math.min(1.1, o.drive), g = genome.tail, k = g ? CLADE_COLOR[g.c] : null, len = LENGTH[g?.c ?? 'none'] * (o.long ?? 1);
  const taper = (w: number) => (f: number) => w * Math.pow(1 - f, 0.8) + 1.6;
  switch (g?.c) {
    case 'octo':
      for (const [x, ph, l] of [[-7, 1.4, len * 0.75], [7, -1.4, len * 0.75], [0, 0, len]] as const) {
        const q = wave(o, l, amp * 0.9, x, ph); p.ribbon(q, taper(7), { f: k!.a, lw: 2.2 });
        for (let i = 2; i < 9; i += 2) p.dot(q[i][0], q[i][1], 1.4, k!.c);
      } break;
    case 'frog': {
      p.ribbon(wave(o, len, amp, 0, 0), taper(8), { f: col, lw: 2.4 });
      const kick = Math.sin(o.phase) * 5;
      for (const s of [-1, 1]) { const q = s * kick; p.limb([[s * 8, 9], [s * (21 + q * 0.4), 13 + q], [s * (14 + q * 0.4), 28 + q], [s * (23 + q * 0.3), 36 + q]], 4.8, k!.a, 2.1); }
      break;
    }
    case 'hen': {
      const q = wave(o, len, amp, 0, 0), e = q[q.length - 1];
      p.ribbon(q, taper(8), { f: col, lw: 2.4 });
      for (const a of [-0.55, 0, 0.55]) p.blob(e[0] + Math.sin(a) * 9, e[1] + Math.cos(a) * 9, 4, 10, { f: a ? k!.b : k!.c, lw: 2, rot: -a });
      const run = Math.sin(o.phase * 1.4) * 6;
      for (const s of [-1, 1]) { const y = 24 + s * run; p.line([[s * 7, 12], [s * 10, y], [s * 14, y + 3]], 2.8, '#e8842a'); p.line([[s * 10, y], [s * 6, y + 4]], 2.8, '#e8842a'); }
      break;
    }
    case 'cactus': {
      const q = wave(o, len, amp * 0.8, 0, 0); p.ribbon(q, (f) => 10 * (1 - f) + 2.4, { f: k!.a, lw: 2.4 });
      for (let i = 1; i < 10; i++) { const s = i % 2 ? 1 : -1; p.line([[q[i][0] + s * 3, q[i][1]], [q[i][0] + s * 9, q[i][1] + 2]], 1.8); }
      break;
    }
    case 'eel': {
      const q = wave(o, len, amp * 1.1, 0, 0); p.ribbon(q, taper(9), { f: k!.a, lw: 2.4 });
      const z = q.filter((_, i) => i % 2 === 0).map(([x, y], i) => [x + (i % 2 ? 3 : -3), y] as P); p.paint(p.edges(z, false), { s: k!.c, lw: 2.2 }); break;
    }
    case 'tardi': {
      p.ribbon(wave(o, len, amp * 0.8, 0, 0), taper(9), { f: col, lw: 2.4 });
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const w = Math.sin(o.phase * 1.2 + i * 2 + (s > 0 ? 1.5 : 0)) * 3; p.blob(s * (15 + w * 0.3), 3 + i * 9 + w * 0.5, 6, 4.2, { f: k!.a, lw: 2.1, rot: s * 0.4 }); }
      break;
    }
    case 'bread': {
      const q = wave(o, len, amp * 0.65, 0, 0); p.ribbon(q, (f) => 5 + 8 * Math.sin(Math.PI * Math.min(1, f * 0.9 + 0.14)), { f: k!.a, lw: 2.4, dots: k!.b, dr: 0.9 });
      for (let i = 2; i < 10; i += 2) p.line([[q[i][0] - 4, q[i][1] - 2], [q[i][0] + 4, q[i][1] + 2]], 2, k!.c); break;
    }
    default: p.ribbon(wave(o, len, amp, 0, 0), taper(9), { f: col, lw: 2.4 });
  }
}

/** Mutations of the head and the skin stick out from behind the body. */
export function mutations(p: Pen, g: Genome, o: Swim) {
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

/** At ease, for a portrait, where a shorter flagellum leaves more room for the body. */
const CURLED = 0.8;
export const idle = (t: number): Swim => ({ phase: t * 6.5, drive: 0.7, lean: Math.sin(t * 1.1) * 0.3, long: CURLED });
/** All that the sperm has and the creature has not, at the size of the workshop, to be drawn before the body. */
export function drawOwn(c: C2, b: Body, g: Genome, o: Swim, boil: number) {
  const p = new Pen(c, 3, boil, INK, 0.5); p.lk = 0.6; /* as thin as the outline of the body, seen from this close */ c.save(); c.scale(1 / TRACK, 1 / TRACK);
  flagellum(p, g, (TINTS[b.col] ?? TINTS[0]).a, o);
  c.rotate(tilt(o.lean)); c.scale(1.3, 1.3); mutations(p, g, o); c.restore();
}
/** The whole sperm, around the middle of its body. */
export function drawSperm(c: C2, b: Body, g: Genome, o: Look, swim = idle(o.t)) { drawOwn(c, b, g, swim, o.boil ?? 0); c.save(); c.rotate(tilt(swim.lean)); drawBody(c, b, 'sperm', o); c.restore(); }
/** Space it takes in a portrait, flagellum and mutations included. */
export function spermExtent(b: Body, g: Genome, bare = false): Edges {
  const [l, t, r, d] = extent(b, bare, 'sperm'), out = g.head || g.skin ? 114 : 84, k = g.tail?.c;
  return [Math.min(l, -out), Math.min(t, out > 84 ? -out : t), Math.max(r, out), Math.max(d, (LENGTH[k ?? 'none'] * CURLED + (k === 'hen' ? 31 : 16)) / TRACK)];
}
