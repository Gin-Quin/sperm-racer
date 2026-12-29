// 4. Grumpy Undergrowth. The first things that sting. They never move.
import { WILD, calm, hedge, kids, letters, needle, one, picket, railway, rings, row, skittles, weave, type Chapter, type Tale } from './kit';

function lay(t: Tale) {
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

export const woods: Chapter = {
  name: ['Le Sous-bois des Grincheux', 'Grumpy Undergrowth'], line: ['On regarde, on ne touche pas.', 'Look, but do not touch.'], news: ['fork', 'spike', 'picket'],
  theme: 2, len: 58200, diff: 0.1, egg: 'spots', shell: 0.75,
  foes: { n: 7, hard: 0.05, gap: [-2200, 150], wrist: [2.2, 4.4], tie: 1, pace: 0 },
  poster: 'picket', toys: WILD, lay,
};
