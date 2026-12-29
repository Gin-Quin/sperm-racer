// Creatures and their sperms on the page: breathing, blinking, redrawn by hand a few times per second.
import { unpackBody, type Body, type Layer } from '../../shared/beast';
import { unpackGenome, type Genome } from '../../shared/genes';
import { live } from '../dom';
import { habitat } from '../draw/habitat';
import { INK, Pen, type C2 } from '../draw/ink';
import { drawBody, extent, groundOf } from './draw';
import { isLeg, type Form } from './forms';
import { TINTS, type Part } from './kit';
import { ofCat, partOf } from './parts';
import type { Cat } from './kit';
import { CAT_TXT } from './parts';
import { drawOwn, idle, spermExtent, tilt } from './sperm';

/** Scale and offset, and the height of the ground, in pixels. */
export interface Frame { s: number; x: number; y: number; ground: number }
export interface FrameOpts { pad?: number; /** Line of the ground. */ floor?: number; /** Room kept above, for the notch. */ top?: number; bare?: boolean; form?: Form; /** Mutations: only the sperm needs them. */ genome?: Genome }
/** Makes a creature fit a w x h box, its feet on the ground, or a sperm, hovering in front of it. */
export function frameOf(b: Body, w: number, h: number, o: FrameOpts = {}): Frame {
  const { pad = 8, floor, top = 0 } = o, cap = Math.min(w, h) / 165, half = w / 2 - pad;
  if (o.form === 'sperm') {
    const [l, t, r, d] = spermExtent(b, o.genome ?? {}, o.bare), under = h - (floor ?? h), low = floor === undefined ? h - pad : floor + under * 0.2, s = Math.min(half / Math.max(-l, r), (low - pad - top) / (d - t), cap);
    return { s, x: w / 2, y: low - d * s, ground: floor === undefined ? low : floor + under * 0.36 };
  }
  const [l, t, r, d] = extent(b, o.bare), g = groundOf(b), under = floor === undefined ? h - pad : floor;
  const s = Math.min(half / Math.max(-l, r, 60), floor === undefined ? (h - pad * 2) / (d - t) : Math.min((floor - pad - top) / (g - t), (h - pad * 0.3 - floor) / Math.max(1, d - g)), cap), y = floor === undefined ? under - d * s : floor - g * s;
  return { s, x: w / 2, y, ground: y + g * s };
}
/** What a form casts on the ground: a sperm is thinner, and higher up. */
export function castShadow(c: C2, f: Frame, form: Form) { const k = form === 'sperm' ? 0.55 : 1; c.fillStyle = `rgba(32,18,63,${0.2 * (k + 1) / 2})`; c.beginPath(); c.ellipse(f.x, f.ground, 72 * k * f.s, 10.5 * k * f.s, 0, 0, 7); c.fill(); }
export interface ViewOpts { still?: boolean; /** Draws the habitat behind. */ home?: boolean; pad?: number; /** Room kept above, for the notch. */ top?: number; bare?: boolean; /** Time of the still picture. */ at?: number; cls?: string; /** The creature, unless told otherwise. */ form?: () => Form; /** Mutations, as they travel. */ genes?: () => string | undefined }

const canvas = (w: number, h: number, d: number) => { const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(w * d)); cv.height = Math.max(1, Math.round(h * d)); return cv; };
/** Busy creatures are drawn once in a few poses, then only swing between them: phones stay cool. */
const BUSY = 9, POSES = 6;
/** A canvas that shows a creature, or its sperm, and follows its changes. */
export function beastView(w: number, h: number, get: () => string, o: ViewOpts = {}) {
  let key = '', b: Body, g: Genome = {}, f: Frame, back: HTMLCanvasElement | null = null, bufs: HTMLCanvasElement[] = [], tick = -1, born = 0;
  const floor = o.home ? h * 0.8 : undefined, cv = live(w, h, (c, t, boil) => {
    const d = c.canvas.width / w, pack = get(), form = o.form?.() ?? 'creature', genes = o.genes?.() ?? '', k = `${form} ${genes} ${pack}`;
    if (k !== key) { if (key) born = t; key = k; b = unpackBody(pack); g = unpackGenome(genes); f = frameOf(b, w, h, { pad: o.pad ?? 6, floor, bare: o.bare, top: o.top, form, genome: g }); tick = -1; bufs = []; if (o.home) { back = canvas(w, h, d); const x = back.getContext('2d')!; x.scale(d, d); habitat(x, w, h, b.home, floor); } }
    const busy = b.layers.length > BUSY, n = o.still ? 0 : Math.floor(t * (busy ? 6 : 11)), q = n % (POSES * 2 - 2), i = busy ? (q < POSES ? q : POSES * 2 - 2 - q) : 0, at = o.still ? o.at ?? 1.3 : busy ? 1.3 + i / 6 : n / 11;
    if (busy ? !bufs[i] : n !== tick) { tick = n; const x = (bufs[i] ??= canvas(w, h, d)).getContext('2d')!; x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, w, h); x.translate(f.x, f.y); x.scale(f.s, f.s); drawBody(x, b, form, { t: at, calm: true, bare: o.bare }); }
    c.translate(-w / 2, -h / 2); if (back) c.drawImage(back, 0, 0, w, h);
    const e = Math.max(0, 1 - (t - born) / 0.55), pop = born && e ? Math.sin(e * 9) * e * 0.12 : 0;
    if (form === 'sperm') { // the flagellum never stops, and the body follows it
      const swim = idle(o.still ? at : t); if (o.home) castShadow(c, f, form);
      c.translate(f.x, f.y + (o.still ? 0 : Math.sin(t * 2.1) * h * 0.006)); c.scale(1 + pop, 1 - pop); c.save(); c.scale(f.s, f.s); drawOwn(c, b, g, swim, o.still ? 0 : boil); c.restore();
      c.rotate(tilt(swim.lean)); c.translate(-f.x, -f.y); c.drawImage(bufs[i], 0, 0, w, h); return;
    }
    const gy = f.ground, br = o.still ? 0 : Math.sin(t * 2.4) * 0.012; castShadow(c, f, form);
    c.translate(f.x, gy); c.scale(1 + br + pop, 1 - br - pop); c.translate(-f.x, -gy); c.drawImage(bufs[i], 0, 0, w, h);
  }, o.still); if (o.cls) cv.classList.add(o.cls); return cv;
}

/** One part alone, framed to fill the box. */
export function drawPart(c: C2, p: Part, l: Pick<Layer, 'v' | 'c'>, size: number, t: number, boil: number) {
  const [w, h] = p.box, two = p.pair && p.cat === 'eyes', bw = p.cat === 'skin' ? 66 : two ? w * 2.1 : p.pair && p.cat !== 'body' ? Math.max(w * 0.62, h * 0.62) : w, up = p.cat === 'hat' || p.cat === 'top', bh = p.cat === 'skin' ? 66 : up ? h * 0.62 : isLeg(p) ? h * 0.62 : h, s = Math.min((size * 0.46) / bw, (size * 0.46) / bh, size / 40);
  c.save(); c.scale(s, s); if (up) c.translate(0, h * 0.44); if (isLeg(p)) c.translate(0, -h * 0.42); if (p.pair && !two) c.translate(-w * 0.34, 0);
  if (p.cat === 'skin') { c.beginPath(); c.arc(0, 0, 60, 0, 7); c.fillStyle = '#ffd9b8'; c.fill(); c.save(); c.clip(); }
  for (const k of two ? [-1, 1] : [1]) { c.save(); c.translate(k * (two ? w * 1.05 : 0), 0); if (k < 0) c.scale(-1, 1); const pen = new Pen(c, p.id * 7, boil, INK, 0.6); pen.lk = Math.min(1.8, Math.max(0.8, s ** -0.5)); p.draw(pen, TINTS[l.c], l.v, t); c.restore(); }
  if (p.cat === 'skin') { c.restore(); new Pen(c, 5, boil).blob(0, 0, 60, 60, { lw: 4 }); }
  c.restore();
}
export const partView = (size: number, p: Part, l: Pick<Layer, 'v' | 'c'>, still = false) => live(size, size, (c, t, boil) => drawPart(c, p, l, size, still ? 1.3 : t, still ? 0 : boil), still);
/** Emblem of a drawer of parts. */
export function catView(size: number, k: Cat, still = true) { const p = ofCat(k).find((x) => x.id === CAT_TXT[k].icon) ?? ofCat(k)[0]; return partView(size, p, { v: 0, c: p.tints[0] ?? 0 }, still); }
export { partOf };
