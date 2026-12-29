// 8. Rush Hour Tube. Everything has a direction, and it may not be yours.
import { WILD, calm, cross, door, hedge, kids, letters, needle, one, pipeway, rings, row, weave, type Chapter, type Tale } from './kit';

function lay(t: Tale) {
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

export const tube: Chapter = {
  name: ['L’Heure de Trompe', 'Rush Hour Tube'], line: ['Tout le monde est pressé. Pour aller où ?', 'Everybody is in a hurry. Where to?'], news: ['folk', 'giant', 'pipe'],
  theme: 3, dress: 13, len: 68500, diff: 0.4, egg: 'spots', shell: 1,
  foes: { n: 9, hard: 0.42, gap: [-2300, 750], wrist: [3.2, 7.05], tie: 1, pace: 0 },
  poster: 'folk', toys: WILD, lay,
};
