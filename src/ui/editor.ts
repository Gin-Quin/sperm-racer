// The workbench: one layer of a creature follows the fingers while everything else stays put.
import type { Body, Layer } from '../../shared/beast';
import type { Genome } from '../../shared/genes';
import { drawBody, extent, groundOf } from '../beast/draw';
import { isLeg, wears, type Form } from '../beast/forms';
import { partOf } from '../beast/parts';
import { drawOwn, idle, spermExtent } from '../beast/sperm';
import { castShadow } from '../beast/view';
import { live } from '../dom';
import { boilAt, INK } from '../draw/ink';

export interface Editor { cv: HTMLCanvasElement; /** Shows a creature and hands over one of its layers, -1 for none. */ set(b: Body, at: number): void; /** The layer changed from outside. */ touch(): void; pop(): void }
interface Opts { /** The form on the bench. A layer that it does not wear cannot be held. */ view?: { form: Form }; /** Mutations, for the sperm. */ genome?: Genome; /** Room kept for the title. */ top?: number; onMove?(): void; /** Somebody tapped another layer. */ onPick?(i: number): void }
export const S_MIN = 0.16, S_MAX = 3.2, REACH = 175;
const { cos, sin, abs, max, min, hypot, atan2, PI } = Math, clamp = (v: number, a: number, b: number) => max(a, min(b, v));

/** Frame of a layer, in its own units: left, top, right, bottom. */
function boxOf(l: Layer): [number, number, number, number] { const p = partOf(l.p), [w, h] = p.box, up = p.cat === 'hat' || p.cat === 'top'; return [-w, isLeg(p) ? -10 : -h, w, up ? h * 0.15 : h]; }
/** Layer under a point of the body, the one on top first. Tapping again digs deeper. */
export function layerAt(b: Body, x: number, y: number, now: number, form: Form): number {
  const hit: [number, number][] = [];
  b.layers.forEach((l, i) => {
    if (l.hide || !wears(form, l)) return; const p = partOf(l.p), [a, t, r, d] = boxOf(l), deep = p.cat === 'aura' ? -3000 : p.cat === 'skin' ? -2000 : l.back ? -1000 : 0;
    if (p.cat === 'skin' && hypot(x, y) > 70) return;
    for (const s of l.pair ? [1, -1] : [1]) { const dx = x * s - l.x, dy = y - l.y, c = cos(-l.r), n = sin(-l.r), u = ((dx * c - dy * n) / l.s) * (l.flip ? -1 : 1), v = (dx * n + dy * c) / l.s, k = max(1, 13 / (l.s * max(r, d))); if (u > a * k && u < r * k && v > t * k && v < d * k) { hit.push([i, deep + i]); return; } }
  });
  hit.sort((p, q) => q[1] - p[1]); const k = hit.findIndex(([i]) => i === now); return hit.length ? hit[(k + 1) % hit.length][0] : -1;
}

export function editor(w: number, h: number, o: Opts = {}): Editor {
  let body: Body = { shape: 0, col: 0, seed: 0, home: 0, layers: [] }, at = -1, dirty = true, tick = -1, born = -9, clock = 0, snap = 0, lit = -9;
  const top = o.top ?? 46, f = { s: 0, x: w / 2, y: h / 2 }, seen = { s: 1, x: 0, y: 0 }, touches = new Map<number, [number, number]>(), bufs: HTMLCanvasElement[] = [];
  let grip: { x: number; y: number; a: number; d: number; l: Layer; m: number; turn: boolean; t: number; far: number } | null = null;
  const form = () => o.view?.form ?? 'creature', genome = o.genome ?? {}, cur = () => { const l = body.layers[at] as Layer | undefined; return l && wears(form(), l) ? l : undefined; };
  let was: Form = form();

  const aim = () => { const [l, t, r, d] = form() === 'sperm' ? spermExtent(body, genome) : extent(body), T = min(t - 16, -128), B = max(d + 8, 138), half = max(-l + 14, r + 14, 116), s = min((w / 2) / half, (h - top) / (B - T)); return { s, x: w / 2, y: top + (h - top - (T + B) * s) / 2 }; };
  const corner = (l: Layer): [number, number] => { const [, , r, d] = boxOf(l), u = (l.flip ? -r : r) * l.s, v = d * l.s, X = f.x + (l.x + u * cos(l.r) - v * sin(l.r)) * f.s, Y = f.y + (l.y + u * sin(l.r) + v * cos(l.r)) * f.s; return [clamp(X + 8, 22, w - 22), clamp(Y + 8, 22, h - 22)]; };

  const cv = live(w, h, (c, t) => {
    clock = t; const d = c.canvas.width / w, shape = form(); if (shape !== was) { was = shape; dirty = true; born = t; } const to = aim(), l = cur();
    if (!f.s) Object.assign(f, to); else if (!touches.size) { const k = 0.2; f.s += (to.s - f.s) * k; f.x += (to.x - f.x) * k; f.y += (to.y - f.y) * k; }
    // What lies under and over the layer is only redrawn a few times per second: the finger always gets a fluid picture.
    const many = body.layers.length, fps = many > 40 ? 0.7 : many > 14 ? 3 : 10, n = Math.floor(t * fps), T = n / fps;
    if (dirty || (n !== tick && !(touches.size && many > 14))) {
      dirty = false; tick = n; Object.assign(seen, f);
      for (const [i, part] of (['under', 'over'] as const).entries()) {
        const b = (bufs[i] ??= Object.assign(document.createElement('canvas'), { width: c.canvas.width, height: c.canvas.height })), x = b.getContext('2d')!; x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, w, h);
        if (i && !l) continue; x.translate(f.x, f.y); x.scale(f.s, f.s); drawBody(x, body, shape, { t: T, calm: true, cut: l ? { at, part } : undefined });
      }
    }
    c.translate(-w / 2, -h / 2);
    // Spotlight
    c.save(); c.translate(f.x, f.y); c.fillStyle = 'rgba(255,243,223,.75)'; for (let i = 0; i < 12; i++) { const a = t * 0.12 + (i * PI) / 6; c.beginPath(); c.moveTo(0, 0); c.lineTo(cos(a) * 900, sin(a) * 900); c.lineTo(cos(a + 0.26) * 900, sin(a + 0.26) * 900); c.fill(); } c.restore();
    const e = max(0, 1 - (t - born) / 0.6), p = e ? sin(e * 10) * e * 0.14 : 0, own = shape === 'sperm', gy = f.y + (own ? spermExtent(body, genome)[3] : groundOf(body)) * f.s;
    castShadow(c, { ...f, ground: gy }, shape);
    c.save(); c.translate(f.x, gy); c.scale(1 + p, 1 - p); c.translate(-f.x, -gy);
    if (own) { c.save(); c.translate(f.x, f.y); c.scale(f.s, f.s); drawOwn(c, body, genome, { ...idle(t), lean: 0 }, boilAt(t)); c.restore(); }
    const old = (i: number) => { const k = f.s / seen.s; c.save(); c.translate(f.x - seen.x * k, f.y - seen.y * k); c.scale(k, k); c.drawImage(bufs[i], 0, 0, w, h); c.restore(); };
    old(0); if (l) { c.save(); c.translate(f.x, f.y); c.scale(f.s, f.s); const u = max(0, 1 - (t - lit) / 0.7), z = 1 + abs(sin(u * 9)) * u * 0.3; if (u) { c.translate(l.pair ? 0 : l.x, l.y); c.scale(z, z); c.translate(l.pair ? 0 : -l.x, -l.y); } drawBody(c, body, shape, { t, boil: boilAt(t), calm: true, cut: { at, part: 'self' } }); c.restore(); old(1); }
    c.restore(); if (l && !l.hide) frame(c, l, t);
  });
  cv.classList.add('bench'); cv.tabIndex = 0;

  function frame(c: CanvasRenderingContext2D, l: Layer, t: number) {
    c.lineJoin = c.lineCap = 'round';
    if (snap && touches.size) { c.strokeStyle = '#a06cf0'; c.lineWidth = 2; c.setLineDash([2, 7]); c.beginPath(); if (snap & 1) { c.moveTo(f.x, 0); c.lineTo(f.x, h); } c.stroke(); c.setLineDash([]); }
    const [a, b, r, d] = boxOf(l);
    for (const s of l.pair ? [1, -1] : [1]) { c.save(); c.translate(f.x + l.x * s * f.s, f.y + l.y * f.s); if (s < 0) c.scale(-1, 1); c.rotate(l.r); const k = l.s * f.s; for (const [col, lw] of [['#fff', 5], [INK, 2.4]] as const) { c.strokeStyle = col; c.lineWidth = lw; c.setLineDash([7, 7]); c.lineDashOffset = -t * 9; c.beginPath(); c.roundRect((l.flip ? -r : a) * k - 5, b * k - 5, (r - a) * k + 10, (d - b) * k + 10, 9); c.globalAlpha = s < 0 ? 0.35 : 0.9; c.stroke(); } c.restore(); }
    const [x, y] = corner(l); c.setLineDash([]); c.save(); c.translate(x, y); c.fillStyle = '#ffc93c'; c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 16, 0, 7); c.fill(); c.stroke(); c.lineWidth = 2.6; c.beginPath(); c.arc(0, 0, 7, -2.6, 0.5); c.stroke(); c.beginPath(); c.moveTo(1.5, 5); c.lineTo(6.6, 3.6); c.lineTo(8.6, 8.4); c.stroke(); c.restore();
  }

  // ---------------------------------------------------------------- fingers
  const spot = (e: PointerEvent): [number, number] => { const b = cv.getBoundingClientRect(); return [((e.clientX - b.left) * w) / b.width, ((e.clientY - b.top) * h) / b.height]; };
  const mean = () => { const l = [...touches.values()], x = l.reduce((a, q) => a + q[0], 0) / l.length, y = l.reduce((a, q) => a + q[1], 0) / l.length; return { x, y, a: l.length > 1 ? atan2(l[1][1] - l[0][1], l[1][0] - l[0][0]) : 0, d: l.length > 1 ? max(12, hypot(l[1][0] - l[0][0], l[1][1] - l[0][1])) : 1 }; };
  const hold = (turn: boolean, was?: typeof grip) => {
    const l = cur(), m = mean(); if (!l) { grip = { ...m, l: {} as Layer, m: 1, turn: false, t: clock, far: 0 }; return; }
    const left = l.pair && (m.x - f.x) * l.x < 0; // holding the mirror image
    if (turn) { const X = f.x + l.x * f.s, Y = f.y + l.y * f.s; m.a = atan2(m.y - Y, m.x - X); m.d = max(8, hypot(m.x - X, m.y - Y)); }
    grip = { ...m, l: { ...l }, m: left && !turn ? -1 : 1, turn, t: was?.t ?? clock, far: was?.far ?? 0 };
  };
  const straight = (r: number) => { const q = Math.round(r / (PI / 2)) * (PI / 2); return abs(r - q) < 0.07 ? q : r; };
  function drag() {
    const l = cur(), g = grip; if (!g) return; let m = mean(); g.far = max(g.far, hypot(m.x - g.x, m.y - g.y)); if (!l || (g.far < 5 && touches.size < 2 && !g.turn)) return;
    if (g.turn) { const X = f.x + l.x * f.s, Y = f.y + l.y * f.s; m = { ...m, a: atan2(m.y - Y, m.x - X), d: max(8, hypot(m.x - X, m.y - Y)) }; }
    if (g.turn || touches.size > 1) { l.r = straight(atan2(sin(g.l.r + (m.a - g.a) * g.m), cos(g.l.r + (m.a - g.a) * g.m))); l.s = clamp((g.l.s * m.d) / g.d, S_MIN, S_MAX); }
    if (!g.turn) {
      let x = clamp(g.l.x + ((m.x - g.x) / f.s) * g.m, -REACH, REACH); const was = snap; snap = !l.pair && abs(x) < 5 ? 1 : 0; if (snap) { x = 0; if (!was) navigator.vibrate?.(6); }
      l.x = x; l.y = clamp(g.l.y + (m.y - g.y) / f.s, -REACH, REACH);
    }
    o.onMove?.();
  }
  cv.addEventListener('pointerdown', (e) => {
    e.preventDefault(); cv.focus({ preventScroll: true }); cv.setPointerCapture(e.pointerId); const p = spot(e), l = cur(); touches.set(e.pointerId, p); if (touches.size > 2) return;
    const [x, y] = l ? corner(l) : [-99, -99]; hold(touches.size === 1 && hypot(p[0] - x, p[1] - y) < 28, grip); if (touches.size === 1) grip!.t = clock;
  });
  cv.addEventListener('pointermove', (e) => { if (!touches.has(e.pointerId)) return; touches.set(e.pointerId, spot(e)); drag(); });
  const up = (e: PointerEvent) => {
    if (!touches.delete(e.pointerId)) return; const g = grip; snap = 0; if (touches.size) return hold(false, g); grip = null;
    if (g && !g.turn && g.far < 6 && clock - g.t < 0.35 && e.type === 'pointerup' && o.onPick) { const [x, y] = spot(e), i = layerAt(body, (x - f.x) / f.s, (y - f.y) / f.s, at, form()); if (i >= 0 && i !== at) o.onPick(i); }
  };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', (e) => { const l = cur(); if (!l) return; e.preventDefault(); if (e.shiftKey) l.r = straight(l.r + Math.sign(e.deltaY || e.deltaX) * 0.12); else l.s = clamp(l.s * Math.exp(-Math.sign(e.deltaY) * 0.06), S_MIN, S_MAX); o.onMove?.(); }, { passive: false });
  cv.addEventListener('keydown', (e) => {
    const l = cur(); if (!l) return; const k = e.key, big = e.shiftKey;
    if (k === 'ArrowLeft') big ? (l.r -= 0.1) : (l.x = clamp(l.x - 3, -REACH, REACH)); else if (k === 'ArrowRight') big ? (l.r += 0.1) : (l.x = clamp(l.x + 3, -REACH, REACH));
    else if (k === 'ArrowUp') big ? (l.s = min(S_MAX, l.s * 1.06)) : (l.y = clamp(l.y - 3, -REACH, REACH)); else if (k === 'ArrowDown') big ? (l.s = max(S_MIN, l.s / 1.06)) : (l.y = clamp(l.y + 3, -REACH, REACH)); else return;
    e.preventDefault(); o.onMove?.();
  });
  return { cv, set(b, i) { if (i >= 0 && b === body && i !== at) lit = clock; body = b; at = i; dirty = true; }, touch() { dirty = true; }, pop() { born = clock; } };
}
