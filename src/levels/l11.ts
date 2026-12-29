// 11. The Brakeless Furnace. Every shortcut asks for speed, every bend asks to give some up.
import type { G } from '../generate';
import { cross, door, hedge, letters, needle, one, rings, row, shut, weave, type Chapter, type Tale } from './kit';

function lay(t: Tale) {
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

export const furnace: Chapter = {
  name: ['La Fournaise sans Frein', 'The Brakeless Furnace'], line: ['Apprends-la par cœur, ou apprends à perdre.', 'Learn it by heart, or learn to lose.'], news: ['drift', 'against', 'timer'],
  theme: 8, len: 90500, diff: 0.8, egg: 'guard', shell: 1.1,
  foes: { n: 9, hard: 0.9, gap: [-600, 900], wrist: [6.4, 10.8], tie: 0, pace: 0.09 },
  poster: 'against', toys: [], lay,
};
