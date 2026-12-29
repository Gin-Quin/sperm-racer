// 2. The Vegetable Patch. Things to follow: the thumb learns to hold a line.
import { SOFT, kids, letters, one, rings, row, skittles, weave, type Chapter, type Tale } from './kit';

function lay(t: Tale) {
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

export const garden: Chapter = {
  name: ['Le Potager de Tante Odile', 'Aunt Odile’s Vegetable Patch'], line: ['Suis la ficelle, pas les limaces.', 'Follow the string, not the slugs.'], news: ['flow', 'rail', 'baby'],
  theme: 10, len: 51000, diff: 0, egg: 'plain', shell: 0.65,
  foes: { n: 5, hard: 0, gap: [-1900, -300], wrist: [1.8, 3.1], tie: 1, pace: 0 },
  poster: 'rail', toys: SOFT, signs: true, lay,
};
