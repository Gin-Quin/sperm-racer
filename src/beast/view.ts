// Creatures on the page: breathing, blinking, redrawn by hand a few times per second.
import { unpackBody, type Body, type Layer } from '../../shared/beast';
import { live } from '../dom';
import { habitat } from '../draw/habitat';
import { INK, Pen, type C2 } from '../draw/ink';
import { drawBeast, extent, groundOf } from './draw';
import { TINTS, type Part } from './kit';
import { ofCat, partOf } from './parts';
import type { Cat } from './kit';
import { CAT_TXT } from './parts';

export interface Frame { s: number; x: number; y: number }
/** Scale and offset that make a creature fit a w x h box, its feet on the line at `floor`, clear of the first `top` pixels. */
export function frameOf(b: Body, w: number, h: number, pad = 8, floor?: number, bare = false, top = 0): Frame {
  const [l, t, r, d] = extent(b, bare), g = groundOf(b), under = floor === undefined ? h - pad : floor, half = w / 2 - pad;
  const s = Math.min(half / Math.max(-l, r, 60), floor === undefined ? (h - pad * 2) / (d - t) : Math.min((floor - pad - top) / (g - t), (h - pad * 0.3 - floor) / Math.max(1, d - g)), Math.min(w, h) / 165);
  return { s, x: w / 2, y: floor === undefined ? under - d * s : floor - g * s };
}
export interface ViewOpts { still?: boolean; /** Draws the habitat behind. */ home?: boolean; pad?: number; /** Room kept above, for the notch. */ top?: number; bare?: boolean; /** Time of the still picture. */ at?: number; cls?: string }

const canvas = (w: number, h: number, d: number) => { const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(w * d)); cv.height = Math.max(1, Math.round(h * d)); return cv; };
/** Busy creatures are drawn once in a few poses, then only swing between them: phones stay cool. */
const BUSY = 9, POSES = 6;
/** A canvas that shows a creature and follows its changes. */
export function beastView(w: number, h: number, get: () => string, o: ViewOpts = {}) {
  let key = '', b: Body, f: Frame, back: HTMLCanvasElement | null = null, bufs: HTMLCanvasElement[] = [], tick = -1, born = 0;
  const floor = o.home ? h * 0.8 : undefined, cv = live(w, h, (c, t) => {
    const d = c.canvas.width / w, pack = get();
    if (pack !== key) { if (key) born = t; key = pack; b = unpackBody(pack); f = frameOf(b, w, h, o.pad ?? 6, floor, o.bare, o.top); tick = -1; bufs = []; if (o.home) { back = canvas(w, h, d); const x = back.getContext('2d')!; x.scale(d, d); habitat(x, w, h, b.home, floor); } }
    const busy = b.layers.length > BUSY, n = o.still ? 0 : Math.floor(t * (busy ? 6 : 11)), q = n % (POSES * 2 - 2), i = busy ? (q < POSES ? q : POSES * 2 - 2 - q) : 0;
    if (busy ? !bufs[i] : n !== tick) { tick = n; const x = (bufs[i] ??= canvas(w, h, d)).getContext('2d')!; x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, w, h); x.translate(f.x, f.y); x.scale(f.s, f.s); drawBeast(x, b, { t: o.still ? o.at ?? 1.3 : busy ? 1.3 + i / 6 : n / 11, float: true, calm: true, bare: o.bare }); }
    c.translate(-w / 2, -h / 2); if (back) c.drawImage(back, 0, 0, w, h);
    const gy = f.y + groundOf(b) * f.s, e = Math.max(0, 1 - (t - born) / 0.55), pop = born && e ? Math.sin(e * 9) * e * 0.12 : 0, br = o.still ? 0 : Math.sin(t * 2.4) * 0.012;
    c.fillStyle = 'rgba(32,18,63,.2)'; c.beginPath(); c.ellipse(f.x, gy, 72 * f.s, 10.5 * f.s, 0, 0, 7); c.fill();
    c.translate(f.x, gy); c.scale(1 + br + pop, 1 - br - pop); c.translate(-f.x, -gy); c.drawImage(bufs[i], 0, 0, w, h);
  }, o.still); if (o.cls) cv.classList.add(o.cls); return cv;
}

/** One part alone, framed to fill the box. */
export function drawPart(c: C2, p: Part, l: Pick<Layer, 'v' | 'c'>, size: number, t: number, boil: number) {
  const [w, h] = p.box, two = p.pair && p.cat === 'eyes', bw = p.cat === 'skin' ? 66 : two ? w * 2.1 : p.pair && p.cat !== 'body' ? Math.max(w * 0.62, h * 0.62) : w, up = p.cat === 'hat' || p.cat === 'top', bh = p.cat === 'skin' ? 66 : up ? h * 0.62 : p.cat === 'legs' ? h * 0.62 : h, s = Math.min((size * 0.46) / bw, (size * 0.46) / bh, size / 40);
  c.save(); c.scale(s, s); if (up) c.translate(0, h * 0.44); if (p.cat === 'legs') c.translate(0, -h * 0.42); if (p.pair && !two) c.translate(-w * 0.34, 0);
  if (p.cat === 'skin') { c.beginPath(); c.arc(0, 0, 60, 0, 7); c.fillStyle = '#ffd9b8'; c.fill(); c.save(); c.clip(); }
  for (const k of two ? [-1, 1] : [1]) { c.save(); c.translate(k * (two ? w * 1.05 : 0), 0); if (k < 0) c.scale(-1, 1); const pen = new Pen(c, p.id * 7, boil, INK, 0.6); pen.lk = Math.min(1.8, Math.max(0.8, s ** -0.5)); p.draw(pen, TINTS[l.c], l.v, t); c.restore(); }
  if (p.cat === 'skin') { c.restore(); new Pen(c, 5, boil).blob(0, 0, 60, 60, { lw: 4 }); }
  c.restore();
}
export const partView = (size: number, p: Part, l: Pick<Layer, 'v' | 'c'>, still = false) => live(size, size, (c, t, boil) => drawPart(c, p, l, size, still ? 1.3 : t, still ? 0 : boil), still);
/** Emblem of a drawer of parts. */
export function catView(size: number, k: Cat, still = true) { const p = ofCat(k).find((x) => x.id === CAT_TXT[k].icon) ?? ofCat(k)[0]; return partView(size, p, { v: 0, c: p.tints[0] ?? 0 }, still); }
export { partOf };
