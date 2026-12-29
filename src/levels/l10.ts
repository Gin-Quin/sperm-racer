// 10. The Fair of Reflections. Eyes everywhere: yours, and the other one's.
import type { G } from '../generate';
import type { Kind } from '../level';
import { WILD, cross, door, letters, needle, one, row, shut, skittles, weave, type Chapter, type Tale } from './kit';

function lay(t: Tale) {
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

export const fair: Chapter = {
  name: ['La Foire aux Reflets', 'The Fair of Reflections'], line: ['Lequel de vous deux a payé ?', 'Which one of you two has paid?'], news: ['pane', 'juggle', 'double'],
  theme: 11, len: 71000, diff: 0.55, egg: 'jar', shell: 1,
  foes: { n: 9, hard: 0.58, gap: [-2100, 1050], wrist: [3.8, 8.7], tie: 1, pace: 0 },
  poster: 'pane', toys: WILD, lay,
};
