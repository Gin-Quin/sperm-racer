// Puts a creature together: an egg, then every layer in the order it was won. The sperm shares this body (see `forms.ts`), and `sperm.ts` adds what is its own.
import { SHAPES, type Body, type Egg, type Layer } from '../../shared/beast';
import { mulberry } from '../../shared/rng';
import type { Bi } from '../i18n';
import { boilAt, INK, Pen, type C2, type P } from '../draw/ink';
import { isLeg, wears, type Form } from './forms';
import { TINTS, type Part } from './kit';
import { partOf, restsOf } from './parts';
import { variantsOf } from './variants';

/** Feet of full size touch the ground there. */
export const GROUND = 118;
/** Height of the ground under a creature: below its lowest foot, or its belly. */
export function groundOf(b: Body): number { let g = 72; for (const l of b.layers) { const p = partOf(l.p); if (isLeg(p) && !l.hide) g = max(g, l.y + 68 * l.s * abs(cos(l.r))); } return min(g, 200); }
export const SHAPE_NAMES: Bi[] = [['Rond', 'Round'], ['Poire', 'Pear'], ['Haricot', 'Bean'], ['Coussin', 'Cushion'], ['Goutte', 'Drop'], ['Colline', 'Hill'], ['Pâte à modeler', 'Clay'], ['Patate', 'Potato']];
const { cos, sin, abs, max, min } = Math, TAU = Math.PI * 2;
/** Distance from the centre to the edge of the body, by angle (0 on the right, going down). */
export function rim(shape: number, a: number): number {
  const s = sin(a), c = cos(a);
  switch (shape % SHAPES) {
    case 1: return 60 + s * 9 - abs(c) * (s < 0 ? 12 * -s : -5);
    case 2: return 62 + cos(a * 2 + 0.7) * 7 - max(0, cos(a - 0.55)) ** 6 * 7;
    case 3: return 57 / max(abs(c), abs(s)) ** 0.62;
    case 4: return 58 + s * 5 + max(0, -s) ** 7 * 21;
    case 5: return s > 0 ? min(58 / max(0.001, s) ** 0.9, 70 - s * 14) : 66 + s * 5;
    case 6: return 60 + cos(a * 5 + 1.57) * 7;
    case 7: return 61 + sin(a * 2 + 1) * 5 + sin(a * 3 + 2) * 4.4;
    default: return 62 + abs(c) * 2;
  }
}
export function outline(shape: number, k = 1, n = 22): P[] { const o: P[] = []; for (let i = 0; i < n; i++) { const a = (i / n) * TAU, r = rim(shape, a) * k; o.push([cos(a) * r, sin(a) * r]); } return o; }

const seedOf = (l: Layer, i: number) => (l.p * 31 + i * 7) % 997;
function layer(c: C2, l: Layer, i: number, boil: number, t: number, skinInk = 1) {
  if (l.hide) return;
  const p = partOf(l.p), q = TINTS[l.c] ?? TINTS[0];
  for (const side of l.pair ? [1, -1] : [1]) {
    c.save(); c.translate(l.x * side, l.y); if (side < 0) c.scale(-1, 1);
    c.rotate(l.r); c.scale(l.flip ? -l.s : l.s, l.s);
    const pen = new Pen(c, seedOf(l, i), boil, INK, 0.7); pen.lk = min(1.7, l.s ** -0.55); // small parts keep a readable outline
    pen.lk *= skinInk; pen.offset *= skinInk;
    p.draw(pen, q, l.v, t + (side < 0 ? 0.4 : 0) + i * 0.37);
    c.restore();
  }
}

export interface Look {
  t: number; boil?: number; /** Leaves out what surrounds the creature. */ bare?: boolean; /** Stands still. */ calm?: boolean;
  /** Film expression for heads without custom eyes or a custom mouth. */ face?: (p: Pen) => void;
  /** Reduce ink and print offset on the skin for extreme close-ups. */ skinInk?: number;
  /** Only the first layers, to replay an evolution. */ upTo?: number;
  /** Splits the drawing around one layer, for the workshop: what lies under it, the layer itself, or what covers it. */ cut?: { at: number; part: 'under' | 'self' | 'over' };
}
/** The creature, around (0, 0), which is the middle of the body. `shadow`: with the ground under it. */
export function drawCreature(c: C2, b: Body, o: Look, shadow = false) {
  if (shadow) { c.fillStyle = 'rgba(32,18,63,.17)'; c.beginPath(); c.ellipse(0, groundOf(b), 72, 10.5, 0, 0, 7); c.fill(); }
  drawBody(c, b, 'creature', o);
}
/** What both forms have in common: the egg and the evolutions that this form wears. */
export function drawBody(c: C2, b: Body, form: Form, o: Look) {
  const boil = o.boil ?? boilAt(o.t), t = o.t, n = min(o.upTo ?? 999, b.layers.length), q = TINTS[b.col] ?? TINTS[0];
  const on = b.layers.slice(0, n).map((l, i) => ({ l, i, cat: partOf(l.p).cat })).filter((e) => wears(form, e.l) && !(o.bare && e.cat === 'aura')), has = (k: string) => on.some((x) => x.cat === k && !x.l.hide);
  const p = new Pen(c, 3 + (b.seed % 90), boil, INK, 1), sh = outline(b.shape), body = p.curve(sh, true), ops: [number, () => void][] = [];
  for (const e of on) if (e.l.back) ops.push([e.i, () => layer(c, e.l, e.i, boil, t)]);
  ops.push([-1, () => {
    p.paint(body, { f: q.a, s: false });
    p.clip(body, () => {
      p.blob(0, 30, 40, 38, { f: q.c, s: false, a: 0.55 });
      p.shape(sh.map(([x, y]) => [x * 1.02 + 9, y * 1.02 + 9] as P), { dots: q.b, dr: 1.15, s: false, a: 0.8 });
      p.shape(sh.map(([x, y]) => [x * 0.93 - 5, y * 0.93 - 6] as P), { f: q.a, s: false, a: 0.86 });
    });
  }]);
  for (const e of on) if (e.cat === 'skin' && !e.l.back) ops.push([e.i, () => p.clip(body, () => layer(c, e.l, e.i, boil, t, o.skinInk))]);
  ops.push([-1, () => {
    p.clip(body, () => { c.fillStyle = 'rgba(255,255,255,.4)'; c.beginPath(); c.ellipse(-34, -34, 7, 14, 0.75, 0, 7); c.fill(); }); p.paint(body, { lw: 4 });
    if (o.face && !has('eyes') && !has('mouth')) return o.face(p);
    if (!has('eyes')) for (const s of [-1, 1]) { if (sin(t * 1.1) > 0.985) p.line([[s * 17 - 6, -10], [s * 17 + 6, -10]], 3.4); else { p.dot(s * 17, -10, 5.4); p.dot(s * 17 - 1.8, -12, 1.8, '#fff'); } }
    if (!has('mouth')) p.line([[-9, 7], [0, 13], [9, 7]], 3.4);
  }]);
  for (const e of on) if (!e.l.back && e.cat !== 'skin') ops.push([e.i, () => layer(c, e.l, e.i, boil, t)]);
  const breathe = o.calm ? 0 : sin(t * 2.4) * 0.012, k = o.cut ? ops.findIndex((x) => x[0] === o.cut!.at) : -1;
  c.save(); c.scale(1 + breathe, 1 - breathe);
  for (const [i, x] of ops.entries()) if (!o.cut || (o.cut.part === 'self' ? i === k : o.cut.part === 'under' ? i < k : i > k)) x[1]();
  c.restore();
}

export type Edges = [left: number, top: number, right: number, bottom: number];
/** Space taken by the body of a form, for whoever has to frame it. The flagellum is not counted: see `spermExtent`. */
export function extent(b: Body, bare = false, form: Form = 'creature'): Edges {
  let l = -76, t = -72, r = 76, d = form === 'creature' ? groundOf(b) + 11 : 72;
  for (const k of b.layers) {
    const p = partOf(k.p); if (!wears(form, k) || k.hide || p.cat === 'skin' || (bare && p.cat === 'aura')) continue;
    const [w, h] = p.box, up = UP.has(p.cat) || p.id === 201 || p.id === 200 ? 1 : 0, dn = isLeg(p) ? 1 : 0, cs = cos(k.r), sn = sin(k.r);
    for (const s of k.pair ? [1, -1] : [1]) for (const [x, y] of [[-w, up ? -h : -h], [w, -h], [-w, up ? h * 0.15 : h], [w, up ? h * 0.15 : h]]) {
      const Y = dn ? max(y, -10) : y, X = k.flip ? -x : x, a = (k.x + (X * cs - Y * sn) * k.s * 0.92) * s, z = k.y + (X * sn + Y * cs) * k.s * 0.92;
      l = min(l, a); r = max(r, a); t = min(t, z); d = max(d, z);
    }
  }
  return [max(l, -260), max(t, -260), min(r, 260), min(d, 230)];
}
const UP = new Set(['hat', 'top']);
/** Room that surely holds every stroke of a body without its aura, however far its parts were moved or enlarged. A few drawings overflow their frame, hence the margin. */
export function reach(b: Body, form: Form): Edges {
  let l = -90, t = -90, r = 90, d = 90;
  for (const k of b.layers) {
    const p = partOf(k.p); if (!wears(form, k) || k.hide || p.cat === 'skin' || p.cat === 'aura') continue;
    const w = (p.box[0] * 1.1 + 14) * k.s, h = (p.box[1] * 1.1 + 14) * k.s, cs = abs(cos(k.r)), sn = abs(sin(k.r)), W = w * cs + h * sn + 6, H = w * sn + h * cs + 6;
    for (const x of k.pair ? [k.x, -k.x] : [k.x]) { l = min(l, x - W); r = max(r, x + W); } t = min(t, k.y - H); d = max(d, k.y + H);
  }
  return [l, t, r, d];
}

/** New parts get smaller as the creature gets busier: early features stay big, late ones become details. */
export const sizeAt = (n: number) => max(0.36, 1 / (1 + n / 36));

/** Colours that get along with the egg: its own, a neighbour and two opposites. */
export const palette = (b: Egg): number[] => { const h = b.col % 12; return [b.col, (h + 5) % 12, (h + 7) % 12, (h + 2) % 12, 12 + ((h + 4) % 8)]; };

/** Finds a natural place for a new part, away from what is already there and from the face. */
export function settle(b: Body, p: Part, seed: number, tint?: number): Layer {
  const R = mulberry((seed ^ (p.id * 7919)) >>> 0), n = b.layers.length, same = b.layers.filter((l) => partOf(l.p).cat === p.cat);
  const whole = p.cat === 'aura' || (p.cat === 'skin' && !same.length), s = whole ? 1 : p.cat === 'skin' ? max(0.42, sizeAt(n)) * 0.8 : sizeAt(n) * (0.92 + R() * 0.16);
  const pal = palette(b), c = tint ?? (p.tints.length && R() < 0.6 ? p.tints[(R() * p.tints.length) | 0] : p.cat === 'skin' ? pal[1 + ((R() * 4) | 0)] : pal[(R() * 5) | 0]);
  const vs = variantsOf(p.id), out: Layer = { p: p.id, v: vs[(R() * vs.length) | 0], c, x: 0, y: 0, s, r: 0, flip: false, back: p.back, hide: false, pair: p.pair };
  const near = b.layers.filter((l) => { const k = partOf(l.p).cat; return k !== 'aura' && k !== 'skin' && l.back === p.back; });
  const spots: [number, number, number][] = restsOf(p).map(([x, y, r = 0]) => { const k = EDGE.has(p.cat) ? rim(b.shape, Math.atan2(y, x)) / 62 : 1; return [x * k, y * k, r]; }), first = spots.length;
  // A busy creature also gets parts in unexpected places.
  if (n > 7 && !whole && p.cat !== 'hat') for (let i = 0; i < 18; i++) {
    const [f, g] = ZONE[p.cat] ?? [0, 1], a = -Math.PI / 2 + (f + R() * (g - f)) * Math.PI * (p.pair || R() < 0.5 ? 1 : -1), k = rim(b.shape, a) * (EDGE.has(p.cat) ? 0.86 + R() * 0.16 : 0.45 + R() * 0.62); spots.push([cos(a) * k, sin(a) * k, 0]);
  }
  let best = -1e9;
  for (const [i, [x, y, r]] of spots.entries()) {
    let d = 60;
    for (const [j, l] of near.entries()) { const o = partOf(l.p), face = o.cat === 'eyes' || o.cat === 'mouth', g = (o.cat === p.cat ? 1 : face ? (j < 4 ? 0.75 : 1.1) : 1.9) / (0.4 + l.s * 0.6); d = min(d, Math.hypot(l.x - x, l.y - y) * g); if (l.pair) d = min(d, Math.hypot(-l.x - x, l.y - y) * g); }
    const score = d - (i < first ? i * 4 : 9) + R() * 5; if (score > best) { best = score; out.x = x; out.y = y; out.r = r; }
  }
  if (p.cat === 'hat' && same.length) { // hats pile up
    let top = 1e9, hx = 0; for (const l of same) { const y = l.y - partOf(l.p).box[1] * l.s * 0.74; if (y < top) { top = y; hx = l.x; } } out.y = max(-150, top + 6); out.x = hx + (R() - 0.5) * 6; out.r = (R() - 0.5) * 0.16;
  } else if (n > 6 && !whole) { out.x += (R() - 0.5) * 7; out.y += (R() - 0.5) * 7; out.r += (R() - 0.5) * 0.24; }
  if (!p.pair && p.cat === 'tail' && p.id !== 168 && R() < 0.5) { out.x = -out.x; out.flip = true; }
  return out;
}
/** Where extra parts may grow, from the top (0) to the bottom (1). */
const ZONE: Partial<Record<Part['cat'], [number, number]>> = { top: [0.02, 0.4], arms: [0.25, 0.75], legs: [0.72, 0.98], wings: [0.15, 0.7], tail: [0.45, 0.85], mouth: [0.3, 1], hair: [0.1, 1], body: [0.05, 0.6] };
const EDGE = new Set(['top', 'hat', 'arms', 'legs', 'tail', 'wings']);

export const plainEgg = (seed: number): Egg => { const R = mulberry(seed >>> 0); return { shape: (R() * SHAPES) | 0, col: (R() * 26) | 0, seed: (R() * 65535) | 0, home: 0 }; };
