// 1. The Paddling Pool. Learn to steer, and that picking things up feels good.
import { letters, one, rings, skittles, type Chapter, type Tale } from './kit';

function lay(t: Tale) {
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

export const bath: Chapter = {
  name: ['Le Petit Bain', 'The Paddling Pool'], line: ['On a pied partout.', 'You can touch the bottom everywhere.'], news: ['bank', 'ring', 'letters'],
  theme: 0, len: 41000, diff: 0, egg: 'plain', shell: 0.5, calm: true,
  foes: { n: 4, hard: 0, gap: [-1900, -500], wrist: [1.6, 2.6], tie: 1, pace: 0 },
  poster: 'ring', toys: [], signs: true, lay,
};
