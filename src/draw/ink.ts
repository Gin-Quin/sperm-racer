// Hand-drawn look: wobbly ink outlines, fills printed slightly off register, halftone dots.
import { n2 } from '../../shared/rng';

export const INK = '#20123f';
export const DISPLAY = 'Shrikhand, Georgia, serif', BODY = '"Grandstander Variable", "Comic Sans MS", sans-serif';
export type C2 = CanvasRenderingContext2D;
export type P = [number, number];

export interface Paint { f?: string; s?: string | false; lw?: number; dots?: string; dr?: number; off?: number; a?: number }

const patterns = new Map<string, CanvasPattern>();
/** Two dots by two, on a square of `px` pixels that repeats without a seam. */
function tile(color: string, r: number, grid: number, px: number, back = ''): CanvasPattern {
  const cv = document.createElement('canvas'), c = cv.getContext('2d')!, g = grid * 2; cv.width = cv.height = px; c.scale(px / g, px / g);
  if (back) { c.fillStyle = back; c.fillRect(0, 0, g, g); } c.fillStyle = color;
  for (const [x, y] of [[0, 0], [grid, grid], [g, 0], [0, g], [g, g]]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
  return c.createPattern(cv, 'repeat')!;
}
/** Halftone screen: `r` is the dot radius on a 7px grid. */
export function dots(color: string, r = 1.7, grid = 7): CanvasPattern {
  const k = `${color}|${r}|${grid}`; let p = patterns.get(k);
  if (!p) { patterns.set(k, (p = tile(color, r, grid, Math.round(grid * 6)))); p.setTransform(new DOMMatrix().scale(1 / 3)); }
  return p;
}
/** Pixels for each unit, even when the picture is turned over. */
export const scaleOf = (c: C2) => Math.abs(c.getTransform().a) || 1;
/** The same screen on a solid colour, for the big surfaces of a race, moved by (x, y). One pixel of the tile is one pixel of the phone: it paints ten times faster. */
export function floorDots(c: C2, color: string, back: string, r: number, grid: number, x = 0, y = 0): CanvasPattern {
  const q = scaleOf(c), px = Math.max(4, Math.round(grid * 2 * q)), k = `${color}|${r}|${grid}|${back}|${px}`, at = (v: number) => (Math.round(v * q) % px) / q; let p = patterns.get(k);
  if (!p) patterns.set(k, (p = tile(color, r, grid, px, back)));
  p.setTransform(new DOMMatrix([1 / q, 0, 0, 1 / q, at(x), at(y)])); return p;
}

/** Boil frame: drawings redraw themselves about seven times per second. */
export const boilAt = (t: number) => Math.floor(t * 7) % 3;

export class Pen {
  private n = 0;
  /** Thickens the ink of drawings that are going to be shrunk. */
  lk = 1;
  offset = 1.3;
  constructor(public c: C2, public seed = 1, public boil = 0, public ink = INK, public jit = 0.7) {}

  private j(i: number, amp: number) { return (n2(this.seed * 131 + this.n * 37 + i, 7) - 0.5) * 2 * amp; }
  private b(i: number) { return (n2(this.seed * 17 + this.n * 53 + i, 100 + this.boil) - 0.5) * 2 * this.jit; }

  /** Smooth path through points. */
  curve(pts: P[], closed: boolean): Path2D {
    this.n++;
    const q = pts.map(([x, y], i) => [x + this.b(i * 2), y + this.b(i * 2 + 1)] as P), p = new Path2D(), L = q.length;
    if (closed) {
      const m = (a: P, b: P): P => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      p.moveTo(...m(q[L - 1], q[0]));
      for (let i = 0; i < L; i++) p.quadraticCurveTo(q[i][0], q[i][1], ...m(q[i], q[(i + 1) % L]));
      p.closePath();
    } else {
      p.moveTo(q[0][0], q[0][1]);
      for (let i = 1; i < L - 1; i++) p.quadraticCurveTo(q[i][0], q[i][1], (q[i][0] + q[i + 1][0]) / 2, (q[i][1] + q[i + 1][1]) / 2);
      p.lineTo(q[L - 1][0], q[L - 1][1]);
    }
    return p;
  }
  /** Straight-edged path, for pointy things. */
  edges(pts: P[], closed = true): Path2D {
    this.n++;
    const p = new Path2D();
    pts.forEach(([x, y], i) => { const X = x + this.b(i * 2), Y = y + this.b(i * 2 + 1); if (i) p.lineTo(X, Y); else p.moveTo(X, Y); });
    if (closed) p.closePath();
    return p;
  }
  paint(p: Path2D, o: Paint) {
    const c = this.c, off = o.off ?? this.offset;
    if (o.a !== undefined) { c.save(); c.globalAlpha *= o.a; }
    if (o.f || o.dots) {
      c.translate(off, off * 0.8);
      if (o.f) { c.fillStyle = o.f; c.fill(p); }
      if (o.dots) { c.fillStyle = dots(o.dots, o.dr); c.fill(p); }
      c.translate(-off, -off * 0.8);
    }
    if (o.s !== false && (o.lw ?? 3) > 0) { c.strokeStyle = o.s ?? this.ink; c.lineWidth = (o.lw ?? 3) * (o.s === undefined || o.s === this.ink ? this.lk : 1); c.lineJoin = c.lineCap = 'round'; c.stroke(p); }
    if (o.a !== undefined) c.restore();
    return p;
  }
  blob(x: number, y: number, rx: number, ry: number, o: Paint & { n?: number; w?: number; rot?: number } = {}) {
    const n = o.n ?? 10, w = o.w ?? 0.045, rot = o.rot ?? 0, pts: P[] = [], k = 1 / (0.5 + 0.5 * Math.cos(Math.PI / n));
    const cr = Math.cos(rot), sr = Math.sin(rot);
    this.n++;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, m = (1 + this.j(i, w)) * Math.min(k, 1.05), px = Math.cos(a) * rx * m, py = Math.sin(a) * ry * m;
      pts.push([x + px * cr - py * sr, y + px * sr + py * cr]);
    }
    return this.paint(this.curve(pts, true), o);
  }
  shape(pts: P[], o: Paint = {}) { return this.paint(this.curve(pts, true), o); }
  poly(pts: P[], o: Paint = {}) { return this.paint(this.edges(pts), o); }
  line(pts: P[], lw = 3, s: string = this.ink) { return this.paint(this.curve(pts, false), { s, lw }); }
  /** Inked stroke with a coloured core. */
  limb(pts: P[], lw: number, f: string, edge = 3) {
    const p = this.curve(pts, false), c = this.c;
    c.lineJoin = c.lineCap = 'round';
    c.strokeStyle = this.ink; c.lineWidth = lw + edge * 2 * this.lk; c.stroke(p);
    c.strokeStyle = f; c.lineWidth = lw; c.stroke(p);
  }
  /** Tapered ribbon along a centre line. */
  ribbon(pts: P[], w: (f: number) => number, o: Paint = {}) {
    const L: P[] = [], R: P[] = [], n = pts.length;
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
      const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, h = w(i / (n - 1)) / 2;
      L.push([pts[i][0] - (dy / d) * h, pts[i][1] + (dx / d) * h]); R.push([pts[i][0] + (dy / d) * h, pts[i][1] - (dx / d) * h]);
    }
    return this.paint(this.curve([...L, ...R.reverse()], true), o);
  }
  dot(x: number, y: number, r: number, f: string = this.ink) { this.c.fillStyle = f; this.c.beginPath(); this.c.arc(x, y, r, 0, 7); this.c.fill(); }
  star(x: number, y: number, r: number, o: Paint & { n?: number; in?: number; rot?: number } = {}) {
    const n = o.n ?? 5, pts: P[] = [];
    for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2 + (o.rot ?? 0), R = i % 2 ? r * (o.in ?? 0.48) : r; pts.push([x + Math.cos(a) * R, y + Math.sin(a) * R]); }
    return this.poly(pts, o);
  }
  clip(p: Path2D, f: () => void) { this.c.save(); this.c.clip(p); f(); this.c.restore(); }
}

// ------------------------------------------------------------------ sprites
interface Sprite { frames: (HTMLCanvasElement | undefined)[]; w: number; h: number }
const cache = new Map<string, Sprite>();
let res = 2, spent = 0;
export function setSpriteRes(r: number) { if (Math.abs(r - res) > 0.01) { res = r; cache.clear(); } }
let place = '';
/** Forgets the drawings of the previous world (their keys start with '@'): every world has its own colours. Old racers go too, once there are many. */
export function enterWorld(id: string) {
  if (id === place) return; place = id; let beasts = 0; for (const k of cache.keys()) if (k.startsWith('beast')) beasts++;
  for (const k of cache.keys()) if (k[0] === '@' || (beasts > 44 && k.startsWith('beast'))) cache.delete(k); patterns.clear();
}
/** To be called before each picture: big drawings share a small time allowance per frame. */
export function newFrame() { spent = 0; }

/** Draws a cached, boiling sprite centred on (0,0) of the current transform. `hi`: extra sharpness. `late`: may show up a few frames late rather than hold everything back. */
export function sprite(c: C2, key: string, w: number, h: number, boil: number, draw: (p: Pen, c: C2) => void, hi = 1, late = false) {
  let s = cache.get(key); if (!s) cache.set(key, (s = { frames: [], w, h }));
  const i = ((boil % 3) + 3) % 3; let f = s.frames[i];
  if (!f && late && spent > 5) { f = s.frames[(i + 1) % 3] ?? s.frames[(i + 2) % 3]; if (!f) return; }
  if (!f) {
    const t0 = performance.now(), q = res * hi, cv = document.createElement('canvas'); cv.width = Math.ceil(w * q); cv.height = Math.ceil(h * q);
    const x = cv.getContext('2d')!; x.scale(q, q); x.translate(w / 2, h / 2);
    let seed = 0; for (let k = 0; k < key.length; k++) seed = (seed * 31 + key.charCodeAt(k)) % 9973;
    draw(new Pen(x, seed, i), x); s.frames[i] = f = cv; spent += performance.now() - t0;
  }
  c.drawImage(f, -s.w / 2, -s.h / 2, s.w, s.h);
}
