// 3. The Bouncy Snack. Hitting things on purpose, and flying.
import { SOFT, kids, letters, one, rings, row, skittles, weave, type Chapter, type Tale } from './kit';

function lay(t: Tale) {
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

export const snack: Chapter = {
  name: ['Le Goûter à Ressorts', 'The Bouncy Snack'], line: ['Même le flan rebondit.', 'Even the custard bounces.'], news: ['bubble', 'bumper', 'tramp'],
  theme: 6, len: 52000, diff: 0, egg: 'plain', shell: 0.8,
  foes: { n: 6, hard: 0, gap: [-2000, -100], wrist: [2, 3.6], tie: 1, pace: 0 },
  poster: 'tramp', toys: [...SOFT, 'bumps', 'suds'], signs: true, lay,
};
