// One-thumb controller: wiggle to swim, draw figures for tricks.
import type { Input, Move, Stroke } from './race';

interface Pt { x: number; y: number; t: number }

export class Thumb {
  trail: Pt[] = [];
  pressed = false;
  private dx = 0; private strokes: Stroke[] = []; private moves: Move[] = []; private aim = 0;
  private id = -1; private last: Pt | null = null; private downAt: Pt | null = null; private anchor: Pt | null = null;
  private dir = 0; private peak = 0; private valley = 0; private lastStroke = 0;
  private hist: Pt[] = []; private guard = 0; private loopGuard = 0;
  private keys = new Set<string>(); private keyDir = 0;
  enabled = false;

  /** `unit` converts pixels to game units (the screen is 400 wide). */
  constructor(el: HTMLElement, private unit: () => { k: number; left: number; top: number }) {
    const o = { passive: false } as const;
    el.addEventListener('pointerdown', (e) => { e.preventDefault(); this.down(e); }, o);
    window.addEventListener('pointermove', (e) => this.moveEv(e), o);
    window.addEventListener('pointerup', (e) => this.up(e)); window.addEventListener('pointercancel', (e) => this.up(e));
    for (const n of ['touchstart', 'touchmove'] as const) el.addEventListener(n, (e) => e.preventDefault(), o);
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    window.addEventListener('blur', () => { this.keys.clear(); this.pressed = false; this.id = -1; });
    window.addEventListener('keydown', (e) => {
      if (!this.enabled || e.repeat || (e.target as HTMLElement)?.tagName === 'INPUT') return;
      const m: Record<string, Move> = { ArrowUp: 'dash', ArrowDown: 'slap', Shift: 'spin', ' ': 'power' };
      if (m[e.key]) { this.aim = this.keys.has('ArrowLeft') ? -0.7 : this.keys.has('ArrowRight') ? 0.7 : 0; this.moves.push(m[e.key]); e.preventDefault(); }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { // alternating arrows is the keyboard wiggle
        e.preventDefault(); this.keys.add(e.key); const d = e.key === 'ArrowLeft' ? -1 : 1;
        if (d !== this.keyDir) { this.keyDir = d; this.stroke(55, performance.now()); }
      }
      if (e.key.toLowerCase() === 'z' || e.key === 'Control') this.keys.add('still');
    });
    window.addEventListener('keyup', (e) => { this.keys.delete(e.key); if (e.key.toLowerCase() === 'z' || e.key === 'Control') this.keys.delete('still'); });
  }

  private pt(e: PointerEvent): Pt { const u = this.unit(); return { x: (e.clientX - u.left) * u.k, y: (e.clientY - u.top) * u.k, t: performance.now() }; }

  private down(e: PointerEvent) {
    if (!this.enabled) return;
    if (this.pressed && e.pointerId !== this.id) { this.moves.push('power'); return; } // second thumb
    const p = this.pt(e);
    this.pressed = true; this.id = e.pointerId; this.downAt = p; this.anchor = p;
    if (e.pointerType !== 'mouse' || !this.last) this.restart(p);
  }
  private restart(p: Pt) { this.last = p; this.hist = [p]; this.dir = 0; this.peak = this.valley = p.x; }

  private moveEv(e: PointerEvent) {
    if (!this.enabled || (this.pressed ? e.pointerId !== this.id : e.pointerType !== 'mouse')) return;
    const p = this.pt(e);
    if (!this.last || p.t - this.last.t > 400 && !this.pressed) this.restart(p);
    this.dx += p.x - this.last!.x; this.last = p;
    this.hist.push(p); while (this.hist.length && p.t - this.hist[0].t > 950) this.hist.shift();
    this.trail.push(p);
    if (this.anchor && Math.hypot(p.x - this.anchor.x, p.y - this.anchor.y) > 7) this.anchor = p;
    this.wiggle(p); this.figures(p);
  }
  private up(e: PointerEvent) {
    if (e.pointerId !== this.id) return;
    const p = this.pt(e);
    if (this.enabled && this.downAt && p.t - this.downAt.t < 210 && Math.hypot(p.x - this.downAt.x, p.y - this.downAt.y) < 14) this.moves.push('power');
    this.pressed = false; this.id = -1; this.downAt = this.anchor = null;
    if (e.pointerType !== 'mouse') this.last = null;
  }

  private stroke(amp: number, t: number) { this.strokes.push({ amp, dt: (t - this.lastStroke) / 1000 }); this.lastStroke = t; }
  private wiggle(p: Pt) {
    if (p.x > this.peak) this.peak = p.x; if (p.x < this.valley) this.valley = p.x;
    if (this.dir >= 0 && this.peak - p.x > 8) { if (this.dir && this.peak - this.valley >= 20) this.stroke(this.peak - this.valley, p.t); this.dir = -1; this.valley = p.x; }
    else if (this.dir <= 0 && p.x - this.valley > 8) { if (this.dir && this.peak - this.valley >= 20) this.stroke(this.peak - this.valley, p.t); this.dir = 1; this.peak = p.x; }
  }

  private figures(p: Pt) {
    const h = this.hist;
    if (p.t > this.guard) {
      // Look for a straight, fast vertical run ending now, whatever came just before it.
      for (let i = h.length - 1, len = 0; i > 0 && p.t - h[i - 1].t < 230; i--) {
        len += Math.hypot(h[i].x - h[i - 1].x, h[i].y - h[i - 1].y);
        const dx = p.x - h[i - 1].x, dy = p.y - h[i - 1].y, d = Math.hypot(dx, dy);
        // Upwards, any slant will do: the slant is the aim. Downwards has to be straight.
        const up = dy < 0, slant = Math.abs(dx) < Math.abs(dy) * (up ? 1.75 : 0.5), tall = Math.abs(dy) > (up ? 46 : 72);
        if (slant && tall && ((d > 74 && d / len > 0.978) || (d > 100 && d / len > 0.95))) {
          if (up) this.aim = Math.atan2(dx, -dy); this.moves.push(up ? 'dash' : 'slap'); this.guard = p.t + 420; this.loopGuard = p.t + 250; this.hist = [p]; return;
        }
      }
    }
    if (p.t > this.loopGuard && h.length > 7) {
      let turn = 0, a0: number | null = null, prev = p; const q: Pt[] = [p];
      for (let i = h.length - 2; i >= 0; i--) {
        const o = h[i]; if (Math.hypot(prev.x - o.x, prev.y - o.y) < 7) continue;
        const a = Math.atan2(prev.y - o.y, prev.x - o.x);
        if (a0 !== null) { let d = a - a0; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; if (Math.abs(d) > 1.7) return; turn += d; }
        a0 = a; prev = o; q.push(o);
        if (Math.abs(turn) > 5.1) {
          if (this.round(q)) { this.moves.push('spin'); this.loopGuard = p.t + 480; this.guard = p.t + 260; this.hist = [p]; }
          return;
        }
      }
    }
  }
  /** A loop keeps its distance from its own centre; a wiggle or a flick does not. */
  private round(q: Pt[]) {
    let cx = 0, cy = 0; for (const o of q) { cx += o.x / q.length; cy += o.y / q.length; }
    let mean = 0, min = 1e9, x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const o of q) { const d = Math.hypot(o.x - cx, o.y - cy); mean += d / q.length; min = Math.min(min, d); x0 = Math.min(x0, o.x); x1 = Math.max(x1, o.x); y0 = Math.min(y0, o.y); y1 = Math.max(y1, o.y); }
    const w = x1 - x0, hh = y1 - y0;
    return mean > 16 && min > mean * 0.48 && Math.min(w, hh) / Math.max(w, hh) > 0.5;
  }

  read(dt: number): Input {
    const now = performance.now();
    while (this.trail.length && now - this.trail[0].t > 420) this.trail.shift();
    if (this.keys.has('ArrowLeft')) this.dx -= 330 * dt; if (this.keys.has('ArrowRight')) this.dx += 330 * dt;
    const r: Input = { aim: this.aim, dx: this.dx, strokes: this.strokes, moves: this.moves, still: this.keys.has('still') ? 1 : this.pressed && this.anchor ? (now - this.anchor.t) / 1000 : 0 };
    this.dx = 0; this.strokes = []; this.moves = [];
    return r;
  }
  clear() { this.dx = 0; this.strokes = []; this.moves = []; this.hist = []; this.trail = []; this.last = null; }
}
