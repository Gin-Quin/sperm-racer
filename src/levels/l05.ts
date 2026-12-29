// 5. The Moody Marsh. The first things that move: watch, then go.
import { WILD, cross, letters, one, picket, railway, rings, weave, type Chapter, type Tale } from './kit';

function lay(t: Tale) {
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

export const marsh: Chapter = {
  name: ['Le Marais Mal Luné', 'The Moody Marsh'], line: ['Quelque chose a bougé.', 'Something moved.'], news: ['bact', 'shield', 'acid'],
  theme: 1, len: 58700, diff: 0.18, egg: 'urchin', shell: 0.85,
  foes: { n: 8, hard: 0.12, gap: [-2200, 350], wrist: [2.6, 5.5], tie: 1, pace: 0 },
  poster: 'bact', toys: WILD, lay,
};
