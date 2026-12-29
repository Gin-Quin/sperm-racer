// The five circuits, laid out by hand: each one introduces its novelty, plays with it, turns it upside down, then goes all out.
// They use the same tools as the tracks drawn at random (`generate.ts`), and the same rule: there is always a way through.
import { CHUNKS, ease, FIELDS, G, Gen, mix, type Frame } from './generate';
import { DS, EQ_BAR, TILE, type Kind, type Lane, type LaneKind, type Level, type Zone, type ZoneKind } from './level';
import { lookOfCircuit } from './world';

/** One path of a fork: its sign, its half width, and what it holds over `len`. */
export interface Way { k: LaneKind; h?: number; f(g: G, len: number): void; /** What its sign says, instead of the usual word. */ n?: [string, string] }

export class Track extends Gen {
  /** Stretches where nothing gets added. */
  private full: [number, number][] = []; private coins = 0; private zones = 0;
  get cid() { return this.w.circuit!; }

  /** A stretch of a given width, furnished by `f`. `free`: toys may fill its gaps. */
  part(h: number, len: number, f: (g: G) => void, free = false) {
    const y0 = this.grow(h); this.keys.push([y0 + len, h]); f(new G(this, this.trunk, y0, len, this.w.diff)); if (!free) this.full.push([y0 - 60, y0 + len]); this.go(len); return y0;
  }
  /** Some room to breathe, with toys. */
  rest(len: number, h = 215) { this.part(h, len, () => {}, true); }
  zone(k: ZoneKind, y0: number, y1: number, o: Partial<Zone> = {}): Zone { const z: Zone = { id: this.zones++, k, y0, y1, h: 0, v: 0, n: 0, x: 0, r: 0, lanes: [], ...o }; this.l.zones.push(z); return z; }
  mood(k: 0 | 1, y = this.y) { this.zone('mood', y, y + 60, { look: lookOfCircuit(this.cid, k) }); }
  /** From here on, that part of the tune (`SCENES` in audio.ts, `REEL` in beat.ts). A race starts with the first. */
  tune(n: number, y = this.y) { this.zone('mood', y, y + 40, { n }); }
  coin(g: G, u: number, dy: number, z = 0) { g.at('coin', u, dy, 24, 0, z, this.coins++); }
  bend2(d: number, len: number) { this.turns.push({ y0: this.y, len, d }); }

  /** Do the signs of a fork stay blank until the path has been explored? */ secret = false;
  /** Paths far apart, two to five of them. The one you do not take stays out of sight. */
  cut(far: number, core: number, ways: Way[], turn = 0) {
    const K = ways.length, H = K > 3 ? 78 * K : K > 2 ? 255 : 235; this.grow(H); this.go(260); const D = 900 + far * 1.15, y0 = Math.ceil(this.y / DS) * DS, y1 = y0 + Math.ceil((2 * D + core) / DS) * DS; if (turn) this.turns.push({ y0: y0 + D, len: Math.max(900, core * 0.8), d: turn });
    const p = (y: number) => ease((y - y0) / D) * ease((y1 - y) / D), lanes = ways.map((q, k): Frame => { const s = (2 * k) / (K - 1) - 1, share = ((2 * k + 1) / K - 1) * H; return { c: (y) => this.bend(y) + mix(share, s * far + 26 * Math.sin(y / 330 + k), p(y)), h: (y) => mix(H / K, q.h ?? 165, p(y)) }; });
    this.split(y0, y1, lanes); const yA = y0 + D * 0.62, yB = y1 - D * 0.62, gate = Math.round(y0 + D * 0.84); this.l.forks.push({ id: this.l.forks.length, y: y0, end: y1, gate, lanes: ways.map((q, i) => ({ k: q.k, x: lanes[i].c(gate), n: q.n })), secret: this.secret });
    ways.forEach((q, i) => q.f(new G(this, lanes[i], yA, yB - yA, this.w.diff), yB - yA)); this.full.push([y0, y1]); this.y = y1; this.keys.push([y1, this.h]);
  }
  chunk(g: G, name: string, dy: number, room = g.room - dy) { return dy + CHUNKS[name](new G(this, g.f, g.y + dy, room, g.d)); }
  field(name: string, h: number, len: number) { this.part(h, len, (g) => { FIELDS[name](g); }, true); }

  // ---------------------------------------------------------------- flying
  /** A row of trampolines. `len`: how far they send you, `h`: how high. */
  tramps(g: G, dy: number, us: number[], len = 620, h = 105, r = 46) { for (const u of us) g.at('tramp', u, dy, r, len, h); }
  bulls(g: G, dy: number, us: number[], r = 74) { for (const u of us) g.at('bull', u, dy, r); }
  hoop(g: G, dy: number, u: number, z: number, r = 52) { g.at('hoop', u, dy, r, 0, z); }
  /** Everybody takes off, over nothing at all. Ends on three targets. */
  leap(len: number, h: number, v: number, burp = 0, hoops: number[] = [], us: number[] = [-0.6, 0, 0.6], H = 260) {
    const y0 = this.grow(H); this.zone('fly', y0, y0 + len, { h, v, n: burp }); const g = new G(this, this.trunk, y0, len, 0); this.keys.push([y0 + len + 300, H]);
    hoops.forEach((u, i) => { const p = (i + 1) / (hoops.length + 1); this.hoop(g, p * len, u, 4 * h * p * (1 - p)); }); this.bulls(g, len, us); this.full.push([y0 - 200, y0 + len + 240]); this.go(len + 300); return g;
  }
  /** A cannon shoots `len` ahead and up to `side` units to the left or to the right. */
  cannon(g: G, u: number, dy: number, len: number, side: number, ph = 0) { g.at('cannon', u, dy, 44, len, side, ph); }
  /** Juggled balls, one row after the other. They come down in turns. */
  balls(g: G, dy: number, n: number, rows: number, step = 330, time = 1.5) { for (let i = 0; i < rows; i++) for (let k = 0; k < n; k++) g.at('juggle', ((k + 0.5) / n) * 1.72 - 0.86 + (i % 2 ? 0.07 : -0.07), dy + i * step, 33, 0, time, (k * (n > 3 ? 0.4 : 0.5) + i * 0.31) % 1); }

  // ---------------------------------------------------------------- the tubes
  /** A tube: lanes from left to right, given by their speed. Below zero they come at you. */
  lanes(h: number, len: number, lanes: { v: number; gap: number; ramps?: number }[], f?: (g: G) => void) {
    const y0 = this.grow(h); this.keys.push([y0 + len, h]); const n = Math.ceil(len / DS) + 1, id = this.zones, K = lanes.length;
    const ls = lanes.map((q, k): Lane => { const xs = new Float32Array(n); for (let i = 0; i < n; i++) { const y = y0 + i * DS; xs[i] = this.bend(y) + this.half(y) * (((k + 0.5) / K) * 2 - 1) * 0.9; } return { xs, v: q.v, gap: q.gap, seed: id * 11 + k * 3 + 5, ramps: q.ramps ?? 0 }; });
    this.zone('tube', y0, y0 + len, { lanes: ls }); f?.(new G(this, this.trunk, y0, len, this.w.diff)); this.full.push([y0 - 80, y0 + len + 40]); this.go(len); return y0;
  }
  /** Valves: small pillars of muscle, and two flaps between each pair. `free`: the one that never shuts. */
  valves(n: number, free: number) {
    const h = 74 * n, y0 = this.grow(h), g = new G(this, this.trunk, y0, 1500, 0), dy = 760; this.keys.push([y0 + 1500, h]);
    for (let i = 1; i < n; i++) g.isle((i / n) * 2 - 1, dy, 130, 21); for (let i = 0; i < n; i++) g.at('valve', ((i + 0.5) / n) * 2 - 1, dy, 54, i === free ? 1 : 0, 0, i * 2.2); this.full.push([y0, y0 + 1500]); this.go(1500);
  }
  /** Travellers going round a sleeping gland: with you on one side, at you on the other. */
  gland(R: number, folk: number, turn: number, f: (g: G, ry: number) => void) {
    this.grow(230); this.go(200); const w = 150, C = R + w, y0 = Math.ceil(this.y / DS) * DS, half = Math.ceil((C + 340) / DS) * DS, y1 = y0 + 2 * half, m = y0 + half, cx = (y: number) => this.bend(y);
    const ring = (y: number, r: number) => { const d = Math.abs(y - m); return d < r ? Math.sqrt(r * r - d * d) : 0; }, out = (y: number) => Math.max(230, ring(y, C) * 1.02, 230 + (C - 230) * ease(1 - Math.abs(y - m) / half) * 0.9);
    for (let y = y0; y <= y1; y += 60) this.keys.push([y, out(y)]); this.h = 230;
    const n = Math.floor((2 * R) / DS) + 1, h0 = m - Math.floor(n / 2) * DS, lo = new Float32Array(n), hi = new Float32Array(n); for (let i = 0; i < n; i++) { const y = h0 + i * DS, q = ring(y, R - 6) * 0.98; lo[i] = cx(y) - q; hi[i] = cx(y) + q; } this.hole(h0, h0 + (n - 1) * DS, lo, hi, false);
    this.zone('gland', m - C, m + C, { x: cx(m), r: R + w * 0.5, v: turn, n: folk }); this.l.forks.push({ id: this.l.forks.length, y: h0, end: h0 + (n - 1) * DS, gate: h0 + 160, lanes: [{ k: turn > 0 ? 'wrong' : 'calm', x: cx(m) - R }, { k: turn > 0 ? 'calm' : 'wrong', x: cx(m) + R }] });
    f(new G(this, this.trunk, m, C, 0), R + w * 0.5); this.full.push([y0, y1]); this.y = y1; this.keys.push([y1, 230]);
  }

  // ---------------------------------------------------------------- the beat
  /** A loudspeaker on one side: `out` is the share of the width it takes, `every` how many beats between two punches. */
  amp(g: G, side: number, dy: number, out: number, every: number, ph: number, r = 46) { const y = g.y + dy, c = g.f.c(y), h = g.f.h(y), e = g.at('amp', 0, dy, r, side, every, ph); e.x = side < 0 ? c - h + 2 * h * out : c + h - 2 * h * out; }
  dance(len: number, pat: number, f?: (g: G) => void) { const h = (TILE * 5) / 2 + 6, y0 = this.grow(h), n = Math.round(len / TILE) * TILE; this.keys.push([y0 + n, h]); this.zone('dance', y0, y0 + n, { n: pat }); f?.(new G(this, this.trunk, y0, n, 0)); this.full.push([y0, y0 + n]); this.go(n); }
  walls(len: number, h: number, take: number, f?: (g: G) => void) { const y0 = this.grow(h), n = Math.round(len / EQ_BAR) * EQ_BAR; this.keys.push([y0 + n, h]); this.zone('eq', y0, y0 + n, { h: take }); f?.(new G(this, this.trunk, y0, n, 0)); this.full.push([y0, y0 + n]); this.go(n); }

  // ---------------------------------------------------------------- mirrors
  /** A wall of mirrors with one doorway (or more): the frame that does not show your face. */
  panes(g: G, dy: number, n: number, doors: number[]) { const h = g.f.h(g.y + dy), r = h / n; for (let i = 0; i < n; i++) g.at('pane', ((i + 0.5) / n) * 2 - 1, dy, r - 3, doors.includes(i) ? 1 : 0, i); }

  /** Units left over before the Egg, for `scripts/circuits.ts`. */
  static left = 0;
  end2(toys?: string[]) {
    Track.left = this.end - this.y;
    // Whatever is left to the finish: a good straight to pick up speed for the Egg.
    const left = this.end - this.y; if (left > 900) { const g = new G(this, this.trunk, this.grow(230), left - 100, this.w.diff); this.keys.push([this.y + left - 100, 230]); g.band('flow', 80, left - 300, 60, (q) => 0.42 * Math.sin(q * 5)); this.go(left - 100); }
    this.finish(); this.sprinkle(toys, this.full); this.bake();
  }
}
const k = (g: G, kind: Kind, u: number, dy: number, r: number, a = 0, b = 0, ph = 0) => g.at(kind, u, dy, r, a, b, ph);
const ring = (g: G, us: number[], dy: number, step: number) => us.forEach((u, i) => k(g, 'ring', u, dy + i * step, 40));
const kids = (g: G, u: number, dy: number, n = 3, du = 0) => { for (let i = 0; i < n; i++) k(g, 'baby', u + i * du, dy + i * 80, 15); };

// ==================================================================== 1. The Flying Circus
function circus(t: Track) {
  t.rest(900, 230);
  // A first bounce, right in the middle: everybody finds out.
  t.part(235, 2300, (g) => { t.tramps(g, 200, [-0.62, 0, 0.62], 640, 100, 56); ring(g, [-0.62, 0, 0.62], 1080, 0); t.tramps(g, 1420, [-0.4, 0.4], 640, 110, 52); t.bulls(g, 2060, [-0.4, 0.4]); });
  // Hopping over islands: the short way is through the air.
  t.part(330, 4300, (g) => {
    for (let i = 0; i < 4; i++) { const s = i % 2 ? 1 : -1, y = 420 + i * 980; g.isle(s * 0.1, y + 330, 260, 128); t.tramps(g, y, [s * 0.1], 700, 120, 54); t.bulls(g, y + 700, [s * 0.1], 62); k(g, 'bumper', -s * 0.72, y + 330, 34); if (i === 1) g.give('nuc', s * 0.9, y + 330); if (i === 2) g.give('nuc', -s * 0.72, y + 520); else kids(g, s * 0.8, y + 200); }
  });
  t.rest(700);
  // Jugglers: go under while the ball is up.
  t.part(250, 2300, (g) => { t.balls(g, 260, 3, 5, 400, 1.6); g.give('shield', 0, 1980); });
  // Three bounces in a row, then the rail.
  t.bend2(-260, 1500); t.part(220, 2700, (g) => { let y = 200; for (const u of [-0.45, 0.35, -0.3]) { t.tramps(g, y, [u], 560, 100, 50); t.hoop(g, y + 280, u, 100); y += 575; } t.bulls(g, y - 15, [-0.3]); g.band('rail', y + 120, 2640, 24, (q) => -0.3 + 0.55 * Math.sin(q * 5)); });
  // The first cannon. It cannot be missed: three of them side by side.
  t.part(240, 2700, (g) => { for (const u of [-0.62, 0, 0.62]) t.cannon(g, u, 260, 1500, 90, u * 3); for (const u of [-0.5, 0.1, 0.55]) t.hoop(g, 1010, u, 130); t.bulls(g, 1760, [-0.6, 0, 0.6]); kids(g, 0, 2100, 4); });
  // Down below or up above.
  t.cut(480, 3000, [
    { k: 'air', h: 175, f: (g, len) => { let y = 60, i = 0; while (y < len - 900) { const u = i % 2 ? 0.34 : -0.34; t.tramps(g, y, [u], 620, 115, 50); t.hoop(g, y + 310, u, 115); if (i === 1) t.coin(g, 0.62, y + 310, 100); y += 640; i++; } t.bulls(g, y - 20, [i % 2 ? -0.34 : 0.34]); g.give('nuc', 0, y + 200); } },
    { k: 'pinball', h: 185, f: (g, len) => { let y = 0; for (let i = 0; i < 6 && y < len - 300; i++, y += 330) k(g, 'bumper', i % 2 ? 0.46 : -0.46, y + 100, 35); g.give('nuc', 0.8, 760); if (y < len - 700) t.balls(g, y + 160, 2, 3, 380, 1.5); } },
  ], 160);
  t.mood(1); t.rest(700, 230);
  // Night falls on the big top: the Great Leap, for the whole pack at once.
  t.tune(2, t.leap(1900, 210, 1150, 0, [-0.35, 0.3, -0.1]).y);
  t.part(255, 1900, (g) => { ring(g, [0.4, -0.4, 0.4], 200, 330); g.give('nuc', -0.8, 1150); k(g, 'rotor', 0, 1500, 74, 0, 1.1); }, true);
  // From barrel to barrel: aim, or trust the fuse.
  t.part(300, 5300, (g) => {
    let y = 260; const us = [0, -0.42, 0.42, -0.2]; us.forEach((u, i) => { const next = us[i + 1] ?? 0, L = 1180; t.cannon(g, u, y, L, Math.min(230, Math.abs(next - u) * 300 + 60), i * 1.4); t.hoop(g, y + L * 0.5, (u + next) / 2, 130, 58); if (i === 2) t.coin(g, 0.86, y + L * 0.56, 120); g.isle(u > 0 ? -0.6 : 0.6, y + 620, 250, 48); y += L + (i < 3 ? 26 : 0); }); t.bulls(g, y, [-0.55, 0, 0.55], 80); ring(g, [0, 0], y + 220, 260);
  });
  t.rest(800);
  // The juggling lesson again, faster, with trampolines to skip it.
  t.part(290, 3300, (g) => { t.balls(g, 300, 4, 3, 360, 1.35); t.tramps(g, 1450, [-0.75, 0.75], 760, 130, 50); t.balls(g, 1700, 4, 2, 330, 1.35); t.bulls(g, 2210, [-0.75, 0.75]); g.give('nuc', 0, 2100); k(g, 'rotor', -0.45, 2760, 74, 0, 1.2); k(g, 'rotor', 0.45, 2760, 74, 0, -1.2); });
  t.bend2(300, 1700); t.part(200, 2000, (g) => { g.band('flow', 60, 1900, 58, (q) => 0.5 * Math.sin(q * 6)); ring(g, [0.4, -0.3, 0.45], 420, 480); });
  // Three rings, three acts: choose yours.
  t.cut(560, 2900, [
    { k: 'guns', h: 165, f: (g, len) => { t.cannon(g, 0, 60, 1300, 110, 0); t.hoop(g, 710, 0, 130); t.cannon(g, 0, 1386, 1300, 110, 2); t.hoop(g, 2036, 0, 130); t.bulls(g, Math.min(len - 60, 2686), [0]); } },
    { k: 'letters', h: 160, f: (g, len) => { for (let i = 0; i < 4; i++) k(g, 'spike', i % 2 ? 0.42 : -0.42, 200 + i * 460, 20); for (let i = 0; i < 2; i++) g.give('nuc', i % 2 ? -0.5 : 0.5, 430 + i * 900); g.at('ring', 0, len - 200, 40); } },
    { k: 'air', h: 165, f: (g, len) => { let y = 60; for (let i = 0; y < len - 700; i++, y += 590) { t.tramps(g, y, [i % 2 ? -0.3 : 0.3], 575, 110, 50); t.hoop(g, y + 287, i % 2 ? -0.3 : 0.3, 110); } } },
  ], -200);
  // Trampolines everywhere, and what a view.
  t.part(420, 4600, (g) => {
    for (let i = 0; i < 6; i++) for (const u of i % 2 ? [-0.7, 0, 0.7] : [-0.36, 0.36]) t.tramps(g, 200 + i * 640, [u], 628, 125, 50); for (let i = 0; i < 6; i++) t.hoop(g, 520 + i * 640, i % 2 ? (i === 3 ? -0.7 : 0.7) : i === 2 ? 0.36 : -0.36, 122); t.bulls(g, 4040, [-0.7, 0, 0.7]); for (let i = 0; i < 4; i++) k(g, 'juggle', i % 2 ? -0.18 : 0.18, 640 + i * 880, 33, 0, 1.5, i * 0.3); t.coin(g, -0.93, 2430); g.give('nuc', 0.95, 3100);
  });
  t.rest(900);
  t.part(250, 2600, (g) => { t.balls(g, 200, 3, 3, 420, 1.3); k(g, 'bumper', -0.5, 1500, 35); k(g, 'bumper', 0.5, 1500, 35); g.give('nuc', 0, 1500); t.balls(g, 1900, 3, 2, 380, 1.3); }, true);
  t.part(230, 1800, (g) => { g.band('rail', 40, 1700, 24, (q) => 0.55 * Math.sin(q * 9)); g.give('gene', 0.84, 900); });
  // Human cannonballs, straight at the Egg.
  t.part(250, 2900, (g) => { for (const u of [-0.66, 0, 0.66]) t.cannon(g, u, 200, 1250, 120, u * 2); for (const u of [-0.45, 0.45]) t.hoop(g, 825, u, 130); for (const u of [-0.66, 0, 0.66]) { t.cannon(g, u, 1476, 1250, 120, 1 + u); } t.hoop(g, 2100, 0, 130, 60); t.bulls(g, 2726, [-0.6, 0, 0.6]); });
  t.end2(['babies', 'hoops', 'bumps', 'suds', 'strand', 'drift']);
}

// ==================================================================== 2. The Great Migration
function migration(t: Track) {
  t.rest(800, 235);
  // A small tube: slow travellers, all going your way.
  t.lanes(230, 3300, [{ v: 230, gap: 900 }, { v: 300, gap: 1050 }, { v: 370, gap: 1300 }], (g) => { kids(g, -0.3, 900); kids(g, 0.3, 1700); k(g, 'timer', 0, 2700, 40); });
  t.rest(500);
  // Giants, with springy backs.
  t.lanes(270, 3900, [{ v: 260, gap: 1000, ramps: 1 }, { v: 330, gap: 900 }, { v: 330, gap: 900 }, { v: 260, gap: 1000, ramps: 1 }], (g) => { g.give('nuc', 0, 1500); ring(g, [-0.24, 0.24], 2300, 700); });
  t.valves(4, 2);
  t.part(240, 1500, (g) => { g.band('flow', 80, 1400, 60, (q) => 0.4 * Math.sin(q * 5)); k(g, 'timer', 0, 1200, 40); g.give('nuc', -0.75, 800); });
  // Two ways side by side: those who turned back are on the left.
  t.lanes(300, 4600, [{ v: -250, gap: 1250 }, { v: -200, gap: 1500 }, { v: 280, gap: 1000 }, { v: 360, gap: 1200, ramps: 0.4 }], (g) => { for (let i = 0; i < 4; i++) g.at('ring', -0.45, 700 + i * 950, 42); g.give('nuc', -0.9, 2000); k(g, 'timer', 0, 4200, 40); });
  // The gland. Going the wrong way round is shorter, and there is a coin in it.
  t.gland(430, 6, 0.62, (g, r) => { const q = (a: number, d = 0): [number, number] => [((r + d) * Math.cos(a)) / g.f.h(g.y + (r + d) * Math.sin(a)), (r + d) * Math.sin(a)]; t.coin(g, ...q(Math.PI, 34)); for (const a of [-0.7, 0, 0.7]) k(g, 'baby', ...q(a), 15); g.give('nuc', ...q(Math.PI + 0.62, -20)); k(g, 'ring', ...q(0.35), 40); });
  t.rest(700);
  // Urchins stuck to one side of the tube, then the other.
  t.part(250, 3300, (g) => { for (let i = 0; i < 4; i++) { const s = i % 2 ? 1 : -1; for (let j = 0; j < 5; j++) k(g, 'spike', s * (0.92 - j * 0.17), 260 + i * 720 + j * 46, 17); k(g, 'bumper', -s * 0.72, 560 + i * 720, 32); } g.give('shield', 0, 1700); g.give('nuc', 0.85, 2560); });
  // Straight on, or through the back way.
  t.cut(520, 3600, [
    { k: 'turbo', h: 175, f: (g, len) => { const n = Math.floor(len / 560); for (let i = 0; i < n; i++) k(g, 'bact', 0, 160 + i * 560, 22, g.w * 0.46, 1.1, i * 2); for (let i = 0; i < n; i++) g.at('ring', i % 2 ? 0.4 : -0.4, 420 + i * 560, 40); } },
    { k: 'pipe', h: 160, f: (g, len) => { g.pipe(0, 340, len + 700, () => t.bend(g.y + len + 700)); g.at('ring', 0, 130, 40); } },
  ], 220);
  t.mood(1); t.tune(2); t.rest(500);
  // Rush hour: five lanes, and a pill that will not wait.
  t.lanes(370, 5200, [{ v: 250, gap: 900, ramps: 0.7 }, { v: 330, gap: 820 }, { v: 1080, gap: 5200 }, { v: 330, gap: 820 }, { v: 250, gap: 900, ramps: 0.7 }], (g) => { g.give('nuc', 0.6, 1300); kids(g, -0.35, 2100, 4); t.coin(g, -0.96, 3300); k(g, 'timer', 0, 4500, 40); });
  t.valves(5, 0);
  t.bend2(-320, 1700); t.part(210, 1900, (g) => { g.band('rail', 40, 1800, 24, (q) => 0.5 * Math.sin(q * 9)); g.give('nuc', 0.86, 1000); });
  // Jumping from one giant to the next.
  t.lanes(300, 4500, [{ v: 240, gap: 760, ramps: 0.8 }, { v: 280, gap: 900, ramps: 1 }, { v: 280, gap: 900, ramps: 1 }, { v: 240, gap: 760, ramps: 0.8 }], (g) => { g.give('nuc', 0, 2300); for (let i = 0; i < 3; i++) t.hoop(g, 1100 + i * 1200, i % 2 ? 0.25 : -0.25, 100); });
  t.rest(700);
  // Against the flow: everybody comes at you.
  t.lanes(320, 4400, [{ v: -260, gap: 1500 }, { v: -330, gap: 1700 }, { v: -260, gap: 1500 }, { v: -330, gap: 1700 }], (g) => { ring(g, [-0.22, 0.68, -0.68, 0.22], 700, 900); t.coin(g, 0.22, 2050); g.give('gene', -0.22, 3300); k(g, 'timer', 0, 4000, 40); });
  // The gland again, tighter and busier.
  t.gland(330, 5, -0.8, (g, r) => { for (const a of [2.4, Math.PI, 3.9]) { const y = r * Math.sin(a); k(g, 'baby', (r * Math.cos(a)) / g.f.h(g.y + y), y, 15); } });
  t.field('pinball', 390, 2200);
  t.lanes(340, 5200, [{ v: -280, gap: 1500 }, { v: 300, gap: 900, ramps: 0.5 }, { v: 1080, gap: 5200 }, { v: 300, gap: 900, ramps: 0.5 }, { v: 380, gap: 1000 }], (g) => { g.give('nuc', -0.9, 1700); g.give('nuc', 0.45, 3400); k(g, 'timer', 0, 4700, 40); });
  t.end2(['babies', 'hoops', 'bumps', 'suds', 'strand', 'drift', 'guard']);
}

// ==================================================================== 3. Josiane Is Hungry
function josiane(t: Track) {
  t.rest(1400, 230);
  t.part(240, 1900, (g) => { t.chunk(g, 'bubbles', 160); kids(g, 0, 1500, 4); }, true);
  // Something moves in the dark behind.
  let a = t.y; t.part(235, 2600, (g) => { for (let i = 0; i < 4; i++) k(g, 'pillar', i % 2 ? 0.5 : -0.5, 400 + i * 540, 44); g.give('nuc', -0.84, 940); g.at('ring', 0, 2400, 40); });
  t.bend2(260, 1300); t.part(200, 1700, (g) => { for (let i = 0; i < 3; i++) k(g, 'spike', i % 2 ? -0.45 : 0.45, 300 + i * 460, 20); g.give('nuc', 0.2, 1500); });
  t.part(280, 2600, (g) => { for (let i = 0; i < 4; i++) g.isle(i % 2 ? 0.36 : -0.36, 300 + i * 560, 190, 70); ring(g, [0.45, -0.45, 0.45], 300, 560); });
  t.tune(2, a); t.zone('chase', a, t.y, { h: 470, v: 560 });
  t.rest(1100);
  // A deep fork: she can only follow one of the paths, and it is always yours.
  a = t.y; t.cut(520, 3200, [
    { k: 'turbo', h: 170, f: (g, len) => { g.band('rail', 60, len * 0.5, 24, (q) => 0.4 * Math.sin(q * 8)); for (let i = 0; i < 3; i++) k(g, 'spike', i % 2 ? 0.4 : -0.4, len * 0.5 + 250 + i * 430, 20); } },
    { k: 'letters', h: 175, f: (g, len) => { for (let i = 0; i < 4; i++) k(g, 'bact', 0, 200 + i * 520, 22, g.w * 0.48, 1, i * 2); g.give('nuc', 0.5, 460); g.give('nuc', -0.5, 1500); g.at('ring', 0, len - 150, 40); } },
  ], -240); t.part(230, 900, (g) => { ring(g, [-0.4, 0.4], 200, 380); }); t.zone('chase', a, t.y, { h: 430, v: 590 });
  // Lights out. Her lure is the only lamp, and it is not there to help.
  t.rest(500); a = t.y;
  t.part(300, 3900, (g) => { for (let i = 0; i < 7; i++) { const s = i % 2 ? 1 : -1; k(g, 'pillar', s * 0.42, 300 + i * 500, 46); if (i % 2) k(g, 'spike', -s * 0.74, 540 + i * 500, 20); } g.give('nuc', 0, 1050); g.give('shield', -0.8, 2300); t.coin(g, 0.88, 2830); });
  t.part(260, 1900, (g) => { for (let i = 0; i < 3; i++) k(g, 'whirl', i % 2 ? 0.45 : -0.45, 300 + i * 560, 105, i % 2 ? -1 : 1); }); t.tune(3, a - 200); t.zone('dark', a - 200, t.y + 100); t.zone('chase', a + 500, t.y, { h: 410, v: 600 });
  // She has gone round and she is waiting in front, mouth wide open. There is no other way.
  t.rest(900, 250); const mouth = t.y; t.tune(4); t.mood(1, mouth + 260);
  t.part(255, 1900, (g) => { g.band('flow', 40, 700, 110, () => 0); for (let i = 0; i < 3; i++) k(g, 'curtain', i % 2 ? 0.5 : -0.5, 900 + i * 400, 130, 17); });
  t.part(360, 4200, (g) => { for (let i = 0; i < 6; i++) k(g, 'acid', (i % 2 ? 1 : -1) * (i % 3 ? 0.42 : 0.6), 300 + i * 620, 112, 82); for (let i = 0; i < 5; i++) k(g, i % 2 ? 'bubble' : 'pillar', i % 2 ? -0.62 : 0.66, 560 + i * 640, 42); t.coin(g, -0.94, 2160); g.give('nuc', 0, 1240); g.give('gene', 0.92, 3000); });
  t.bend2(-280, 1500); t.part(190, 1700, (g) => { for (let i = 0; i < 2; i++) k(g, 'gate', 0, 400 + i * 640, 74, g.w * 0.38, 0.9, i * 2); });
  t.part(400, 3600, (g) => { k(g, 'worm', 0, 520, 27, 250, 0.9); for (let i = 0; i < 4; i++) k(g, 'acid', i % 2 ? 0.5 : -0.5, 1150 + i * 480, 118, 86); g.give('nuc', 0.86, 1160); k(g, 'worm', 0, 3150, 27, 250, -0.95, 2); });
  t.part(220, 1500, (g) => { g.band('flow', 60, 1450, 70, (q) => 0.35 * Math.sin(q * 5)); ring(g, [0.2, 0, -0.2], 300, 420); });
  t.zone('belly', mouth, t.y, { n: 6.4 });
  // One enormous burp, and everybody is out.
  t.mood(0, t.y + 1150); t.tune(5, t.leap(2300, 260, 1350, 1, [0, -0.4, 0.4, 0]).y);
  t.rest(1300); 
  // She does not like being left with an empty stomach.
  a = t.y; t.part(250, 3000, (g) => { for (let i = 0; i < 5; i++) { k(g, 'gate', 0, 300 + i * 560, 80, g.w * 0.36, 0.85, i * 2.1); } g.give('nuc', 0, 580); });
  t.part(210, 2300, (g) => { g.band('rail', 40, 2200, 24, (q) => 0.52 * Math.sin(q * 11)); for (let i = 0; i < 3; i++) k(g, 'spike', i % 2 ? -0.86 : 0.86, 500 + i * 600, 18); });
  t.zone('chase', a, t.y, { h: 380, v: 620 });
  t.cut(540, 2600, [
    { k: 'sealed', h: 170, f: (g, len) => { g.band('flow', 40, len - 40, 60, (q) => 0.3 * Math.sin(q * 7)); t.coin(g, 0, len * 0.5); g.give('nuc', 0.4, len * 0.75); } },
    { k: 'pinball', h: 180, f: (g, len) => { for (let i = 0; i * 330 < len - 200; i++) k(g, i % 3 === 2 ? 'bubble' : 'bumper', i % 2 ? 0.45 : -0.45, 100 + i * 330, 35); } },
  ], 200); { const h = t.l.holes[t.l.holes.length - 1]; h.seal = -1; }
  // Down to the Egg, with the whole jaw behind.
  a = t.y; t.part(300, 3100, (g) => { for (let i = 0; i < 5; i++) { const s = i % 2 ? 1 : -1; g.isle(s * 0.4, 320 + i * 570, 200, 84); k(g, 'spike', -s * 0.66, 520 + i * 570, 20); } g.give('nuc', -0.9, 890); });
  t.bend2(320, 1500); t.part(200, 1800, (g) => { for (let i = 0; i < 3; i++) k(g, 'bact', 0, 300 + i * 480, 22, g.w * 0.46, 1.1, i * 2); }); t.part(330, 3300, (g) => { for (let i = 0; i < 5; i++) for (const u of i % 2 ? [-0.6, 0.6] : [0]) k(g, 'pillar', u, 300 + i * 560, 50); ring(g, [0.45, -0.3, 0.45], 580, 1120); });
  t.tune(6, a); t.zone('chase', a, t.y, { h: 340, v: 640 });
  t.end2(['babies', 'hoops', 'bumps', 'suds', 'strand', 'drift']);
}

// ==================================================================== 4. The Drum Machine
function drums(t: Track) {
  t.rest(700, 230);
  // One, two: left, right. Slow and wide.
  t.tune(1); t.part(230, 3600, (g) => { for (let i = 0; i < 8; i++) t.amp(g, i % 2 ? 1 : -1, 260 + i * 400, 0.5, 4, (i % 2) * 2); g.give('nuc', 0, 2060); });
  // The floor lights up: step where it shines.
  t.dance(TILE * 24, 0, (g) => { kids(g, 0, 700); });
  t.rest(500);
  t.tune(2); t.part(240, 3500, (g) => { for (let i = 0; i < 10; i++) t.amp(g, i % 2 ? 1 : -1, 200 + i * 320, 0.5, 2, i % 2); g.give('nuc', -0.7, 1960); g.at('ring', 0, 3300, 42); });
  // The bars of the equaliser: swim up the wave.
  t.walls(4200, 260, 0.46, (g) => { ring(g, [0, 0, 0], 700, 1300); });
  t.rest(600); t.dance(TILE * 28, 1, (g) => { g.give('nuc', 0.4, TILE * 14.5); });
  // The backing track or the solo.
  t.cut(500, 3000, [
    { k: 'floor', h: 175, f: (g, len) => { for (let i = 0; i * 300 < len - 260; i++) { t.tramps(g, 120 + i * 300, [i % 2 ? 0.4 : -0.4], 284, 60, 46); } } },
    { k: 'letters', h: 175, f: (g, len) => { for (let i = 0; i * 380 < len - 400; i++) t.amp(g, i % 2 ? -1 : 1, 300 + i * 380, 0.48, 2, i % 2); g.give('nuc', 0, 490); g.give('nuc', 0, 1630); t.coin(g, 0.72, 2010); } },
  ], 180);
  // Everything stops. Three beats of silence...
  t.tune(3); t.part(280, 2600, (g) => { for (let i = 0; i < 5; i++) for (const s of [-1, 1]) t.amp(g, s, 420 + i * 420, 0.3, 4, i % 4); kids(g, 0, 500, 6); g.give('shield', 0, 1500); }); 
  // ...and the drop.
  t.tune(4); t.mood(1); t.leap(TILE * 14, 170, 1250, 0, [-0.4, 0.4]); 
  t.dance(TILE * 30, 2, (g) => { g.give('nuc', -0.4, TILE * 12.5); t.coin(g, 0.8, TILE * 21.5); });
  t.part(250, 4300, (g) => { for (let i = 0; i < 13; i++) t.amp(g, i % 2 ? 1 : -1, 200 + i * 300, 0.49, 2, i % 2, 42); g.give('nuc', 0.7, 2150); });
  t.walls(4800, 250, 0.52, (g) => { ring(g, [0, 0, 0, 0], 600, 1150); });
  t.mood(0); t.tune(5); t.rest(600);
  // Both sides at once: the gap is in the middle, then it is not.
  t.part(320, 4000, (g) => { for (let i = 0; i < 8; i++) { if (i % 2) { t.amp(g, -1, 220 + i * 460, 0.3, 2, 0); t.amp(g, 1, 220 + i * 460, 0.3, 2, 0); } else { t.amp(g, i % 4 ? -1 : 1, 220 + i * 460, 0.62, 2, 1); } } g.give('gene', 0, 2980); });
  t.dance(TILE * 24, 3, (g) => { for (let i = 0; i < 3; i++) k(g, 'bumper', i % 2 ? 0.5 : -0.5, TILE * (6 + i * 6), 34); });
  t.part(230, 1500, (g) => { g.band('rail', 40, 1450, 24, (q) => 0.55 * Math.sin(q * 6.283 * 2)); g.give('nuc', -0.84, 760); });
  // Bouncing in eighths, with the walls joining in.
  t.tune(6); t.mood(1); t.part(280, 3800, (g) => { for (let i = 0; i < 5; i++) { t.tramps(g, 160 + i * 740, [-0.36, 0.36], 440, 95, 50); t.amp(g, i % 2 ? 1 : -1, 390 + i * 740, 0.4, 2, i % 2); t.bulls(g, 600 + i * 740, [i % 2 ? -0.36 : 0.36], 60); } });
  t.walls(5000, 270, 0.55, (g) => { ring(g, [0, 0, 0], 800, 1500); t.coin(g, 0.74, 3550); });
  t.dance(TILE * 26, 2);
  t.end2(['babies', 'hoops', 'bumps', 'suds', 'strand', 'drift']);
}

// ==================================================================== 5. The Hall of Mirrors
function mirrors(t: Track) {
  /** The same thing on both sides, so that the double and you share the same line. */
  const both = (g: G, kind: Kind, u: number, dy: number, r: number, a = 0, b = 0, ph = 0) => { k(g, kind, u, dy, r, a, b, ph); k(g, kind, -u, dy, r, a, -b, ph); };
  t.rest(900, 235);
  // Mirrors show your face. The doorway does not.
  t.part(240, 2900, (g) => { t.panes(g, 500, 3, [1]); t.panes(g, 1200, 3, [0]); t.panes(g, 1900, 3, [2]); t.panes(g, 2600, 3, [0, 2]); g.give('nuc', 0, 1550); });
  t.rest(500);
  // Here comes the other one. Whatever it touches, it feels.
  let a = t.y; t.part(300, 3900, (g) => { both(g, 'ring', 0.45, 260, 38); for (let i = 0; i < 4; i++) { if (i % 2) both(g, 'pillar', 0.42, 700 + i * 640, 44); else k(g, 'pillar', 0, 700 + i * 640, 54); } both(g, 'baby', 0.6, 1030, 15); g.give('nuc', 0.7, 1660); both(g, 'ring', 0.4, 3600, 38); }); t.zone('mirror', a + 200, t.y);
  t.rest(700);
  // The picture turns over. The thumb does not.
  a = t.y; t.part(230, 3000, (g) => { t.chunk(g, 'pillars', 500, 1300); g.give('nuc', 0.3, 1500); ring(g, [-0.45, 0.45, -0.45], 1900, 330); }); t.zone('flip', a + 260, t.y - 60);
  t.bend2(-280, 1500); t.part(210, 1700, (g) => { g.band('flow', 60, 1600, 60, (q) => 0.42 * Math.sin(q * 6)); });
  // Two islands wide: you take one side, the double takes the other.
  a = t.y; t.part(330, 4400, (g) => { for (let i = 0; i < 4; i++) { g.isle(0, 420 + i * 1040, 330, 96); k(g, 'spike', i % 2 ? -0.42 : 0.42, 620 + i * 1040, 20); k(g, 'spike', i % 2 ? 0.84 : -0.84, 380 + i * 1040, 20); if (i === 1) t.coin(g, 0.93, 1500); } g.give('nuc', -0.86, 2540); g.give('shield', 0.6, 3400); }); t.zone('mirror', a + 100, t.y);
  // Which way out? One of the three shows nothing.
  t.part(260, 3000, (g) => { t.panes(g, 300, 4, [1, 2]); t.panes(g, 900, 4, [3]); t.panes(g, 1500, 4, [0]); t.panes(g, 2050, 4, [2]); t.panes(g, 2600, 4, [1]); kids(g, -0.25, 420); g.give('nuc', -0.75, 1200); });
  t.mood(1); t.tune(2); t.rest(600);
  t.cut(520, 3300, [
    { k: 'glass', h: 180, f: (g, len) => { const d = [[0], [2], [1], [0], [2]]; for (let i = 0; 200 + i * 560 < len - 80 && i < 5; i++) t.panes(g, 200 + i * 560, 3, d[i]); g.give('nuc', 0, 480); g.give('nuc', 0, 1600); } },
    { k: 'pipe', h: 160, f: (g, len) => { g.pipe(0, 340, len + 700, () => t.bend(g.y + len + 700)); g.at('ring', 0, 130, 40); } },
  ], 200);
  // Upside down again, and things are moving.
  a = t.y; t.part(260, 3700, (g) => { for (let i = 0; i < 3; i++) k(g, 'gate', 0, 460 + i * 600, 82, g.w * 0.36, 0.8, i * 2); for (let i = 0; i < 3; i++) k(g, 'spike', 0, 2250 + i * 440, 20, g.w * 0.45, 1, i * 2); g.give('nuc', 0, 1960); t.coin(g, 0.9, 2900); }); t.zone('flip', a + 220, t.y - 80);
  t.rest(700);
  // Double trouble: the way through is only wide enough when both of you fit.
  a = t.y; t.part(330, 5200, (g) => {
    both(g, 'rotor', 0.5, 420, 72, 0, 1.2); both(g, 'pillar', 0.74, 1020, 46); k(g, 'pillar', 0, 1020, 46); for (let i = 0; i < 3; i++) both(g, 'spike', i % 2 ? 0.28 : 0.72, 1500 + i * 420, 20); t.panes(g, 2860, 5, [1, 3]); t.panes(g, 3420, 5, [0, 4]); t.panes(g, 3980, 5, [1, 3]); both(g, 'baby', 0.4, 3160, 15); both(g, 'ring', 0.4, 4400, 38); g.give('nuc', 0.8, 2500); g.give('gene', -0.42, 4760);
  }); t.zone('mirror', a + 60, t.y);
  t.bend2(320, 1500); t.part(200, 1800, (g) => { g.band('rail', 40, 1750, 24, (q) => 0.5 * Math.sin(q * 9)); });
  t.mood(0); t.field('crowdP', 380, 2300);
  // Doors that must be taken upside down.
  a = t.y; t.part(250, 3800, (g) => { t.panes(g, 700, 3, [2]); t.panes(g, 1350, 3, [0]); t.panes(g, 2000, 3, [1]); t.panes(g, 2600, 3, [2]); t.panes(g, 3150, 3, [0]); g.give('nuc', -0.6, 1650); g.give('nuc', 0.6, 2900); }); t.zone('flip', a + 200, t.y - 200);
  t.tune(3, t.leap(1700, 190, 1150, 0, [0.3, -0.3]).y);
  // The finale: the double, the mirrors and the wrong way round, all together.
  a = t.y; t.part(330, 5600, (g) => {
    both(g, 'ring', 0.4, 240, 38); t.panes(g, 760, 5, [1, 3]); both(g, 'pillar', 0.42, 1300, 44); k(g, 'pillar', 0, 1750, 50); t.panes(g, 2240, 5, [0, 4]); for (let i = 0; i < 3; i++) { const u = i % 2 ? 0.2 : 0.62; both(g, 'spike', u, 2720 + i * 420, 20); } t.panes(g, 4060, 5, [1, 3]); both(g, 'rotor', 0.52, 4640, 70, 0, -1.2); t.coin(g, 0, 3280); both(g, 'ring', 0.3, 5240, 38);
  }); t.zone('mirror', a + 60, t.y); t.zone('flip', a + 2450, a + 5000);
  t.end2(['babies', 'hoops', 'bumps', 'suds', 'strand', 'drift']);
}

const LAYOUTS = [circus, migration, josiane, drums, mirrors];
/** Where each circuit looks its best, for its card. */
const PEEK = [0.055, 0.105, 0.13, 0.2, 0.15];
export function compose(l: Level) { const t = new Track(l), i = l.world.circuit!; LAYOUTS[i](t); l.peek = PEEK[i] * l.len; }
