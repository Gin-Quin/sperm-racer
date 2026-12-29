// 9. The Teeth of the White Blood Cell: Josiane's lymph node. Something behind, something ahead, and the light goes out.
import { NODE } from '../world';
import { WILD, cross, door, letters, needle, one, pipeway, rings, row, shut, weave, type Chapter, type Tale } from './kit';

function lay(t: Tale) {
  t.bare(900, 235);
  let a = t.y; t.part(245, 3000, (g) => { row(g, 'pillar', [-0.45, 0.45, -0.45, 0.45], 450, 620, 46); letters(g, [0.5, 450], [-0.5, 1070]); });
  t.curve(260, 210, 1700, (g) => rings(g, [0.3, 0.4, 0.2], 350, 480)); t.zone('chase', a, t.y, { h: 480, v: 550 });
  t.bare(600);
  // The worm, in the widest water there is.
  t.part(420, 3700, (g) => { one(g, 'worm', 0, 750, 27, 260, 0.8); one(g, 'worm', 0, 1900, 27, 260, -0.9, 2); one(g, 'worm', 0, 3000, 27, 260, 0.95, 4); letters(g, [0.8, 1320], [-0.8, 2450]); g.give('shield', 0, 1320); });
  // Lights out, slowly at first.
  a = t.y; t.part(300, 3700, (g) => { for (let i = 0; i < 5; i++) { const s = i % 2 ? 1 : -1; one(g, 'pillar', s * 0.4, 400 + i * 640, 46); one(g, 'ring', -s * 0.45, 400 + i * 640, 40); if (i > 1) one(g, 'spike', s * 0.05, 720 + i * 640, 19); } letters(g, [-0.85, 1680]); }); t.zone('dark', a - 100, t.y);
  t.cut(520, 3100, [
    { k: 'turbo', h: 172, f: (g, len) => { g.band('rail', 60, len * 0.55, 24, weave(0.42, 1)); for (let i = 0; i < 3; i++) one(g, 'spike', i % 2 ? 0.4 : -0.4, len * 0.55 + 250 + i * 400, 20); } },
    { k: 'letters', h: 178, f: (g, len) => { for (let i = 0; 250 + i * 540 < len; i++) cross(g, 'bact', 250 + i * 540, 0.48, 1.05, i * 2); letters(g, [0.5, 520], [-0.5, 1600]); } },
  ], -240);
  a = t.y; t.part(290, 3000, (g) => { for (let i = 0; i < 4; i++) { door(g, 400 + i * 680, 80, 0.85, i * 2); if (i < 3) one(g, 'spike', i % 2 ? 0.5 : -0.5, 740 + i * 680, 19); } }); t.zone('chase', a, t.y, { h: 420, v: 590 });
  t.leap(1900, 210, 1150, 0, [0, 0.35]); t.part(460, 2900, (g) => { g.band('flow', 0, 2850, 105, weave(0.36, 1)); one(g, 'worm', 0, 1700, 27, 270, 0.9); letters(g, [0.1, 2600]); });
  // In the dark, with company.
  t.mood(1); a = t.y; t.part(320, 3900, (g) => { for (let i = 0; i < 4; i++) one(g, 'whirl', i % 2 ? 0.45 : -0.45, 450 + i * 900, 112, i % 2 ? -1 : 1); for (let i = 0; i < 3; i++) needle(g, i % 2 ? -0.15 : 0.15, 900 + i * 900, 170); letters(g, [0.15, 900], [-0.15, 1800]); g.give('shield', 0.85, 2700); }); t.zone('dark', a, t.y); t.zone('chase', a + 500, t.y, { h: 400, v: 600 });
  // A breather, wide open, then her cousin.
  t.part(500, 3300, (g) => { g.band('flow', 40, 3250, 130, weave(0.34, 1)); rings(g, [0.2, 0.33, 0.1, -0.15, -0.33], 300, 520); one(g, 'spike', -0.5, 900, 20); one(g, 'spike', 0.5, 2300, 20); });
  t.part(430, 3000, (g) => { one(g, 'worm', 0, 600, 27, 270, 1); for (const u of [-0.6, 0, 0.6]) cross(g, 'bact', 1350, 0.22, 1, u * 4, u); one(g, 'worm', 0, 2250, 27, 270, -1, 2); letters(g, [0.8, 1000], [-0.8, 1750]); });
  t.bare(600);
  t.cut(560, 2800, [pipeway(t), { k: 'pinball', h: 180, f: (g, len) => { for (let i = 0; i * 330 < len - 200; i++) one(g, i % 3 === 2 ? 'bubble' : 'bumper', i % 2 ? 0.45 : -0.45, 100 + i * 330, 35); } }, { k: 'sealed', h: 165, f: (g, len) => { g.band('flow', 40, len - 40, 62, weave(0.3, 1)); letters(g, [0, len * 0.5]); } }], 220); shut(t, 1, 3);
  t.part(440, 3700, (g) => { for (let i = 0; i < 4; i++) cross(g, 'bact', 400 + i * 480, 0.3, 0.9, i * 2, i % 2 ? 0.45 : -0.45); one(g, 'worm', 0, 2350, 27, 270, 1); row(g, 'boulder', [0.4, -0.4], 2900, 500, 52); letters(g, [0.8, 880]); });
  t.curve(-300, 215, 2100, (g) => { g.band('rail', 60, 2050, 24, weave(0.52, 1.2)); });
  // The last hunt: all the way down, half of it blind.
  a = t.y; t.part(310, 3300, (g) => { for (let i = 0; i < 5; i++) { const s = i % 2 ? 1 : -1; g.isle(s * 0.4, 340 + i * 620, 200, 82); one(g, 'spike', -s * 0.68, 540 + i * 620, 20); } letters(g, [-0.85, 960]); }); const b = t.y;
  t.part(330, 3100, (g) => { for (let i = 0; i < 5; i++) for (const u of i % 2 ? [-0.6, 0.6] : [0]) one(g, 'pillar', u, 300 + i * 560, 50); rings(g, [0.45, -0.3, 0.45], 580, 1120); }); t.zone('dark', b, t.y); t.zone('chase', a, t.y, { h: 350, v: 630 });
  t.done();
}

export const node: Chapter = {
  name: ['Les Dents du Globule Blanc', 'Jaws of the White Blood Cell'], line: ['Ici, le microbe, c’est toi.', 'In here, you are the germ.'], news: ['chase', 'dark', 'worm'],
  theme: 7, dress: NODE, len: 71500, diff: 0.48, egg: 'urchin', shell: 1,
  foes: { n: 9, hard: 0.5, gap: [-2200, 850], wrist: [3.3, 7.2], tie: 1, pace: 0 },
  poster: 'chase', toys: WILD, lay,
};
