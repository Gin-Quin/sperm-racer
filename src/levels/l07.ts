// 7. The Lost Property Orbit. Everything turns: use it.
import { WILD, door, letters, one, skittles, weave, type Chapter, type Tale } from './kit';

function lay(t: Tale) {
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

export const orbit: Chapter = {
  name: ['L’Orbite des Objets Perdus', 'The Lost Property Orbit'], line: ['Ce qui monte redescend ailleurs.', 'What goes up comes down elsewhere.'], news: ['whirl', 'rotor', 'cannon'],
  theme: 4, len: 64000, diff: 0.33, egg: 'guard', shell: 1,
  foes: { n: 9, hard: 0.3, gap: [-2300, 700], wrist: [3.2, 7.0], tie: 1, pace: 0 },
  poster: 'whirl', toys: WILD, lay,
};
