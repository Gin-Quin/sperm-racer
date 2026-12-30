// What level 2 draws, plays and says by itself (see `Art` in draw/acts.ts): a garden that grows under one's nose, a train of little ones on a string, a stork with the wrong address,
// an Egg with a straw hat, and the bean: a roller coaster drawn in true perspective, while the race underneath goes on as usual.
import { n2 } from '../../../shared/rng';
import * as audio from '../../audio';
import type { Duel } from '../../boss';
import type { Art } from '../../draw/acts';
import { LIFT } from '../../draw/circuit';
import { BODY, DISPLAY, INK, Pen, sprite, type C2, type P } from '../../draw/ink';
import type { Board } from '../../draw/siege';
import { drawSwimmer } from '../../draw/swimmer';
import { eyesOn } from '../../draw/themes';
import { highest, lowest, put, thing, X, Y, type View } from '../../draw/things';
import { ordinal, tr } from '../../i18n';
import { bandX, type Band, type Ent } from '../../level';
import { BROOD, standing, type Race, type Racer } from '../../race';
import type { Stage } from '../../stage';
import { BEAN, BED, BURROW, CABBAGE, CAN, CLOG, CREST, DROP, FEAST, FLIGHT, GOLDEN, HELIX, KNOTS, LOOP, PEAK, RIDE_LEN, ROOT, RS, S_BEAN, S_KIDS, S_NAME, S_SEEDS, S_STRING, S_WATER, SEED, SIGN, SPIRAL, SQUASH, STORK, TIP, TOP, type Garden, type Knot, type V3 } from '../l02';

const { sin, cos, min, max, abs, PI, floor, hypot } = Math, clamp = (v: number, a = 0, b = 1) => min(b, max(a, v)), ease = (f: number) => { const q = clamp(f); return q * q * (3 - 2 * q); }, frac = (v: number) => v - floor(v);
const LEAF = '#7ccf4c', LEAF2 = '#5cae34', DARK = '#3f8a2c', STRING = '#ffe9b8', WATER = '#6fd0ff', WATER2 = '#3fa9f0', WOOD = '#e0a763', WOOD2 = '#b97a3c', PUMP = '#ff9a2e', PUMP2 = '#ee7a14', PINK = '#ff9ec4';
const plot = (race: Race) => race.act as Garden;

/** What only the pictures remember. */
let owner: Race | null = null, last: View | null = null, hint = 0, tooted = false, mark = 0, landed = -9;
const splats: { x: number; y: number; t: number; r: number; k: number }[] = [];
const fresh = (race: Race) => { if (owner === race) return; owner = race; hint = 0; tooted = false; mark = 0; landed = -9; splats.length = 0; };

// ------------------------------------------------------------------ sprites
const flat = (f: string) => ({ f, s: false as const });
const smile = (p: Pen, x: number, y: number, w: number, lw = 3) => p.line([[x - w, y], [x, y + w * 0.6], [x + w, y]], lw);
const leaf = (p: Pen, x: number, y: number, l: number, w: number, a: number, f = LEAF, lw = 3) => { const ca = cos(a), sa = sin(a), q = (u: number, v: number): P => [x + u * ca - v * sa, y + u * sa + v * ca]; p.shape([q(0, 0), q(l * 0.3, -w), q(l * 0.75, -w * 0.7), q(l, 0), q(l * 0.75, w * 0.7), q(l * 0.3, w)], { f, lw }); p.line([q(l * 0.08, 0), q(l * 0.85, 0)], lw * 0.6, DARK); };
const flower = (p: Pen, x: number, y: number, r: number, f: string, lw = 3) => { for (let i = 0; i < 6; i++) { const a = i * 1.0472; p.blob(x + cos(a) * r * 0.62, y + sin(a) * r * 0.62, r * 0.42, r * 0.36, { f, lw, n: 7 }); } p.blob(x, y, r * 0.36, r * 0.36, { f: '#ffce3a', lw }); };
const TINT = [PINK, '#ffd24a', '#b79bff', '#8fd8ff', '#fff'];
const pumpkin = (c: C2, k: number, boil: number, hi = 1) => sprite(c, (hi > 1 ? 'l02pumpbig' : 'l02pump') + (k % 3), 130, 130, boil, (p) => {
  p.blob(0, 4, 50, 45, { f: PUMP2, lw: 4.6, n: 12 }); for (const [x, w] of [[-26, 21], [26, 21], [0, 24]]) p.blob(x, 4, w, 42, { f: PUMP, lw: 3.4, n: 10 }); p.blob(-10, -16, 5, 11, flat('#ffc777')); p.limb([[0, -36], [3, -48], [12, -54]], 8, DARK, 2.4); leaf(p, 4, -42, 26, 9, 0.35, LEAF, 2.6);
  if (k % 3 === 0) { for (const s of [-1, 1]) p.line([[s * 14 - 7, 0], [s * 14, 4], [s * 14 + 7, 0]], 3.2); p.line([[-5, 17], [0, 19], [5, 17]], 2.8); } else if (k % 3 === 1) { eyesOn(p, 0, 2, 12, 6.5); smile(p, 0, 15, 8); }
}, hi);
const cabbage = (c: C2, open: number, boil: number) => sprite(c, 'l02cab' + open, 150, 150, boil, (p) => {
  const n = open ? 7 : 5; for (let i = 0; i < n; i++) { const a = (i / n) * PI * 2 + 0.4, d = open ? 34 : 19; p.blob(cos(a) * d, sin(a) * d, open ? 27 : 31, open ? 22 : 29, { f: i % 2 ? '#a6dd6a' : '#8ccd52', lw: 3.6, rot: a }); p.line([[cos(a) * d * 0.5, sin(a) * d * 0.5], [cos(a) * (d + 20), sin(a) * (d + 20)]], 2.4, '#d9f3b4'); }
  if (open) p.blob(0, 0, 21, 19, { f: '#5b9c34', lw: 3 }); else { p.blob(0, 0, 29, 27, { f: '#c9ee96', lw: 3.8 }); p.line([[-14, -14], [-3, 1], [-9, 20]], 2.6, '#8ccd52'); p.line([[13, -17], [4, -2], [15, 13]], 2.6, '#8ccd52'); }
});
const BUBS = 4;
/** One of the little ones, in the hat of the day. `yell`: arms up, mouth wide open. */
const bub = (c: C2, k: number, yell: boolean, boil: number) => sprite(c, `l02bub${k % BUBS}${yell ? 'y' : ''}`, 56, 72, boil, (p) => {
  p.line([[0, 10], [4, 17], [-3, 24], [2, 31]], 3.4); if (yell) for (const s of [-1, 1]) p.line([[s * 11, 0], [s * 19, -9], [s * 18, -17]], 3);
  p.blob(0, 0, 13.5, 14, { f: '#fff6e6', lw: 3 }); p.dot(-7.6, 4, 2.3, '#ff9eb5'); p.dot(7.6, 4, 2.3, '#ff9eb5');
  if (yell) { for (const s of [-1, 1]) p.line([[s * 5 - 3, -1], [s * 5, -4], [s * 5 + 3, -1]], 2.2); p.blob(0, 6, 4.6, 5.2, { f: '#c8325a', lw: 2 }); } else { p.dot(-4.6, -1, 2.2); p.dot(4.6, -1, 2.2); p.line([[-2.6, 5], [0, 7], [2.6, 5]], 1.9); }
  if (k % BUBS === 0) { p.shape([[-13, -7], [-9, -19], [0, -23], [9, -19], [13, -7], [0, -11]], { f: LEAF, lw: 2.6 }); p.line([[0, -22], [3, -29]], 2.6, DARK); } else if (k % BUBS === 1) flower(p, 0, -15, 12, PINK, 2);
  else if (k % BUBS === 2) { p.shape([[-13, -8], [-10, -20], [10, -20], [13, -8]], { f: '#b97a3c', lw: 2.6 }); p.line([[0, -20], [1, -27]], 2.8); } else { p.shape([[-16, -8], [0, -12], [16, -8], [0, -4]], { f: '#ffe08a', lw: 2.4 }); p.shape([[-8, -10], [-6, -20], [6, -20], [8, -10]], { f: '#ffe08a', lw: 2.4 }); }
}, 1.3);
/** Mum and dad are at number 12. This is not number 12. `k`: with a map, at a loss, or at last. */
const stork = (c: C2, k: number, boil: number) => sprite(c, 'l02stork' + k, 230, 250, boil, (p) => {
  for (const s of [-1, 1]) { p.line([[s * 12 + 8, 54], [s * 13 + 8, 108]], 5, '#ff8a3c'); p.line([[s * 13 - 2, 110], [s * 13 + 20, 110]], 5, '#ff8a3c'); }
  p.shape([[-44, 34], [-30, -2], [6, -10], [40, 6], [66, 30], [40, 56], [4, 62], [-32, 56]], { f: '#fff', lw: 4.4 }); p.shape([[2, 16], [40, 8], [78, 34], [50, 48], [16, 44]], { f: '#5a4b8c', lw: 4 });
  p.limb([[-28, 16], [-40, -20], [-30, -56]], 17, '#fff', 4); p.blob(-30, -64, 22, 20, { f: '#fff', lw: 4.2 }); p.poly([[-46, -70], [-104, -50], [-46, -56]], { f: '#ff8a3c', lw: 4 }); eyesOn(p, -36, -68, 6, 5.4, -1); p.shape([[-52, -80], [-44, -98], [-16, -98], [-9, -80], [-30, -84]], { f: '#4a8fe0', lw: 3.6 }); p.line([[-58, -78], [-38, -82]], 4.6);
  p.line([[-92, -52], [-96, -34]], 3); p.shape([[-112, -34], [-80, -34], [-74, -8], [-96, 2], [-118, -8]], { f: k === 2 ? '#ffd6e4' : '#cfe8ff', lw: 3.6 }); p.dot(-101, -18, 2.3); p.dot(-91, -18, 2.3); smile(p, -96, -12, 4, 2.2);
  if (k === 0) { p.poly([[-66, 34], [-18, 24], [-10, 66], [-58, 78]], { f: '#fff6d8', lw: 3.6 }); p.line([[-56, 46], [-42, 58], [-26, 40]], 2.6, '#ff5d8f'); p.dot(-26, 40, 4, '#ff5d8f'); }
});
const can = (c: C2, boil: number) => sprite(c, 'l02can', 300, 260, boil, (p) => {
  p.limb([[84, -44], [128, -54], [134, 4], [84, 40]], 13, '#3fbfa6', 4); p.shape([[-52, -58], [84, -58], [92, 74], [-44, 80]], { f: '#4fd3b8', dots: '#38b89e', dr: 1.8, lw: 5 }); p.shape([[-52, -58], [16, -72], [84, -58], [16, -46]], { f: '#2c9a86', lw: 4.4 }); p.limb([[-44, 46], [-86, 16], [-108, -44]], 17, '#4fd3b8', 4.4);
  p.poly([[-140, -44], [-96, -72], [-86, -40], [-126, -18]], { f: '#ffce3a', lw: 4.4 }); flower(p, 22, 14, 30, '#fff', 3.4); p.blob(-30, -20, 7, 18, flat('#a9f2e4'));
}, 1.2);
const clogs = (c: C2, boil: number) => sprite(c, 'l02clog', 170, 130, boil, (p) => { for (const [x, y, a] of [[-32, -8, 0], [30, 10, 0.3]]) { const q = (u: number, v: number): P => [x + u * cos(a) - v * sin(a), y + u * sin(a) + v * cos(a)]; p.shape([q(-30, 24), q(-32, -8), q(-20, -34), q(0, -46), q(14, -32), q(24, 0), q(22, 26)], { f: '#ff8fb8', lw: 4 }); p.shape([q(-19, 18), q(-18, -4), q(0, -10), q(14, 0), q(12, 18)], { f: '#7a2f52', lw: 3.4 }); p.dot(...q(-2, -26), 5, '#fff'); } });
/** A leaf the size of an umbrella. */
const rhubarb = (c: C2, boil: number) => sprite(c, 'l02rhub', 270, 250, boil, (p) => { p.limb([[20, 118], [6, 60], [0, 10]], 17, '#ff7aa8', 4); p.shape([[0, 62], [-44, 74], [-92, 40], [-112, -6], [-84, -54], [-44, -92], [0, -112], [44, -96], [88, -56], [112, -4], [90, 44], [44, 76]], { f: '#6fc944', dots: '#58b030', dr: 2, lw: 5 }); p.line([[0, 58], [-2, -90]], 6, '#ff9ec4'); for (const s of [-1, 1]) for (const [y, l] of [[34, 66], [-2, 80], [-38, 58]]) p.line([[0, y], [s * l * 0.5, y - 16], [s * l, y - 20]], 4.4, '#ff9ec4'); });
const bigBean = (c: C2, boil: number) => sprite(c, 'l02bean', 190, 230, boil, (p) => { p.shape([[-20, -92], [28, -84], [54, -40], [36, 0], [46, 44], [22, 88], [-28, 86], [-62, 44], [-58, -10], [-66, -58]], { f: '#ffd23e', dots: '#f5b21e', dr: 2, lw: 6 }); p.blob(-34, -56, 9, 20, { ...flat('#fff6c8'), rot: 0.4 }); eyesOn(p, -6, -8, 17, 11); smile(p, -8, 18, 13, 5); p.dot(-36, 10, 6, '#ff9e5a'); p.dot(24, 8, 6, '#ff9e5a'); }, 1.4);

// ------------------------------------------------------------------ signs
const WORDS: Record<number, () => [string, string]> = { [S_WATER]: () => [tr('EAU', 'WATER'), WATER], [S_STRING]: () => [tr('FICELLE', 'STRING'), STRING], [S_KIDS]: () => [tr('CHOUX', 'CABBAGES'), '#c9ee96'], [S_SEEDS]: () => [tr('GRAINES', 'SEEDS'), '#ffd0e2'], [S_BEAN]: () => [tr('NE PAS\nARROSER', 'DO NOT\nWATER'), '#fff3d0'], [S_NAME]: () => [tr('CHEZ\nTANTE ODILE', 'AUNT\nODILE’S'), '#fff3d0'] };
function board(c: C2, v: View, e: Ent, t: number) {
  const [word, tint] = WORDS[e.b](), lines = word.split('\n'), post = e.b === S_BEAN || e.b === S_NAME, sway = sin(v.t * 2.4 + e.id) * 0.03, big = e.b === S_NAME ? 1.5 : post ? 1.25 : 1.05;
  put(c, v, e.x, e.y, big, sway, () => {
    sprite(c, `l02sign${e.b}${tr('f', 'e')}`, 210, 170, v.boil, (p, x) => {
      if (post) p.limb([[0, 30], [2, 80]], 13, WOOD2, 3.6); else for (const s of [-1, 1]) p.limb([[s * 56, 20], [s * 58, 62]], 9, WOOD2, 3); const h = lines.length > 1 ? 40 : 34; p.poly([[-90, -h - 2], [88, -h - 8], [94, h - 12], [-86, h - 4]], { f: WOOD, lw: 5 }); p.poly([[-79, -h + 8], [78, -h + 3], [82, h - 22], [-76, h - 15]], { f: tint, lw: 3 }); for (const s of [-1, 1]) p.dot(s * 82, -6, 3.6);
      x.fillStyle = INK; x.textAlign = 'center'; x.textBaseline = 'middle'; const icon = !post; if (icon) { x.save(); x.translate(-54, -7); if (e.b === S_WATER) p.shape([[0, -20], [13, 4], [0, 17], [-13, 4]], { f: WATER2, lw: 3 }); else if (e.b === S_STRING) { p.line([[-12, 14], [10, 6], [-10, -4], [12, -14]], 5, '#e8843a'); } else if (e.b === S_KIDS) { p.blob(0, 0, 15, 14, { f: LEAF, lw: 3 }); p.line([[-6, -7], [0, 2], [-3, 10]], 2.4, DARK); } else { p.blob(0, 4, 8, 11, { f: '#b97a3c', lw: 3 }); leaf(p, 0, -5, 17, 6, -0.9, LEAF, 2.4); } x.restore(); }
      x.font = `${lines.length > 1 ? 30 : 27}px ${DISPLAY}`; lines.forEach((s, i) => { const w = x.measureText(s).width, room = icon ? 104 : 146; x.save(); x.translate(icon ? 20 : 0, -7 + (i - (lines.length - 1) / 2) * 31); x.scale(min(1, room / w), 1); x.fillText(s, 0, 0); x.restore(); });
    }, 1.3);
    if (e.b === S_BEAN && t > 0) { c.save(); c.translate(0, -96 + sin(v.t * 9) * 4); sprite(c, 'l02nope', 50, 50, v.boil, (p) => { p.shape([[0, -18], [12, 3], [0, 16], [-12, 3]], { f: WATER, lw: 3 }); p.line([[-17, 15], [17, -15]], 6, '#ff6f3c'); }); c.restore(); }
  });
}
/** Two or three words out of somebody's mouth. */
function says(c: C2, v: View, x: number, y: number, s: string, z = 1) {
  put(c, v, x, y, z, -0.03, () => { c.font = `800 22px ${BODY}`; const w = c.measureText(s).width / 2 + 15; new Pen(c, s.length, v.boil).shape([[-w, -20], [0, -24], [w, -20], [w, 13], [10, 17], [0, 32], [-8, 17], [-w, 13]], { f: '#fff', lw: 3.4 }); c.fillStyle = INK; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, 0, -3); });
}

// ------------------------------------------------------------------ things on the ground
function item(c: C2, v: View, race: Race, e: Ent, t: number) {
  const me = race.me, bo = v.boil + e.id, dy = e.y - me.y; if (e.y < lowest(v) - 260 || e.y > highest(v) + 260) return;
  if (e.a === CABBAGE) { const age = e.tt ? t - e.tt : 9, near = clamp(1 - hypot(me.x - e.x, dy) / 260); if (e.tt) { put(c, v, e.x, e.y, (e.r / 40) * (1 + max(0, 0.3 - age) * 1.4), 0, () => cabbage(c, 1, bo)); return; } put(c, v, e.x, e.y, (e.r / 40) * (1 + near * 0.12), sin(v.t * (4 + near * 18) + e.id) * (0.04 + near * 0.1), () => cabbage(c, 0, bo)); if (frac(v.t * 0.6 + e.id * 0.37) < 0.5 || near > 0.1) put(c, v, e.x + sin(e.id) * 6, e.y + 26 + near * 8, 0.62, sin(v.t * 9) * 0.1, () => bub(c, e.id, near > 0.3, bo)); return; }
  if (e.a === SEED) {
    const near = clamp(1 - hypot(me.x - e.x, dy) / 420), q = 1 + sin(v.t * 7 + e.id) * 0.06 + near * 0.12; c.save(); c.globalAlpha = 0.5; put(c, v, e.x, e.y, 1 + frac(v.t * 1.1 + e.id * 0.3) * 0.5, 0, () => { c.globalAlpha = 0.6 * (1 - frac(v.t * 1.1 + e.id * 0.3)); c.strokeStyle = '#fff'; c.lineWidth = 7; c.beginPath(); c.arc(0, 0, 46, 0, 7); c.stroke(); }); c.restore();
    put(c, v, e.x, e.y, e.r / 38, 0, () => sprite(c, 'l02soil', 130, 100, 0, (p) => { p.blob(0, 8, 50, 28, { f: '#a8683a', dots: '#8a5028', dr: 1.8, lw: 4 }); p.blob(0, 6, 27, 13, { f: '#6d3c1d', lw: 3 }); }));
    put(c, v, e.x, e.y + 8, (e.r / 38) * q, sin(v.t * 5 + e.id) * 0.1, () => sprite(c, 'l02seed' + (e.id % 3), 100, 120, bo, (p) => { p.limb([[0, -14], [2, -34]], 6, LEAF, 2.6); leaf(p, 2, -34, 30, 11, -0.6); leaf(p, 2, -34, 30, 11, PI + 0.6); p.shape([[-20, 6], [-14, -18], [4, -22], [20, -8], [18, 14], [0, 22]], { f: [PINK, '#ffd24a', '#b79bff'][e.id % 3], lw: 3.8 }); eyesOn(p, 0, -2, 6.5, 4.4); smile(p, 0, 7, 5, 2.4); })); return;
  }
  if (e.a === BURROW) {
    const near = clamp(1 - hypot(me.x - e.x, dy) / 700); put(c, v, e.x, e.y, 1, 0, () => { sprite(c, 'l02hole', 170, 130, 0, (p) => { p.blob(0, 6, 72, 48, { f: '#a8683a', dots: '#8a5028', dr: 1.8, lw: 4.4 }); p.blob(0, 2, 46, 28, { f: '#2c1530', lw: 4 }); }); if (frac(v.t * 0.45) > 0.12) { const p = new Pen(c, 5, v.boil); eyesOn(p, 0, 0, 10, 7); p.blob(0, 13, 6, 4.6, { f: '#ff8fb8', lw: 2.2 }); } });
    put(c, v, e.x + 34, e.y + 34 + near * 16, 0.86, 0.5 + sin(v.t * 24) * (0.02 + near * 0.05), () => { c.globalAlpha = 1; rhubarb(c, v.boil); }); return;
  }
  if (e.a === SIGN) { board(c, v, e, t); return; }
  if (e.a === SQUASH) { const f = t <= 0 ? 0.2 : ease((420 - dy) / 620), z = 0.4 + 0.95 * f + max(0, sin(f * PI)) * 0.12 * sin(v.t * 26); put(c, v, e.x + (e.x > race.level.cx(e.y) ? -4 : 4), e.y, z * (1 + 0.16 * (e.b % 3)), 0.1 * sin(v.t * 2 + e.id), () => pumpkin(c, e.b, bo)); return; }
  if (e.a === CLOG) { put(c, v, e.x, e.y, 1.25, e.b ? 0.5 : -0.3, () => clogs(c, 0)); return; }
  if (e.a === CAN) { put(c, v, e.x, e.y, 1.35, e.b ? 0.1 : -0.42 + sin(v.t * 2) * 0.02, () => { c.scale(e.x > race.level.cx(e.y) ? 1 : -1, 1); can(c, v.boil); }); return; }
  if (e.a === STORK) { const hop = abs(sin(v.t * 5)) * 7; put(c, v, e.x, e.y + 60 + hop, 1, sin(v.t * 3) * 0.05, () => stork(c, 0, v.boil)); if (dy > -200) says(c, v, e.x - 40, e.y + 220 + hop, tr('C’est ici, le 12 ?', 'Is this number 12?'), 1.05); }
}

/** Water all over the grass, under the arrows of the current. */
function water(c: C2, v: View, race: Race) {
  const y0 = lowest(v) - 60, y1 = highest(v) + 60; for (const b of race.level.bands) {
    if (b.k !== 'flow' || b.y1 < y0 || b.y0 > y1) continue; const a = max(y0, b.y0 - 40), z = min(y1, b.y1 + 50), st = 46, wob = (y: number, s: number) => sin(y / 57 + s * 2 + v.t * 3) * 7 + sin(y / 23 + s) * 4, r = (y: number) => (b.r + 13) * Math.sqrt(clamp(min((y - b.y0 + 50) / 110, (b.y1 + 60 - y) / 130)));
    c.beginPath(); for (let y = a; y < z + st; y += st) c.lineTo(X(v, bandX(b, clamp(y, b.y0, b.y1)) - r(y) - wob(y, 1)), Y(v, y)); for (let y = a + Math.ceil((z - a) / st) * st; y > a - st; y -= st) c.lineTo(X(v, bandX(b, clamp(y, b.y0, b.y1)) + r(y) + wob(y, -1)), Y(v, y)); c.closePath(); c.globalAlpha = 0.85; c.fillStyle = '#4fbfff'; c.fill(); c.globalAlpha = 1; c.strokeStyle = '#fff'; c.lineWidth = 5 * v.S; c.stroke();
    c.lineWidth = 4 * v.S; c.lineCap = 'round'; c.globalAlpha = 0.75; for (let i = floor(a / 90); i < z / 90; i++) { const y = i * 90 + ((v.t * 330) % 90); if (y < b.y0 + 20 || y > b.y1 - 60) continue; const x = X(v, bandX(b, y) + (n2(i - floor((v.t * 330) / 90), 7) - 0.5) * b.r * 1.5); c.beginPath(); c.moveTo(x, Y(v, y)); c.lineTo(x, Y(v, y + 34)); c.stroke(); } c.globalAlpha = 1;
  }
}

/** Stems: the ones that carry somebody, and the ones that have done their job and burst into bloom. */
function stems(c: C2, v: View, race: Race) {
  const t = race.t; for (const s of plot(race).stems) {
    const age = s.r ? 0 : t - s.t, up = s.r ? s.z * LIFT : max(0, 40 * (1 - age * 3)), x0 = X(v, s.x0), y0 = Y(v, s.y0), x1 = X(v, s.x), y1 = Y(v, s.y + up), S = v.S, dy = y0 - y1; if (y1 > v.H + 80 || dy < 6) continue; const mx = (x0 + x1) / 2 + sin(s.id) * 34 * S, k = 1 - ease((age - 4) / 1);
    c.save(); c.globalAlpha = k; c.lineCap = 'round'; for (const [w, col] of [[25, INK], [16, LEAF2], [5, '#a6e070']] as const) { c.strokeStyle = col; c.lineWidth = w * S; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(mx, (y0 + y1) / 2, x1, y1); c.stroke(); }
    const n = floor(dy / S / 105); for (let i = 1; i <= n; i++) { const f = i / (n + 1), q = 1 - f, x = q * q * x0 + 2 * f * q * mx + f * f * x1, y = q * q * y0 + 2 * f * q * ((y0 + y1) / 2) + f * f * y1, side = i % 2 ? 1 : -1; c.save(); c.translate(x, y); c.scale(S * side, S); c.rotate(-0.3 + sin(v.t * 5 + i) * 0.08); sprite(c, 'l02leaf', 100, 50, 0, (p) => leaf(p, -44, 0, 86, 17, 0, LEAF, 3.4)); c.restore(); }
    if (s.r) { c.translate(x1, y1 + 10 * S); c.scale(S, S); sprite(c, 'l02pad', 150, 120, v.boil, (p) => { for (const a of [0.2, PI - 0.2, 1.1, PI - 1.1]) leaf(p, 0, 0, 62, 20, a, LEAF, 3.6); p.blob(0, 0, 26, 20, { f: '#a6e070', lw: 3.6 }); }); }
    else { const z = min(1, age * 5) * (1 + max(0, 0.4 - age) * 1.2); c.translate(x1, y1); c.scale(S * z, S * z); c.rotate(sin(v.t * 3 + s.id) * 0.12); const q = abs(s.id) % 5; sprite(c, 'l02bloom' + q, 130, 130, v.boil, (p) => { flower(p, 0, 0, 52, TINT[q], 4); eyesOn(p, 0, -3, 7, 4.6); smile(p, 0, 7, 6, 2.4); }); }
    c.restore();
  }
}

/** The mole at work: a ripple of earth, faster than anybody. */
function tunnel(c: C2, v: View, race: Race) {
  for (const [r, d] of plot(race).digs) for (let i = 7; i >= 0; i--) { const y = r.y - i * 62; if (y < d.y0) continue; const x = race.level.cx(y) + d.x * race.level.hw(y) * (1 - 0.35 * ease((y - d.y0) / 700)) + sin((y - d.y0) / 130) * 14, z = (i ? 0.95 - i * 0.07 : 1.25) * (1 + sin(v.t * 40 + i) * 0.05); put(c, v, x, y, z, 0, () => { sprite(c, 'l02mound' + (i ? 1 : 0), 140, 120, v.boil + i, (p) => { p.shape([[-52, 28], [-38, -10], [-8, -34], [30, -24], [54, 26], [0, 38]], { f: '#b9763f', dots: '#96582a', dr: 1.9, lw: 4.4 }); if (i) p.line([[-14, -8], [-2, -16], [14, -8]], 3, '#8a5028'); else for (const s of [-1, 1]) p.poly([[s * 20, -26], [s * 34, -46], [s * 38, -18]], { f: '#a8683a', lw: 3 }); }); if (!i) { const p = new Pen(c, 3, v.boil); eyesOn(p, 0, -6, 11, 7.5); p.blob(0, 9, 7, 5.4, { f: '#ff8fb8', lw: 2.4 }); } }); }
}

/** Banks of rock are pumpkins here, and soup once a giant has gone by. */
function pumpkins(c: C2, v: View, race: Race, t: number) {
  const big = race.me.mega > 0; for (const s of splats) if (s.y > lowest(v) - 100 && t - s.t < 6) put(c, v, s.x, s.y, (s.r / 46) * min(1, (t - s.t) * 9), s.k, () => sprite(c, 'l02splat', 170, 170, 0, (p) => { p.star(0, 0, 74, { ...flat('#ffb04a'), n: 9, in: 0.62 }); p.star(0, 0, 50, { ...flat('#ff8a1e'), n: 7, in: 0.66 }); for (let i = 0; i < 7; i++) p.blob(cos(i * 2.1) * 30, sin(i * 2.6) * 28, 6, 4, { f: '#fff0c0', lw: 1.6, rot: i }); }));
  race.level.near(lowest(v) - 220, highest(v) + 220, (e) => { if (e.k !== 'pillar') return; const near = clamp(1 - hypot(race.me.x - e.x, race.me.y - e.y) / 420), fear = big ? near : 0; put(c, v, e.x, e.y, (e.r / 46) * (1 + sin(v.t * 30 + e.id) * 0.05 * fear), sin(v.t * 2 + e.id) * 0.04, () => { if (e.r < 120) return pumpkin(c, e.id, v.boil + e.id); pumpkin(c, 1, v.boil, 3); sprite(c, 'l02prize' + tr('f', 'e'), 60, 80, v.boil, (p, x) => { p.poly([[-9, 8], [-14, 34], [0, 27], [13, 34], [9, 8]], { f: '#4aa8ff', lw: 2 }); p.star(0, 0, 21, { f: '#ffd23e', n: 11, in: 0.78, lw: 2.4 }); x.fillStyle = INK; x.font = `15px ${DISPLAY}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(tr('1er', '1st'), 0, 1); }, 4); }); });
}

// ------------------------------------------------------------------ the train of little ones
const spots = Array.from({ length: BROOD + 1 }, () => [0, 0, 1] as [number, number, number]);
function train(c: C2, v: View, race: Race, path: readonly (readonly [number, number])[]): boolean {
  const m = race.me, g = plot(race), n = m.babies, S = v.S * v.fat; if (g.digs.has(m)) return true; let count = 0; const down = view3 ? falling(m.y - g.bean.y0) : !!m.hop || m.mega > 0;
  const x0 = X(v, m.x), y0 = Y(v, m.y + m.z * LIFT); spots[0][0] = x0; spots[0][1] = y0 + 20 * S;
  if (m.dig > 0) { const [sx, sy] = standing(race.level, m), tug = race.duel.on && race.duel.move === 'charge', gap = tug ? 25 : 27; spots[0][0] = X(v, sx); spots[0][1] = Y(v, sy) + 24 * S; for (let i = 0; i < n; i++) { const q = spots[++count], lean = tug ? sin(v.t * 22 + i * 0.4) * 5 : sin(v.t * 3 + i * 0.7) * (10 + i * 3); q[0] = spots[0][0] + lean * S; q[1] = spots[0][1] + (30 + i * gap) * S; q[2] = 1; } }
  else if (view3) { const s = m.y - g.bean.y0; let k = path.length - 1; for (let i = 0; i < n; i++) { const d = 44 + i * 29, y = m.y - 30 - d + 20; while (k > 0 && path[k][1] > y) k--; const off = path[k][0] - race.level.cx(path[k][1]) + sin(v.t * 13 - i * 1.1) * 6; if (!spot3(s - d, off, 16)) break; const q = spots[++count]; q[0] = px; q[1] = py; q[2] = clamp((pz * 400) / v.W / (v.S * 400 / v.W), 0.4, 2.4); } }
  else { let k = path.length - 1, gone = 0, want = 48; for (let i = 0; i < n; i++) { while (k > 0 && gone < want) { gone += hypot(path[k][0] - path[k - 1][0], path[k][1] - path[k - 1][1]); k--; } if (gone < want && i) break; const q = spots[++count]; q[0] = X(v, path[k][0] + sin(v.t * 13 - i * 1.1) * 7); q[1] = Y(v, path[k][1] + 20); q[2] = 1; want += 31; } }
  // The string they all hold on to.
  c.save(); c.lineCap = c.lineJoin = 'round'; for (const [w, col] of [[7, INK], [3.4, STRING]] as const) { c.strokeStyle = col; c.lineWidth = w * v.S; c.beginPath(); c.moveTo(spots[0][0], spots[0][1]); for (let i = 1; i <= count; i++) c.lineTo(spots[i][0], spots[i][1] - 4 * S); c.stroke(); } c.restore();
  const full = n >= BROOD; for (let i = count; i > 0; i--) { const [x, y, q] = spots[i], z = S * 0.94 * q; if (y > v.H + 60) continue; c.save(); c.translate(x, y - (down ? abs(sin(v.t * 14 + i)) * 7 * S : 0)); c.scale(z, z); c.rotate(sin(v.t * 13 - i * 1.1 + 1) * 0.22); bub(c, i - 1, down || full && i === 1, floor(v.t * 7) + i); c.restore(); }
  if (full && count && m.dig <= 0) for (let i = 0; i < 3; i++) { const q = frac(v.t * 1.3 + i / 3), [x, y] = spots[1]; c.globalAlpha = 0.85 * (1 - q); c.fillStyle = '#fff'; c.strokeStyle = INK; c.lineWidth = 2.4 * S; c.beginPath(); c.arc(x + (18 + q * 34) * S, y - (14 - q * 26) * S, (6 + q * 13) * S, 0, 7); c.stroke(); c.fill(); c.globalAlpha = 1; }
  if (down && count > 1) { const k = floor(v.t / 1.1), q = frac(v.t / 1.1), i = 1 + floor(n2(k, 5) * min(count, 5)), [x, y] = spots[i]; if (q < 0.7) { const z = S * min(1, q * 9), s = k % 2 ? 1 : -1; c.save(); c.translate(x + s * 74 * S, y - 20 * S - q * 24 * S); c.scale(z, z); c.rotate(s * 0.12); c.font = `22px ${DISPLAY}`; c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = 7; c.strokeStyle = INK; const w = [tr('Youpi !', 'Whee!'), tr('Encore !', 'Again!'), tr('Ouiii !', 'Yesss!')][k % 3]; c.strokeText(w, 0, 0); c.fillStyle = [PINK, '#ffe45c', '#8fe3ff'][k % 3]; c.fillText(w, 0, 0); c.restore(); } }
  return true;
}

// ------------------------------------------------------------------ rails: a vine that uncurls ahead of whoever follows it
function vine(c: C2, v: View, race: Race, q: Band): boolean {
  const me = race.me, riding = me.rail === q, tip = min(q.y1, max(q.y0 + 60, me.y + 470)), y0 = max(q.y0, lowest(v) - 40), y1 = min(tip, highest(v) + 40), S = v.S; c.save(); c.lineCap = c.lineJoin = 'round';
  // The string shows the way first. That is what a string is for.
  if (q.y1 > lowest(v) && q.y0 < highest(v)) { c.beginPath(); for (let y = max(y0, tip - 20); y <= min(q.y1, highest(v) + 40); y += 30) c.lineTo(X(v, bandX(q, y)), Y(v, y)); c.strokeStyle = INK; c.lineWidth = 9 * S; c.stroke(); c.strokeStyle = STRING; c.lineWidth = 4.6 * S; c.stroke(); }
  if (y1 > y0) {
    const st = 16, n0 = floor((y0 - q.y0) / st), n1 = Math.ceil((y1 - q.y0) / st), wob = (k: number) => sin(k * 0.5) * 12, f = (y: number) => clamp(min((y - q.y0) / 60, (tip - y) / 90)), run = (side: number, w: number, col: string, to = n1) => { c.strokeStyle = col; c.lineWidth = w * S; c.beginPath(); for (let k = n0; k <= to; k++) { const y = min(y1, q.y0 + k * st); c.lineTo(X(v, bandX(q, y) + side * wob(k) * f(y)), Y(v, y)); } c.stroke(); };
    if (riding) { c.globalAlpha = 0.4; run(0, 36, '#ffe45c', min(n1, Math.ceil((me.y - q.y0) / st))); c.globalAlpha = 1; }
    for (let k = Math.ceil(n0 / 4) * 4; k < n1; k += 4) { const y = q.y0 + k * st, side = k % 8 ? 1 : -1, past = y < me.y && (riding || q.used || q.got > 0.7); put(c, v, bandX(q, y) + side * 10, y, f(y) * 0.72, side * (0.5 + sin(v.t * 4 + k) * 0.08), () => { c.scale(side, 1); if (past && k % 16 === 0) sprite(c, 'l02bud' + (k / 16) % 3, 70, 70, v.boil, (p) => flower(p, 14, 0, 22, TINT[(k / 16) % 3], 3)); else sprite(c, 'l02leaf', 100, 50, 0, (p) => leaf(p, -44, 0, 86, 17, 0, LEAF, 3.4)); }); }
    run(-1, 14, INK); run(1, 14, INK); run(-1, 8, LEAF2); run(1, 8, '#8edb58'); if (riding) run(1, 8, '#fff39a', min(n1, floor((me.y - q.y0) / st)));
    if (tip < q.y1 && tip < highest(v) + 60) put(c, v, bandX(q, tip), tip, 1, sin(v.t * 9) * 0.2, () => sprite(c, 'l02curl', 90, 90, v.boil, (p) => { const a: P[] = []; for (let i = 0; i <= 12; i++) { const z = i / 12, r = 24 * (1 - z * 0.75); a.push([10 - 14 * cos(z * 8) * (r / 24) * 1.5 - 4, -14 + sin(z * 8) * r]); } p.limb([[0, 34], ...a], 8, '#8edb58', 3); }));
  }
  c.restore(); if (q.y0 > lowest(v)) put(c, v, bandX(q, q.y0), q.y0, 1, 0, () => sprite(c, 'l02knot', 80, 70, v.boil, (p) => { p.blob(0, 6, 28, 17, { f: '#a8683a', lw: 3.6 }); for (const s of [-1, 1]) p.blob(s * 13, -9, 12, 8, { f: STRING, lw: 3, rot: s * 0.5 }); p.blob(0, -7, 6, 6, { f: '#ff9ec4', lw: 2.6 }); }));
  return true;
}

// ================================================================== the bean, in perspective
let view3 = false; /** The last point asked for: on the screen, and how many pixels a unit is worth there. */ let px = 0, py = 0, pz = 0;
const eye = { p: [0, 0, 0] as V3, f: [0, 1, 0] as V3, r: [1, 0, 0] as V3, u: [0, 0, 1] as V3, F: 318, cx: 0, cy: 0, W: 390, H: 844 };
const end = KNOTS[KNOTS.length - 1], RUN = hypot(end.t[0], end.t[1]);
const mixed: Knot = { p: [0, 0, 0], th: 0, t: [0, 1, 0], u: [0, 0, 1], r: [1, 0, 0] };
/** Any point of the ride: before the start it lies on the ground, and after the end it is a flight. */
function along(s: number, k: Knot = mixed): Knot {
  if (s <= 0) { k.p[0] = 0; k.p[1] = s; k.p[2] = 0; k.t[0] = 0; k.t[1] = 1; k.t[2] = 0; k.u[0] = k.u[1] = 0; k.u[2] = 1; k.r[0] = 1; k.r[1] = k.r[2] = 0; return k; }
  if (s >= RIDE_LEN) { const d = s - RIDE_LEN; for (let i = 0; i < 3; i++) { k.t[i] = end.t[i]; k.u[i] = end.u[i]; k.r[i] = end.r[i]; k.p[i] = end.p[i] + end.t[i] * d; } k.p[2] = end.p[2] + 0.45 * d - ((end.p[2] + 0.45 * FLIGHT) / (FLIGHT * FLIGHT)) * d * d; return k; }
  const q = s / RS, i = min(KNOTS.length - 2, floor(q)), f = q - i, a = KNOTS[i], b = KNOTS[i + 1]; for (let j = 0; j < 3; j++) { k.p[j] = a.p[j] + (b.p[j] - a.p[j]) * f; k.t[j] = a.t[j] + (b.t[j] - a.t[j]) * f; k.u[j] = a.u[j] + (b.u[j] - a.u[j]) * f; k.r[j] = a.r[j] + (b.r[j] - a.r[j]) * f; } k.th = a.th + (b.th - a.th) * f; return k;
}
const knot = (): Knot => ({ p: [0, 0, 0], th: 0, t: [0, 0, 0], u: [0, 0, 0], r: [0, 0, 0] }), A = knot(), B = knot(), M = knot(), T = knot();
/** Going down for real? That is when the little ones scream. */
const falling = (s: number) => s > TIP + 120 && s < RIDE_LEN;
const norm = (q: V3) => { const l = hypot(q[0], q[1], q[2]) || 1; q[0] /= l; q[1] /= l; q[2] /= l; };
/** Puts the camera behind the player: `s` along the stalk, `off` to the side. Nothing here remembers anything: same place, same picture. */
function look(s: number, off: number, W: number, H: number) {
  along(s - 310, A); along(s + 270, B); along(s, M); const side = off * 0.4, up = s < CREST + 300 ? clamp(M.th / 0.68) : 0, high = 250 + 120 * up, aim = 34 - 150 * up; /* going up, one looks down */ for (let i = 0; i < 3; i++) { eye.p[i] = A.p[i] + (A.u[i] * 0.6 + M.u[i] * 0.4) * high + A.r[i] * side; eye.f[i] = B.p[i] + B.u[i] * aim + B.r[i] * side - eye.p[i]; } if (eye.p[2] < 90) eye.p[2] = 90;
  norm(eye.f); const f = eye.f, w0 = A.u[0] + M.u[0], w1 = A.u[1] + M.u[1], w2 = A.u[2] + M.u[2]; eye.r[0] = f[1] * w2 - f[2] * w1; eye.r[1] = f[2] * w0 - f[0] * w2; eye.r[2] = f[0] * w1 - f[1] * w0; norm(eye.r); const r = eye.r; eye.u[0] = r[1] * f[2] - r[2] * f[1]; eye.u[1] = r[2] * f[0] - r[0] * f[2]; eye.u[2] = r[0] * f[1] - r[1] * f[0]; eye.F = W * 0.82; eye.cx = W / 2; eye.cy = H * 0.5; eye.W = W; eye.H = H;
}
function shoot(x: number, y: number, z: number): boolean { const { p, f, r, u } = eye, a = x - p[0], b = y - p[1], d = z - p[2], w = a * f[0] + b * f[1] + d * f[2]; if (w < 26) return false; pz = eye.F / w; px = eye.cx + (a * r[0] + b * r[1] + d * r[2]) * pz; py = eye.cy - (a * u[0] + b * u[1] + d * u[2]) * pz; return true; }
const spot3 = (s: number, off: number, up: number) => { along(s, T); return shoot(T.p[0] + T.r[0] * off + T.u[0] * up, T.p[1] + T.r[1] * off + T.u[1] * up, T.p[2] + T.r[2] * off + T.u[2] * up); };
const far = (x: number, y: number, z: number) => hypot(x - eye.p[0], y - eye.p[1], z - eye.p[2]);

/** The half of the screen where the view goes down by more than `k`. */
const slab = new Float64Array(24);
function below(c: C2, k: number, fill: string) {
  const { F, W, H, cx, cy, f, r, u } = eye, g = (x: number, y: number) => f[2] * F + (x - cx) * r[2] - (y - cy) * u[2] + k * F; let n = 0; const xs = [-20, W + 20, W + 20, -20], ys = [-20, -20, H + 20, H + 20];
  for (let i = 0; i < 4; i++) { const x0 = xs[i], y0 = ys[i], x1 = xs[(i + 1) % 4], y1 = ys[(i + 1) % 4], a = g(x0, y0), b = g(x1, y1); if (a < 0) { slab[n++] = x0; slab[n++] = y0; } if (a < 0 !== b < 0) { const q = a / (a - b); slab[n++] = x0 + (x1 - x0) * q; slab[n++] = y0 + (y1 - y0) * q; } }
  if (n < 6) return; c.fillStyle = fill; c.beginPath(); for (let i = 0; i < n; i += 2) c.lineTo(slab[i], slab[i + 1]); c.fill();
}
/** A flat piece of the garden, cut where it passes behind the camera. */
const quad = new Float64Array(12);
function plate(c: C2, x0: number, y0: number, x1: number, y1: number, fill: string): boolean {
  const q = quad; q[0] = x0; q[1] = y0; q[2] = x1; q[3] = y0; q[4] = x1; q[5] = y1; q[6] = x0; q[7] = y1; const { p, f } = eye, w = (x: number, y: number) => (x - p[0]) * f[0] + (y - p[1]) * f[1] - p[2] * f[2] - 40; c.beginPath(); let any = false;
  for (let i = 0; i < 4; i++) { const ax = q[i * 2], ay = q[i * 2 + 1], j = (i + 1) % 4, bx = q[j * 2], by = q[j * 2 + 1], a = w(ax, ay), b = w(bx, by); if (a > 0 && shoot(ax, ay, 0)) { c.lineTo(px, py); any = true; } if (a > 0 !== b > 0) { const k = a / (a - b); if (shoot(ax + (bx - ax) * k, ay + (by - ay) * k, 0)) { c.lineTo(px, py); any = true; } } }
  if (any) { c.closePath(); c.fillStyle = fill; c.fill(); } return any;
}
const BEDS = ['#8fd067', '#c98a55', '#a9dd74', '#d79a62', '#7cc459', '#e0ab72'], ROWS = ['#5fae3e', '#ff9a2e', '#e95fa0', '#5aa33a', '#ffce3a', '#8c5fd0'];
const CELL = 620, dash = [0.1, 4], solid: number[] = [];
/** The garden from above: beds, rows of vegetables the size of a pinhead, a path, a pond. */
function ground(c: C2) {
  below(c, 0, '#a8dc86'); below(c, 0.1, '#a2d97c'); below(c, 0.3, '#9bd472'); const i0 = Math.round(eye.p[0] / CELL), j0 = Math.round(eye.p[1] / CELL), R = 6; c.lineCap = 'round';
  for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) {
    const a = i0 + i, b = j0 + j, h = a * 37 + b * 101, x = a * CELL, y = b * CELL, q = n2(h, 3); if (hypot(i, j) > R + 0.3 || q < 0.16) continue; const w = CELL * 0.42, k = floor(n2(h, 4) * 6); if (!shoot(x, y, 0) && far(x, y, 0) > 900) continue; if (px < -500 || px > eye.W + 500 || py < -500 || py > eye.H + 700) if (far(x, y, 0) > 1300) continue;
    if (!plate(c, x - w, y - w, x + w, y + w, BEDS[k])) continue; const d = far(x, y, 0), across = n2(h, 6) < 0.5, rows = d > 2600 ? 3 : 4; c.strokeStyle = ROWS[k]; const paint = (s: number) => { c.lineWidth = max(1.6, 58 * s); dash[1] = max(3.4, 92 * s); c.setLineDash(dash); c.stroke(); }, one = d > 1500; let sum = 0, got = 0; if (one) c.beginPath(); // from afar, a whole bed takes a single stroke
    for (let n = 0; n < rows; n++) { const o = ((n + 0.5) / rows - 0.5) * w * 1.8, e = w * 0.86; if (!one) c.beginPath(); if (!shoot(across ? x - e : x + o, across ? y + o : y - e, 0)) continue; const x0 = px, y0 = py, s0 = pz; if (!shoot(across ? x + e : x + o, across ? y + o : y + e, 0)) continue; c.moveTo(x0, y0); c.lineTo(px, py); if (one) { sum += (s0 + pz) / 2; got++; } else paint((s0 + pz) / 2); } if (got) paint(sum / got); c.setLineDash(solid);
  }
  // The way everybody came, and the pumpkin patch where all this comes down.
  plate(c, -190, -3600, 190, 40, '#f0dba4');
}
/** Things standing about, seen from afar. Heights and places in units of the track. */
interface Prop { k: string; x: number; y: number; z: number; s: number }
const PROPS: Prop[] = [], HILLS: Prop[] = [], land = [end.p[0] + (end.t[0] / RUN) * FLIGHT * RUN, end.p[1] + (end.t[1] / RUN) * FLIGHT * RUN];
for (let i = 0; i < 14; i++) { const a = (i / 14) * PI * 2 + 0.2; HILLS.push({ k: 'hill' + (i % 3), x: cos(a) * 9000 + KNOTS[KNOTS.length >> 1].p[0], y: sin(a) * 9000 + KNOTS[KNOTS.length >> 1].p[1], z: 260, s: 9 }); }
for (let i = 0; i < 26; i++) { const a = n2(i, 21) * PI * 2, d = 700 + n2(i, 22) * 2600, q = KNOTS[floor(n2(i, 23) * (KNOTS.length - 1))]; PROPS.push({ k: 'tree' + (i % 3), x: q.p[0] + cos(a) * d, y: q.p[1] + sin(a) * d, z: 0, s: 1.5 + n2(i, 24) }); }
for (let i = 0; i < 30; i++) { const a = n2(i, 31) * PI * 2, d = 520 + n2(i, 32) * 2400, q = KNOTS[floor((0.12 + 0.8 * (i / 30)) * (KNOTS.length - 1))]; PROPS.push({ k: 'cloud' + (i % 3), x: q.p[0] + cos(a) * d, y: q.p[1] + sin(a) * d, z: max(900, q.p[2] + (n2(i, 33) - 0.6) * 900), s: 1.6 + n2(i, 34) * 1.6 }); }
{ const q = KNOTS[floor((TOP + 330) / RS)]; PROPS.push({ k: 'nest', x: q.p[0] + q.r[0] * 250, y: q.p[1] + q.r[1] * 250, z: q.p[2] - 60, s: 1.25 }); }
PROPS.push({ k: 'house', x: -1500, y: 1300, z: 0, s: 2.6 }, { k: 'can', x: -340, y: -700, z: 0, s: 1.6 }, { k: 'can', x: 1700, y: 700, z: 0, s: 1.6 }); for (let i = 0; i < 9; i++) PROPS.push({ k: 'pump', x: land[0] + (n2(i, 41) - 0.5) * 900, y: land[1] + (n2(i, 42) - 0.3) * 900, z: 0, s: 1.1 });
const EGG3: Prop = { k: 'egg', x: land[0] + end.t[0] * 4200, y: land[1] + end.t[1] * 4200, z: 0, s: 5.4 };
/** `base`: the drawing stands on its lower edge. */
const DRAW: Record<string, { w: number; h: number; base: number; f(p: Pen): void }> = {
  hill0: { w: 260, h: 120, base: 0, f: (p) => { p.shape([[-120, 50], [-80, -6], [-20, -38], [50, -22], [120, 50]], flat('#8ccb74')); } }, hill1: { w: 260, h: 120, base: 0, f: (p) => { p.shape([[-120, 50], [-50, -30], [10, -10], [70, -44], [120, 50]], flat('#9bd486')); } }, hill2: { w: 260, h: 120, base: 0, f: (p) => { p.shape([[-120, 50], [-60, -16], [0, -46], [66, -18], [120, 50]], flat('#83c26e')); } },
  tree0: { w: 130, h: 170, base: 1, f: (p) => { p.limb([[0, 78], [2, 20]], 15, WOOD2, 3.4); for (const [x, y, r] of [[-26, 2, 30], [26, 0, 31], [0, -30, 36]]) p.blob(x, y, r, r, { f: LEAF, lw: 4 }); for (const [x, y] of [[-24, -4], [18, -20], [28, 10], [-4, -44]]) p.dot(x, y, 6, '#ffd24a'); } },
  tree1: { w: 130, h: 170, base: 1, f: (p) => { p.limb([[0, 78], [0, 0]], 9, DARK, 3.4); flower(p, 0, -30, 52, '#ffd24a', 4); leaf(p, 0, 50, 46, 14, -0.5); leaf(p, 0, 58, 46, 14, PI + 0.5); } }, tree2: { w: 130, h: 170, base: 1, f: (p) => { for (const a of [-1.2, -1.57, -1.95]) leaf(p, 0, 6, 74, 15, a, LEAF, 3.6); p.shape([[-34, 14], [0, 2], [34, 14], [18, 60], [0, 78], [-18, 60]], { f: PUMP, lw: 4 }); } },
  cloud0: { w: 260, h: 130, base: 0, f: (p) => cloud(p, [[-66, 12, 38], [-16, -12, 48], [44, 2, 44], [84, 18, 28]]) }, cloud1: { w: 260, h: 130, base: 0, f: (p) => cloud(p, [[-80, 14, 30], [-34, -2, 44], [26, -14, 46], [72, 12, 36]]) }, cloud2: { w: 260, h: 130, base: 0, f: (p) => cloud(p, [[-48, 6, 42], [10, -8, 50], [62, 12, 36]]) },
  house: { w: 260, h: 230, base: 1, f: (p) => { p.poly([[-84, -10], [84, -10], [80, 106], [-80, 106]], { f: '#fff3d0', lw: 5 }); p.poly([[-108, -4], [0, -96], [108, -4]], { f: '#ff8fb8', lw: 5 }); p.poly([[-20, 106], [-20, 44], [18, 44], [18, 106]], { f: '#4aa8ff', lw: 4 }); for (const s of [-1, 1]) p.poly([[s * 54 - 18, 22], [s * 54 + 18, 22], [s * 54 + 18, 56], [s * 54 - 18, 56]], { f: '#8fe3ff', lw: 4 }); p.poly([[44, -62], [44, -98], [66, -98], [66, -44]], { f: '#c98a55', lw: 4 }); } },
  can: { w: 300, h: 260, base: 1, f: () => {} }, pump: { w: 130, h: 130, base: 1, f: () => {} }, nest: { w: 300, h: 330, base: 0, f: () => {} },
  egg: { w: 300, h: 300, base: 1, f: (p) => { for (let i = 0; i < 16; i++) p.blob(cos(i * 0.3927) * 92, 28 + sin(i * 0.3927) * 92, 23, 23, { f: PINK, lw: 4 }); p.blob(0, 28, 88, 88, { f: '#ffe08a', lw: 5, n: 14, w: 0.01 }); for (const s of [-1, 1]) p.line([[s * 30 - 14, 30], [s * 30, 38], [s * 30 + 14, 30]], 5); p.blob(0, 60, 8, 7, { f: '#9c3a4a', lw: 3.4 }); hat(p, 0, -34, 0.5); } },
};
function cloud(p: Pen, l: number[][]) { for (const [x, y, r] of l) p.blob(x, y, r, r * 0.9, { f: '#fff', lw: 4, n: 9 }); for (const [x, y, r] of l) p.blob(x, y + 3, r - 3, r * 0.9 - 4, flat('#fff')); }
/** Tante Odile's straw hat has not been seen since. */
function hat(p: Pen, x: number, y: number, k: number) { const q = (a: number, b: number): P => [x + a * k, y + b * k]; p.shape([q(-190, 34), q(-120, 4), q(0, -10), q(120, 4), q(190, 34), q(110, 62), q(0, 72), q(-110, 62)], { f: '#ffdc86', dots: '#eebf5a', dr: 1.8, lw: 6 * max(0.6, k) }); p.shape([q(-98, 20), q(-88, -66), q(-40, -100), q(40, -100), q(88, -66), q(98, 20), q(0, 36)], { f: '#ffe7a6', dots: '#eebf5a', dr: 1.8, lw: 6 * max(0.6, k) }); p.shape([q(-97, 18), q(-95, -10), q(0, 6), q(95, -10), q(97, 18), q(0, 36)], { f: '#ff8fb8', lw: 5 * max(0.6, k) }); }
function prop(c: C2, q: Prop, boil: number, t: number, roll: number) {
  const d = DRAW[q.k]; if (!shoot(q.x, q.y, q.z)) return; const z = pz * q.s, R = max(d.w, d.h) * z; if (R < 5 || px < -R || px > eye.W + R || py < -R || py > eye.H + R || z > 5) return; const mist = q.k.startsWith('cloud') ? clamp((2.1 - z) / 0.8) : 1; if (mist <= 0) return; /* a cloud thins out as one goes through it */ c.save(); c.globalAlpha = mist; c.translate(px, py); c.rotate(roll); c.scale(z, z); if (d.base) c.translate(0, -d.h * 0.46);
  if (q.k === 'pump') pumpkin(c, 1, boil); else if (q.k === 'can') can(c, boil); else if (q.k === 'nest') { c.save(); c.translate(-6, -52 + sin(t * 3) * 5); stork(c, 1, boil); c.restore(); sprite(c, 'l02nest', 230, 110, 0, (p) => { p.shape([[-92, -20], [-70, 34], [0, 48], [70, 34], [92, -20], [0, -4]], { f: WOOD2, lw: 5 }); for (let i = 0; i < 11; i++) p.line([[-84 + i * 15, -14 + (i % 3) * 8], [-66 + i * 14, 22 - (i % 2) * 12]], 4, i % 2 ? WOOD : '#8a5028'); }); } else sprite(c, 'l02p' + q.k, d.w, d.h, q.k.startsWith('hill') || q.k.startsWith('tree') ? 0 : boil, d.f); c.restore();
}

// ---- the stalk itself
const HALF = 142, SEG = 3, SEGS = floor((KNOTS.length - 1) / SEG);
/** The central trunk, that the whole climb goes round. */
const TRUNK = (() => { const k = KNOTS[floor(SPIRAL / RS)], r = (3600 * cos(0.68)) / 8.2, l = hypot(k.r[0], k.r[1]) || 1; return { x: k.p[0] - (k.r[0] / l) * r, y: k.p[1] - (k.r[1] / l) * r, top: KNOTS[floor(CREST / RS)].p[2] + 260 }; })(), SLICE = 230, SLICES = Math.ceil(TRUNK.top / SLICE);
/** Everything there is to paint, from the back to the front. The list is made once and used again for each picture. */
interface Job { z: number; k: number; i: number }
const jobs: Job[] = Array.from({ length: SEGS + SLICES + PROPS.length + 64 }, () => ({ z: -1, k: 0, i: 0 })); let used = 0; const things: Ent[] = [], crew: Racer[] = [];
const job = (z: number, k: number, i: number) => { if (used < jobs.length) { const j = jobs[used++]; j.z = z; j.k = k; j.i = i; } };
/** Ink never gets thinner than a hair, nor thicker than a finger. */
const line = (w: number, top: number) => clamp(w, 1.1, (top * eye.W) / 390), corner = new Float64Array(8);
function segment(c: C2, i: number, race: Race, v: View, s0: number) {
  const a = KNOTS[i * SEG], b = KNOTS[min(KNOTS.length - 1, (i + 1) * SEG)], q = corner; let w = 0;
  for (let n = 0; n < 4; n++) { const k = n < 2 ? a : b, o = n === 0 || n === 3 ? -HALF : HALF; if (!shoot(k.p[0] + k.r[0] * o, k.p[1] + k.r[1] * o, k.p[2] + k.r[2] * o)) return; q[n * 2] = px; q[n * 2 + 1] = py; w += pz / 4; }
  if (max(q[0], q[2], q[4], q[6]) < -30 || min(q[0], q[2], q[4], q[6]) > eye.W + 30 || max(q[1], q[3], q[5], q[7]) < -30 || min(q[1], q[3], q[5], q[7]) > eye.H + 30) return;
  const top = (eye.p[0] - a.p[0]) * a.u[0] + (eye.p[1] - a.p[1]) * a.u[1] + (eye.p[2] - a.p[2]) * a.u[2] > 0;
  // A leaf on either side, now and then, that flaps as one goes by.
  if (i % 5 === 1 && w > 0.06) { const side = i % 2 ? 1 : -1, lift = 26 * sin(v.t * 3 + i), e = (o: number, d: number, up: number) => shoot(a.p[0] + a.r[0] * side * o + a.t[0] * d + a.u[0] * up, a.p[1] + a.r[1] * side * o + a.t[1] * d + a.u[1] * up, a.p[2] + a.r[2] * side * o + a.t[2] * d + a.u[2] * up); c.beginPath(); let ok = true; for (const [o, d, up] of BLADE) { if (!e(HALF + o, d, (o / 170) * lift)) { ok = false; break; } c.lineTo(px, py); } if (ok) { c.closePath(); c.fillStyle = top ? LEAF : LEAF2; c.fill(); c.strokeStyle = INK; c.lineWidth = line(5 * w, 5); c.lineJoin = 'round'; c.stroke(); } }
  // A little longer than it is, so that no seam shows.
  for (let n = 0; n < 2; n++) for (const [g, h] of ENDS) { const d = (q[h + n] - q[g + n]) * 0.05; q[g + n] -= d; q[h + n] += d; }
  c.beginPath(); c.moveTo(q[0], q[1]); c.lineTo(q[2], q[3]); c.lineTo(q[4], q[5]); c.lineTo(q[6], q[7]); c.closePath(); c.fillStyle = top ? (i % 4 < 2 ? '#a5df6c' : '#98d65f') : i % 4 < 2 ? '#5fa63c' : '#569c35'; c.fill();
  const m = (f: number, g: number) => q[g] + (q[g + 2] - q[g]) * f, n = (f: number, g: number) => q[6 + g] + (q[4 + g] - q[6 + g]) * f; // across the near edge, across the far edge
  const strip = (f0: number, f1: number, col: string) => { c.fillStyle = col; c.beginPath(); c.moveTo(m(f0, 0), m(f0, 1)); c.lineTo(m(f1, 0), m(f1, 1)); c.lineTo(n(f1, 0), n(f1, 1)); c.lineTo(n(f0, 0), n(f0, 1)); c.closePath(); c.fill(); };
  if (w < 0.07) { /* too far to tell */ } else if (top) { strip(0.44, 0.56, '#8bcb55'); strip(0.03, 0.1, '#cdf29c'); } else strip(0.4, 0.6, '#7cc653');
  c.strokeStyle = INK; c.lineWidth = line(8 * w, 6.5); c.lineCap = 'round'; c.beginPath(); c.moveTo(q[0], q[1]); c.lineTo(q[6], q[7]); c.moveTo(q[2], q[3]); c.lineTo(q[4], q[5]); c.stroke();
  if (!top || w < 0.16) return; const s = i * SEG * RS, y0 = race.level.len && plot(race).bean.y0 + s;
  for (const b2 of race.level.bandsNear(y0 + 30)) { const cx = race.level.cx(y0);
    if (b2.k === 'rail') { const riding = race.me.rail === b2, near = abs(s - s0 - 120) < 500; if (!near) { c.strokeStyle = STRING; c.lineWidth = max(1, 6 * w); c.beginPath(); for (let e = 0; e <= 1; e++) { const y = y0 + e * 60; if (spot3(s + e * 60, bandX(b2, clamp(y, b2.y0, b2.y1)) - cx, 5)) c.lineTo(px, py); } c.stroke(); continue; }
      for (const g of [-1, 1]) for (const [lw, col] of [[14, INK], [8, riding && s < s0 ? '#fff39a' : g > 0 ? '#3f9a34' : '#57b840']] as const) { c.strokeStyle = col; c.lineWidth = line(lw * w, lw * 1.25); c.beginPath(); for (let e = 0; e <= 3; e++) { const y = y0 + e * 20; if (spot3(s + e * 20, bandX(b2, clamp(y, b2.y0, b2.y1)) - cx + g * sin(y / 34) * 12, 7)) c.lineTo(px, py); } c.stroke(); } if (i % 3 === 0 && spot3(s + 30, bandX(b2, clamp(y0 + 30, b2.y0, b2.y1)) - cx + 16, 8)) { c.save(); c.translate(px, py); c.scale(pz * 0.7, pz * 0.7); sprite(c, 'l02bud' + (i % 3 ? 0 : (i / 3) % 3), 70, 70, v.boil, (p) => flower(p, 14, 0, 22, TINT[(i / 3) % 3], 3)); c.restore(); } }
    else if (b2.k === 'flow') { const e = frac(v.t * 5) * 60; for (const g of w < 0.34 ? [0] : [-1, 1]) { const y = clamp(y0 + e, b2.y0, b2.y1), o = bandX(b2, y) - cx + g * 30; c.strokeStyle = WATER2; c.lineWidth = line(9 * w, 9); c.beginPath(); let ok = 0; for (const [dx, dy] of CHEV) if (spot3(s + e + dy, o + dx, 5)) { c.lineTo(px, py); ok++; } if (ok === 3) c.stroke(); } } }
}
const ENDS = [[0, 6], [2, 4]] as const, BLADE = [[-6, -34, 0], [70, -20, 0], [170, 60, 0], [84, 66, 0], [-6, 30, 0]] as const, CHEV = [[-22, -14], [0, 14], [22, -14]] as const;
function slice(c: C2, i: number) {
  const z0 = i * SLICE, z1 = min(TRUNK.top, z0 + SLICE + 6), w = 84 - 40 * (z0 / TRUNK.top); if (!shoot(TRUNK.x, TRUNK.y, z0)) return; const x0 = px, y0 = py, s = pz; if (!shoot(TRUNK.x, TRUNK.y, z1)) return; const dx = px - x0, dy = py - y0, l = hypot(dx, dy) || 1; if (max(px, x0) < -200 || min(px, x0) > eye.W + 200) return; c.lineCap = 'butt';
  for (const [k, col] of [[2.24, INK], [2, LEAF2]] as const) { c.strokeStyle = col; c.lineWidth = w * k * s; c.beginPath(); c.moveTo(x0, y0); c.lineTo(px, py); c.stroke(); } c.strokeStyle = '#8bd457'; c.lineWidth = w * 0.5 * s; c.beginPath(); c.moveTo(x0 - (dy / l) * w * 0.5 * s, y0 + (dx / l) * w * 0.5 * s); c.lineTo(px - (dy / l) * w * 0.5 * s, py + (dx / l) * w * 0.5 * s); c.stroke();
  c.strokeStyle = DARK; c.lineWidth = 7 * s; c.beginPath(); c.moveTo(x0 + (dy / l) * w * s, y0 - (dx / l) * w * s); c.lineTo(px - (dy / l) * w * s, py + (dx / l) * w * s); c.stroke();
  const side = i % 2 ? 1 : -1; c.save(); c.translate((x0 + px) / 2 + (dy / l) * w * s * side, (y0 + py) / 2 - (dx / l) * w * s * side); c.rotate(Math.atan2(dx, -dy)); c.scale(s * 2.2 * (side * -1), s * 2.2); c.translate(44, 0); sprite(c, 'l02leaf', 100, 50, 0, (p) => leaf(p, -44, 0, 86, 17, 0, LEAF, 3.4)); c.restore();
}
/** The player's place on the screen, in the picture of the bean. */
const scene3 = (race: Race) => { const g = plot(race), m = race.me; return m.dig <= 0 && m.y >= g.bean.y0 && m.y < g.bean.y1 + 640; };
const fake: View = { W: 0, H: 0, S: 1, camX: 0, camY: 0, boil: 0, t: 0, anchor: 1, fat: 1 };
function bean(c: C2, v: View, race: Race, t: number): boolean {
  view3 = scene3(race); if (!view3) return false; const g = plot(race), me = race.me, L = race.level, s = me.y - g.bean.y0, off = me.x - L.cx(me.y); look(s, off, v.W, v.H);
  // Whoever has not moved the camera (the pictures of the menus) gets the same view, wherever the player is.
  spot3(s, off, 16); eye.cx += X(v, me.x) - px; eye.cy += Y(v, me.y) - py; const roll = Math.atan2(eye.r[2], eye.u[2]);
  c.fillStyle = '#8fdcff'; c.fillRect(0, 0, v.W, v.H); below(c, -0.42, '#a5e4ff'); below(c, -0.2, '#c0edff'); below(c, -0.07, '#dcf6ff'); for (const h of HILLS) prop(c, h, 0, v.t, roll); ground(c); prop(c, EGG3, v.boil, v.t, roll);
  used = 0; things.length = crew.length = 0; for (let i = 0; i < SEGS; i++) { const k = KNOTS[i * SEG + 1]; job(far(k.p[0], k.p[1], k.p[2]), 0, i); } for (let i = 0; i < SLICES; i++) job(far(TRUNK.x, TRUNK.y, (i + 0.5) * SLICE), 1, i); PROPS.forEach((q, i) => job(far(q.x, q.y, q.z), 2, i));
  L.near(me.y - 250, me.y + 2300, (e) => { if ((e.k !== 'ring' && e.k !== 'baby') || e.y > g.bean.y1) return; along(e.y - g.bean.y0, T); things.push(e); job(far(T.p[0], T.p[1], T.p[2]) - 55, 3, things.length - 1); });
  for (const r of race.racers) if (r !== me && r.dig <= 0 && r.y > me.y - 130 && r.y < me.y + 4200) { along(r.y - g.bean.y0, T); crew.push(r); job(far(T.p[0], T.p[1], T.p[2]) - 60, 4, crew.length - 1); }
  for (let i = used; i < jobs.length; i++) jobs[i].z = -1; jobs.sort((a, b) => b.z - a.z);
  for (const j of jobs) {
    if (j.z < 0) break; if (j.k === 0) segment(c, j.i, race, v, s); else if (j.k === 1) slice(c, j.i); else if (j.k === 2) prop(c, PROPS[j.i], v.boil + j.i, v.t, roll);
    else if (j.k === 3) { const e = things[j.i]; if (!spot3(e.y - g.bean.y0, e.x - L.cx(e.y), 26) || pz > 4) continue; fake.W = px * 2; fake.H = py; fake.S = pz; fake.camX = e.x; fake.camY = e.y; fake.boil = v.boil; fake.t = v.t; if (e.k === 'baby') { c.save(); c.translate(px, py); c.scale(pz * 1.2, pz * 1.2); c.rotate(sin(v.t * 6 + e.id) * 0.2); bub(c, e.id, false, v.boil + e.id); c.restore(); } else thing(c, fake, L.world.look, race, e, t); }
    else { const r = crew[j.i], o = r.x - L.cx(r.y); if (!spot3(r.y - g.bean.y0, o, 4) || pz > 4) continue; c.globalAlpha = 0.28; c.fillStyle = INK; c.beginPath(); c.ellipse(px, py, 24 * pz, 11 * pz, 0, 0, 7); c.fill(); c.globalAlpha = 1; spot3(r.y - g.bean.y0, o, 22); const z = pz * 1.12; c.save(); c.translate(px, py); c.scale(z, z); drawSwimmer(c, { skin: r.skin, genome: r.genome, phase: r.phase, drive: r.drive, lean: r.lean, rush: r.rush, mood: r.stun > 0 ? 'hurt' : 'happy', t: v.t, boil: v.boil }); c.restore(); }
  }
  // Wind, once it goes down.
  const f = clamp((me.v - 800) / 700) * (falling(s) || s > RIDE_LEN ? 1 : 0.35); if (f > 0.05) { c.strokeStyle = '#fff'; c.lineCap = 'round'; for (let i = 0; i < 16; i++) { const a = i * 2.39996, q = frac(v.t * (1.7 + (i % 5) * 0.2) + i * 0.317), r0 = (0.24 + 0.5 * q) * v.H, l = (0.05 + 0.13 * f) * v.H * q; c.globalAlpha = 0.6 * f * (1 - q); c.lineWidth = 2 + 4 * q; c.beginPath(); c.moveTo(v.W / 2 + cos(a) * r0, v.H * 0.5 + sin(a) * r0); c.lineTo(v.W / 2 + cos(a) * (r0 + l), v.H * 0.5 + sin(a) * (r0 + l)); c.stroke(); } c.globalAlpha = 1; }
  return true;
}

/** Before the climb: the ground swells, cracks, and out it comes. Its two leaves close over the picture, and open on something else. */
function sprout(c: C2, v: View, race: Race) {
  const g = plot(race), y0 = g.bean.y0, me = race.me, d = me.y - (y0 - 1250), f = ease(d / 1050); if (d < -200 || me.y > y0 + 40 || view3) return; const x = race.level.cx(y0 + 40), shake = sin(v.t * 60) * 4 * clamp(d / 300 + 0.4);
  put(c, v, x + shake, y0 + 40, 1.2 + 0.7 * f, 0, () => sprite(c, 'l02crack', 260, 170, v.boil, (p) => { p.blob(0, 20, 112, 52, { f: '#a8683a', dots: '#8a5028', dr: 2, lw: 5 }); p.shape([[-52, 10], [-18, -4], [6, 8], [50, 0], [34, 24], [-8, 30], [-40, 24]], { f: '#5b2f18', lw: 4 }); for (const [a, b] of [[-96, -22], [92, -12], [-70, -34], [66, -38]]) p.blob(a, b, 13, 9, { f: '#b9763f', lw: 3 }); })); if (f < 0.04) return;
  put(c, v, x + shake * 0.5, y0 + 40, 0.4 + 2.3 * f, sin(v.t * 8) * 0.03, () => sprite(c, 'l02sprout', 300, 300, v.boil, (p) => { p.limb([[0, 20], [-8, -30], [6, -70], [0, -96]], 26, LEAF2, 5); for (const s of [-1, 1]) { leaf(p, 0, -84, 128, 40, s > 0 ? -0.35 : PI + 0.35, LEAF, 5); leaf(p, -4, -40, 84, 25, s > 0 ? 0.25 : PI - 0.25, '#93dc60', 4.4); } p.limb([[0, -96], [-14, -122], [6, -138], [20, -122], [8, -114]], 11, '#93dc60', 4); }, 2));
}
/** Two big leaves over the whole picture: `q` from 0 (wide open) to 1 (shut). */
function curtain(c: C2, v: View, q: number, puff: boolean) {
  if (q <= 0) return; const { W, H } = v, f = ease(q), p = new Pen(c, 9, v.boil);
  if (puff) { for (let i = 0; i < 15; i++) { const s = i % 2 ? 1 : -1, y = ((i + 0.5) / 15) * H, x = W / 2 + s * W * (1.15 - 0.98 * f - 0.1 * n2(i, 3)); p.blob(x, y, W * 0.44, H * 0.12, { f: '#fff', lw: 4 }); } if (f > 0.7) { c.globalAlpha = (f - 0.7) / 0.3; c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; } return; }
  for (const s of [-1, 1]) { const e = W / 2 + s * (W * 0.86 - W * 1.02 * f), b = W / 2 + s * W * 1.1; p.shape([[b, -H * 0.2], [e + s * W * 0.34, -H * 0.08], [e + s * W * 0.1, H * 0.2], [e, H * 0.5], [e + s * W * 0.1, H * 0.8], [e + s * W * 0.34, H * 1.08], [b, H * 1.2]], { f: s > 0 ? LEAF : '#8edb58', dots: LEAF2, dr: 2, lw: 7 }); p.line([[b, H * 0.5], [e + s * 24, H * 0.5]], 9, DARK); for (const y of [0.16, 0.33, 0.67, 0.84]) p.line([[e + s * W * (0.36 + abs(y - 0.5) * 0.3), H * 0.5], [e + s * W * 0.16, H * y]], 6, DARK); }
}

/** The golden bean, up there. */
function golden(c: C2, v: View, race: Race) {
  const g = plot(race), y0 = g.bean.y1, y = y0 + FLIGHT * GOLDEN, me = race.me; if (g.magic > 0 || me.y < y0 + 400) return; const L = race.level, x = me.x + (L.cx(y) - me.x) * clamp((y - me.y) / 700); c.save(); put(c, v, x, y + 110, 3.4 + sin(v.t * 9) * 0.2, v.t * 0.9, () => { c.globalAlpha = 0.8; sprite(c, 'l02glow', 130, 130, 0, (p) => { p.star(0, 0, 60, { ...flat('#fff2a0'), n: 12, in: 0.55 }); }); }); c.restore(); put(c, v, x, y + 110 + sin(v.t * 5) * 8, 1.35, sin(v.t * 4) * 0.14, () => bigBean(c, v.boil));
}

// ------------------------------------------------------------------ the gardener
function gardener(c: C2, v: View, race: Race) {
  const L = race.level, me = race.me; if (highest(v) < L.len - 80) return; const x = L.cx(L.len), y = L.len, d = race.duel, won = me.fin !== null, heat = race.woke === null ? 0 : won ? 3 : floor(min(2.99, max(0, me.dig) * 3)), pull = me.brake > 0 && d.on && d.move === 'charge' ? clamp(me.brake / 0.9) : 0, S = v.S;
  // Roots: it holds on with everything it has, and they give way one by one.
  c.save(); c.lineCap = c.lineJoin = 'round'; for (let i = 0; i < 8; i++) { const s = i % 2 ? 1 : -1, k = i >> 1, a = s * (0.5 + k * 0.27), grow = clamp((race.woke === null ? 0.25 : 0.5) + heat * 0.3 - k * 0.08), out = won ? 0.35 : 1, r0 = 372, r1 = r0 + 40 + 190 * grow * out, w = 27 - k * 3, j = sin(v.t * (pull ? 44 : 2.4) + i) * (pull ? 7 * pull : 4), P0 = (r: number, b: number): P => [X(v, x + sin(b) * r), Y(v, y + 440 - cos(b) * r)], p = P0(r0, a), q = P0((r0 + r1) / 2, a + s * 0.09 + j * 0.002), e = P0(r1, a - s * 0.03 + j * 0.003); for (const [lw, col] of [[w + 9, INK], [w, '#c98a55']] as const) { c.strokeStyle = col; c.lineWidth = lw * S * (1 - 0.12 * pull); c.beginPath(); c.moveTo(p[0], p[1]); c.quadraticCurveTo(q[0], q[1], e[0], e[1]); c.stroke(); c.lineWidth = lw * 0.55 * S; c.beginPath(); c.moveTo(q[0], q[1]); const f = P0((r0 + r1) / 2 + 60 * grow, a + s * 0.24); c.lineTo(f[0], f[1]); c.stroke(); } } c.restore();
  // Its hat, and what grows on it: a shoot, a bud, a flower.
  const tilt = (won ? 0.2 : 0) + sin(v.t * (2 + heat)) * 0.025 + (me.stun > 0 ? sin(v.t * 26) * 0.05 : 0); put(c, v, x, y + 590 + (won ? 60 : 0) + abs(sin(v.t * (won ? 6 : 2.2))) * (won ? 26 : 5), 1.7, tilt, () => { c.save(); c.translate(64, -86); c.rotate(sin(v.t * 3) * 0.1); sprite(c, 'l02grow' + min(3, heat), 150, 190, v.boil, (p) => { p.limb([[0, 84], [-5, 40], [2, heat ? -8 : 22]], 9, LEAF2, 3.4); leaf(p, -2, 46, 42, 13, -0.4); if (heat) leaf(p, -2, 30, 42, 13, PI + 0.4); if (!heat) leaf(p, 2, 24, 36, 12, -1.9); else if (heat === 1) { p.shape([[-17, -4], [-13, -32], [2, -46], [17, -32], [20, -4], [2, 6]], { f: PINK, lw: 3.8 }); p.line([[2, 2], [2, -28]], 2.6, '#e0709c'); } else { flower(p, 2, -26, heat > 2 ? 58 : 46, heat > 2 ? '#ffd24a' : PINK, 4); eyesOn(p, 2, -29, 7, 4.6); smile(p, 2, -20, 6, 2.6); } }, 1.5); c.restore(); sprite(c, 'l02hat', 420, 220, v.boil, (p) => hat(p, 0, 14, 1), 1.6); });
  // Beaten, it blossoms from top to toe.
  if (won) { const age = race.t - me.fin!; for (let i = 0; i < 17; i++) { const a = -1.36 + (i / 16) * 2.72, k = clamp((age - i * 0.05) * 4) * (1 + 0.1 * sin(v.t * 6 + i)); if (k > 0) put(c, v, x + sin(a) * 402, y + 440 - cos(a) * 402, 0.85 * k, v.t * 0.5 + i, () => sprite(c, 'l02wreath' + (i % 5), 110, 110, 0, (p) => flower(p, 0, 0, 46, TINT[i % 5], 4))); } }
}
/** What it holds on with, in its last layer: a carrot as big as a boat, pulled by its leaves. Once let go, off it flies. */
const carrot = (c: C2, glad: boolean, boil: number) => sprite(c, 'l02root' + (glad ? 1 : 0), 190, 460, boil, (p) => {
  for (const [a, l] of [[1.2, 74], [1.95, 74], [1.57, 92]]) leaf(p, 0, 112, l, 19, a, LEAF, 4.4); p.shape([[-56, 84], [-46, 0], [-20, -130], [0, -212], [20, -130], [46, 0], [56, 84], [30, 118], [-30, 118]], { f: '#ff9a3c', lw: 6 }); for (const [x, y, w] of [[-34, -34, 24], [12, -84, 18], [-12, -140, 14], [20, 96, 22]]) p.line([[x, y], [x + w, y + 3]], 4, '#e0741c');
  eyesOn(p, 0, 34, 17, 11); if (glad) p.blob(0, 66, 13, 12, { f: '#9c3a4a', lw: 4 }); else p.line([[-13, 68], [-5, 62], [4, 68], [13, 62]], 4);
});
function uproot(c: C2, v: View, race: Race) {
  const d = race.duel, me = race.me, L = race.level; if (me.dig <= 0) return; const x0 = L.cx(L.len), y0 = L.len + 440;
  if (d.on && d.move === 'charge' && me.fin === null) {
    const [x, y] = standing(L, me), a = Math.atan2(x - x0, y0 - y), up = d.phase === 'warn' && me.brake <= 0 ? ease(d.t / 0.3) : 1, k = clamp(me.brake / ROOT), j = k * sin(v.t * 47) * 3.5, r = hypot(x - x0, y - y0) - 200 + 70 * (1 - up);
    c.save(); c.beginPath(); c.arc(X(v, x0), Y(v, y0), (hypot(x - x0, y - y0) - me.slip * 85 + 14) * v.S, 0, 7); c.rect(v.W + 40, -40, -v.W - 80, v.H + 80); c.clip('evenodd'); // what is still in the ground does not show
    put(c, v, x0 + sin(a) * r + j, y0 - cos(a) * r, 1, a, () => { c.scale(1 - 0.07 * k, 1 + 0.09 * k); carrot(c, false, v.boil); }); c.restore();
  }
  if (d.was === 'charge' && d.result === 'won' && d.since < 1.3 && !(d.on && d.move === 'charge')) { const q = d.since / 1.3, s = d.n % 2 ? 1 : -1; put(c, v, x0 + s * (60 + 430 * q), L.len - 90 + 900 * q - 1050 * q * q, 0.95 + 0.35 * sin(q * PI), s * q * 9, () => carrot(c, true, v.boil)); }
}
/** Somebody has found the right address at last. */
function delivered(c: C2, v: View, race: Race) {
  { const x = race.level.cx(race.level.len), y = race.level.len, f = ease((race.t - race.me.fin! - 0.35) / 1.1), sx = x - 480 + 330 * f, sy = y - 330 + 60 * f + abs(sin(v.t * 4)) * 14; put(c, v, sx, sy, 1.25, sin(v.t * 5) * 0.06, () => { c.scale(-1, 1); stork(c, 2, v.boil); }); if (f > 0.8) says(c, v, sx + 200, sy + 130, tr('Le 12 ! Enfin !', 'Number 12! At last!'), 1.35); }
}
/** Its glove is a watering can: whoever stands under it gets soaked. */
function shower(c: C2, v: View, race: Race): boolean {
  const d = race.duel, live = d.move === 'goL' || d.move === 'goR', back = !live && (d.was === 'goL' || d.was === 'goR') && d.since < 0.3; if (!live && !back) return true; const s = (live ? d.move : d.was) === 'goL' ? 1 : -1, L = race.level, cx = L.cx(L.len), S = v.S, on = !live ? 1 - d.since / 0.3 : d.phase === 'warn' ? 0 : 1, up = live && d.phase === 'warn' ? ease(d.t / 0.25) : live ? 1 : on, x0 = X(v, cx - s * 20), x1 = s > 0 ? v.W + 20 : -20, y0 = Y(v, L.len + 70);
  c.save(); c.globalAlpha = (on ? 0.5 : 0.26 + 0.12 * sin(v.t * 24)) * up; c.fillStyle = WATER2; c.beginPath(); c.moveTo(x1, y0); c.lineTo(x0, y0); for (let i = 0; i <= 12; i++) c.lineTo(x0 + s * sin(i * 1.3 + v.t * 9) * 9 * S, y0 + ((v.H - y0) * i) / 12); c.lineTo(x1, v.H + 10); c.closePath(); c.fill(); c.globalAlpha = up; c.strokeStyle = '#fff'; c.lineWidth = 6 * S; c.setLineDash([22 * S, 18 * S]); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0, v.H); c.stroke(); c.setLineDash([]);
  c.lineCap = 'round'; const w = abs(x1 - x0); for (let i = 0; i < 22; i++) { const q = frac(v.t * (on ? 2.6 : 0.9) * (0.85 + 0.3 * n2(i, 9)) + n2(i, 7)), x = min(x0, x1) + ((i + n2(i, 8)) / 22) * w; if (!on && i % 3) continue; c.globalAlpha = (on ? 0.95 : 0.6) * up; c.strokeStyle = i % 2 ? '#fff' : '#d8f4ff'; c.lineWidth = (on ? 7 : 5) * S; const y = y0 + q * (v.H - y0); c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + (on ? 54 : 16) * S); c.stroke(); } c.restore();
  put(c, v, cx + s * (250 - 40 * on), L.len + 150 + 90 * (1 - up) - 20 * on, 1.35, s * (-0.12 - 0.42 * on) + sin(v.t * (on ? 26 : 5)) * 0.03, () => { c.scale(s, 1); can(c, v.boil); }); return true;
}
/** Buds instead of pimples: a tap, and they bloom. */
function buds(b: Board, d: Duel) {
  if (!d.on || d.move !== 'pop' || d.phase !== 'act') return; const { c, k } = b, hurry = d.asks ? 1 - max(0, d.len - d.t) / d.len : 0; d.spots.forEach((s, i) => {
    const age = (s.hit ? d.t - s.hit : d.t - i * 0.07); if (age < 0) return; const z = k * min(1, age * 7) * (1 + max(0, 0.3 - age) * 0.9 + (s.hit ? 0.35 : 0.2 * hurry + sin(b.t * (9 + 16 * hurry) + i) * 0.05)); c.save(); c.translate(s.u * b.W, s.v * b.H); c.scale(z, z); if (s.hit) c.rotate(age * 2);
    if (s.hit) sprite(c, 'l02tapped' + (i % 3), 140, 140, b.boil, (p) => { flower(p, 0, 0, 58, TINT[i % 3], 4.4); eyesOn(p, 0, -3, 8, 5); smile(p, 0, 8, 7, 2.6); }); else sprite(c, 'l02tap' + (i % 3), 120, 120, b.boil + i, (p) => { for (const a of [0.5, PI - 0.5, 1.57]) leaf(p, 0, 20, 38, 13, a, LEAF, 3.6); p.blob(0, 0, 40, 42, { f: TINT[i % 3], lw: 4.6 }); p.shape([[-8, 34], [-20, 4], [0, -38], [20, 4], [8, 34]], { f: '#fff', lw: 3.4, a: 0.75 }); p.shape([[-34, 14], [-14, 26], [0, 12], [14, 26], [34, 14], [18, 42], [-18, 42]], { f: LEAF, lw: 3.6 }); }); c.restore();
  });
}

// ------------------------------------------------------------------ sounds
const later = (d: number) => { const s = audio.studio(); return s ? s.ac.currentTime + d : 0; }, SCALE = [0, 2, 4, 7, 9];
const snd = {
  /** The chain of the roller coaster, one click after the other, higher and higher. */ click(h: number) { const s = audio.studio(); if (!s) return; s.noise(0.035, 1500 + h * 2200, { g: 0.26, q: 5 }); s.tone(s.hz(48 + floor(h * 24)), 0.05, { type: 'square', g: 0.07 }); },
  sprout(n: number) { const s = audio.studio(); if (!s) return; const m = 64 + SCALE[(n - 1) % 5] + 12 * floor((n - 1) / 5); s.tone(s.hz(m), 0.4, { type: 'triangle', to: s.hz(m + 12), g: 0.24 }); s.noise(0.3, 500, { to: 2800, g: 0.14, q: 2 }); },
  rumble() { const s = audio.studio(); if (!s) return; s.noise(1.3, 130, { to: 320, g: 0.8, q: 0.7 }); s.tone(38, 1.2, { to: 74, g: 0.5 }); for (let i = 0; i < 9; i++) s.noise(0.05, 900 + i * 260, { g: 0.24, q: 4, at: later(0.2 + i * 0.1) }); },
  /** Ten small voices, all going down together. */ whee(k: number) { const s = audio.studio(); if (!s) return; for (let i = 0; i < k; i++) { const m = 84 + ((i * 5) % 9); s.tone(s.hz(m), 0.75, { type: 'triangle', to: s.hz(m - 7), g: 0.05, a: 0.08, at: later(i * 0.05) }); } },
  toot() { const s = audio.studio(); if (!s) return; for (const d of [0, 0.24]) for (const m of [74, 78, 81]) s.tone(s.hz(m), d ? 0.42 : 0.16, { type: 'square', g: 0.06, at: later(d) }); s.noise(0.6, 3000, { g: 0.1, at: later(0.1) }); },
  splat(n: number) { const s = audio.studio(); if (!s) return; s.tone(150 + min(12, n) * 14, 0.18, { to: 55, g: 0.42 }); s.noise(0.16, 900, { to: 240, g: 0.42, q: 1.2 }); s.tone(s.hz(60 + SCALE[n % 5] + 12 * min(2, floor(n / 5))), 0.12, { type: 'triangle', g: 0.14 }); },
  bird() { const s = audio.studio(); if (!s) return; for (const [d, f] of [[0, 2300], [0.13, 2700], [0.3, 2450]]) s.tone(f, 0.1, { to: f * 1.25, g: 0.06, at: later(d) }); },
  clack() { const s = audio.studio(); if (!s) return; for (let i = 0; i < 5; i++) s.noise(0.04, 1500, { g: 0.3, q: 5, at: later(i * 0.075) }); },
};
/** Something happens once, as the player gets past this point of the bean. */
const crossed = (s: number, y: number) => mark < y && s >= y;

export const art: Art = {
  scene: (c, v, race, t) => { fresh(race); last = v; return bean(c, v, race, t); },
  floor(c, v, race) { water(c, v, race); }, rail: vine, brood: train,
  thing(c, v, _b, race, e, t) { item(c, v, race, e, t); },
  under(c, v, race, t) { if (view3) return; pumpkins(c, v, race, t); stems(c, v, race); gardener(c, v, race); uproot(c, v, race); sprout(c, v, race); golden(c, v, race); tunnel(c, v, race); },
  hides(r, race) { return (view3 && r !== race.me) || plot(race).digs.has(r); },
  over(c, v, race) {
    const g = plot(race), y = race.me.y, a = g.bean.y0, z = g.bean.y1 + 640; if (race.me.fin !== null) delivered(c, v, race); if (race.me.dig > 0) return; if (y > a - 300 && y < a + 460) curtain(c, v, y < a ? (y - a + 300) / 300 : 1 - (y - a) / 460, false); else if (y > z - 260 && y < z + 420) curtain(c, v, y < z ? (y - z + 260) / 260 : 1 - (y - z) / 420, true);
  },
  camera(race, q) {
    if (!scene3(race) || !last) return false; const g = plot(race), m = race.me, { W, H } = last, off = m.x - race.level.cx(m.y); look(m.y - g.bean.y0, off, W, H); spot3(m.y - g.bean.y0, off, 16); q.z = clamp((pz * 400) / W, 0.55, 1.25); const S = (W / 400) * q.z; q.x = m.x - (px - W / 2) / S; q.y = m.y; q.low = clamp(py / H, 0.3, 0.85); return true;
  },
  glove: shower, quiet: (race) => race.me.dig <= 0 && scene3(race),
  hud(b, race) {
    if (race.me.fin !== null) return; if (race.me.dig > 0) { buds(b, race.duel); return; } if (!scene3(race)) return; const g = plot(race), { k, W, top } = b, s = race.me.y - g.bean.y0; along(s, T); const h = max(0, Math.round(T.p[2] / 14)); b.text(ordinal(race.me.rank), 16 * k, top + 26 * k, 44 * k, { a: 'left', f: '#ffe45c' });
    b.text(String(h), W / 2, top + 72 * k, (40 + 16 * (T.p[2] / PEAK)) * k, { f: falling(s) ? '#ff9ad0' : '#fff' }); b.text(tr('carottes de haut', 'carrots high'), W / 2, top + 106 * k, 15 * k, { font: BODY });
  },
  event(e, stage) {
    const race = stage.race!, me = race.me, f = audio.fx, t = race.t, g = plot(race); fresh(race);
    const toot = () => { if (tooted) return false; tooted = true; snd.toot(); stage.shake = 8; stage.pop(tr('TCHOU-TCHOU !', 'CHOO-CHOO!'), PINK, true); return true; };
    switch (e.k) {
      case 'mine:enter':
        if (e.a === BEAN) { f.burst(); snd.whee(4); stage.shake = 26; stage.pop(tr('LE HARICOT GÉANT !', 'THE GIANT BEAN!'), '#b8f07a', true); } else if (e.a === BED) hint = 0; else if (e.a === FEAST) mark = 0; return true;
      case 'mine:cabbage': { const n = e.a ?? 1; f.baby(min(10, n)); f.squish(n % 4); stage.shake = max(stage.shake, 5); stage.burst(e.x, e.y, 16, [LEAF, '#c9ee96', '#fff6e6'], 340, 8, 3); if (n >= BROOD && toot()) return true; if (e.s === '1') stage.pop(tr('Né dans un chou !', 'Born in a cabbage!'), '#c9ee96', true); return true; }
      case 'baby': if ((e.a ?? 0) >= BROOD) { f.baby(10); stage.burst(e.x, e.y, 6, ['#fff6e6', '#ff9eb5'], 200, 5); toot(); return true; } return false;
      case 'mine:sprout': { if (e.r !== me) { if (abs(e.y - me.y) < 600) stage.burst(e.x, e.y, 4, [LEAF], 200, 5); return true; } const n = e.a ?? 1; snd.sprout(n); f.boing(min(6, n)); stage.shake = max(stage.shake, 6); stage.burst(e.x, e.y, 14 + n * 3, [LEAF, '#a8683a', TINT[n % 5]], 320 + n * 20, 6, 3); if (n > 1) stage.pop(tr(`BOUQUET ×${n} !`, `BOUQUET ×${n}!`), TINT[(n - 1) % 5], n > 2); else if (!hint) { hint = 1; stage.pop(tr('ÇA POUSSE !', 'IT GROWS!'), '#b8f07a', true); } return true; }
      case 'mine:dive': f.thud(); f.whoosh(); stage.shake = 16; stage.burst(e.x, e.y, 26, ['#a8683a', '#6d3c1d', LEAF], 420, 8, 3); stage.pop(tr('CHEZ LA TAUPE !', 'THE MOLE’S PLACE!'), '#ffc48a', true); return true;
      case 'mine:out': f.burst(); f.leap(); stage.shake = 15; stage.burst(me.x, me.y, 34, ['#a8683a', '#6d3c1d', '#fff'], 520, 9, 3); stage.pop(tr('RACCOURCI !', 'SHORTCUT!'), '#ffe45c', true); return true;
      case 'land': if (e.r !== me) return true; if (me.y > g.feast.y0 - 80 && landed < 0) { landed = t; f.crash(); f.impact(); stage.shake = 30; stage.flashIt('#fff', 0.5); stage.burst(me.x, me.y, 50, [PUMP, '#ffce3a', '#fff'], 640, 11, 1); return true; } f.land(0); stage.shake = max(stage.shake, 4); stage.burst(me.x, me.y, 6, [LEAF, '#fff'], 220, 5, 3); return true;
      case 'mine:jump': if (e.r === me) { f.leap(); f.whoosh(); snd.whee(8); stage.shake = 14; stage.pop(tr('TOUT LE MONDE VOLE !', 'EVERYBODY FLIES!'), '#8fe3ff', true); } return true;
      case 'mine:magic': f.sequence(); stage.shake = 18; stage.flashIt('#ffe45c', 0.7); stage.burst(me.x, me.y + 90, 50, ['#ffd23e', '#fff2a0', '#fff'], 560, 9, 1); stage.pop(tr('GÉANT !', 'GIANT!'), '#ffe45c', true); return true;
      case 'pop': if (e.s !== 'pillar') return false; { const big = (e.a ?? 0) > 120; g.soup = t - g.soupT < 1.6 ? g.soup + 1 : 1; g.soupT = t; splats.push({ x: e.x, y: e.y, t, r: e.a ?? 46, k: e.x % 6 }); if (splats.length > 40) splats.shift(); if (e.r !== me) return true; snd.splat(g.soup); stage.shake = max(stage.shake, big ? 30 : 7 + min(8, g.soup)); stage.burst(e.x, e.y, big ? 90 : 13, [PUMP, '#ffce3a', PUMP2, '#fff0c0'], big ? 900 : 420, big ? 15 : 9, 3); if (big) { f.crash(); f.burst(); stage.flashIt('#ffb04a', 0.6); stage.pop(tr('SOUPE POUR TOUS !', 'SOUP FOR ALL!'), '#ffce3a', true); } else if (g.soup > 2 && g.soup % 3 === 0) stage.pop(tr(`SOUPE ×${g.soup} !`, `SOUP ×${g.soup}!`), '#ffb04a', g.soup > 5); return true; }
      case 'railend': f.perfect(); stage.burst(e.x, e.y, 20, TINT, 360, 6, 3); stage.pop(tr('TOUTE LA FICELLE !', 'THE WHOLE STRING!'), '#ffe9b8', true); return true;
      case 'stretch': return true;
      case 'transe': return scene3(race);
      case 'bosswarn': if (e.r === me && (e.s === 'goL' || e.s === 'goR')) { f.splash(); return false; } return false;
      case 'bosswin': if (e.r === me && e.s === 'charge') { snd.rumble(); f.thud(); stage.burst(e.x, e.y + 40, 40, ['#a8683a', '#c98a55', LEAF], 620, 10, 3); stage.pop(tr('DÉRACINÉ !', 'UPROOTED!'), '#b8f07a', true); f.bosswin(); stage.shake = 24; return true; } return false;
      case 'finish': if (e.r === me) { snd.whee(10); snd.clack(); } return false;
    }
    return e.k.startsWith('mine:');
  },
  tick(race: Race, stage: Stage) {
    const g = plot(race), me = race.me; if (me.dig > 0 || race.t <= 0) return; const s = me.y - g.bean.y0;
    if (s > -1150 && s < 0) { if (mark > -0.5 && mark === 0) { mark = -1; snd.rumble(); } stage.shake = max(stage.shake, 4 + 8 * (1 + s / 1150)); return; }
    if (s < 0 || s > RIDE_LEN) return; if (mark < 0) mark = 0;
    if (s < CREST && floor(s / 58) !== floor(mark / 58)) snd.click(s / CREST);
    if (crossed(s, TOP + 200)) { snd.bird(); snd.clack(); } if (crossed(s, TOP + 230)) stage.pop(tr('Toujours pas le 12 ?', 'Still not number 12?'), '#fff');
    if (crossed(s, TIP + 160)) { audio.fx.whoosh(); audio.fx.leap(); snd.whee(10); stage.shake = 16; stage.pop(tr('YOUPIIIII !', 'WHEEEEEE!'), '#ff9ad0', true); } if (crossed(s, DROP + 700)) audio.fx.whoosh();
    if (crossed(s, LOOP + 120)) { audio.fx.surf(); snd.whee(8); stage.shake = 12; stage.pop(tr('LA TÊTE EN BAS !', 'UPSIDE DOWN!'), '#ffe45c', true); } if (crossed(s, HELIX + 100)) { audio.fx.whoosh(); snd.whee(6); } mark = max(mark, s);
  },
};
