// Builds the track of a world: lakes, forks, rapids and narrows, then furnishes every path.
// Every arrangement must leave a clean way through at any moment: `bun scripts/open.ts` proves it.
import { mulberry, shuffle, type Rng } from '../shared/rng';
import { DS, type Band, type Hole, type Kind, type LaneKind, type Level } from './level';
import type { Trap, World } from './world';

/** Sideways bend of the stream: it shifts by `d` between y0 and y0 + len. */
interface Turn { y0: number; len: number; d: number }
/** A path to furnish: its middle and its half width. */
interface Frame { c: (y: number) => number; h: (y: number) => number }
interface Split { y0: number; y1: number; lanes: Frame[] }

const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
const ease = (t: number) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, f: number) => a + (b - a) * f;

const PLAN: Record<World['shape'], Record<string, number>> = {
  mixed: { tube: 3, fork: 2.4, lake: 2.4, rapids: 1.2, narrows: 1, delta: 1 },
  maze: { tube: 1.6, fork: 4, lake: 1, rapids: 0.7, narrows: 0.8, delta: 2.6 },
  open: { tube: 1.4, fork: 1.8, lake: 4, rapids: 1.6, narrows: 0.3, delta: 0.8 },
  gut: { tube: 2.6, fork: 1.5, lake: 0.6, rapids: 2.2, narrows: 3, delta: 0.6 },
};

export function generate(l: Level) { new Gen(l).run(); }

class Gen {
  r: Rng; w: World; end: number; h = 225;
  private y = 1100; private keys: [number, number][] = [[0, 225], [1100, 225]]; private splits: Split[] = []; turns: Turn[] = [];
  private letter = 0; private capsule = false; private shields = 0;
  readonly trunk: Frame = { c: (y) => this.bend(y), h: (y) => this.half(y) };
  constructor(readonly l: Level) { this.w = l.world; this.r = mulberry(l.seed); this.end = l.len - 2600; }

  bend(y: number) { let x = 0; for (const t of this.turns) { if (y <= t.y0) break; x += t.d * ease((y - t.y0) / t.len); } return x; }
  private half(y: number) {
    const k = this.keys; let i = k.length - 1; while (i > 0 && k[i][0] > y) i--;
    const a = k[i], b = k[i + 1]; return b ? mix(a[1], b[1], ease((y - a[0]) / (b[0] - a[0]))) : a[1];
  }
  side() { return this.r() < 0.5 ? -1 : 1; }
  rr(a: number, b: number) { return a + this.r() * (b - a); }

  // ---------------------------------------------------------------- outline
  run() {
    const { w, r } = this, plan = PLAN[w.shape], due = Array.from({ length: w.gates }, (_, i) => this.l.len * (0.075 + (i * 0.72) / Math.max(1, w.gates - 0.35)));
    let last = 'fork'; this.tube(1500);
    while (this.y < this.end - 2600) {
      if (due.length && this.y > due[0] && last !== 'fork' && last !== 'delta') { due.shift(); this.fork(r() < 0.24 ? 3 : 2, true); last = 'fork'; continue; }
      const free = Object.entries(plan).filter(([k]) => k !== last && !(last === 'fork' && k === 'delta') && !(last === 'delta' && k === 'fork'));
      let t = free.reduce((a, [, v]) => a + v, 0) * r(), name = free[0][0]; for (const [k, v] of free) if ((t -= v) <= 0) { name = k; break; }
      const room = this.end - this.y;
      if (name === 'fork' && room > 6500) this.fork(r() < 0.3 ? 3 : 2, false); else if (name === 'lake') this.lake(Math.min(room - 1500, this.rr(3200, 5600))); else if (name === 'rapids') this.rapids(Math.min(room - 900, this.rr(2200, 3400)));
      else if (name === 'narrows') this.narrows(Math.min(room - 900, this.rr(1700, 2800))); else if (name === 'delta' && room > 6000) this.delta(); else { this.tube(Math.min(room - 600, this.rr(2400, 4200))); name = 'tube'; }
      last = name;
    }
    this.finish(); this.sprinkle(); this.bake();
  }

  /** Eases the trunk to another width and returns where it gets there. */
  private grow(h: number) {
    const y1 = this.y + 300 + Math.abs(h - this.h) * 1.9; this.keys.push([this.y, this.h], [y1, h]); this.h = h; this.y = y1; return y1;
  }
  private go(len: number) { this.y += len; this.keys.push([this.y, this.h]); }

  private tube(len: number) { const y = this.grow(this.rr(185, 235)); this.fill(this.trunk, y, y + len, this.w.diff, true); this.go(len); }

  private lake(len: number) {
    const y0 = this.grow(this.w.shape === 'open' ? this.rr(390, 540) : this.rr(330, 460)); let y = y0 + 80, last = '';
    this.keys.push([y0 + len, this.h]);
    while (y < y0 + len - 500) {
      const pool = this.w.mix.map((t) => FIELD_OF[t]).concat(['pinball', 'isles', 'rivers', 'slide']); let name = last, n = 0; while (name === last && n++ < 9) name = pool[Math.floor(this.r() * pool.length)]; last = name;
      const g = new G(this, this.trunk, y, y0 + len - y, this.w.diff), h = FIELDS[name](g); y += h + this.rr(230, 420);
    }
    this.go(Math.max(len, y - y0));
  }

  private rapids(len: number) {
    const y0 = this.grow(this.rr(215, 265)), g = new G(this, this.trunk, y0, len, 0); this.keys.push([y0 + len, this.h]);
    let d = this.off() > 60 ? -1 : this.off() < -60 ? 1 : this.side(); for (let y = y0 + 150; y < y0 + len - 700; y += 780) { this.turns.push({ y0: y, len: 760, d: d * this.rr(120, 210) }); d = -d; }
    const a = this.rr(0.3, 0.5), ph = this.r() * 6, k = len / 1500, u = (f: number) => a * Math.sin(ph + f * 6.283 * k);
    g.band(this.r() < 0.62 ? 'flow' : 'rail', 60, len - 60, 62, u);
    for (let i = 0; i < 3; i++) { const f = (i + 0.5) / 3; if (i === 1) g.prize(u(f), f * len); else g.at('ring', u(f), f * len, 40); }
    this.go(len);
  }

  private narrows(len: number) {
    const y0 = this.grow(this.rr(138, 152)), n = Math.max(2, Math.round(len / 760)); let s = this.off() > 60 ? -1 : this.off() < -60 ? 1 : this.side();
    for (let i = 0; i < n; i++) { this.turns.push({ y0: y0 + (i * len) / n, len: len / n - 60, d: s * this.rr(130, 190) }); s = -s; }
    const g = new G(this, this.trunk, y0, len, 0); this.keys.push([y0 + len, this.h]);
    for (let i = 0; i < n; i++) g.at('ring', (i % 2 ? 0.35 : -0.35) * s, ((i + 0.5) * len) / n, 38); g.prize(0.6 * s, len * 0.72);
    this.go(len);
  }

  /** Two or three paths far apart. The one you do not take stays out of sight. */
  private fork(K: number, dna: boolean) {
    const r = this.r, H = this.rr(225, 255); this.grow(H); this.go(260);
    const far = K === 2 ? this.rr(330, 560) : this.rr(520, 640), D = 900 + far * 1.15, core = dna ? this.rr(1300, 2500) : this.rr(2000, 4000), y0 = Math.ceil(this.y / DS) * DS, y1 = y0 + Math.ceil((2 * D + core) / DS) * DS;
    if (r() < 0.75) this.turns.push({ y0: y0 + D, len: Math.max(900, core * 0.8), d: (this.off() > 0 ? -1 : 1) * this.rr(90, 260) });
    const p = (y: number) => ease((y - y0) / D) * ease((y1 - y) / D), shift = this.rr(-90, 90);
    const lanes = Array.from({ length: K }, (_, k): Frame => {
      const s = (2 * k) / (K - 1) - 1, share = ((2 * k + 1) / K - 1) * H, hl = K === 2 ? this.rr(150, 188) : this.rr(142, 168), amp = this.rr(20, 62), wl = this.rr(1500, 2400), ph = r() * 6.28;
      return { c: (y) => this.bend(y) + mix(share, s * far + shift + amp * Math.sin((y / wl) * 6.283 + ph), p(y)), h: (y) => mix(H / K, hl, p(y)) };
    });
    this.split(y0, y1, lanes);
    const yA = y0 + D * 0.62, yB = y1 - D * 0.62, gate = Math.round(y0 + D * 0.84), id = this.l.forks.length;
    let kinds: LaneKind[] = dna ? Array(K).fill('dna') : shuffle(r, this.capsule ? ['letters', 'turbo', 'pinball', 'pipe', 'shield', 'calm'] : ['capsule', 'turbo', 'letters', 'pinball', 'pipe']).slice(0, K) as LaneKind[];
    // Now and then one outer path hides behind a skin that only speed can break.
    const seal = !dna && this.w.diff > 0.05 && r() < 0.42 ? this.side() : 0; if (seal) kinds = kinds.map((k, i) => (i === (seal < 0 ? 0 : K - 1) ? 'sealed' : k));
    if (seal) { const h = this.l.holes[this.l.holes.length - (seal < 0 ? K - 1 : 1)]; h.seal = seal as -1 | 1; }
    this.l.forks.push({ id, y: y0, end: y1, gate, lanes: kinds.map((k, i) => ({ k, x: lanes[i].c(gate) })) });
    lanes.forEach((f, i) => { if (dna) { const h = f.h(gate); this.l.add('dna', f.c(gate), gate, h, id, i, 0, f.c(gate) - h, f.c(gate) + h); this.fill(f, gate + 420, yB, this.w.diff, false); } else this.lane(f, yA, yB, y1, kinds[i]); });
    this.y = y1; this.keys.push([y1, this.h]);
  }

  /** A string of small islands: a new choice every second. */
  private delta() {
    const r = this.r, n = 3 + Math.floor(r() * 2); this.grow(this.rr(255, 290)); this.go(200); let s = this.side();
    for (let i = 0; i < n; i++) {
      const H = this.h, D = 460, y0 = Math.ceil(this.y / DS) * DS, y1 = y0 + Math.ceil((2 * D + this.rr(260, 620)) / DS) * DS, p = (y: number) => ease((y - y0) / D) * ease((y1 - y) / D), big = this.rr(150, 172), thin = this.rr(112, 128), off = s * this.rr(20, 70);
      const lanes = [-1, 1].map((k): Frame => ({ c: (y) => this.bend(y) + mix(k * H * 0.5, k * 215 + off, p(y)), h: (y) => mix(H / 2, k === s ? thin : big, p(y)) }));
      this.split(y0, y1, lanes); const m = (y0 + y1) / 2, thinLane = lanes[s < 0 ? 0 : 1], bigLane = lanes[s < 0 ? 1 : 0];
      new G(this, thinLane, m, 100, 0).prize(0, 0, i % 2 ? 'ring' : ''); if (this.w.diff > 0.08 || i % 2) new G(this, bigLane, m - 60, 100, 0).at(r() < 0.5 ? 'spike' : 'bubble', this.rr(-0.3, 0.3), 0, r() < 0.5 ? 18 : 30);
      this.y = y1; this.keys.push([y1, this.h]); this.go(130); s = -s;
    }
  }

  private finish() {
    const h = 235; this.grow(h); this.keys.push([this.l.len + 5000, h]); const g = new G(this, this.trunk, this.y, 900, 0); g.at('ring', this.rr(-0.4, 0.4), 500, 42); g.prize(this.side() * 0.5, 900);
  }

  /** Outer banks and islands of a stretch cut into several paths. */
  private split(y0: number, y1: number, lanes: Frame[]) {
    this.splits.push({ y0, y1, lanes }); const n = (y1 - y0) / DS + 1;
    for (let k = 0; k + 1 < lanes.length; k++) {
      const lo = new Float32Array(n), hi = new Float32Array(n), a = lanes[k], b = lanes[k + 1];
      for (let i = 0; i < n; i++) { const y = y0 + i * DS; lo[i] = a.c(y) + a.h(y); hi[i] = b.c(y) - b.h(y); if (hi[i] < lo[i]) lo[i] = hi[i] = (lo[i] + hi[i]) / 2; }
      this.hole(y0, y1, lo, hi, false);
    }
  }
  hole(y0: number, y1: number, lo: Float32Array, hi: Float32Array, islet: boolean): Hole { const h: Hole = { id: this.l.holes.length, y0, y1, lo, hi, seal: 0, open: false, islet }; this.l.holes.push(h); return h; }
  private off() { return this.bend(1e9); }

  /** Walks down every path and puts something to do wherever nothing happens for too long. */
  private sprinkle() {
    const l = this.l, end = l.len - 260, roads: [Frame, number, number][] = []; let y = 760; const cuts = [...this.splits].sort((a, b) => a.y0 - b.y0);
    for (const q of cuts) { roads.push([this.trunk, y, q.y0]); for (const f of q.lanes) roads.push([f, q.y0, q.y1]); y = q.y1; } roads.push([this.trunk, y, end]);
    const gates = l.forks.filter((f) => f.lanes[0].k === 'dna').map((f) => f.gate), before = l.ents.length; let last = '';
    for (const [f, a, b] of roads) {
      const busy: [number, number][] = gates.filter((g) => g > a && g < b).map((g) => [g - 150, g + 150]);
      for (let i = 0; i < before; i++) { const e = l.ents[i]; if (e.y > a - 100 && e.y < b + 100 && Math.abs(e.x - f.c(e.y)) < f.h(e.y) + 30) busy.push([e.y - e.r - 70, e.y + e.r + 70]); }
      for (const q of l.bands) { if (q.y1 < a || q.y0 > b) continue; const m = Math.max(a, q.y0), x = q.xs[Math.min(q.xs.length - 1, Math.floor((m - q.y0) / DS))]; if (Math.abs(x - f.c(m)) < f.h(m) + 20) busy.push(q.k === 'pipe' ? [q.y0 - 60, q.y0 + 120] : [q.y0 - 30, q.y1 + 30]); }
      busy.sort((p, q) => p[0] - q[0]); busy.push([b, b]); let from = a;
      for (const [p, q] of busy) {
        const room = p - from; if (room > 380) { const n = Math.max(1, Math.round(room / 420)); for (let i = 0; i < n; i++) { const g = new G(this, f, from + (room * i) / n + 40, room / n - 40, this.w.diff), pool = Object.keys(TOYS).filter((k) => k !== last); for (let t = 0; t < 8; t++) { const k = pool[Math.floor(this.r() * pool.length)]; if (TOYS[k](g)) { last = k; break; } } } }
        from = Math.max(from, q);
      }
    }
  }

  private bake() {
    const { l } = this, n = l.mid.length; this.keys.sort((a, b) => a[0] - b[0]);
    for (const t of this.turns) for (let i = Math.max(0, Math.floor(t.y0 / DS)); i < n; i++) l.mid[i] += t.d * ease((i * DS - t.y0) / t.len);
    const ph = this.r() * 6.28;
    for (let i = 0; i < n; i++) { const y = i * DS, cave = ease((y - l.len + 1000) / 900) * CAVE, h = this.half(y) + Math.sin(y / 610 + ph) * 7 + cave; l.lo[i] = l.mid[i] - h; l.hi[i] = l.mid[i] + h; }
    for (const s of this.splits) for (let i = s.y0 / DS; i <= s.y1 / DS && i < n; i++) { const y = i * DS, a = s.lanes[0], b = s.lanes[s.lanes.length - 1]; l.lo[i] = a.c(y) - a.h(y); l.hi[i] = b.c(y) + b.h(y); }
  }

  // ---------------------------------------------------------------- content
  /** Traps with room to breathe between them, and a stretch of pure speed every so often. */
  private fill(f: Frame, y0: number, y1: number, d: number, bends: boolean, treat?: () => Kind | null) {
    let y = y0, last = '', n = 0;
    while (y < y1 - 260) {
      const wide = f.h(y + 200) > 175, pool = this.w.mix.filter((t) => CHUNKS[t] && (wide || !BROAD.includes(t))) as string[];
      if (bends) pool.push('turn', 'turn', 'esses'); pool.push('blocks');
      let name: string, k = 0; if (++n % 3 === 0) name = this.r() < 0.45 ? 'rail' : this.r() < 0.6 ? 'toboggan' : 'bumpers'; else do { name = pool[Math.floor(this.r() * pool.length)] ?? 'bubbles'; } while (name === last && ++k < 9);
      last = name; const g = new G(this, f, y, y1 - y, d), h = CHUNKS[name](g);
      if (h) { const t = treat?.(); if (t) g.give(t, g.spot[0], g.spot[1]); else if (!treat) g.prize(g.spot[0], g.spot[1]); }
      y += h + 300 - d * 90 + this.r() * 160;
    }
  }

  private lane(f: Frame, y0: number, y1: number, out: number, kind: LaneKind) {
    const d = this.w.diff, g = new G(this, f, y0, y1 - y0, d), len = y1 - y0, ph = this.r() * 6;
    switch (kind) {
      case 'letters': { let n = 0; this.fill(f, y0, y1, d, false, () => (n++ < 3 ? 'nuc' : null)); break; }
      case 'capsule': { let n = 0; this.capsule = true; this.fill(f, y0, y1, d + 0.15, false, () => (n++ === 1 ? 'gene' : null)); if (n < 2) g.give('gene', 0, len * 0.8); break; }
      case 'shield': { let n = 0; this.shields++; this.fill(f, y0, y1, Math.max(0, d - 0.15), false, () => (n++ === 0 ? 'shield' : null)); break; }
      case 'turbo': g.band('rail', 60, len - 100, 24, (q) => 0.5 * Math.sin(ph + (q * len) / 230)); for (let i = 0; i < 3; i++) g.at('ring', 0, len * (0.25 + i * 0.25), 40); break;
      case 'pinball': for (let y = y0, i = 0; y < y1 - 500 && i < 4; i++) { const q = new G(this, f, y, y1 - y, d); y += CHUNKS.bumpers(q) + 260; if (i < 2) q.give('nuc', q.spot[0], q.spot[1]); } break;
      case 'pipe': g.pipe(0, 330, (out - y0) + 260, () => this.trunk.c(out + 260)); g.at('ring', 0, 120, 40); break;
      case 'sealed': { g.band('rail', 60, len - 60, 24, (q) => 0.34 * Math.sin(ph + (q * len) / 260)); for (let i = 0; i < 3; i++) { const q = 0.2 + i * 0.3; g.give('nuc', 0.34 * Math.sin(ph + (q * len) / 260), q * len); } break; }
      default: g.at('ring', 0, len * 0.3, 40); g.at('ring', 0, len * 0.65, 40); if (len > 1500) { const q = new G(this, f, y0 + len * 0.4, 400, 0); q.at('bubble', this.side() * 0.4, 0, 34); } }
  }

  /** What a tempting spot gets, following the needs of the race. */
  prize(g: G, u: number, dy: number, or: Kind | '' = '') {
    const y = g.y + dy, w = this.w, first = 1500, due = first + ((this.end - first) * (this.letter + 0.3)) / Math.max(1, w.letters);
    if (!this.capsule && y > this.l.len * 0.5) { this.capsule = true; g.give('gene', u, dy); }
    else if (this.letter < w.letters && y > due) g.give('nuc', u, dy);
    else if (this.shields < 2 && y > this.l.len * (0.22 + this.shields * 0.4)) { this.shields++; g.give('shield', u, dy); }
    else if (or) g.at(or, u, dy, 38);
  }
  nextLetter() { return this.letter++; }
}

/** How much the banks draw back around the Egg. */
const CAVE = 260;
/** Traps that need some width around them. */
const BROAD: Trap[] = ['rotors', 'boulders', 'whirls', 'acid', 'macros'];

/** Helper handed to every arrangement: positions are given across the path, from -1 to 1. */
class G {
  /** Where a prize would sit: always reachable, never on the lazy line. */
  spot: [number, number] = [0, 0];
  constructor(readonly gen: Gen, readonly f: Frame, readonly y: number, readonly room: number, readonly d: number) {}
  r() { return this.gen.r(); }
  rr(a: number, b: number) { return this.gen.rr(a, b); }
  side() { return this.gen.side(); }
  /** Half width around the middle of the arrangement. */
  get w() { return this.f.h(this.y + 300); }
  /** As many as asked for, as long as they fit. */
  fit(want: number, step: number) { return clamp(Math.floor(this.room / step), 1, want); }
  X(u: number, y: number) { return this.f.c(y) + u * this.f.h(y); }
  at(k: Kind, u: number, dy: number, r: number, a = 0, b = 0, ph = this.r() * 6.28) {
    const y = this.y + dy, c = this.f.c(y), h = this.f.h(y); return this.gen.l.add(k, c + u * h, y, r, a, b, ph, c - h, c + h);
  }
  give(k: Kind, u: number, dy: number) { if (k === 'nuc') { const n = this.gen.nextLetter(); this.at('nuc', u, dy, 19, n % 4, 0, n); } else this.at(k, u, dy, 20); }
  prize(u: number, dy: number, or: Kind | '' = '') { this.gen.prize(this, u, dy, or); }
  turn(dy: number, len: number, d: number, dir = 0) {
    const off = this.gen.bend(1e9), s = dir || (Math.abs(off) > 160 ? -Math.sign(off) : this.side()); this.gen.turns.push({ y0: this.y + dy, len, d: s * d }); return s;
  }
  band(k: Band['k'], dy0: number, dy1: number, r: number, u: (f: number) => number): Band {
    const y0 = this.y + dy0, y1 = this.y + Math.max(dy0 + 200, dy1), n = Math.ceil((y1 - y0) / DS) + 1, xs = new Float32Array(n);
    for (let i = 0; i < n; i++) { const y = y0 + i * DS; xs[i] = this.X(u((i * DS) / (y1 - y0)), y); }
    const b: Band = { id: this.gen.l.bands.length, k, y0, y1, r, xs, got: 0 }; this.gen.l.bands.push(b); return b;
  }
  /** A pipe that swallows racers and spits them out further on, over the walls if need be. */
  pipe(u: number, dy0: number, dy1: number, exit: () => number) {
    const y0 = this.y + dy0, y1 = this.y + dy1, n = Math.ceil((y1 - y0) / DS) + 1, xs = new Float32Array(n), a = this.X(u, y0), b = exit(), bow = this.rr(-90, 90);
    for (let i = 0; i < n; i++) { const f = i / (n - 1); xs[i] = mix(a, b, ease(f)) + Math.sin(f * Math.PI * 2) * bow; }
    this.gen.l.bands.push({ id: this.gen.l.bands.length, k: 'pipe', y0, y1, r: 46, xs, got: 0 });
  }
  /** A small lens-shaped island. */
  isle(u: number, dy: number, half: number, w: number) {
    const n = Math.round((2 * half) / DS) + 1, y0 = Math.round((this.y + dy - half) / DS) * DS, lo = new Float32Array(n), hi = new Float32Array(n);
    for (let i = 0; i < n; i++) { const y = y0 + i * DS, q = w * Math.pow(Math.sin((i / (n - 1)) * Math.PI), 0.75), x = this.X(u, y); lo[i] = x - q; hi[i] = x + q; }
    this.gen.hole(y0, y0 + (n - 1) * DS, lo, hi, true);
  }
}

/** Small surprises that fill the quiet stretches. Each needs about 380 units, and says whether it fits. */
const TOYS: Record<string, (g: G) => boolean> = {
  babies(g) { const s = g.side(), a = g.rr(0.15, 0.5) * s, b = g.rr(-0.25, 0.25); for (let i = 0; i < 3; i++) g.at('baby', a + b * Math.sin(i * 0.9), 60 + i * 84, 15); return true; },
  hoops(g) { const s = g.side(), u = g.w > 170 ? 0.46 : 0.3; g.at('ring', s * u, 90, 38); if (g.room > 300) g.at('ring', -s * u, 290, 38); return true; },
  wall(g) { crates(g, 170); return true; },
  bumps(g) { if (g.w < 125) return false; const s = g.side(); g.at('bumper', s * 0.5, 80, 33); if (g.room > 330) g.at('bumper', -s * 0.5, 290, 33); return true; },
  guard(g) { if (g.d < 0.05) return false; g.at(g.gen.w.mix.includes('bacts') ? 'bact' : 'spike', 0, 170, 20, g.w * 0.5, 0.8 + g.d * 0.4); return true; },
  suds(g) { const s = g.side(); g.at('bubble', s * 0.45, 120, 36); g.at('baby', s * 0.45, 225, 15); g.at('bubble', -s * 0.5, 300, 32); return true; },
  strand(g) { const len = Math.min(g.room - 30, 420); if (len < 300) return false; const a = g.rr(0.25, 0.5), ph = g.r() * 6; g.band('rail', 0, len, 24, (q) => a * Math.sin(ph + q * 3.4)); return true; },
  drift(g) { const len = Math.min(g.room - 30, 400); if (len < 260 || g.w < 140) return false; const u = g.side() * g.rr(0.35, 0.5); g.band('flow', 0, len, 52, () => u); g.at('ring', u, len * 0.6, 38); return true; },
  eddy(g) { if (g.w < 200) return false; const s = g.side(); g.at('whirl', s * 0.42, 180, 96, 0, 0); g.gen.l.ents[g.gen.l.ents.length - 1].a = s; return true; },
};
/** A row of soft blocks right across: fast racers burst through, slow ones stumble but still get by. */
function crates(g: G, dy: number, gap = -9) {
  const h = g.f.h(g.y + dy), n = Math.max(3, Math.floor((h * 1.84) / 47)); for (let i = 0; i < n; i++) if (i !== gap) g.at('crate', ((i - (n - 1) / 2) * 47) / h, dy + (i % 2) * 7, 21);
}

/** Arrangements for a single path. Each returns the length it takes, or 0 when it does not fit. */
const CHUNKS: Record<string, (g: G) => number> = {
  turn(g) { if (g.room < 640) return 0; const s = g.turn(0, 620 - g.d * 90, 140 + g.d * 60 + g.r() * 60); if (g.r() < 0.7) g.at('bumper', -s * 0.62, 330, 33); else for (let i = 0; i < 3; i++) g.at('baby', s * 0.62, 180 + i * 80, 15); g.spot = [s * 0.66, 460]; return 640; },
  blocks(g) { const n = g.fit(3, 330); for (let i = 0; i < n; i++) crates(g, 60 + i * 300); g.spot = [g.side() * 0.5, 210]; return (n - 1) * 300 + 120; },
  esses(g) { if (g.room < 1080) return 0; const s = g.turn(0, 500, 140 + g.d * 40); g.turn(560, 500, 140 + g.d * 40, -s); g.spot = [-s * 0.66, 830]; return 1080; },
  bubbles(g) {
    const s = g.side(), n = g.fit(3 + Math.floor(g.r() * 2), 400); for (let i = 0; i < n; i++) g.at('bubble', (i % 2 ? -s : s) * g.rr(0.36, 0.52), i * 390, g.rr(34, 45));
    g.spot = [-s * 0.86, n > 1 ? 390 : 0]; return (n - 1) * 390;
  },
  pillars(g) {
    const s = g.side(), n = g.fit(3, 430), r = clamp(g.w * 0.22, 36, 52); for (let i = 0; i < n; i++) g.at('pillar', (i % 2 ? -s : s) * 0.44, i * 420, r);
    g.spot = [-s * 0.85, n > 1 ? 420 : 0]; return (n - 1) * 420;
  },
  acid(g) {
    const s = g.side(), n = g.fit(3, 480), r = clamp(g.w * 0.48, 70, 104); for (let i = 0; i < n; i++) g.at('acid', (i % 2 ? -s : s) * 0.52, i * 480, r, r * 0.78);
    g.spot = [s * 0.86, n > 1 ? 480 : 0]; return (n - 1) * 480;
  },
  geysers(g) {
    const s = g.side(), n = g.fit(3, 440); for (let i = 0; i < n; i++) { const q = i % 2 ? -s : s; g.at('geyser', q, i * 440, g.w * 0.94, q, 2.6 - g.d * 0.4, i * 0.8); }
    g.spot = [-s * 0.45, n > 1 ? 440 : 0]; return (n - 1) * 440;
  },
  bacts(g) {
    const n = g.fit(2 + Math.round(g.d * 1.4), 440); for (let i = 0; i < n; i++) g.at('bact', 0, i * 430, 22, g.w * 0.48, 0.9 + g.d * 0.4, i * 2.2);
    g.spot = [0, 215]; return (n - 1) * 430 + 60;
  },
  drifters(g) {
    const n = g.fit(3, 430); for (let i = 0; i < n; i++) g.at('spike', 0, i * 420, 19, g.w * 0.52, 0.85 + g.d * 0.4, i * 1.9);
    g.spot = [0, 210]; return (n - 1) * 420 + 60;
  },
  chicane(g) {
    const s = g.side(), n = g.fit(3, 560), k = Math.floor((g.w * 0.72) / 37); for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) g.at('spike', (i % 2 ? -s : s) * (0.94 - (j * 37) / g.w), i * 560, 15);
    g.spot = [s * 0.2, n > 1 ? 430 : -130]; return (n - 1) * 560;
  },
  curtains(g) {
    let s = g.side(); const n = g.fit(2 + Math.round(g.r()), 560); for (let i = 0; i < n; i++) { const w = 0.52; g.at('curtain', s * (1 - w), i * 560, w * g.f.h(g.y + i * 560), 17); s = -s; }
    g.spot = [s * 0.2, 130]; return (n - 1) * 560 + 60;
  },
  gates(g) {
    const n = g.fit(2 + Math.round(g.d), 600); for (let i = 0; i < n; i++) g.at('gate', 0, i * 590, 76 - g.d * 8, g.w * 0.38, 0.7 + g.d * 0.28, i * 2.1);
    g.spot = [0, n > 1 ? 295 : 200]; return (n - 1) * 590 + 40;
  },
  rotors(g) {
    const n = g.fit(g.d > 0.4 ? 2 : 1, 640); for (let i = 0; i < n; i++) g.at('rotor', i % 2 ? -0.1 : 0.1, 90 + i * 640, 72, 0, g.side() * (1 + g.d * 0.5));
    g.spot = [g.side() * 0.82, 90]; return (n - 1) * 640 + 200;
  },
  macros(g) {
    const s = g.side(), n = g.fit(g.d > 0.5 ? 2 : 1, 760); for (let i = 0; i < n; i++) g.at('macro', (i % 2 ? -s : s) * 0.45, 200 + i * 760, 32);
    g.spot = [s * 0.45, 330]; return (n - 1) * 760 + 400;
  },
  lights(g) {
    const n = g.fit(2, 520); for (let i = 0; i < n; i++) g.at('light', 0, i * 520 + 60, 52, g.w * 0.5, 0.8 + g.d * 0.3, i * 2.4);
    g.spot = [0, 320]; return (n - 1) * 520 + 120;
  },
  against(g) {
    let s = g.side(); const n = g.fit(2, 640); for (let i = 0; i < n; i++) { const q = s; g.band('against', i * 640, i * 640 + 470, g.w * 0.5, () => q * 0.5); s = -s; }
    g.spot = [s * 0.5, (n - 1) * 640 + 20]; return n * 640 - 160;
  },
  boulders(g) {
    const s = g.side(), n = g.fit(2 + Math.round(g.d), 620); for (let i = 0; i < n; i++) g.at('boulder', (i % 2 ? -s : s) * 0.42, 200 + i * 560, 46);
    g.spot = [s * 0.75, 60]; return n * 560;
  },
  whirls(g) {
    const s = g.side(), n = g.fit(2, 520), r = clamp(g.w * 0.52, 84, 120); for (let i = 0; i < n; i++) g.at('whirl', (i % 2 ? -s : s) * 0.42, i * 520, r, i % 2 ? -1 : 1);
    g.spot = [-s * 0.8, 0]; return (n - 1) * 520 + 120;
  },
  // Nothing but pleasure
  rail(g) {
    if (g.room < 700) return 0; const len = Math.min(g.room - 40, g.rr(1000, 1700)), ph = g.r() * 6, wl = g.rr(150, 210), a = g.rr(0.42, 0.6); g.band('rail', 0, len, 24, (q) => a * Math.sin(ph + (q * len) / wl));
    g.spot = [a * Math.sin(ph + (len * 0.5) / wl), len * 0.5]; return len;
  },
  toboggan(g) {
    if (g.room < 600) return 0; const len = Math.min(g.room - 40, g.rr(760, 1200)), s = g.side(), a = g.rr(0.2, 0.45), u = (q: number) => s * (0.5 - a * Math.sin(q * 3.1)); g.band('flow', 0, len, 58, u); g.at('ring', u(0.3), len * 0.3, 40);
    g.spot = [u(0.92), len * 0.92]; return len;
  },
  bumpers(g) {
    const s = g.side(), n = g.fit(4, 320); for (let i = 0; i < n; i++) g.at('bumper', (i % 2 ? -s : s) * 0.46, i * 310, 35);
    g.spot = [s * 0.86, n > 1 ? 310 : 0]; return (n - 1) * 310 + 40;
  },
};

/** Arrangements for wide water, with something worth a detour on both sides. */
const FIELD_OF: Record<Trap, string> = {
  bubbles: 'crowdB', pillars: 'crowdP', acid: 'pools', geysers: 'pools', bacts: 'drift', drifters: 'drift', chicane: 'pens', curtains: 'isles', gates: 'isles', rotors: 'mills', macros: 'herd', lights: 'spots', against: 'rivers', boulders: 'slide', whirls: 'whirl', worm: 'worm',
};
/** A crowd in open water: staggered rows, arrowheads, a winding lane, or rings with a heart. */
const crowd = (g: G, k: Kind, r: number, dx: number, dy: number, rows: number) => {
  const h = g.w, spots: [number, number][] = [], shape = Math.floor(g.r() * 4), s = g.side(); let len = 0, soft: [number, number] = [0, dy * 0.5];
  if (shape === 0) { const m = Math.floor((h * 0.92) / dx); rows = g.fit(rows, dy); for (let i = 0; i < rows; i++) for (let j = -m - 1; j <= m + 1; j++) spots.push([(j + (i % 2 ? 0.5 : 0)) * dx, i * dy]); len = (rows - 1) * dy; soft = [0.5 * dx, dy]; }
  else if (shape === 1) { const n = g.fit(2, dy * 1.7), arm = Math.floor((h * 0.86) / (dx * 0.72)); for (let q = 0; q < n; q++) for (let j = 0; j <= arm; j++) for (const w of j ? [-1, 1] : [0]) spots.push([w * j * dx * 0.72, q * dy * 1.7 + (q % 2 ? arm - j : j) * 88]); len = (n - 1) * dy * 1.7 + arm * 88; soft = [0, len + 90]; }
  else if (shape === 2) { len = Math.min(g.room - 120, 1150); const lane = (y: number) => Math.sin((y / 520) * 3.14 * s) * h * 0.42; for (let y = 0; y <= len; y += 175) for (const w of [-1, 1]) spots.push([lane(y) + w * (118 + r), y], [lane(y) + w * (118 + r + dx * 0.86), y + 80]); soft = [lane(len * 0.5), len * 0.5]; }
  else { const n = g.fit(2, 520), R = Math.min(h * 0.62, 168 + r); for (let q = 0; q < n; q++) for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283 + 0.35, x = Math.sin(a) * R, y = Math.cos(a) * R; if (Math.abs(x) > 62) spots.push([x + (q % 2 ? -s : s) * h * 0.24, R + q * 520 + y]); } len = (n - 1) * 520 + 2 * R; soft = [s * h * 0.24, R]; }
  for (const [x, y] of spots) if (Math.abs(x) < h - r - 6) g.at(k, x / h, y, r * g.rr(0.9, 1.1));
  g.spot = [soft[0] / h, soft[1]]; g.prize(g.spot[0], g.spot[1]); for (let i = 0; i < 3; i++) g.at('baby', g.spot[0] + (i - 1) * 0.07, g.spot[1] + 62, 15); g.prize(g.side() * 0.9, len + 140); return len + 160;
};
const FIELDS: Record<string, (g: G) => number> = {
  crowdB: (g) => crowd(g, 'bubble', 38, 235, 310, 3 + Math.round(g.r())),
  crowdP: (g) => crowd(g, 'pillar', 44, 250, 340, 3),
  pools(g) {
    const n = g.fit(4, 380), s = g.side(); for (let i = 0; i < n; i++) { const r = g.rr(92, 122); g.at('acid', (i % 2 ? -s : s) * g.rr(0.28, 0.5), i * 370, r, r * 0.74); if (g.r() < 0.6) g.at('acid', (i % 2 ? s : -s) * 0.86, i * 370 + 60, 74, 58); }
    g.prize(-s * 0.05, 190); g.prize(s * 0.8, 370 * Math.max(1, n - 1) + 120); return (n - 1) * 370 + 160;
  },
  drift(g) {
    const n = g.fit(4 + Math.round(g.d), 320); for (let i = 0; i < n; i++) for (const q of [-0.5, 0.5]) g.at(g.gen.w.mix.includes('bacts') ? 'bact' : 'spike', q, i * 310, 21, g.w * 0.36, (0.8 + g.d * 0.35) * (i % 2 ? 1 : 0.85), i * 1.7 + q * 3);
    g.prize(0, 155); g.prize(g.side() * 0.9, (n - 1) * 310 + 150); return (n - 1) * 310 + 160;
  },
  /** A prize inside a ring of urchins, open at both ends. */
  pens(g) {
    const s = g.side(), R = 158; for (const [u, dy] of [[s * 0.48, 190], [-s * 0.48, 640]]) { if (dy + 200 > g.room) break; for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283 + 0.26, x = Math.sin(a), y = Math.cos(a); if (Math.abs(x) < 0.36) continue; g.at('spike', u + (x * R) / g.w, dy + y * R, 17); } g.prize(u, dy, 'ring'); }
    return g.room > 850 ? 830 : 380;
  },
  mills(g) {
    const n = g.fit(3, 420), s = g.side(); for (let i = 0; i < n; i++) g.at('rotor', (i % 2 ? -s : s) * 0.4, 90 + i * 420, 74, 0, g.side() * (1 + g.d * 0.5));
    g.prize(-s * 0.45, 90); g.prize(s * 0.88, 90 + (n - 1) * 420); return (n - 1) * 420 + 220;
  },
  herd(g) { const s = g.side(); g.at('macro', s * 0.45 - 0.3, 260, 32); g.at('macro', s * 0.45 + 0.3, 300, 32); g.prize(s * 0.45, 420); g.at('ring', -s * 0.6, 200, 42); g.prize(-s * 0.85, 620); return 700; },
  spots(g) { const n = g.fit(3, 420); for (let i = 0; i < n; i++) g.at('light', (i % 2 ? -1 : 1) * 0.42, i * 400 + 60, 60, g.w * 0.4, 0.8 + g.d * 0.3, i * 2.1); g.prize(0, 260); g.prize(g.side() * 0.88, (n - 1) * 400 + 180); return (n - 1) * 400 + 200; },
  whirl(g) { const n = g.fit(3, 520), s = g.side(); for (let i = 0; i < n; i++) g.at('whirl', (i % 2 ? -s : s) * 0.4, 100 + i * 480, 135, i % 2 ? -1 : 1); g.prize(-s * 0.82, 100); g.prize(s * 0.82, 100 + 480 * (n - 1)); return (n - 1) * 480 + 240; },
  worm(g) { const n = g.fit(2, 760); for (let i = 0; i < n; i++) g.at('worm', 0, 220 + i * 700, 27, g.w * 0.62, (i % 2 ? -1 : 1) * (0.75 + g.d * 0.25), i * 2); g.prize(g.side() * 0.8, 520); g.prize(g.side() * 0.6, 60); return (n - 1) * 700 + 460; },
  slide(g) { const s = g.side(), n = g.fit(3, 520); for (let i = 0; i < n; i++) { g.at('boulder', (i % 2 ? -s : s) * g.rr(0.25, 0.5), 200 + i * 480, 58); if (g.d > 0.3) g.at('boulder', (i % 2 ? s : -s) * g.rr(0.55, 0.8), 420 + i * 480, 42); } g.prize(s * 0.86, 100); g.prize(-s * 0.86, n * 480); return n * 480 + 60; },
  isles(g) {
    const n = g.fit(4, 420), s = g.side(); for (let i = 0; i < n; i++) g.isle((i % 2 ? -s : s) * g.rr(0.28, 0.42), 200 + i * 400, g.rr(170, 230), g.rr(56, 88));
    for (let i = 1; i < n; i += 2) g.at('ring', (i % 2 ? s : -s) * 0.4, 200 + i * 400, 40); g.prize(-s * 0.5, 200); g.prize(s * 0.86, 200 + 400 * (n - 1)); return (n - 1) * 400 + 420;
  },
  rivers(g) {
    const len = Math.min(g.room - 40, g.rr(1100, 1700)), s = g.side(), ph = g.r() * 6; if (len < 500) return 200; g.band('flow', 0, len, 66, (q) => s * 0.64 + 0.14 * Math.sin(ph + q * 7)); g.band('rail', 0, len, 24, (q) => -s * 0.58 + 0.2 * Math.sin(ph + (q * len) / 190));
    const n = Math.floor(len / 520); for (let i = 0; i < n; i++) g.at('spike', 0, 260 + i * 520, 20, g.w * 0.16, 0.9, i * 2); g.prize(s * 0.64 + 0.14 * Math.sin(ph + 5.6), len * 0.8); g.prize(-s * 0.88, len * 0.45); return len;
  },
  pinball: (g) => crowd(g, 'bumper', 36, 265, 290, 4),
};
