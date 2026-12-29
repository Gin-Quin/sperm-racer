// The tracks of the story (`story.ts`), laid out by hand with the tools of the circuits (`tracks.ts`).
// Same recipe everywhere: a new thing is met alone, with room around it; then twice, closer; then mixed with what is already known.
// Across the path, `u` goes from -1 (left bank) to 1 (right bank). Along it, `dy` counts from the start of the stretch.
import { G } from './generate';
import type { Kind, LaneKind, Level } from './level';
import { Track } from './tracks';
import { looksAt } from './world';

type Us = number[];
class Tale extends Track {
  constructor(l: Level, private toys: string[]) { super(l); this.capsule = true; this.shields = 9; }
  /** Nothing is dropped at random here: every prize has its place. */
  override prize(g: G, u: number, dy: number, or: Kind | '' = '') { if (or) g.at(or, u, dy, 38); }
  override mood(k: 0 | 1, y = this.y) { const { theme, dress = theme, story } = this.w; this.zone('mood', y, y + 60, { look: { ...looksAt(dress)[k], id: `s${story!.id}.${k}` } }); }
  /** A stretch with nothing at all: time to breathe, and to look ahead. */
  bare(len: number, h = 230) { this.part(h, len, () => {}); }
  /** A bend, and what lies in it. */
  curve(d: number, h: number, len: number, f: (g: G) => void = () => {}) { this.bend2(d, len * 0.9); this.part(h, len, f); }
  /** What is left before the Egg: hoops on a straight line, then the last few toys. */
  done() {
    const left = Track.left = this.end - this.y;
    if (left > 900) { const len = left - 100; this.part(235, len - 360, (g) => { for (let y = 150; y < len - 400; y += 420) one(g, 'ring', 0.25 * Math.sin(y / 420), y, 40); }); }
    this.finish(); if (this.toys.length) this.sprinkle(this.toys, this['full']); this.bake();
  }
}
const one = (g: G, k: Kind, u: number, dy: number, r: number, a = 0, b = 0, ph = 0) => g.at(k, u, dy, r, a, b, ph);
/** The same thing several times, `step` apart. */
const row = (g: G, k: Kind, us: Us, dy: number, step: number, r: number) => us.forEach((u, i) => one(g, k, u, dy + i * step, r));
const rings = (g: G, us: Us, dy: number, step: number) => row(g, 'ring', us, dy, step, 40);
const kids = (g: G, u: number, dy: number, n = 3, du = 0) => { for (let i = 0; i < n; i++) one(g, 'baby', u + i * du, dy + i * 80, 15); };
const letters = (g: G, ...at: [number, number][]) => { for (const [u, dy] of at) g.give('nuc', u, dy); };
/** Skittles for a giant. Everybody else finds wide gaps between them. */
const skittles = (g: G, dy: number, rows: number, k: Kind = 'pillar', r = 42) => { for (let i = 0; i < rows; i++) for (const u of i % 2 ? [-0.75, -0.25, 0.25, 0.75] : [-0.5, 0, 0.5]) one(g, k, u, dy + i * 400, r); };
/** Two urchins and the gap between them, `gap` units from one centre to the other. */
const needle = (g: G, u: number, dy: number, gap: number, r = 19) => { const w = gap / 2 / g.f.h(g.y + dy); one(g, 'spike', u - w, dy, r); one(g, 'spike', u + w, dy, r); };
/** A row of urchins growing out of one bank, over a share of the width. */
const hedge = (g: G, side: number, dy: number, share: number) => { const h = g.f.h(g.y + dy), n = Math.floor((share * 2 * h) / 40); for (let i = 0; i < n; i++) one(g, 'spike', side * (1 - (14 + i * 40) / h), dy, 16); };
/** A chain of urchins from bank to bank, without a gap: dodge, or be slowed down. Needs a clear run-up, and some 1500 units before the next one. */
const picket = (g: G, dy: number) => one(g, 'picket', 0, dy, 17);
/** Something crossing the whole path, over and over. */
const cross = (g: G, k: 'spike' | 'bact', dy: number, reach = 0.5, speed = 1, ph = 0, u = 0) => one(g, k, u, dy, k === 'bact' ? 22 : 19, g.f.h(g.y + dy) * reach, speed, ph);
const door = (g: G, dy: number, r: number, speed: number, ph = 0) => one(g, 'gate', 0, dy, r, g.f.h(g.y + dy) * 0.38, speed, ph);
const weave = (a: number, n: number, ph = 0) => (q: number) => a * Math.sin(ph + q * n * Math.PI * 2);
/** Quiet path of a fork: hoops, and little else. */
const calm = (k: LaneKind = 'calm') => ({ k, h: 170, f: (g: G, len: number) => { for (let y = 200; y < len - 100; y += 620) one(g, 'ring', 0.3 * Math.sin(y / 500), y, 40); } });
const railway = (a = 0.4) => ({ k: 'turbo' as const, h: 170, f: (g: G, len: number) => { g.band('rail', 60, len - 60, 24, (q) => a * Math.sin((q * len) / 260)); } });
const pipeway = (t: Tale) => ({ k: 'pipe' as const, h: 160, f: (g: G, len: number) => { g.pipe(0, 340, len + 700, () => t.bend(g.y + len + 700)); one(g, 'ring', 0, 130, 40); } });
/** Shuts one side of the last fork behind a skin. */
const shut = (t: Tale, side: -1 | 1, ways = 2) => { const l = t.l.holes; l[l.length - (side < 0 ? ways - 1 : 1)].seal = side; };

// ==================================================================== 1. The Paddling Pool. Learn to steer, and that picking things up feels good.
function pool(t: Tale) {
  t.bare(700);
  t.part(230, 2500, (g) => rings(g, [0, 0, -0.3, 0.3, 0], 200, 520));
  // One bend, then its mirror image. The hoops show the way round.
  t.curve(-230, 225, 1700, (g) => rings(g, [-0.3, -0.4], 700, 560)); t.curve(230, 225, 1700, (g) => rings(g, [0.3, 0.4], 700, 560));
  // The water opens up. The fourth letter comes right before the skittles.
  t.part(430, 3000, (g) => { letters(g, [0, 300], [-0.35, 1120], [0.35, 1940], [0, 2780]); rings(g, [-0.18, 0, 0.18], 710, 820); });
  t.part(460, 2100, (g) => skittles(g, 250, 5));
  t.bare(700);
  // First skill check: left, right, left.
  t.part(330, 2900, (g) => { for (let i = 0; i < 3; i++) { const s = i % 2 ? 1 : -1; g.isle(s * 0.32, 500 + i * 900, 240, 96); one(g, 'ring', -s * 0.45, 500 + i * 900, 42); } });
  // Second one: a bottleneck, straight ahead.
  t.part(160, 1300, (g) => rings(g, [0, 0, 0], 200, 440));
  // The big bath. One long S of hoops, wide open: never lift the thumb.
  t.part(520, 5000, (g) => { for (let i = 0; i < 11; i++) one(g, 'ring', 0.5 * Math.sin(i * 0.63), 200 + i * 440, 44); letters(g, [0.5 * Math.sin(1.26), 1300], [0.5 * Math.sin(2.83), 2180], [0.5 * Math.sin(4.4), 3280], [0.5 * Math.sin(6.3), 4820]); });
  t.part(470, 2100, (g) => skittles(g, 250, 5));
  t.bare(600);
  // The exam: islands closer together, on a bend.
  t.bend2(-220, 2400); t.part(310, 2700, (g) => { for (let i = 0; i < 4; i++) { const s = i % 2 ? -1 : 1; g.isle(s * 0.34, 380 + i * 650, 180, 80); one(g, 'ring', -s * 0.45, 380 + i * 650, 42); } });
  t.curve(220, 225, 1800, (g) => rings(g, [0.2, 0.35, 0.35, 0.2], 260, 420));
  t.done();
}

// ==================================================================== 2. The Vegetable Patch. Things to follow: the thumb learns to hold a line.
function garden(t: Tale) {
  t.bare(600);
  t.part(240, 2300, (g) => { g.band('flow', 150, 2250, 84, () => 0); rings(g, [0, 0], 800, 800); });
  t.part(240, 2500, (g) => { g.band('flow', 60, 2450, 72, weave(0.42, 1)); });
  t.part(250, 1900, (g) => { kids(g, 0, 200, 4); kids(g, -0.4, 850, 3); kids(g, 0.4, 1450, 3); });
  // The thread: almost straight at first.
  t.part(235, 2400, (g) => { g.band('rail', 120, 2250, 24, weave(0.12, 0.5)); });
  t.curve(240, 225, 2300, (g) => { g.band('rail', 80, 2200, 24, weave(0.4, 1)); });
  // Two streams and rocks in between: the letters make you change sides, three times.
  t.part(470, 4300, (g) => { for (const s of [-1, 1]) g.band('flow', 100, 4200, 78, (q) => s * (0.55 + 0.1 * Math.sin(q * 7))); for (const y of [900, 2700]) one(g, 'pillar', 0, y, 48); letters(g, [-0.6, 700], [0.6, 1750], [-0.6, 2850], [0.55, 4050]); kids(g, 0, 1750); });
  t.part(470, 2100, (g) => skittles(g, 250, 5));
  t.bare(700);
  // The current weaves between the islands. Stay in it and there is nothing else to do.
  t.part(345, 3800, (g) => { for (let i = 0; i < 4; i++) g.isle((i % 2 ? -1 : 1) * 0.32, 500 + i * 850, 230, 92); g.band('flow', 80, 3700, 62, (q) => -0.48 * Math.cos(((80 + q * 3620 - 500) / 850) * Math.PI)); });
  // The hosepipe: narrow, but the thread runs through it.
  t.curve(-250, 170, 1700, (g) => { g.band('rail', 40, 1650, 24, weave(0.25, 0.5)); }); t.curve(250, 170, 1700, (g) => { g.band('rail', 40, 1650, 24, weave(-0.25, 0.5)); });
  // The great slide.
  t.part(520, 5000, (g) => { g.band('flow', 60, 4950, 128, weave(0.42, 1.5)); for (let i = 1; i < 11; i++) one(g, 'ring', weave(0.42, 1.5)((i * 440) / 4890), 60 + i * 440, 44); for (const i of [0, 1, 2, 3]) letters(g, [weave(0.42, 1.5)((700 + i * 1300) / 4890), 760 + i * 1300]); });
  t.part(480, 2100, (g) => skittles(g, 250, 5));
  t.part(300, 2500, (g) => { row(g, 'pillar', [-0.42, 0.42, -0.42, 0.42], 350, 580, 46); for (let i = 0; i < 3; i++) kids(g, i % 2 ? -0.4 : 0.4, 560 + i * 580, 2); });
  t.part(230, 2500, (g) => { g.band('rail', 60, 2450, 24, weave(0.48, 1.4)); });
  t.done();
}

// ==================================================================== 3. The Bouncy Snack. Hitting things on purpose, and flying.
function snack(t: Tale) {
  t.bare(600);
  t.part(250, 2600, (g) => row(g, 'bubble', [-0.35, 0.35, -0.35, 0.1], 350, 650, 42));
  // Within reach of one another: the first flick calls for the next.
  t.part(260, 1900, (g) => { row(g, 'bubble', [-0.42, -0.18, 0.08, 0.32, 0.08, -0.18], 260, 235, 38); letters(g, [0, 1750]); });
  t.part(245, 2000, (g) => row(g, 'bumper', [-0.5, 0.5, -0.5, 0.5], 250, 430, 37));
  t.part(440, 2500, (g) => { for (let i = 0; i < 6; i++) for (const u of i % 2 ? [-0.62, 0, 0.62] : [-0.32, 0.32]) one(g, 'bumper', u, 250 + i * 370, 38); letters(g, [0, 620], [0.32, 1360]); });
  t.bare(600);
  // Nobody can miss these. Then two, then one.
  t.part(235, 2400, (g) => { t.tramps(g, 200, [-0.62, 0, 0.62], 640, 100, 58); t.bulls(g, 840, [-0.62, 0, 0.62], 70); t.tramps(g, 1400, [-0.42, 0.42], 640, 110, 54); t.bulls(g, 2040, [-0.42, 0.42]); });
  // The short way is through the air.
  t.part(330, 3300, (g) => { for (let i = 0; i < 3; i++) { const s = i % 2 ? 1 : -1, y = 380 + i * 1000; g.isle(s * 0.12, y + 340, 250, 120); t.tramps(g, y, [s * 0.12], 720, 120, 56); t.bulls(g, y + 720, [s * 0.12], 66); kids(g, -s * 0.75, y + 220); } });
  // Bubbles for a giant.
  t.part(450, 2100, (g) => { letters(g, [-0.4, 500], [0.4, 1150], [-0.2, 1800]); rings(g, [0, 0], 825, 650); }); t.part(470, 2100, (g) => skittles(g, 200, 5, 'bubble', 44));
  t.curve(-260, 225, 2200, (g) => { g.band('rail', 60, 2100, 24, weave(0.45, 1.1)); });
  // Three hops in a row, each from the landing of the last one.
  t.part(235, 2500, (g) => { [-0.4, 0.3, -0.25].forEach((u, i) => t.tramps(g, 250 + i * 610, [u], 580, 105, 56)); t.bulls(g, 2050, [-0.25], 80); });
  t.mood(1); t.bare(500, 260);
  // Everybody jumps, and lands at full speed in the widest slide of the level.
  t.leap(1900, 205, 1150); t.part(480, 3000, (g) => { g.band('flow', 0, 2950, 135, weave(0.32, 1)); for (let i = 0; i < 6; i++) one(g, 'ring', weave(0.32, 1)((i * 460 + 200) / 2950), 200 + i * 460, 44); letters(g, [weave(0.32, 1)(0.9), 2650]); });
  // Everything on the tray at once, with room for mistakes.
  t.part(340, 3700, (g) => { g.isle(-0.35, 420, 200, 88); one(g, 'bumper', 0.5, 420, 38); row(g, 'bubble', [0.45, 0.2, -0.05], 850, 230, 38); t.tramps(g, 1650, [-0.4, 0.4], 660, 110, 54); t.bulls(g, 2310, [-0.4, 0.4]); g.isle(0.35, 2900, 200, 88); one(g, 'bumper', -0.5, 2900, 38); letters(g, [-0.75, 3300]); });
  t.curve(240, 225, 1900, (g) => row(g, 'bumper', [0.55, -0.55, 0.55, -0.55], 260, 420, 36));
  t.part(240, 2300, (g) => { t.tramps(g, 200, [-0.6, 0, 0.6], 700, 115, 56); t.bulls(g, 900, [-0.6, 0, 0.6]); rings(g, [0, 0, 0], 1150, 430); });
  t.done();
}

// ==================================================================== 4. Grumpy Undergrowth. The first things that sting. They never move.
function woods(t: Tale) {
  t.bare(600);
  t.part(250, 3000, (g) => { one(g, 'ring', 0, 250, 40); one(g, 'spike', 0, 950, 20); needle(g, 0, 1600, 230); row(g, 'spike', [-0.75, 0, 0.75], 2300, 0, 20); });
  t.cut(470, 2100, [railway(0.35), { k: 'letters', h: 175, f: (g, len) => { row(g, 'spike', [0.4, -0.4, 0.4], 350, 620, 19); letters(g, [-0.4, 350], [0.4, 970]); one(g, 'ring', 0, len - 150, 40); } }], 160);
  // On strike! The first line stands alone, at the end of a straight.
  t.part(240, 2300, (g) => { rings(g, [0, 0], 200, 450); picket(g, 1450); });
  // Trees on one side, urchins on the other.
  t.part(310, 2860, (g) => { for (let i = 0; i < 4; i++) { const s = i % 2 ? 1 : -1; one(g, 'pillar', s * 0.42, 350 + i * 640, 48); one(g, 'spike', -s * 0.72, 350 + i * 640, 20); } letters(g, [-0.42, 1310]); kids(g, 0.42, 1900); });
  // Hedges: the gap swaps sides. Then there is no gap.
  t.part(250, 3300, (g) => { for (let i = 0; i < 3; i++) hedge(g, i % 2 ? 1 : -1, 350 + i * 680, 0.42); rings(g, [0.45, -0.45, 0.45], 350, 680); picket(g, 2550); });
  // The thread knows the way. Trust it.
  t.curve(260, 240, 2800, (g) => { const u = weave(0.45, 1.25); g.band('rail', 100, 2700, 24, u); for (let i = 0; i < 5; i++) { const y = 425 + i * 520, q = (y - 100) / 2600; one(g, 'spike', u(q) > 0 ? u(q) - 0.62 : u(q) + 0.62, y, 19); } });
  t.part(450, 3300, (g) => { one(g, 'ring', 0, 150, 42); for (const [u, dy] of [[-0.42, 800], [0.42, 1650], [-0.42, 2500]] as const) { for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283 + 0.26, x = Math.sin(a), y = Math.cos(a); if (Math.abs(x) > 0.4) one(g, 'spike', u + (x * 160) / 450, dy + y * 160, 17); } } letters(g, [-0.42, 800], [0.42, 1650], [-0.42, 2500]); one(g, 'ring', 0, 2950, 42); });
  t.part(470, 2100, (g) => { skittles(g, 200, 4); });
  t.cut(560, 2500, [
    { k: 'pinball', h: 165, f: (g, len) => { for (let i = 0; i * 340 < len - 200; i++) one(g, 'bumper', i % 2 ? 0.46 : -0.46, 120 + i * 340, 35); } },
    { k: 'letters', h: 160, f: (g, len) => { for (let i = 0; 260 + i * 560 < len; i++) needle(g, i % 2 ? 0.25 : -0.25, 260 + i * 560, 150); letters(g, [0, 540]); } },
    calm(),
  ], -200);
  // Fresh air: a clearing, and speed.
  t.mood(1); t.part(480, 3300, (g) => { const u = weave(0.38, 1); g.band('flow', 40, 3250, 110, u); for (let i = 0; i < 6; i++) one(g, 'ring', u((i * 500 + 260) / 3210), 300 + i * 500, 44); for (let i = 0; i < 4; i++) one(g, 'spike', -Math.sign(u((i * 700 + 500) / 3210) || 1) * 0.55, 540 + i * 700, 20); letters(g, [u(0.5), 1650]); });
  // Two lines, one after the other: dodge, get going again, dodge.
  t.part(240, 3700, (g) => { picket(g, 750); rings(g, [-0.3, 0.3], 1250, 500); picket(g, 2450); });
  // Islands and urchins: one glance ahead, always.
  t.part(345, 2600, (g) => { for (let i = 0; i < 3; i++) { const s = i % 2 ? 1 : -1; g.isle(s * 0.36, 400 + i * 720, 190, 84); one(g, 'spike', -s * 0.72, 400 + i * 720, 20); } letters(g, [0.3, 760], [-0.36, 1480], [0.3, 2200]); });
  t.part(330, 1700, (g) => { t.tramps(g, 200, [-0.55, 0, 0.55], 700, 115, 56); for (const u of [-0.7, -0.35, 0, 0.35, 0.7]) one(g, 'spike', u, 560, 18); t.bulls(g, 900, [-0.55, 0, 0.55]); });
  // The exam: a gap, no gap, a tighter gap, no gap.
  t.part(230, 3500, (g) => { [[0, 190], [-0.3, 155]].forEach(([u, w], i) => { needle(g, u, 350 + i * 1800, w); one(g, 'ring', u, 350 + i * 1800, 40); }); picket(g, 1150); picket(g, 2950); });
  t.done();
}

// ==================================================================== 5. The Moody Marsh. The first things that move: watch, then go.
function marsh(t: Tale) {
  t.bare(600);
  t.part(255, 3200, (g) => { cross(g, 'bact', 600, 0.45, 0.75); cross(g, 'bact', 1500, 0.45, 0.85, 2); g.give('shield', 0, 1950); cross(g, 'bact', 2500, 0.36, 0.8, 0, -0.45); cross(g, 'bact', 2500, 0.36, 0.8, Math.PI, 0.45); });
  t.part(300, 2800, (g) => { for (let i = 0; i < 4; i++) one(g, 'acid', i % 2 ? 0.52 : -0.52, 380 + i * 640, 108, 80); letters(g, [0.55, 1020 - 640], [-0.55, 1020], [0.55, 1660]); });
  // Half asleep, in a row: ricochet from one to the next.
  t.part(260, 1900, (g) => { [-0.35, -0.1, 0.15, 0.4, 0.15, -0.1].forEach((u, i) => one(g, 'bact', u, 280 + i * 235, 22)); letters(g, [-0.1, 1700]); });
  // Not enough room to dodge: wait for the gap, or spin through.
  t.part(175, 2700, (g) => { for (let i = 0; i < 4; i++) cross(g, 'spike', 450 + i * 640, 0.55, 0.95, i * 1.7); rings(g, [0, 0, 0], 770, 640); });
  t.cut(500, 2700, [{ k: 'letters', h: 180, f: (g, len) => { for (let i = 0; 300 + i * 560 < len; i++) cross(g, 'bact', 300 + i * 560, 0.5, 1, i * 2); letters(g, [0.4, 580], [-0.4, 1140]); } }, railway(0.42)], -180);
  // The pond: a current winding between the puddles.
  t.part(480, 4800, (g) => { const u = weave(0.4, 1.5); g.band('flow', 60, 4750, 82, u); for (let i = 0; i < 6; i++) { const y = 420 + i * 760, q = (y - 60) / 4690, s = Math.sign(u(q)) || 1; one(g, 'acid', u(q) - s * 0.62, y, 112, 84); if (i % 2) cross(g, 'bact', y + 380, 0.3, 0.9, i); } letters(g, [u(0.3), 1470], [u(0.55), 2640], [-0.85, 3500]); });
  t.bare(500);
  t.part(320, 2700, (g) => { for (let i = 0; i < 3; i++) { const y = 260 + i * 800; for (const u of [-0.7, -0.14, 0.4]) one(g, 'acid', u, y + 330, 92, 74); t.tramps(g, y, [i % 2 ? 0.35 : -0.35, i % 2 ? -0.75 : 0.75], 660, 110, 54); t.bulls(g, y + 660, [i % 2 ? 0.35 : -0.35], 70); } });
  t.mood(1); t.curve(280, 235, 2700, (g) => { const u = weave(0.48, 1.2); g.band('rail', 60, 2650, 24, u); for (let i = 0; i < 4; i++) { const y = 500 + i * 580, q = (y - 60) / 2590; one(g, 'acid', u(q) > 0 ? -0.75 : 0.75, y, 86, 66); } });
  t.part(345, 3900, (g) => { for (let i = 0; i < 4; i++) { const s = i % 2 ? 1 : -1; g.isle(s * 0.36, 420 + i * 900, 210, 86); cross(g, 'bact', 870 + i * 900, 0.5, 0.9, i * 1.9); } g.give('shield', 0.8, 420); letters(g, [-0.5, 1320], [0.5, 2220]); });
  // The strike has spread. Between two lines, germs keep swimming about.
  t.part(250, 2300, (g) => { picket(g, 700); cross(g, 'bact', 1300, 0.45, 0.9); picket(g, 2150); });
  // Hop over the first, spin through the second, ricochet off the third: one answer each.
  t.part(265, 3300, (g) => { one(g, 'acid', 0, 560, 170, 90); t.tramps(g, 250, [-0.4, 0.4], 600, 105, 56); t.bulls(g, 850, [-0.4, 0.4], 70); cross(g, 'spike', 1450, 0.55, 1, 1); cross(g, 'spike', 1750, 0.55, 1, 2.6); for (let i = 0; i < 4; i++) one(g, 'bact', [-0.3, -0.05, 0.2, 0.45][i], 2250 + i * 235, 22); });
  // Two rows of germs swimming in opposite directions: the hole is in the middle, then it is not.
  t.part(420, 3000, (g) => { for (let i = 0; i < 5; i++) for (const s of [-0.5, 0.5]) cross(g, i % 2 ? 'spike' : 'bact', 300 + i * 560, 0.36, 0.95, i * 1.6 + s * 2, s); letters(g, [0, 580], [0, 1700]); });
  t.part(500, 2700, (g) => { g.band('flow', 40, 2650, 140, weave(0.25, 1)); rings(g, [0.12, 0.25, 0.1, -0.15, -0.25], 300, 500); });
  // The exam: narrow, and somebody is always in the way.
  t.curve(-240, 180, 2600, (g) => { for (let i = 0; i < 4; i++) cross(g, i % 2 ? 'bact' : 'spike', 400 + i * 600, 0.55, 1.1, i * 2.1); letters(g, [0.5, 1300]); });
  t.done();
}

// ==================================================================== 6. The Sliding Glacier. Openings that move, rocks that roll, and a first reason to go flat out.
function glacier(t: Tale) {
  t.bare(600);
  t.part(235, 3100, (g) => { door(g, 700, 90, 0.6); door(g, 1550, 86, 0.65, 2); door(g, 2400, 82, 0.7, 4); g.give('shield', 0, 2750); });
  t.part(310, 3200, (g) => { row(g, 'boulder', [0.4, -0.4, 0.4, -0.4], 500, 750, 52); letters(g, [-0.4, 500], [0.4, 1250], [-0.4, 2000]); });
  // A straight line to build up speed, and a skin at the end of it.
  t.part(235, 1900, (g) => { g.band('flow', 60, 1850, 74, (q) => -0.35 * q); rings(g, [-0.1, -0.2, -0.3], 500, 500); });
  t.cut(500, 2400, [{ k: 'sealed', h: 170, f: (g, len) => { g.band('flow', 40, len - 40, 66, weave(0.3, 1)); letters(g, [0.25, len * 0.3], [-0.25, len * 0.7]); } }, { k: 'calm', h: 175, f: (g) => row(g, 'pillar', [0.42, -0.42, 0.42, -0.42], 250, 520, 44) }], 180); shut(t, -1);
  t.part(250, 3200, (g) => { g.band('rail', 60, 1350, 24, weave(0.4, 0.75)); door(g, 1650, 82, 0.75, 1); one(g, 'spike', 0, 2050, 19); door(g, 2450, 80, 0.75, 3); needle(g, 0.2, 2900, 160); });
  // The ice field: rocks come down between the islands.
  t.part(460, 4600, (g) => { for (let i = 0; i < 5; i++) { const s = i % 2 ? 1 : -1; g.isle(s * 0.3, 450 + i * 850, 220, 92); one(g, 'boulder', -s * 0.45, 700 + i * 850, 48); } letters(g, [0.62, 450], [-0.62, 1300], [0.62, 2150], [0.1, 4300]); });
  t.part(480, 2100, (g) => skittles(g, 200, 5, 'bubble', 44));
  t.curve(-270, 190, 2000, (g) => { door(g, 500, 78, 0.8); door(g, 1300, 78, 0.8, 2.5); });
  t.cut(580, 2700, [
    { k: 'sealed', h: 165, f: (g, len) => { g.band('rail', 40, len - 40, 24, weave(0.36, 1.5)); g.give('shield', 0, len * 0.5); } },
    { k: 'pinball', h: 165, f: (g, len) => { for (let i = 0; i * 340 < len - 200; i++) one(g, 'bumper', i % 2 ? 0.46 : -0.46, 120 + i * 340, 35); } },
    { k: 'letters', h: 168, f: (g, len) => { for (let i = 0; 300 + i * 620 < len; i++) cross(g, 'spike', 300 + i * 620, 0.5, 1, i * 2); letters(g, [0, 610], [0, 1230]); } },
  ], 200); shut(t, -1, 3);
  // A door that never shuts between two lines that never open.
  t.part(240, 2350, (g) => { picket(g, 650); door(g, 1400, 84, 0.7, 1); picket(g, 2150); });
  t.mood(1); t.bare(500, 260); t.leap(2000, 215, 1150);
  t.part(470, 3400, (g) => { const u = weave(0.36, 1); g.band('flow', 0, 3350, 105, u); for (let i = 0; i < 4; i++) one(g, 'boulder', -Math.sign(u((600 + i * 750) / 3350)) * 0.35, 600 + i * 750, 54); rings(g, [u(0.12), u(0.4), u(0.7)], 400, 980); letters(g, [u(0.9), 3000]); });
  t.part(250, 2900, (g) => { for (let i = 0; i < 3; i++) hedge(g, i % 2 ? 1 : -1, 300 + i * 600, 0.45); door(g, 2100, 78, 0.8); one(g, 'acid', 0, 2560, 80, 62); });
  t.curve(260, 230, 2300, (g) => { g.band('rail', 60, 2250, 24, weave(0.5, 1.2)); });
  // The exam: door, rock, door, rock, door.
  t.part(290, 4100, (g) => { for (let i = 0; i < 4; i++) { door(g, 500 + i * 1000, 80, 0.8 + i * 0.03, i * 1.8); if (i < 3) one(g, 'boulder', i % 2 ? 0.4 : -0.4, 1000 + i * 1000, 48); } letters(g, [0, 1000], [0, 3000]); });
  t.done();
}

// ==================================================================== 7. The Lost Property Orbit. Everything turns: use it.
function orbit(t: Tale) {
  t.bare(600, 250);
  t.part(300, 3000, (g) => { for (let i = 0; i < 3; i++) one(g, 'whirl', i % 2 ? 0.42 : -0.42, 500 + i * 880, 118, i % 2 ? -1 : 1); letters(g, [0.1, 940], [-0.1, 1820]); });
  t.part(320, 3000, (g) => { one(g, 'rotor', 0, 600, 74, 0, 0.9); one(g, 'rotor', -0.48, 1450, 74, 0, 1.1); one(g, 'rotor', 0.48, 1450, 74, 0, -1.1); g.give('shield', 0, 1900); one(g, 'rotor', 0, 2450, 74, 0, -1.1); });
  // Three barrels side by side: impossible to miss.
  t.part(245, 2700, (g) => { for (const u of [-0.62, 0, 0.62]) t.cannon(g, u, 300, 1500, 90, u * 3); for (const u of [-0.5, 0.05, 0.55]) t.hoop(g, 1050, u, 130); t.bulls(g, 1800, [-0.6, 0, 0.6], 78); });
  t.cut(520, 2900, [
    { k: 'guns', h: 168, f: (g, len) => { t.cannon(g, 0, 80, 1250, 100); t.hoop(g, 705, 0, 130); t.cannon(g, 0, 1356, 1250, 100, 2); t.hoop(g, 1981, 0, 130); t.bulls(g, Math.min(len - 60, 2606), [0]); } },
    { k: 'letters', h: 178, f: (g, len) => { for (let i = 0; 350 + i * 640 < len; i++) one(g, 'whirl', i % 2 ? 0.45 : -0.45, 350 + i * 640, 92, i % 2 ? -1 : 1); letters(g, [0.55, 350], [-0.55, 990]); } },
  ], -200);
  // A solar system: the sun pulls, the planets turn round it.
  t.part(500, 4900, (g) => { for (let i = 0; i < 3; i++) { const y = 800 + i * 1500, s = i % 2 ? -1 : 1; one(g, 'whirl', s * 0.12, y, 160, s); one(g, 'rotor', -s * 0.62, y, 74, 0, 1.1 * s); one(g, 'bubble', s * 0.72, y - 120, 40); one(g, 'bubble', s * 0.62, y + 120, 36); one(g, 'ring', -s * 0.25, y + 700, 42); } letters(g, [0.45, 1550], [-0.45, 3050], [0, 4650]); });
  t.part(480, 2100, (g) => { skittles(g, 150, 5); });
  t.curve(290, 230, 2300, (g) => { g.band('rail', 60, 2250, 24, weave(0.5, 1.2)); one(g, 'spike', -0.1, 1150, 19); });
  t.part(300, 3600, (g) => { door(g, 450, 80, 0.8); one(g, 'rotor', -0.4, 1050, 74, 0, 1.2); one(g, 'rotor', 0.4, 1650, 74, 0, -1.2); door(g, 2250, 78, 0.85, 2); one(g, 'whirl', 0.4, 2850, 118, -1); g.give('shield', -0.7, 2850); });
  // From barrel to barrel.
  t.mood(1); t.part(310, 3900, (g) => { const us = [0, 0.42, -0.42]; us.forEach((u, i) => { const y = 260 + i * 1206, to = us[i + 1] ?? 0; t.cannon(g, u, y, 1180, Math.min(230, Math.abs(to - u) * 300 + 60), i * 1.4); t.hoop(g, y + 590, (u + to) / 2, 130, 58); g.isle(u > 0 ? -0.6 : 0.6, y + 620, 230, 48); }); t.bulls(g, 3852, [-0.55, 0, 0.55], 80); });
  // Two currents and a row of propellers between them: change sides on the beat of the blades.
  t.part(450, 4200, (g) => { for (const s of [-1, 1]) g.band('flow', 60, 4150, 72, (q) => s * (0.62 + 0.08 * Math.sin(q * 9))); for (let i = 0; i < 4; i++) one(g, 'rotor', 0, 550 + i * 1000, 76, 0, i % 2 ? -1.1 : 1.1); for (let i = 0; i < 3; i++) one(g, 'spike', i % 2 ? 0.62 : -0.62, 1050 + i * 1000, 20); letters(g, [0.62, 550], [-0.62, 1550], [0.62, 2550], [0, 4050]); });
  t.part(480, 1700, (g) => skittles(g, 150, 4, 'bubble', 44));
  // Asteroids.
  t.part(460, 4200, (g) => { for (let i = 0; i < 5; i++) { one(g, 'boulder', [-0.3, 0.45, 0, -0.55, 0.3][i], 450 + i * 760, 54); one(g, 'pillar', [0.5, -0.45, 0.62, 0.35, -0.5][i], 700 + i * 760, 44); } letters(g, [0.2, 830], [-0.75, 1590], [0.7, 3110]); });
  t.leap(2200, 230, 1200, 0, [0, 0.35, -0.35]);
  t.part(430, 2700, (g) => { g.band('flow', 0, 2650, 100, weave(0.35, 1)); one(g, 'whirl', -0.45, 700, 130, 1); one(g, 'whirl', 0.45, 2000, 130, -1); });
  // The exam: skim them all, one side, then the other.
  t.part(290, 3500, (g) => { for (let i = 0; i < 5; i++) { const s = i % 2 ? 1 : -1; one(g, 'whirl', s * 0.4, 400 + i * 640, 112, -s); if (i % 2) one(g, 'spike', -s * 0.72, 400 + i * 640, 19); } one(g, 'rotor', 0, 3250, 72, 0, 1.2); });
  t.done();
}

// ==================================================================== 8. Rush Hour Tube. Everything has a direction, and it may not be yours.
function rush(t: Tale) {
  t.bare(600, 240);
  t.lanes(235, 3200, [{ v: 240, gap: 950 }, { v: 310, gap: 1100 }, { v: 370, gap: 1300 }], (g) => { kids(g, -0.3, 900); letters(g, [0.3, 2100]); });
  t.lanes(280, 3700, [{ v: 260, gap: 950, ramps: 1 }, { v: 330, gap: 950 }, { v: 260, gap: 950, ramps: 1 }], (g) => { rings(g, [0, 0], 1200, 1200); });
  t.cut(480, 3000, [pipeway(t), { k: 'letters', h: 178, f: (g, len) => { for (let i = 0; 300 + i * 540 < len; i++) one(g, i % 2 ? 'rotor' : 'pillar', i % 2 ? 0.1 : 0.4, 300 + i * 540, i % 2 ? 70 : 44, 0, 1.1); letters(g, [-0.4, 300], [-0.7, 840], [-0.4, 1380]); } }], 220);
  t.part(250, 2300, (g) => { for (let i = 0; i < 3; i++) hedge(g, i % 2 ? 1 : -1, 300 + i * 560, 0.48); door(g, 1950, 78, 0.85); });
  // Those who turned back are on the left. The left is where the hoops are.
  t.lanes(300, 4500, [{ v: -240, gap: 1300 }, { v: -200, gap: 1500 }, { v: 290, gap: 1000 }, { v: 360, gap: 1150, ramps: 0.5 }], (g) => { for (let i = 0; i < 4; i++) one(g, 'ring', -0.45, 700 + i * 950, 42); letters(g, [-0.9, 2000], [0.45, 3200]); });
  t.part(470, 3600, (g) => { for (let i = 0; i < 5; i++) for (const s of [-0.5, 0.5]) cross(g, 'bact', 300 + i * 640, 0.36, 1, i * 1.7 + s * 3, s); one(g, 'whirl', 0, 1900, 120, 1); g.give('shield', 0.85, 1580); letters(g, [0, 940], [-0.85, 2860]); });
  t.curve(300, 220, 2200, (g) => { g.band('rail', 60, 2150, 24, weave(0.52, 1.3)); one(g, 'spike', 0.75, 620, 18); one(g, 'spike', -0.75, 1250, 18); });
  // Urchins stuck to one side, then the other.
  t.part(260, 3000, (g) => { for (let i = 0; i < 4; i++) { hedge(g, i % 2 ? -1 : 1, 300 + i * 700, 0.5); one(g, 'bumper', i % 2 ? 0.75 : -0.75, 620 + i * 700, 32); } });
  t.mood(1); t.gland(400, 6, 0.62, (g, r) => { const q = (a: number): [number, number] => [(r * Math.cos(a)) / g.f.h(g.y + r * Math.sin(a)), r * Math.sin(a)]; for (const a of [-0.7, 0, 0.7]) one(g, 'baby', ...q(a), 15); g.give('nuc', ...q(Math.PI)); one(g, 'ring', ...q(0.35), 40); });
  // Five lanes, and from giant to giant over all of them.
  t.lanes(370, 5200, [{ v: 250, gap: 850, ramps: 0.8 }, { v: 330, gap: 820 }, { v: 1080, gap: 5200 }, { v: 330, gap: 820 }, { v: 250, gap: 850, ramps: 0.8 }], (g) => { for (let i = 0; i < 3; i++) t.hoop(g, 1100 + i * 1300, i % 2 ? 0.72 : -0.72, 100); letters(g, [0, 1300], [0.4, 3100]); });
  t.cut(580, 2700, [
    { k: 'wrong', h: 175, f: (g, len) => { for (let i = 0; 300 + i * 520 < len; i++) { cross(g, 'spike', 300 + i * 520, 0.5, 1.1, i * 2.1); one(g, 'ring', 0, 560 + i * 520, 42); } } },
    pipeway(t), calm(),
  ], -220);
  t.part(300, 3100, (g) => { row(g, 'boulder', [0.4, -0.3, 0.35, -0.4], 400, 700, 52); for (let i = 0; i < 3; i++) one(g, 'acid', i % 2 ? 0.62 : -0.62, 750 + i * 700, 84, 64); letters(g, [0.8, 1450]); });
  // Doors, and needles between them.
  t.part(290, 3400, (g) => { door(g, 450, 78, 0.9); needle(g, -0.35, 1050, 150); door(g, 1650, 76, 0.9, 2); needle(g, 0.35, 2250, 145); one(g, 'whirl', 0, 2900, 110, 1); letters(g, [-0.35, 1050], [0.35, 2250]); });
  // The wrong way round.
  t.lanes(320, 4300, [{ v: -260, gap: 1500 }, { v: -330, gap: 1700 }, { v: -260, gap: 1500 }, { v: -330, gap: 1700 }], (g) => { rings(g, [-0.22, 0.68, -0.68, 0.22], 700, 900); letters(g, [0.22, 2050]); });
  t.part(460, 2700, (g) => { g.band('flow', 40, 2650, 105, weave(0.35, 1)); for (let i = 0; i < 4; i++) one(g, 'spike', i % 2 ? 0.3 : -0.35, 450 + i * 620, 20); });
  t.done();
}

// ==================================================================== 9. The Teeth of the White Blood Cell: Josiane's lymph node. Something behind, something ahead, and the light goes out.
function pit(t: Tale) {
  t.bare(900, 235);
  let a = t.y; t.part(245, 3000, (g) => { row(g, 'pillar', [-0.45, 0.45, -0.45, 0.45], 450, 620, 46); letters(g, [0.5, 450], [-0.5, 1070]); });
  t.curve(260, 210, 1700, (g) => rings(g, [0.3, 0.4, 0.2], 350, 480)); t.zone('chase', a, t.y, { h: 480, v: 550 });
  t.bare(600);
  // The worm, in the widest water there is.
  t.part(420, 3700, (g) => { one(g, 'worm', 0, 750, 27, 260, 0.8); one(g, 'worm', 0, 1900, 27, 260, -0.9, 2); one(g, 'worm', 0, 3000, 27, 260, 0.95, 4); letters(g, [0.8, 1320], [-0.8, 2450]); g.give('shield', 0, 1320); });
  // Lights out, slowly at first.
  a = t.y; t.part(300, 3700, (g) => { for (let i = 0; i < 5; i++) { const s = i % 2 ? 1 : -1; one(g, 'pillar', s * 0.4, 400 + i * 640, 46); one(g, 'ring', -s * 0.45, 400 + i * 640, 40); if (i > 1) one(g, 'spike', s * 0.05, 720 + i * 640, 19); } letters(g, [-0.85, 1680]); }); t.zone('dark', a - 100, t.y);
  t.cut(520, 3100, [
    { k: 'turbo', h: 172, f: (g, len) => { g.band('rail', 60, len * 0.55, 24, weave(0.42, 1)); for (let i = 0; i < 3; i++) one(g, 'spike', i % 2 ? 0.4 : -0.4, len * 0.55 + 250 + i * 400, 20); } },
    { k: 'letters', h: 178, f: (g, len) => { for (let i = 0; 250 + i * 540 < len; i++) cross(g, 'bact', 250 + i * 540, 0.48, 1.05, i * 2); letters(g, [0.5, 520], [-0.5, 1600]); } },
  ], -240);
  a = t.y; t.part(290, 3000, (g) => { for (let i = 0; i < 4; i++) { door(g, 400 + i * 680, 80, 0.85, i * 2); if (i < 3) one(g, 'spike', i % 2 ? 0.5 : -0.5, 740 + i * 680, 19); } }); t.zone('chase', a, t.y, { h: 420, v: 590 });
  t.leap(1900, 210, 1150, 0, [0, 0.35]); t.part(460, 2900, (g) => { g.band('flow', 0, 2850, 105, weave(0.36, 1)); one(g, 'worm', 0, 1700, 27, 270, 0.9); letters(g, [0.1, 2600]); });
  // In the dark, with company.
  t.mood(1); a = t.y; t.part(320, 3900, (g) => { for (let i = 0; i < 4; i++) one(g, 'whirl', i % 2 ? 0.45 : -0.45, 450 + i * 900, 112, i % 2 ? -1 : 1); for (let i = 0; i < 3; i++) needle(g, i % 2 ? -0.15 : 0.15, 900 + i * 900, 170); letters(g, [0.15, 900], [-0.15, 1800]); g.give('shield', 0.85, 2700); }); t.zone('dark', a, t.y); t.zone('chase', a + 500, t.y, { h: 400, v: 600 });
  // A breather, wide open, then her cousin.
  t.part(500, 3300, (g) => { g.band('flow', 40, 3250, 130, weave(0.34, 1)); rings(g, [0.2, 0.33, 0.1, -0.15, -0.33], 300, 520); one(g, 'spike', -0.5, 900, 20); one(g, 'spike', 0.5, 2300, 20); });
  t.part(430, 3000, (g) => { one(g, 'worm', 0, 600, 27, 270, 1); for (const u of [-0.6, 0, 0.6]) cross(g, 'bact', 1350, 0.22, 1, u * 4, u); one(g, 'worm', 0, 2250, 27, 270, -1, 2); letters(g, [0.8, 1000], [-0.8, 1750]); });
  t.bare(600);
  t.cut(560, 2800, [pipeway(t), { k: 'pinball', h: 180, f: (g, len) => { for (let i = 0; i * 330 < len - 200; i++) one(g, i % 3 === 2 ? 'bubble' : 'bumper', i % 2 ? 0.45 : -0.45, 100 + i * 330, 35); } }, { k: 'sealed', h: 165, f: (g, len) => { g.band('flow', 40, len - 40, 62, weave(0.3, 1)); letters(g, [0, len * 0.5]); } }], 220); shut(t, 1, 3);
  t.part(440, 3700, (g) => { for (let i = 0; i < 4; i++) cross(g, 'bact', 400 + i * 480, 0.3, 0.9, i * 2, i % 2 ? 0.45 : -0.45); one(g, 'worm', 0, 2350, 27, 270, 1); row(g, 'boulder', [0.4, -0.4], 2900, 500, 52); letters(g, [0.8, 880]); });
  t.curve(-300, 215, 2100, (g) => { g.band('rail', 60, 2050, 24, weave(0.52, 1.2)); });
  // The last hunt: all the way down, half of it blind.
  a = t.y; t.part(310, 3300, (g) => { for (let i = 0; i < 5; i++) { const s = i % 2 ? 1 : -1; g.isle(s * 0.4, 340 + i * 620, 200, 82); one(g, 'spike', -s * 0.68, 540 + i * 620, 20); } letters(g, [-0.85, 960]); }); const b = t.y;
  t.part(330, 3100, (g) => { for (let i = 0; i < 5; i++) for (const u of i % 2 ? [-0.6, 0.6] : [0]) one(g, 'pillar', u, 300 + i * 560, 50); rings(g, [0.45, -0.3, 0.45], 580, 1120); }); t.zone('dark', b, t.y); t.zone('chase', a, t.y, { h: 350, v: 630 });
  t.done();
}

// ==================================================================== 10. The Fair of Reflections. Eyes everywhere: yours, and the other one's.
function fair(t: Tale) {
  const both = (g: G, k: Kind, u: number, dy: number, r: number, a = 0, b = 0) => { one(g, k, u, dy, r, a, b); one(g, k, -u, dy, r, a, -b); };
  t.bare(700, 235);
  t.part(245, 3200, (g) => { t.panes(g, 600, 3, [1]); t.panes(g, 1350, 3, [0]); t.panes(g, 2100, 3, [2]); t.panes(g, 2850, 3, [0, 2]); letters(g, [0.3, 1700]); });
  t.part(260, 2700, (g) => { t.balls(g, 300, 3, 5, 430, 1.6); g.give('shield', 0, 2400); });
  t.part(290, 3000, (g) => { t.tramps(g, 200, [-0.5, 0.5], 640, 110, 54); one(g, 'rotor', 0, 520, 72, 0, 1.1); t.bulls(g, 840, [-0.5, 0.5]); for (let i = 0; i < 3; i++) one(g, i % 2 ? 'bumper' : 'bubble', i % 2 ? 0.45 : -0.45, 1250 + i * 350, 36); door(g, 2500, 78, 0.85); });
  // Two of you, one line: what is good for one is good for the other.
  let a = t.y; t.part(320, 3900, (g) => { both(g, 'ring', 0.45, 300, 38); for (let i = 0; i < 4; i++) if (i % 2) both(g, 'pillar', 0.42, 750 + i * 660, 44); else one(g, 'pillar', 0, 750 + i * 660, 52); both(g, 'baby', 0.6, 1080, 15); letters(g, [0.7, 1740], [-0.7, 2400]); both(g, 'ring', 0.4, 3500, 38); }); t.zone('mirror', a + 200, t.y);
  t.cut(520, 3100, [
    { k: 'glass', h: 180, f: (g, len) => { [[0], [2], [1], [0], [2]].forEach((d, i) => { if (220 + i * 580 < len - 80) t.panes(g, 220 + i * 580, 3, d); }); letters(g, [0, 510], [0, 1670]); } },
    { k: 'guns', h: 168, f: (g, len) => { t.cannon(g, 0, 80, 1300, 110); t.hoop(g, 730, 0, 130); t.cannon(g, 0, 1406, 1300, 110, 2); t.hoop(g, 2056, 0, 130); t.bulls(g, Math.min(len - 60, 2706), [0]); } },
  ], 200);
  // Bumper cars, without the cars.
  t.part(470, 3300, (g) => { for (let i = 0; i < 6; i++) for (const u of i % 2 ? [-0.62, 0, 0.62] : [-0.32, 0.32]) one(g, 'bumper', u, 250 + i * 480, 38); for (let i = 0; i < 3; i++) cross(g, 'spike', 490 + i * 960, 0.7, 0.9, i * 2); letters(g, [0.9, 1210], [-0.9, 2170], [0, 3100]); });
  t.part(480, 2100, (g) => skittles(g, 150, 5, 'bubble', 44));
  t.curve(-300, 225, 2300, (g) => { g.band('rail', 60, 2250, 24, weave(0.52, 1.3)); one(g, 'spike', -0.1, 1100, 18); });
  // Mirrors again, four frames wide, and no time to admire yourself.
  t.part(265, 3400, (g) => { t.panes(g, 350, 4, [1, 2]); t.panes(g, 950, 4, [3]); t.panes(g, 1550, 4, [0]); t.panes(g, 2150, 4, [2]); t.panes(g, 2750, 4, [1]); letters(g, [-0.75, 1250]); });
  t.mood(1); t.leap(2100, 220, 1200, 0, [0, -0.35, 0.35]);
  t.part(300, 3500, (g) => { t.balls(g, 300, 4, 3, 390, 1.4); one(g, 'rotor', -0.42, 1600, 74, 0, 1.2); one(g, 'rotor', 0.42, 1600, 74, 0, -1.2); t.balls(g, 2100, 4, 3, 390, 1.35); g.give('shield', 0, 1800); letters(g, [0, 3300]); });
  // The double, with moving parts.
  a = t.y; t.part(330, 4300, (g) => { both(g, 'rotor', 0.5, 500, 72, 0, 1.2); both(g, 'pillar', 0.74, 1100, 46); one(g, 'pillar', 0, 1100, 46); for (let i = 0; i < 3; i++) both(g, 'spike', i % 2 ? 0.28 : 0.72, 1650 + i * 450, 20); t.panes(g, 3050, 5, [1, 3]); t.panes(g, 3650, 5, [0, 4]); letters(g, [0.8, 1650], [-0.42, 4050]); }); t.zone('mirror', a + 60, t.y);
  t.part(470, 3600, (g) => { for (let i = 0; i < 3; i++) one(g, 'whirl', i % 2 ? 0.4 : -0.4, 500 + i * 1100, 140, i % 2 ? -1 : 1); row(g, 'boulder', [0.35, -0.35, 0.3], 900, 950, 50); g.band('flow', 60, 3550, 70, (q) => 0.5 * Math.cos(((60 + q * 3490 - 500) / 1100) * Math.PI)); });
  t.cut(560, 2700, [{ k: 'sealed', h: 168, f: (g, len) => { g.band('rail', 40, len - 40, 24, weave(0.36, 1.5)); letters(g, [0, len * 0.5]); } }, { k: 'letters', h: 178, f: (g, len) => { t.balls(g, 250, 2, 5, 440, 1.4); letters(g, [0, 470], [0, 1350]); one(g, 'ring', 0, len - 100, 40); } }], -220); shut(t, -1);
  t.part(300, 3300, (g) => { t.tramps(g, 200, [-0.4], 600, 110, 50); t.hoop(g, 500, -0.35, 110); t.tramps(g, 820, [-0.25, 0.35], 600, 110, 48); t.hoop(g, 1120, 0.3, 110); t.bulls(g, 1420, [0.3, -0.3], 66); t.panes(g, 1950, 4, [2]); door(g, 2500, 76, 0.9, 1); cross(g, 'spike', 2950, 0.5, 1.1); });
  // The big finish: balls, mirrors, doors.
  t.part(290, 4300, (g) => { t.balls(g, 250, 3, 3, 400, 1.35); t.panes(g, 1500, 4, [0, 3]); door(g, 2050, 76, 0.9); t.panes(g, 2600, 4, [1]); needle(g, 0.2, 3150, 150); t.panes(g, 3750, 4, [2]); letters(g, [-0.75, 1750]); });
  t.done();
}

// ==================================================================== 11. The Brakeless Furnace. Every shortcut asks for speed, every bend asks to give some up.
function furnace(t: Tale) {
  /** The same choice, five times: a skin that only a full head of steam can burst, and a fast lane behind it. */
  const dare = (side: -1 | 1, far: number, core: number, fast: (g: G, len: number) => void, slow: (g: G, len: number) => void, turn: number) => { const a = { k: 'sealed' as const, h: 158, f: fast }, b = { k: 'wrong' as const, h: 170, f: slow }; t.cut(far, core, side < 0 ? [a, b] : [b, a], turn); shut(t, side); };
  /** Counter-current on one half, then on the other. */
  const tides = (g: G, dy: number, n: number, s: number, len = 520) => { for (let i = 0; i < n; i++) { const q = i % 2 ? -s : s; g.band('against', dy + i * (len + 110), dy + i * (len + 110) + len, g.w * 0.5, () => q * 0.52); } };
  t.bare(500, 235);
  // Flat out past the timekeeper, then a bend lined with urchins on the outside. Nobody gets through both without slowing down.
  t.part(220, 1700, (g) => { rings(g, [0, 0, 0], 200, 420); one(g, 'timer', 0, 1400, 40); });
  t.curve(330, 205, 1700, (g) => { row(g, 'spike', [-0.86, -0.86, -0.86, -0.86], 450, 250, 18); rings(g, [0.45], 1450, 0); });
  t.curve(-330, 205, 1700, (g) => { row(g, 'spike', [0.86, 0.86, 0.86, 0.86], 450, 250, 18); letters(g, [-0.55, 900]); });
  t.part(260, 2700, (g) => { tides(g, 150, 4, 1); one(g, 'spike', -0.5, 1000, 19); one(g, 'spike', 0.5, 1630, 19); });
  // First dare: the hoops before it are just enough.
  t.part(215, 1200, (g) => rings(g, [-0.2, -0.35, -0.5], 200, 400));
  dare(-1, 480, 2300, (g, len) => { g.band('flow', 40, len - 40, 66, weave(0.32, 1)); g.give('nuc', 0.3, len * 0.28); needle(g, 0, len * 0.55, 130); }, (g, len) => { for (let i = 0; 250 + i * 520 < len; i++) hedge(g, i % 2 ? 1 : -1, 250 + i * 520, 0.5); }, 200);
  // Doors at a quick march. They follow the clock: whoever keeps the pace meets them open.
  t.part(290, 4000, (g) => { for (let i = 0; i < 5; i++) { door(g, 450 + i * 720, 74, 0.95, i * 1.9); if (i < 4) one(g, 'spike', i % 2 ? 0.42 : -0.42, 810 + i * 720, 19); } letters(g, [0.6, 810], [-0.6, 2250]); });
  t.curve(300, 200, 2000, (g) => { g.band('rail', 40, 1950, 24, weave(0.55, 1.25)); row(g, 'spike', [-0.05, 0.05], 520, 800, 17); });
  // The lava lake. The way is there, and it is one creature wide.
  t.part(450, 4400, (g) => { for (let i = 0; i < 7; i++) { const u = [-0.35, 0.3, -0.15, 0.4, -0.3, 0.1, 0.45][i], y = 350 + i * 580; for (const s of [-1, 1]) one(g, 'acid', u + s * 0.42, y, 118, 74); if (i % 3 === 1) one(g, 'worm', 0, y + 290, 25, 250, 1); } letters(g, [-0.15, 1510], [0.1, 3250]); });
  dare(1, 500, 2600, (g, len) => { g.pipe(0, 420, len + 700, () => t.bend(g.y + len + 700)); one(g, 'ring', 0, 120, 40); }, (g, len) => { for (let i = 0; 300 + i * 560 < len; i++) cross(g, 'spike', 300 + i * 560, 0.55, 1.2, i * 2.1); }, -220);
  t.part(300, 3300, (g) => { for (let i = 0; i < 4; i++) { one(g, 'rotor', i % 2 ? 0.34 : -0.34, 400 + i * 700, 74, 0, i % 2 ? -1.4 : 1.4); one(g, 'boulder', i % 2 ? -0.5 : 0.5, 780 + i * 700, 46); } g.give('shield', 0, 3000); });
  // Two hops and a cannon, over a furnace mouth. Aim, and nothing else.
  t.part(310, 3500, (g) => { t.tramps(g, 200, [0.4], 640, 110, 44); for (const u of [-0.75, -0.4, 0, 0.36]) one(g, 'acid', u, 560, 82, 60); t.tramps(g, 900, [-0.35], 640, 110, 44); t.bulls(g, 840, [0.4], 58); for (const u of [-0.7, -0.35, 0, 0.35, 0.7]) one(g, 'spike', u, 1240, 18); t.bulls(g, 1540, [-0.35], 58); t.cannon(g, 0.1, 1900, 1250, 170, 1); t.hoop(g, 2525, 0.35, 130, 48); t.hoop(g, 2800, 0.45, 100, 48); t.bulls(g, 3150, [0.55], 66); });
  t.mood(1);
  // S bends at full tilt, thread and urchins.
  t.curve(-320, 195, 1500, (g) => { row(g, 'spike', [0.86, 0.86, 0.86], 420, 260, 18); one(g, 'timer', 0, 1350, 40); }); t.curve(340, 195, 1500, (g) => { row(g, 'spike', [-0.86, -0.86, -0.86], 420, 260, 18); g.give('nuc', 0.6, 800); }); t.curve(-320, 195, 1500, (g) => { row(g, 'spike', [0.86, 0.86, 0.86], 420, 260, 18); });
  dare(-1, 520, 2700, (g, len) => { g.band('rail', 40, len - 40, 24, weave(0.4, 2)); for (let i = 0; i < 4; i++) { const q = 0.125 + i * 0.25; one(g, 'spike', i % 2 ? 0.35 : -0.35, 40 + (len - 80) * q, 17); } }, (g, len) => { tides(g, 100, Math.floor(len / 640), 1, 520); for (let i = 0; i < 3; i++) one(g, 'pillar', i % 2 ? 0.05 : -0.05, 360 + i * 640, 40); }, 240);
  t.part(470, 4000, (g) => { for (let i = 0; i < 4; i++) { const s = i % 2 ? 1 : -1; one(g, 'whirl', s * 0.25, 500 + i * 950, 150, -s); one(g, 'rotor', -s * 0.55, 500 + i * 950, 72, 0, 1.3 * s); needle(g, s * 0.3, 980 + i * 950, 130); } letters(g, [-0.3, 980], [0.3, 1930]); });
  t.leap(1800, 200, 1250, 0, [-0.4, 0.4], [0.5]);
  // The needles: seven of them, on a line that has to be known.
  t.part(250, 3900, (g) => { [0.2, -0.3, -0.45, 0.1, 0.5, 0.15, -0.25].forEach((u, i) => { needle(g, u, 300 + i * 540, 132 - i * 3); one(g, 'ring', u, 300 + i * 540, 38); }); });
  // Last dare, on the outside of a bend: slow down to take it, speed up to burst through.
  t.curve(300, 210, 1500, (g) => rings(g, [0.3, 0.45, 0.5], 350, 420));
  dare(1, 540, 2600, (g, len) => { g.pipe(0, 380, len + 700, () => t.bend(g.y + len + 700)); g.give('shield', 0, 150); }, (g, len) => { for (let i = 0; 260 + i * 600 < len; i++) { door(g, 260 + i * 600, 72, 1, i * 2); cross(g, 'bact', 560 + i * 600, 0.5, 1.2, i * 2.3); } }, -240);
  // And down we go: everything at once, with everybody coming at you.
  t.lanes(330, 3900, [{ v: -300, gap: 1500 }, { v: 320, gap: 950, ramps: 0.6 }, { v: 320, gap: 950, ramps: 0.6 }, { v: -300, gap: 1500 }], (g) => { rings(g, [-0.68, 0.68, -0.68], 800, 1000); letters(g, [0.68, 2900]); });
  t.part(260, 3300, (g) => { door(g, 350, 72, 1); tides(g, 550, 3, -1, 500); door(g, 2550, 72, 1, 3); needle(g, -0.2, 3000, 124); });
  t.curve(320, 200, 1600, (g) => { row(g, 'spike', [-0.86, -0.86, -0.86], 450, 260, 18); one(g, 'timer', 0, 1450, 40); });
  t.done();
}

const SOFT = ['hoops', 'babies'], WILD = ['hoops', 'babies', 'bumps', 'suds', 'strand', 'drift'];
/** What each level may sprinkle between two stretches: never something it has not explained yet. */
const TOYS: string[][] = [[], SOFT, [...SOFT, 'bumps', 'suds'], WILD, WILD, WILD, WILD, WILD, WILD, WILD, []];
export const LAYS: ((l: Level) => void)[] = [pool, garden, snack, woods, marsh, glacier, orbit, rush, pit, fair, furnace].map((f, i) => (l) => f(new Tale(l, TOYS[i])));
