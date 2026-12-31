// One-thumb controller: wiggle to swim, flick up to dash, pull back to reverse. Against the Egg: taps and circles.
// In easy mode, pressing the screen is enough to wiggle: the thumb rests there and only steers. Lifted, the creature slows down. Against the Egg, there is no easy mode.
import { HOLD, STEERING, type Input, type Move, type Stroke } from './race';

interface Pt { x: number; y: number; t: number }
const REVERSE = ['ArrowDown', 'Shift', 'Control', 'z', 'Z'];
/** How far down the thumb goes before the creature reverses. */
const PULL = 54;

export class Thumb {
  trail: Pt[] = [];
  pressed = false;
  private dx = 0; private strokes: Stroke[] = []; private moves: Move[] = []; private aim = 0;
  private id = -1; private last: Pt | null = null; private anchor: Pt | null = null;
  private dir = 0; private peak = 0; private valley = 0; private lastStroke = 0;
  /** Where a thumb has just landed, for the stage to judge. The space bar lands nowhere (-1). */
  downs: Pt[] = [];
  /** Easy mode. */
  lazy = false;
  /** Circles: how far the thumb has turned since the last reading, its last corner and its heading. Wherever they are drawn, whatever their size. */
  private turn = 0; private knot: Pt | null = null; private head: number | null = null; private firstArc = false;
  /** Reversing, from the moment the thumb pulls back or rests until it lets go or wiggles again. `low`: how far down it went, `since`: when it began. */
  private back = false; private low = 0; private since = 0;
  /** How long the thumb has been at rest, counted in frames: a phone that stutters must not look like a thumb that waits. */
  private rest = 0;
  private hist: Pt[] = []; private guard = 0;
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
    window.addEventListener('blur', () => { this.keys.clear(); this.pressed = this.back = false; this.id = -1; });
    window.addEventListener('keydown', (e) => {
      if (!this.enabled || e.repeat || (e.target as HTMLElement)?.tagName === 'INPUT') return;
      const m: Record<string, Move> = { ArrowUp: 'dash' };
      if (e.key === ' ') { e.preventDefault(); this.keys.add(' '); this.downs.push({ x: -1, y: -1, t: performance.now() }); }
      if (m[e.key]) { this.aim = this.keys.has('ArrowLeft') ? -0.7 : this.keys.has('ArrowRight') ? 0.7 : 0; this.moves.push(m[e.key]); e.preventDefault(); }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { // alternating arrows is the keyboard wiggle
        e.preventDefault(); this.keys.add(e.key); const d = e.key === 'ArrowLeft' ? -1 : 1;
        if (d !== this.keyDir) { this.keyDir = d; this.turn += 0.9; this.stroke(55, performance.now()); }
      }
      if (REVERSE.includes(e.key)) { e.preventDefault(); this.keys.add('still'); }
    });
    window.addEventListener('keyup', (e) => { this.keys.delete(e.key); if (REVERSE.includes(e.key)) this.keys.delete('still'); });
  }

  private pt(e: PointerEvent): Pt { const u = this.unit(); return { x: (e.clientX - u.left) * u.k, y: (e.clientY - u.top) * u.k, t: performance.now() }; }

  private down(e: PointerEvent) {
    if (!this.enabled) return;
    const p = this.pt(e); this.downs.push(p); if (this.pressed && e.pointerId !== this.id) return; // second thumb
    this.knot = p; this.head = null;
    this.pressed = true; this.id = e.pointerId; this.anchor = p; this.rest = 0;
    if (e.pointerType !== 'mouse' || !this.last) this.restart(p);
  }
  private restart(p: Pt) { this.last = p; this.hist = [p]; this.dir = 0; this.peak = this.valley = p.x; }

  private moveEv(e: PointerEvent) {
    if (!this.enabled || (this.pressed ? e.pointerId !== this.id : e.pointerType !== 'mouse')) return;
    const p = this.pt(e);
    if (!this.last || p.t - this.last.t > 400 && !this.pressed) this.restart(p);
    // A screen may bundle several touches into one event: the quickest wiggles hide in there.
    const all = e.getCoalescedEvents?.() ?? []; for (let i = 0; i < all.length - 1; i++) {
      const q = { ...this.pt(all[i]), t: p.t - Math.max(0, e.timeStamp - all[i].timeStamp) };
      this.wiggle(q); this.circle(q);
    }
    this.dx += p.x - this.last!.x; this.last = p;
    this.hist.push(p); while (this.hist.length && p.t - this.hist[0].t > 950) this.hist.shift();
    this.trail.push(p);
    if (this.anchor && Math.hypot(p.x - this.anchor.x, p.y - this.anchor.y) > 7) { this.anchor = p; this.rest = 0; }
    this.wiggle(p); this.circle(p); this.figures(p); if (this.back) this.release(p);
  }
  private up(e: PointerEvent) {
    if (e.pointerId !== this.id) return;
    this.pressed = this.back = false; this.id = -1; this.anchor = null;
    if (e.pointerType !== 'mouse') this.last = null;
  }

  private stroke(amp: number, t: number) { this.back = false; this.strokes.push({ amp, dt: (t - this.lastStroke) / 1000 }); this.lastStroke = t; }
  private wiggle(p: Pt) {
    if (this.back && p.t - this.since < 180) { this.dir = 0; this.peak = this.valley = p.x; return; } // the end of the pull is not a wiggle
    if (p.x > this.peak) this.peak = p.x; if (p.x < this.valley) this.valley = p.x;
    if (this.dir >= 0 && this.peak - p.x > 8) { if (this.dir && this.peak - this.valley >= 20) this.stroke(this.peak - this.valley, p.t); this.dir = -1; this.valley = p.x; }
    else if (this.dir <= 0 && p.x - this.valley > 8) { if (this.dir && this.peak - this.valley >= 20) this.stroke(this.peak - this.valley, p.t); this.dir = 1; this.peak = p.x; }
  }

  /** Adds up the changes of heading. A thumb that doubles back is wiggling, not turning. */
  private circle(p: Pt) {
    const o = this.knot; if (!o) { this.knot = p; return; } const dx = p.x - o.x, dy = p.y - o.y; if (Math.hypot(dx, dy) < 7) return;
    const a = Math.atan2(dy, dx);
    if (this.head === null) this.firstArc = true;
    else {
      const d = Math.atan2(Math.sin(a - this.head), Math.cos(a - this.head));
      // The first segment only sets a heading. Estimate its arc from the next one so a closed circle counts in full.
      if (Math.abs(d) < 1.6) this.turn += this.firstArc && Math.abs(d) < 0.8 ? 2 * d : d;
      this.firstArc = false;
    }
    this.head = a; this.knot = p;
  }

  private figures(p: Pt) {
    const h = this.hist;
    if (p.t > this.guard) {
      // Look for a straight, fast vertical run ending now, whatever came just before it.
      for (let i = h.length - 1, len = 0; i > 0 && p.t - h[i - 1].t < 230; i--) {
        len += Math.hypot(h[i].x - h[i - 1].x, h[i].y - h[i - 1].y);
        const dx = p.x - h[i - 1].x, dy = p.y - h[i - 1].y, d = Math.hypot(dx, dy);
        // Upwards, any slant will do: the slant is the aim.
        if (dy < -46 && Math.abs(dx) < -dy * 1.75 && ((d > 74 && d / len > 0.978) || (d > 100 && d / len > 0.95))) {
          this.aim = Math.atan2(dx, -dy); this.moves.push('dash'); this.back = false; this.guard = p.t + 420; this.hist = [p]; return;
        }
        // Downwards has to be straight, and answers sooner.
        if (!this.back && dy > PULL && Math.abs(dx) < dy * 0.5 && d / len > 0.94) return this.pull(p);
      }
    }
  }
  private pull(p: Pt) { this.back = true; this.since = p.t; this.low = p.y; this.dir = 0; this.peak = this.valley = p.x; this.hist = [p]; }
  /** While reversing, a slow thumb still steers. Going up again, or a brisk sideways move, sets the creature free. */
  private release(p: Pt) {
    this.low = Math.max(this.low, p.y); let o = p; for (const q of this.hist) if (p.t - q.t < 90) { o = q; break; }
    const dx = p.t - this.since < 180 ? 0 : Math.abs(p.x - o.x); if (p.y < this.low - 34 || (dx > 24 && dx > 1.3 * Math.abs(p.y - o.y))) this.back = false;
  }

  /** Is the screen pressed? The space bar does as well. */
  get held() { return this.pressed || this.keys.has(' '); }
  /** `lazy`: whether easy mode counts right now. */
  read(dt: number, lazy = this.lazy): Input {
    const now = performance.now();
    while (this.trail.length && now - this.trail[0].t > 420) this.trail.shift();
    const step = 330 * STEERING * dt;
    if (this.keys.has('ArrowLeft')) this.dx -= step; if (this.keys.has('ArrowRight')) this.dx += step;
    if (!lazy && !this.back && this.pressed && this.last && (this.rest += Math.min(dt, 0.05)) > HOLD) this.pull(this.last);
    const r: Input = { aim: this.aim, dx: this.dx, strokes: this.strokes, moves: this.moves, still: this.back || this.keys.has('still') ? 1 : 0, turn: this.turn, auto: lazy, held: this.held };
    this.dx = this.turn = 0; this.strokes = []; this.moves = [];
    return r;
  }
  clear() { this.back = false; this.downs = []; this.turn = 0; this.knot = this.head = null; this.dx = 0; this.strokes = []; this.moves = []; this.hist = []; this.trail = []; this.last = null; }
}
