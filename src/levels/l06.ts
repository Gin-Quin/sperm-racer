// 6. The Sliding Glacier. Openings that move, rocks that roll, and a first reason to go flat out.
import { WILD, cross, door, hedge, letters, needle, one, picket, rings, row, shut, skittles, weave, type Chapter, type Tale } from './kit';

function lay(t: Tale) {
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

export const glacier: Chapter = {
  name: ['Le Glacier à Tiroirs', 'The Sliding Glacier'], line: ['Prière de fermer la porte.', 'Kindly shut the door.'], news: ['gate', 'boulder', 'sealed'],
  theme: 5, len: 63200, diff: 0.26, egg: 'jar', shell: 0.9,
  foes: { n: 9, hard: 0.2, gap: [-2300, 450], wrist: [2.7, 5.6], tie: 1, pace: 0 },
  poster: 'gate', toys: WILD, lay,
};
