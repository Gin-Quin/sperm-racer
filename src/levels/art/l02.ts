// What level 2 draws, plays and says by itself (see `Art` in draw/acts.ts): a meadow of friendly bacteria that opens and sprouts as one goes by, a line of little ones on a pearly thread,
// an Egg in bloom, and the giant strand: a roller coaster drawn in true perspective, while the race underneath goes on as usual.
import { n2 } from '../../../shared/rng';
import * as audio from '../../audio';
import type { Duel } from '../../boss';
import type { Art } from '../../draw/acts';
import { LIFT } from '../../draw/circuit';
import { BODY, DISPLAY, INK, Pen, sprite, type C2, type P } from '../../draw/ink';
import type { Board } from '../../draw/siege';
import { drawSwimmer } from '../../draw/swimmer';
import { SCENERY } from '../../draw/themes';
import { highest, lowest, put, thing, X, Y, type View } from '../../draw/things';
import { ordinal, tr } from '../../i18n';
import { bandX, type Band, type Ent } from '../../level';
import { BROOD, standing, type Race, type Racer } from '../../race';
import type { Stage } from '../../stage';
import { FLORA, type Look } from '../../world';
import { COLONY, CREST, CRYPT, DROP, FLIGHT, GOLDEN, HELIX, KNOTS, LOOP, PEAK, RIDE_LEN, RS, S_COLONY, S_FLUID, S_NAME, S_SPORES, S_STRAND, S_UP, SIGN, SPIRAL, SPORE, SPRING, STRAND, TIP, TOP, TUFT, type Flora, type Knot, type V3 } from '../l02';

const { sin, cos, min, max, abs, PI, floor, hypot } = Math, TAU = PI * 2, clamp = (v: number, a = 0, b = 1) => min(b, max(a, v)), ease = (f: number) => { const q = clamp(f); return q * q * (3 - 2 * q); }, frac = (v: number) => v - floor(v);
const PEARL = '#fffaf2', LILAC = '#d6c0ff', ORCHID = '#b48dec', DEEP = '#7f5fc6', ROSE = '#ffb0d2', MINT = '#8fe6c6', HONEY = '#ffd24a', PEACH = '#ffbd86', SKYBLUE = '#8fd8ff', FLUID = '#5cc6f8', FLUID2 = '#2f9fe8', ROUND = '#93a9ff', ROUND2 = '#7088ee', LIT = '#ffe45c';
const meadow = (race: Race) => race.act as Flora;

/** What only the pictures remember. */
let owner: Race | null = null, last: View | null = null, whole = false, mark = 0, landed = -9;
const splats: { x: number; y: number; t: number; r: number; k: number }[] = [];
const fresh = (race: Race) => { if (owner === race) return; owner = race; whole = false; mark = 0; landed = -9; splats.length = 0; };

// ------------------------------------------------------------------ sprites
const flat = (f: string) => ({ f, s: false as const });
const smile = (p: Pen, x: number, y: number, w: number, lw = 3) => p.line([[x - w, y], [x, y + w * 0.6], [x + w, y]], lw);
/** The face of everybody friendly here: small dark eyes, or closed ones, and pink cheeks. Whatever attacks in later levels has big white eyes. */
const calm = (p: Pen, x: number, y: number, k: number, asleep = false) => { for (const s of [-1, 1]) { p.dot(x + s * 11 * k, y + 5 * k, 3.4 * k, '#ff9ebd'); if (asleep) p.line([[x + s * 6 * k - 3 * k, y - k], [x + s * 6 * k, y + 1.4 * k], [x + s * 6 * k + 3 * k, y - k]], 2 * k); else p.dot(x + s * 5.6 * k, y - k, 2.4 * k); } smile(p, x, y + 5 * k, 3.4 * k, 1.9 * k); };
/** A rod, the shape most of the flora has: `l` long, `w` thick, turned by `a`. */
const rod = (p: Pen, x: number, y: number, l: number, w: number, a: number, f: string, lw = 3) => { const u = (cos(a) * l) / 2, q = (sin(a) * l) / 2, s = cos(a) < 0 ? 1 : -1, nx = -sin(a) * w * 0.2 * s, ny = cos(a) * w * 0.2 * s; p.limb([[x - u, y - q], [x + u, y + q]], w, f, lw); p.line([[x - u * 0.7 + nx, y - q * 0.7 + ny], [x + u * 0.5 + nx, y + q * 0.5 + ny]], w * 0.2, 'rgba(255,255,255,.75)'); };
const bead = (p: Pen, x: number, y: number, r: number, f: string, lw = 3) => { p.blob(x, y, r, r, { f, lw, n: 8 }); p.blob(x - r * 0.32, y - r * 0.36, r * 0.24, r * 0.3, { ...flat('#fff'), rot: 0.6 }); };
/** Rods side by side in a ring: what a colony looks like when it is happy. */
const rosette = (p: Pen, x: number, y: number, r: number, f: string, lw = 3, n = 7) => { for (let i = 0; i < n; i++) { const a = (i / n) * TAU + 0.2; rod(p, x + cos(a) * r * 0.64, y + sin(a) * r * 0.64, r * 0.32, r * 0.38, a, f, lw); } p.blob(x, y, r * 0.35, r * 0.35, { f: '#fff3b8', lw }); };
const TINT = [ROSE, HONEY, '#b79bff', SKYBLUE, '#fff'];
/** The big round ones. They sleep, they look, or they are busy growing. */
const coccus = (c: C2, k: number, boil: number) => sprite(c, 'l02coc' + (k % 3), 130, 130, boil, (p) => {
  p.blob(0, 3, 50, 47, { f: ROUND2, lw: 4.6, n: 12 }); p.blob(-3, -1, 42, 39, flat(ROUND)); p.blob(0, 1, 36, 33, { s: '#c6d2ff', lw: 2.8 }); p.blob(-19, -24, 12, 7, { ...flat('#fff'), rot: -0.6 });
  if (k % 3 === 2) { p.line([[-17, 9], [-9, -5], [0, 9], [9, -5], [18, 7]], 4.4, '#5b70d6'); for (const [x, y] of [[-6, 21], [12, 20], [20, -12]]) p.dot(x, y, 3, '#5b70d6'); } else calm(p, 0, 1, 1.7, k % 3 === 0);
});
/** The mother of them all: her little ones can be seen through her. */
const mother = (c: C2, boil: number) => sprite(c, 'l02mother', 130, 130, boil, (p) => {
  p.blob(0, 3, 51, 49, { f: ROUND2, lw: 2.2, n: 14, w: 0.02 }); p.blob(-2, 0, 46, 44, flat('#b3c3ff')); for (const [x, y, r, f] of [[-24, -20, 11, ROUND], [4, -29, 9, ROSE], [27, -14, 11, MINT], [-28, 14, 8, HONEY], [29, 17, 9, ROUND]] as const) { p.blob(x, y, r, r, { f, lw: 1.5, n: 8 }); calm(p, x, y - 1, r * 0.05, true); } p.blob(-31, -33, 9, 4, { ...flat('#fff'), rot: -0.8 }); calm(p, 0, 8, 1.5, true);
}, 3);
/** A colony shut around somebody small, or wide open. */
const colony = (c: C2, open: number, boil: number) => sprite(c, 'l02col' + open, 150, 150, boil, (p) => {
  const n = open ? 9 : 7; if (open) p.blob(0, 0, 36, 35, { f: '#fff3c4', lw: 3 }); for (let i = 0; i < n; i++) { const a = (i / n) * TAU + 0.4, d = open ? 46 : 29; bead(p, cos(a) * d, sin(a) * d, open ? 17 : 20, i % 2 ? HONEY : PEACH, 3.6); } if (open) { p.blob(0, 0, 20, 19, flat('#ffe28a')); return; }
  for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + 0.9; bead(p, cos(a) * 14, sin(a) * 13, 15, i % 2 ? '#ffe79c' : '#fff0c0', 3.2); } bead(p, 0, -1, 13, '#fff6d8', 3.2);
});
const SKINS = ['#fff6e6', '#ffe4ef', '#e2f4ff', '#eaffe4'];
/** One of the little ones. `yell`: arms up, mouth wide open. */
const bub = (c: C2, k: number, yell: boolean, boil: number) => sprite(c, `l02bub${k % 4}${yell ? 'y' : ''}`, 56, 72, boil, (p) => {
  p.line([[0, 10], [4, 17], [-3, 24], [2, 31]], 3.4); if (yell) for (const s of [-1, 1]) p.line([[s * 11, 0], [s * 19, -9], [s * 18, -17]], 3);
  p.blob(0, -1, 14, 15, { f: SKINS[k % 4], lw: 3 }); p.blob(-5, -9, 3.4, 2.4, { ...flat('#fff'), rot: -0.5 }); p.dot(-8, 4, 2.4, '#ff9eb5'); p.dot(8, 4, 2.4, '#ff9eb5');
  if (yell) { for (const s of [-1, 1]) p.line([[s * 5 - 3, -1], [s * 5, -4], [s * 5 + 3, -1]], 2.2); p.blob(0, 6, 4.6, 5.2, { f: '#c8325a', lw: 2 }); } else { p.dot(-4.6, -1, 2.2); p.dot(4.6, -1, 2.2); p.line([[-2.6, 5], [0, 7], [2.6, 5]], 1.9); }
}, 1.3);
/** Colonies that open on the banks as one goes by. Bank colours: this is only scenery. */
const tuft = (c: C2, k: number, boil: number) => sprite(c, 'l02tuft' + (k % 3), 150, 150, boil, (p) => { rosette(p, 0, 0, 64, ['#e3cffd', '#f3e2ff', '#d5bcf9'][k % 3], 3.8, 9); p.blob(0, 0, 25, 25, { f: '#f6ecff', lw: 3.4 }); calm(p, 0, -3, 1.4, k % 3 !== 1); });
/** Cilia the height of a racer, bent over whatever they hide. */
const cilia = (c: C2, boil: number) => sprite(c, 'l02cilia', 250, 220, boil, (p) => { for (let i = 0; i < 7; i++) { const f = i / 6 - 0.5, h = 150 - abs(f) * 74, x = f * 74; p.limb([[x, 92], [x + f * 40, 92 - h * 0.55], [x + f * 128, 92 - h]], 14, i % 2 ? MINT : '#6fd3b4', 3.6); bead(p, x + f * 132, 88 - h, 13, i % 2 ? ROSE : '#fff3b8', 3.4); } });
const bigDrop = (c: C2, boil: number) => sprite(c, 'l02drop', 190, 230, boil, (p) => { p.shape([[0, -112], [22, -62], [54, -10], [60, 42], [32, 84], [-32, 84], [-60, 42], [-54, -10], [-22, -62]], { f: '#ffd23e', dots: '#f7b21c', dr: 2, lw: 6 }); p.blob(6, 30, 34, 36, flat('#ffe886')); p.blob(-30, 14, 9, 24, { ...flat('#fffbe0'), rot: 0.25 }); p.star(12, 30, 21, { f: '#fffbe0', n: 4, in: 0.4, lw: 3.4 }); p.dot(-10, 58, 6, '#fffbe0'); p.dot(26, 62, 4, '#fffbe0'); }, 1.4);

// ------------------------------------------------------------------ the place itself
/** Behind the action, on the floor and along the banks: rosettes, chains, grapes and fine threads. Its two or three colours come with the light (`FLORA_LOOKS`). */
SCENERY[FLORA] = {
  hush: true, wave: (q) => 10 + 8 * sin(q / 44) + 3 * sin(q / 17 + 1),
  deco: [
    (p, a, d) => { for (let i = 0; i < 9; i++) { const t = (i / 9) * TAU; p.line([[cos(t) * 26, sin(t) * 26], [cos(t) * 60, sin(t) * 60]], 21, a); } p.blob(0, 0, 21, 21, flat(d)); },
    (p, a, d) => { for (const [x, y, l, t] of [[-34, 60, 34, -1.2], [-16, 12, 34, -1.3], [2, -36, 34, -1.1], [16, 34, 28, -0.5], [48, 14, 26, -0.4], [-44, -14, 24, -2.6]]) p.line([[x - cos(t) * l * 0.5, y - sin(t) * l * 0.5], [x + cos(t) * l * 0.5, y + sin(t) * l * 0.5]], 19, l < 30 ? d : a); },
    (p, a, d) => { for (const [x, y, r] of [[-30, 30, 24], [12, 38, 21], [-8, -4, 27], [34, 2, 20], [-40, -12, 16], [14, -44, 18]]) { p.blob(x, y, r, r, flat(a)); p.blob(x - r * 0.25, y - r * 0.25, r * 0.4, r * 0.4, flat(d)); } },
    (p, a, d) => { for (const [o, f] of [[-26, a], [6, d], [34, a]] as const) { const l: P[] = []; for (let i = 0; i <= 8; i++) l.push([o + sin(i * 0.95 + o) * 13, 88 - i * 22]); p.line(l, 7, f); p.dot(l[8][0], l[8][1], 9, f); } },
  ],
  litter: [
    (p, a) => { p.line([[-12, 8], [2, -4]], 11, a); p.line([[6, 16], [18, 6]], 9, a); },
    (p, a, d) => { for (const [x, y, r] of [[-9, 5, 8], [7, -6, 6], [10, 12, 4]]) p.dot(x, y, r, r > 5 ? a : d); },
  ],
  locals: [
    (p) => { rod(p, 0, 2, 27, 27, -PI / 2, MINT, 2.6); calm(p, 0, -4, 1); },
    (p) => { p.blob(-9, 13, 15, 15, { f: '#ffd3a6', lw: 2.6 }); p.blob(7, -4, 18, 18, { f: '#ffc58e', lw: 2.6 }); p.blob(0, -13, 4, 2.6, { ...flat('#fff'), rot: -0.5 }); calm(p, 7, -5, 0.95, true); },
    (p) => { for (const [x, y, r] of [[14, 22, 9], [6, 11, 11], [-4, -4, 16]]) p.blob(x, y, r, r, { f: '#b5dcff', lw: 2.6 }); p.blob(-11, -13, 4, 2.6, { ...flat('#fff'), rot: -0.5 }); calm(p, -4, -5, 0.9); },
  ],
};

// ------------------------------------------------------------------ signs
const WORDS: Record<number, () => [string, string]> = { [S_FLUID]: () => [tr('COURANT', 'CURRENT'), '#bdeaff'], [S_STRAND]: () => [tr('FILAMENT', 'STRAND'), '#e9dcff'], [S_COLONY]: () => [tr('COLONIES', 'COLONIES'), '#ffe9a8'], [S_SPORES]: () => [tr('SPORES', 'SPORES'), '#ffd3e5'], [S_UP]: () => ['', '#e9dcff'], [S_NAME]: () => [tr('LA FLORE\nINTIME', 'THE INNER\nFLORA'), '#ffe3ef'] };
const plaque = (p: Pen, w: number, h: number, f: string, lw: number) => { const q = new Path2D(); q.roundRect(-w / 2, -h / 2, w, h, min(w, h) * 0.42); p.paint(q, { f, lw }); };
/** A pearly plaque held by two rods. */
function board(c: C2, v: View, e: Ent) {
  const [word, tint] = WORDS[e.b](), lines = word.split('\n'), name = e.b === S_NAME, up = e.b === S_UP;
  put(c, v, e.x, e.y, name ? 1.5 : up ? 1.1 : 1.05, sin(v.t * 2.4 + e.id) * 0.03, () => sprite(c, `l02sign${e.b}${tr('f', 'e')}`, 220, 180, v.boil, (p, x) => {
    const h = lines.length > 1 ? 96 : up ? 104 : 66, w = up ? 98 : 194; for (const s of [-1, 1]) rod(p, s * (up ? 24 : 58), h * 0.5 + 10, 34, 17, PI / 2 - s * 0.12, MINT, 3.4); plaque(p, w, h, PEARL, 5); plaque(p, w - 17, h - 17, tint, 0);
    if (up) { for (const y of [18, -6]) p.line([[-22, y + 12], [0, y - 12], [22, y + 12]], 11, y > 0 ? ORCHID : DEEP); return; } const icon = !name; if (icon) { x.save(); x.translate(-63, 0);
      if (e.b === S_FLUID) for (const y of [9, -5]) p.line([[-11, y + 5], [0, y - 6], [11, y + 5]], 6, FLUID2); else if (e.b === S_STRAND) { const l: P[] = [[-9, 17], [8, 8], [-8, -3], [8, -14]]; p.line(l, 11); p.line(l, 5.4, '#fff'); } else if (e.b === S_COLONY) for (const [a, b] of [[-8, 6], [8, 6], [0, -8]]) bead(p, a, b, 8.4, a ? HONEY : PEACH, 2.6); else { bead(p, 0, 0, 12, ROSE, 2.8); for (let i = 0; i < 5; i++) p.dot(cos(i * 1.257) * 17, sin(i * 1.257) * 17, 2.6); } x.restore(); }
    x.fillStyle = INK; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `${name ? 31 : 25}px ${DISPLAY}`; lines.forEach((s, i) => { const l = x.measureText(s).width, room = icon ? 118 : 160; x.save(); x.translate(icon ? 19 : 0, 1 + (i - (lines.length - 1) / 2) * 34); x.scale(min(1, room / l), 1); x.fillText(s, 0, 0); x.restore(); });
  }, 1.3));
}

// ------------------------------------------------------------------ things on the ground
function item(c: C2, v: View, race: Race, e: Ent, t: number) {
  const me = race.me, bo = v.boil + e.id, dy = e.y - me.y; if (e.y < lowest(v) - 260 || e.y > highest(v) + 260) return;
  if (e.a === COLONY) { const age = e.tt ? t - e.tt : 9, near = clamp(1 - hypot(me.x - e.x, dy) / 260); if (e.tt) { put(c, v, e.x, e.y, (e.r / 40) * (1 + max(0, 0.3 - age) * 1.4), 0, () => colony(c, 1, bo)); return; } put(c, v, e.x, e.y, (e.r / 40) * (1 + near * 0.12), sin(v.t * (3 + near * 12) + e.id) * (0.03 + near * 0.07), () => colony(c, 0, bo)); put(c, v, e.x + sin(e.id) * 5, e.y + 27 + near * 9 + sin(v.t * 3 + e.id) * 3, 0.66, sin(v.t * 6) * 0.08, () => bub(c, e.id, near > 0.3, bo)); return; }
  if (e.a === SPORE) {
    const near = clamp(1 - hypot(me.x - e.x, dy) / 420), q = 1 + sin(v.t * 7 + e.id) * 0.06 + near * 0.12, ring = frac(v.t * 1.1 + e.id * 0.3); put(c, v, e.x, e.y, 1 + ring * 0.5, 0, () => { c.globalAlpha = 0.6 * (1 - ring); c.strokeStyle = '#fff'; c.lineWidth = 7; c.beginPath(); c.arc(0, 0, 46, 0, 7); c.stroke(); });
    put(c, v, e.x, e.y, e.r / 38, 0, () => sprite(c, 'l02bed', 130, 100, 0, (p) => { p.blob(0, 8, 50, 28, { f: LILAC, dots: ORCHID, dr: 1.8, lw: 4 }); p.blob(0, 6, 29, 14, { f: DEEP, lw: 3 }); }));
    put(c, v, e.x, e.y + 9, (e.r / 38) * q, sin(v.t * 5 + e.id) * 0.1, () => sprite(c, 'l02spore' + (e.id % 3), 100, 120, bo, (p) => { p.blob(0, 0, 37, 36, { f: '#f3fffb', lw: 3.6 }); for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU - PI / 2; bead(p, cos(a) * 36, sin(a) * 35, 7.5, i % 2 ? '#fff3b8' : LILAC, 2.8); } p.blob(0, 0, 24, 23, { f: [ROSE, HONEY, '#c3a8ff'][e.id % 3], lw: 3.4 }); p.blob(-9, -11, 6, 4, { ...flat('#fff'), rot: -0.6 }); calm(p, 0, 0, 1.05); })); return;
  }
  if (e.a === CRYPT) {
    const near = clamp(1 - hypot(me.x - e.x, dy) / 700), beat = 1 + sin(v.t * 3) * 0.08; put(c, v, e.x, e.y, 1, 0, () => { sprite(c, 'l02crypt', 210, 150, 0, (p) => { for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; p.blob(cos(a) * 66, 6 + sin(a) * 42, 23, 19, { f: i % 2 ? LILAC : '#e6d8ff', lw: 4, n: 8 }); } p.blob(0, 4, 60, 38, { f: '#3b2170', lw: 4.4 }); p.blob(0, 8, 40, 24, flat('#7a52c0')); }); c.save(); c.scale(beat, beat); sprite(c, 'l02cryptin', 80, 60, 0, (p) => { p.blob(0, 8, 25, 14, flat('#ffcf5e')); p.blob(0, 9, 15, 8, flat('#fffbe0')); }); c.restore();
      for (let i = 0; i < 5; i++) { const q = frac(v.t * 0.5 + i / 5), a = i * 2.4; c.globalAlpha = sin(q * PI); c.fillStyle = '#fff3b0'; c.beginPath(); c.arc(cos(a) * 26 * (1 - q * 0.3), 4 + sin(a) * 12 - q * 70, 5 - q * 2, 0, 7); c.fill(); } c.globalAlpha = 1; });
    put(c, v, e.x + 40, e.y + 26 + near * 12, 0.86, 0.3 + sin(v.t * 24) * (0.02 + near * 0.05), () => cilia(c, v.boil)); return;
  }
  if (e.a === SIGN) { board(c, v, e); return; }
  if (e.a === TUFT) { const f = t <= 0 ? 0.2 : ease((420 - dy) / 620), z = 0.35 + 0.75 * f + max(0, sin(f * PI)) * 0.1 * sin(v.t * 26); put(c, v, e.x + (e.x > race.level.cx(e.y) ? 8 : -8), e.y, z * (1 + 0.14 * (e.b % 3)), (1 - f) * 1.4 + 0.08 * sin(v.t * 2 + e.id), () => tuft(c, e.b, bo)); return; }
  if (e.a === SPRING) put(c, v, e.x, e.y, 1.25, 0, () => { sprite(c, 'l02spring', 260, 180, 0, (p) => { p.blob(0, 0, 118, 72, { f: LILAC, dots: ORCHID, dr: 1.8, lw: 5 }); p.blob(0, 0, 94, 54, { f: FLUID, lw: 4 }); p.blob(0, 3, 52, 29, flat('#a5e4ff')); }); c.strokeStyle = '#fff'; for (let i = 0; i < 3; i++) { const q = frac(v.t * 0.7 + i / 3); c.globalAlpha = 0.9 * (1 - q); c.lineWidth = 6 * (1 - q) + 1; c.beginPath(); c.ellipse(0, 0, 18 + q * 70, 10 + q * 40, 0, 0, 7); c.stroke(); } c.globalAlpha = 1; });
}
/** Rocks are big round bacteria here. */
function dress(c: C2, v: View, _b: Look, race: Race, e: Ent): boolean {
  if (e.k !== 'pillar') return false; if (e.r >= 120) return true; const fear = race.me.mega > 0 ? clamp(1 - hypot(race.me.x - e.x, race.me.y - e.y) / 420) : 0;
  put(c, v, e.x, e.y, (e.r / 46) * (1 + sin(v.t * 30 + e.id) * 0.05 * fear), sin(v.t * 2 + e.id) * 0.04, () => coccus(c, e.id, v.boil + e.id)); return true;
}
/** What is left of them once a giant has gone by, and the mother of them all, who fills the neck from bank to bank. */
function bursts(c: C2, v: View, race: Race, t: number) { for (const s of splats) if (s.y > lowest(v) - 100 && t - s.t < 6) put(c, v, s.x, s.y, (s.r / 46) * min(1, (t - s.t) * 9), s.k, () => sprite(c, 'l02splat', 170, 170, 0, (p) => { for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; p.blob(cos(a) * 42, sin(a) * 40, 21 + (i % 3) * 4, 20 + (i % 2) * 5, flat('#ccd7ff')); if (i % 2) p.dot(cos(a + 0.4) * 76, sin(a + 0.4) * 74, 6, '#ccd7ff'); } p.blob(0, 0, 44, 42, flat('#e2e8ff')); for (let i = 0; i < 4; i++) p.blob(cos(i * 1.7) * 22, sin(i * 1.7) * 20, 7, 6, flat('#a9bbff')); })); }
function giantess(c: C2, v: View, race: Race) { race.level.near(lowest(v) - 220, highest(v) + 220, (e) => { if (e.k === 'pillar' && e.r >= 120) put(c, v, e.x, e.y, (e.r / 46) * (1 + sin(v.t * 2.2) * 0.012), sin(v.t * 2 + e.id) * 0.03, () => mother(c, v.boil)); }); }

/** Fluid all over the floor, under the arrows of the current. */
function fluid(c: C2, v: View, race: Race) {
  const y0 = lowest(v) - 60, y1 = highest(v) + 60; for (const b of race.level.bands) {
    if (b.k !== 'flow' || b.y1 < y0 || b.y0 > y1) continue; const a = max(y0, b.y0 - 40), z = min(y1, b.y1 + 50), st = 46, wob = (y: number, s: number) => sin(y / 57 + s * 2 + v.t * 3) * 7 + sin(y / 23 + s) * 4, r = (y: number) => (b.r + 13) * Math.sqrt(clamp(min((y - b.y0 + 50) / 110, (b.y1 + 60 - y) / 130)));
    c.beginPath(); for (let y = a; y < z + st; y += st) c.lineTo(X(v, bandX(b, clamp(y, b.y0, b.y1)) - r(y) - wob(y, 1)), Y(v, y)); for (let y = a + Math.ceil((z - a) / st) * st; y > a - st; y -= st) c.lineTo(X(v, bandX(b, clamp(y, b.y0, b.y1)) + r(y) + wob(y, -1)), Y(v, y)); c.closePath(); c.globalAlpha = 0.85; c.fillStyle = FLUID; c.fill(); c.globalAlpha = 1; c.strokeStyle = '#fff'; c.lineWidth = 5 * v.S; c.stroke();
    c.lineWidth = 4 * v.S; c.lineCap = 'round'; c.globalAlpha = 0.75; for (let i = floor(a / 90); i < z / 90; i++) { const y = i * 90 + ((v.t * 330) % 90); if (y < b.y0 + 20 || y > b.y1 - 60) continue; const x = X(v, bandX(b, y) + (n2(i - floor((v.t * 330) / 90), 7) - 0.5) * b.r * 1.5); c.beginPath(); c.moveTo(x, Y(v, y)); c.lineTo(x, Y(v, y + 34)); c.stroke(); } c.globalAlpha = 1;
  }
}

/** Filaments sprung from the spores: the ones that carry somebody, and the ones that have done their job and open into a rosette. */
function stems(c: C2, v: View, race: Race) {
  const t = race.t; for (const s of meadow(race).stems) {
    const age = s.r ? 0 : t - s.t, up = s.r ? s.z * LIFT : max(0, 40 * (1 - age * 3)), x0 = X(v, s.x0), y0 = Y(v, s.y0), x1 = X(v, s.x), y1 = Y(v, s.y + up), S = v.S, dy = y0 - y1; if (y1 > v.H + 80 || dy < 6) continue; const mx = (x0 + x1) / 2 + sin(s.id) * 34 * S, k = 1 - ease((age - 4) / 1);
    c.save(); c.globalAlpha = k; c.lineCap = 'round'; for (const [w, col] of [[25, INK], [16, ORCHID], [6, '#f3eaff']] as const) { c.strokeStyle = col; c.lineWidth = w * S; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(mx, (y0 + y1) / 2, x1, y1); c.stroke(); }
    const n = floor(dy / S / 105); for (let i = 1; i <= n; i++) { const f = i / (n + 1), q = 1 - f, x = q * q * x0 + 2 * f * q * mx + f * f * x1, y = q * q * y0 + 2 * f * q * ((y0 + y1) / 2) + f * f * y1, side = i % 2 ? 1 : -1; c.save(); c.translate(x, y); c.scale(S * side, S); c.rotate(-0.3 + sin(v.t * 5 + i) * 0.08); bud(c, i); c.restore(); }
    if (s.r) { c.translate(x1, y1 + 10 * S); c.scale(S, S); sprite(c, 'l02pad', 150, 120, v.boil, (p) => { for (const a of [0.25, PI - 0.25, 1.1, PI - 1.1]) rod(p, cos(a) * 36, sin(a) * 26, 26, 24, a, LILAC, 3.6); p.blob(0, 0, 27, 20, { f: '#fff3b8', lw: 3.6 }); }); }
    else { const z = min(1, age * 5) * (1 + max(0, 0.4 - age) * 1.2); c.translate(x1, y1); c.scale(S * z, S * z); c.rotate(sin(v.t * 3 + s.id) * 0.12); const q = abs(s.id) % 5; sprite(c, 'l02bloom' + q, 130, 130, v.boil, (p) => { rosette(p, 0, 0, 58, TINT[q], 3.8); calm(p, 0, -2, 1, true); }); }
    c.restore();
  }
}
/** A side shoot: a short thread and its bead, drawn from its foot to the right. */
const bud = (c: C2, k: number) => sprite(c, 'l02bud' + (abs(k) % 3), 90, 60, 0, (p) => { p.limb([[-40, 6], [-18, 6], [4, -5]], 8, PEARL, 3); bead(p, 15, -9, 14, [ROSE, '#fff3b8', '#cdb6ff'][abs(k) % 3], 3.2); });

/** The canal of the crypt shows under the floor while somebody is in it: a glow that runs along faster than anybody. */
function canal(c: C2, v: View, race: Race) {
  for (const [r, d] of meadow(race).digs) {
    const S = v.S, at = (y: number): P => [X(v, race.level.cx(y) + d.x * race.level.hw(y) * (1 - 0.35 * ease((y - d.y0) / 700)) + sin((y - d.y0) / 130) * 14), Y(v, y)], y0 = max(d.y0, lowest(v) - 60), y1 = min(d.y1, highest(v) + 60, d.y0 + 300 + (race.t - d.t) * 4200); c.save(); c.lineCap = c.lineJoin = 'round';
    for (const [w, col, a] of [[92, INK, 1], [81, LILAC, 1], [52, '#eadcff', 1], [9, '#fff', 0.8]] as const) { c.globalAlpha = a; c.strokeStyle = col; c.lineWidth = w * S; c.beginPath(); for (let y = y0; y < y1 + 40; y += 40) { const q = at(min(y, y1)); c.lineTo(q[0] - (w < 10 ? 31 * S : 0), q[1]); } c.stroke(); }
    c.fillStyle = LIT; for (let i = 0; i < 9; i++) { const y = r.y - 40 - i * 60; if (y < d.y0) break; const [x, z] = at(y); c.globalAlpha = 0.8 - i * 0.085; c.beginPath(); c.arc(x + sin(i * 2.4 + v.t * 9) * 11 * S, z, (12 - i) * S, 0, 7); c.fill(); }
    const [x, z] = at(r.y), q = S * (1 + sin(v.t * 40) * 0.08); c.globalAlpha = 1; c.translate(x, z); c.scale(q, q); sprite(c, 'l02glide', 130, 130, v.boil, (p) => { p.star(0, 0, 58, { ...flat('#ffe89a'), n: 10, in: 0.7 }); p.blob(0, 0, 33, 33, flat('#ffd04f')); p.blob(0, 0, 21, 21, flat('#fffbe0')); }); c.restore();
  }
}

// ------------------------------------------------------------------ the line of little ones
const spots = Array.from({ length: BROOD + 1 }, () => [0, 0, 1] as [number, number, number]);
function brood(c: C2, v: View, race: Race, path: readonly (readonly [number, number])[]): boolean {
  const m = race.me, g = meadow(race), n = m.babies, S = v.S * v.fat; if (g.digs.has(m)) return true; let count = 0; const down = view3 ? falling(m.y - g.strand.y0) : !!m.hop || m.mega > 0;
  const x0 = X(v, m.x), y0 = Y(v, m.y + m.z * LIFT); spots[0][0] = x0; spots[0][1] = y0 + 20 * S;
  if (m.dig > 0) { const [sx, sy] = standing(race.level, m); spots[0][0] = X(v, sx); spots[0][1] = Y(v, sy) + 24 * S; for (let i = 0; i < n; i++) { const q = spots[++count], lean = sin(v.t * 3 + i * 0.7) * (10 + i * 3); q[0] = spots[0][0] + lean * S; q[1] = spots[0][1] + (30 + i * 27) * S; q[2] = 1; } }
  else if (view3) { const s = m.y - g.strand.y0; let k = path.length - 1; for (let i = 0; i < n; i++) { const d = 44 + i * 29, y = m.y - 30 - d + 20; while (k > 0 && path[k][1] > y) k--; const off = path[k][0] - race.level.cx(path[k][1]) + sin(v.t * 13 - i * 1.1) * 6; if (!spot3(s - d, off, 16)) break; const q = spots[++count]; q[0] = px; q[1] = py; q[2] = clamp((pz * 400) / v.W / (v.S * 400 / v.W), 0.4, 2.4); } }
  else { let k = path.length - 1, gone = 0, want = 48; for (let i = 0; i < n; i++) { while (k > 0 && gone < want) { gone += hypot(path[k][0] - path[k - 1][0], path[k][1] - path[k - 1][1]); k--; } if (gone < want && i) break; const q = spots[++count]; q[0] = X(v, path[k][0] + sin(v.t * 13 - i * 1.1) * 7); q[1] = Y(v, path[k][1] + 20); q[2] = 1; want += 31; } }
  // The thread they all hold on to.
  c.save(); c.lineCap = c.lineJoin = 'round'; for (const [w, col] of [[7, INK], [3.4, PEARL]] as const) { c.strokeStyle = col; c.lineWidth = w * v.S; c.beginPath(); c.moveTo(spots[0][0], spots[0][1]); for (let i = 1; i <= count; i++) c.lineTo(spots[i][0], spots[i][1] - 4 * S); c.stroke(); } c.restore();
  const full = n >= BROOD; for (let i = count; i > 0; i--) { const [x, y, q] = spots[i], z = S * 0.94 * q; if (y > v.H + 60) continue; c.save(); c.translate(x, y - (down ? abs(sin(v.t * 14 + i)) * 7 * S : 0)); c.scale(z, z); c.rotate(sin(v.t * 13 - i * 1.1 + 1) * 0.22); bub(c, i - 1, down || full, floor(v.t * 7) + i); c.restore(); }
  return true;
}

// ------------------------------------------------------------------ rails: a thread of pearl that thickens ahead of whoever follows it
function pearly(c: C2, v: View, race: Race, q: Band): boolean {
  const me = race.me, riding = me.rail === q, tip = min(q.y1, max(q.y0 + 60, me.y + 470)), y0 = max(q.y0, lowest(v) - 40), y1 = min(tip, highest(v) + 40), S = v.S; c.save(); c.lineCap = c.lineJoin = 'round';
  // A fine thread shows the way first.
  if (q.y1 > lowest(v) && q.y0 < highest(v)) { c.beginPath(); for (let y = max(y0, tip - 20); y <= min(q.y1, highest(v) + 40); y += 30) c.lineTo(X(v, bandX(q, y)), Y(v, y)); c.strokeStyle = INK; c.lineWidth = 10 * S; c.stroke(); c.strokeStyle = PEARL; c.lineWidth = 5 * S; c.stroke(); }
  if (y1 > y0) {
    const st = 16, n0 = floor((y0 - q.y0) / st), n1 = Math.ceil((y1 - q.y0) / st), wob = (k: number) => sin(k * 0.5) * 12, f = (y: number) => clamp(min((y - q.y0) / 60, (tip - y) / 90)), run = (side: number, w: number, col: string, to = n1) => { c.strokeStyle = col; c.lineWidth = w * S; c.beginPath(); for (let k = n0; k <= to; k++) { const y = min(y1, q.y0 + k * st); c.lineTo(X(v, bandX(q, y) + side * wob(k) * f(y)), Y(v, y)); } c.stroke(); };
    c.globalAlpha = 0.45; run(0, 44, '#fff'); if (riding) run(0, 44, LIT, min(n1, Math.ceil((me.y - q.y0) / st))); c.globalAlpha = 1;
    for (let k = Math.ceil(n0 / 8) * 8; k < n1; k += 8) { const y = q.y0 + k * st, side = k % 16 ? 1 : -1, past = y < me.y && (riding || q.used || q.got > 0.7); put(c, v, bandX(q, y) + side * 13, y, f(y) * 0.72, side * (0.3 + sin(v.t * 4 + k) * 0.08), () => { c.scale(side, 1); if (past) bloomlet(c, k / 8, v.boil); else { c.translate(38, 0); bud(c, k / 8); } }); }
    run(-1, 17, INK); run(1, 17, INK); run(-1, 10.5, ORCHID); run(1, 10.5, PEARL); if (riding) run(1, 10.5, LIT, min(n1, floor((me.y - q.y0) / st)));
    if (tip < q.y1 && tip < highest(v) + 60) put(c, v, bandX(q, tip), tip, 1, sin(v.t * 9) * 0.2, () => sprite(c, 'l02tip', 70, 70, v.boil, (p) => p.star(0, 0, 26, { f: '#fff3b8', n: 4, in: 0.42, lw: 3.4 })));
  }
  c.restore(); if (q.y0 > lowest(v)) put(c, v, bandX(q, q.y0), q.y0, 1, 0, () => sprite(c, 'l02foot', 90, 70, v.boil, (p) => { p.blob(0, 0, 36, 24, { f: LILAC, dots: ORCHID, dr: 1.7, lw: 3.6 }); p.blob(0, 0, 21, 13, { f: PEARL, lw: 3 }); p.blob(0, 0, 9, 5.5, flat(ORCHID)); }));
  return true;
}
const bloomlet = (c: C2, k: number, boil: number) => sprite(c, 'l02bloomlet' + (abs(k) % 3), 80, 70, boil, (p) => rosette(p, 14, 0, 25, TINT[abs(k) % 3], 2.8, 6));

// ================================================================== the giant strand, in perspective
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
/** Puts the camera behind the player: `s` along the strand, `off` to the side. Nothing here remembers anything: same place, same picture. */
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
/** A flat piece of the floor, cut where it passes behind the camera. `n` corners in `rim`. Round ones are smoothed, unless they are cut. */
const rim = new Float64Array(16), edge = new Float64Array(40);
function patch(c: C2, n: number, fill: string, round: boolean): boolean {
  const { p, f } = eye, w = (x: number, y: number) => (x - p[0]) * f[0] + (y - p[1]) * f[1] - p[2] * f[2] - 40; let m = 0, cut = false; const add = (x: number, y: number) => { if (shoot(x, y, 0)) { edge[m++] = px; edge[m++] = py; } };
  for (let i = 0; i < n; i++) { const ax = rim[i * 2], ay = rim[i * 2 + 1], j = (i + 1) % n, bx = rim[j * 2], by = rim[j * 2 + 1], a = w(ax, ay), b = w(bx, by); if (a > 0) add(ax, ay); else cut = true; if (a > 0 !== b > 0) { const k = a / (a - b); add(ax + (bx - ax) * k, ay + (by - ay) * k); } }
  if (m < 6) return false; c.beginPath();
  if (cut || !round) for (let i = 0; i < m; i += 2) c.lineTo(edge[i], edge[i + 1]); else for (let i = 0; i <= m; i += 2) { const a = i % m, b = (i + 2) % m, x = (edge[a] + edge[b]) / 2, y = (edge[a + 1] + edge[b + 1]) / 2; if (i) c.quadraticCurveTo(edge[a], edge[a + 1], x, y); else c.moveTo(x, y); }
  c.closePath(); c.fillStyle = fill; c.fill(); return true;
}
const PADS = ['#c6aef4', '#f9c0da', '#7fd6b8', '#ffdf9a', '#a9dcf6', '#e3d2ff'], RODS = ['#8d68d6', '#ffffff', '#2f9c86', '#ef9a4a', '#4a8fe0', '#e8689f'];
/** Six outlines for the colonies, eight corners each. */
const LOBES = new Float64Array(96).map((_, i) => { const t = ((i >> 1) / 8) * TAU, k = 0.94 + 0.3 * n2(i >> 1, 12); return (i % 2 ? sin(t) : cos(t)) * k; });
const CELL = 620, dash = [0.1, 4], solid: number[] = [];
/** The flora from above: round colonies of every colour, their rods the size of a pinhead, and the current everybody came with. */
function ground(c: C2) {
  below(c, 0, '#b9f0da'); below(c, 0.1, '#a9e8cf'); below(c, 0.3, '#9be0c4'); const i0 = Math.round(eye.p[0] / CELL), j0 = Math.round(eye.p[1] / CELL), R = 6; c.lineCap = 'round';
  for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) {
    const a = i0 + i, b = j0 + j, h = a * 37 + b * 101, q = n2(h, 3); if (hypot(i, j) > R + 0.3 || q < 0.16) continue; const x = (a + (n2(h, 8) - 0.5) * 0.3) * CELL, y = (b + (n2(h, 9) - 0.5) * 0.3) * CELL, w = CELL * (0.32 + 0.2 * n2(h, 5)), k = floor(n2(h, 4) * 6), d = far(x, y, 0); if (d > 1300 && (!shoot(x, y, 0) || px < -500 || px > eye.W + 500 || py < -500 || py > eye.H + 700)) continue;
    for (let n = 0; n < 8; n++) { const o = ((abs(h) % 6) * 8 + n) * 2; rim[n * 2] = x + LOBES[o] * w; rim[n * 2 + 1] = y + LOBES[o + 1] * w; } if (!patch(c, 8, PADS[k], true)) continue;
    const t = n2(h, 6) * PI, ux = cos(t), uy = sin(t), rows = d > 2600 ? 3 : 4, one = d > 1500; c.strokeStyle = RODS[k]; const paint = (s: number) => { c.lineWidth = max(1.6, 40 * s); dash[0] = 34 * s; dash[1] = max(3.4, 88 * s); c.setLineDash(dash); c.stroke(); }; let sum = 0, got = 0; if (one) c.beginPath(); // from afar, a whole colony takes a single stroke
    for (let n = 0; n < rows; n++) { const o = ((n + 0.5) / rows - 0.5) * w * 1.7, e = Math.sqrt(max(0, w * w - o * o)) * 0.82; if (!one) c.beginPath(); if (!shoot(x - uy * o - ux * e, y + ux * o - uy * e, 0)) continue; const x0 = px, y0 = py, s0 = pz; if (!shoot(x - uy * o + ux * e, y + ux * o + uy * e, 0)) continue; c.moveTo(x0, y0); c.lineTo(px, py); if (one) { sum += (s0 + pz) / 2; got++; } else paint((s0 + pz) / 2); } if (got) paint(sum / got); c.setLineDash(solid);
  }
  for (const [w, col] of [[205, '#fff'], [180, FLUID]] as const) { rim[0] = rim[6] = -w; rim[2] = rim[4] = w; rim[1] = rim[3] = -3600; rim[5] = rim[7] = 40; patch(c, 4, col, false); }
}
/** Things standing about or drifting, seen from afar. Heights and places in units of the track. */
interface Prop { k: string; x: number; y: number; z: number; s: number }
const PROPS: Prop[] = [], HILLS: Prop[] = [], land = [end.p[0] + (end.t[0] / RUN) * FLIGHT * RUN, end.p[1] + (end.t[1] / RUN) * FLIGHT * RUN];
for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU + 0.2; HILLS.push({ k: 'hill' + (i % 3), x: cos(a) * 9000 + KNOTS[KNOTS.length >> 1].p[0], y: sin(a) * 9000 + KNOTS[KNOTS.length >> 1].p[1], z: 260, s: 9 }); }
for (let i = 0; i < 26; i++) { const a = n2(i, 21) * TAU, d = 700 + n2(i, 22) * 2600, q = KNOTS[floor(n2(i, 23) * (KNOTS.length - 1))]; PROPS.push({ k: 'tree' + (i % 3), x: q.p[0] + cos(a) * d, y: q.p[1] + sin(a) * d, z: 0, s: 1.5 + n2(i, 24) }); }
for (let i = 0; i < 30; i++) { const a = n2(i, 31) * TAU, d = 520 + n2(i, 32) * 2400, q = KNOTS[floor((0.12 + 0.8 * (i / 30)) * (KNOTS.length - 1))]; PROPS.push({ k: 'foam' + (i % 3), x: q.p[0] + cos(a) * d, y: q.p[1] + sin(a) * d, z: max(900, q.p[2] + (n2(i, 33) - 0.6) * 900), s: 1.4 + n2(i, 34) * 1.4 }); }
// Spores adrift, all the way along the crest and down the last bend: slow lanterns, close enough to touch.
for (const [s, o, z, k] of [[TOP + 330, 270, 30, 1.25], [TOP + 60, -330, 90, 1.5], [CREST - 500, -420, 60, 1.3], [TOP + 700, -520, -40, 1.7], [HELIX + 500, 430, 150, 1.5], [HELIX + 1500, 460, 120, 1.7], [SPIRAL + 900, 460, 240, 1.3]]) { const q = KNOTS[floor(s / RS)], l = hypot(q.r[0], q.r[1]) || 1; PROPS.push({ k: 'float' + (PROPS.length % 3), x: q.p[0] + (q.r[0] / l) * o, y: q.p[1] + (q.r[1] / l) * o, z: q.p[2] + z, s: k }); }
for (let i = 0; i < 9; i++) PROPS.push({ k: 'round', x: land[0] + (n2(i, 41) - 0.5) * 900, y: land[1] + (n2(i, 42) - 0.3) * 900, z: 0, s: 1.1 });
const EGG3: Prop = { k: 'egg', x: land[0] + end.t[0] * 4200, y: land[1] + end.t[1] * 4200, z: 0, s: 5.4 };
const floating = (f: string, g: string) => ({ w: 170, h: 280, base: 0, f: (p: Pen) => { for (const s of [-1, 0, 1]) { const l: P[] = [[s * 18, -20], [s * 26 - 6, 26], [s * 22 + 7, 66], [s * 30, 104 - abs(s) * 16]]; p.limb(l, 5, PEARL, 2.6); bead(p, s * 30, 110 - abs(s) * 16, 9, g, 3); } p.blob(0, -70, 60, 58, { f, lw: 5, n: 12 }); p.blob(0, -70, 44, 42, { s: '#fff', lw: 3.4, a: 0.7 }); p.blob(-24, -98, 15, 9, { ...flat('#fff'), rot: -0.6 }); calm(p, 0, -66, 2, true); } });
/** `base`: the drawing stands on its lower edge. */
const DRAW: Record<string, { w: number; h: number; base: number; f(p: Pen): void }> = {
  hill0: { w: 260, h: 120, base: 0, f: (p) => { p.shape([[-120, 50], [-80, -6], [-20, -38], [50, -22], [120, 50]], flat('#bda6f0')); } }, hill1: { w: 260, h: 120, base: 0, f: (p) => { p.shape([[-120, 50], [-50, -30], [10, -10], [70, -44], [120, 50]], flat('#cbb7f7')); } }, hill2: { w: 260, h: 120, base: 0, f: (p) => { p.shape([[-120, 50], [-60, -16], [0, -46], [66, -18], [120, 50]], flat('#b098e8')); } },
  tree0: { w: 130, h: 170, base: 1, f: (p) => { p.limb([[0, 78], [4, 48], [0, 14]], 11, LILAC, 3.4); for (const [x, y, r, f] of [[-28, 6, 22, PEACH], [27, 4, 22, HONEY], [0, 14, 20, HONEY], [-16, -26, 24, HONEY], [18, -28, 23, PEACH], [0, -54, 18, '#ffe79c']] as const) bead(p, x, y, r, f, 3.8); } },
  tree1: { w: 130, h: 170, base: 1, f: (p) => { p.limb([[0, 78], [-4, 40], [0, 0]], 10, LILAC, 3.4); rosette(p, 0, -28, 54, ROSE, 3.8, 8); } },
  tree2: { w: 130, h: 170, base: 1, f: (p) => { rod(p, -2, 56, 24, 23, 1.5, '#8a72dc', 3.8); rod(p, 2, 14, 24, 23, 1.7, '#b79bff', 3.8); rod(p, -26, -22, 24, 21, 1.05, '#cdb6ff', 3.8); rod(p, 26, -24, 24, 21, 2.1, '#cdb6ff', 3.8); rod(p, 1, -52, 24, 21, 1.55, '#e3d4ff', 3.8); } },
  foam0: { w: 260, h: 130, base: 0, f: (p) => foam(p, [[-66, 12, 30], [-16, -10, 45], [44, 6, 34], [84, 22, 18]]) }, foam1: { w: 260, h: 130, base: 0, f: (p) => foam(p, [[-80, 16, 20], [-38, 2, 34], [26, -10, 44], [76, 16, 25]]) }, foam2: { w: 260, h: 130, base: 0, f: (p) => foam(p, [[-44, 6, 38], [18, -14, 28], [56, 12, 34], [8, 30, 16]]) },
  float0: floating('#ffc3dd', '#fff3b8'), float1: floating('#a9e6ff', ROSE), float2: floating('#ffe08a', '#cdb6ff'), round: { w: 130, h: 130, base: 1, f: () => {} },
  egg: { w: 300, h: 300, base: 1, f: (p) => { for (let i = 0; i < 16; i++) p.blob(cos(i * 0.3927) * 92, 28 + sin(i * 0.3927) * 92, 23, 23, { f: '#ff9ec4', lw: 4 }); p.blob(0, 28, 88, 88, { f: YOLK[0][0], lw: 5, n: 14, w: 0.01 }); for (const s of [-1, 1]) p.line([[s * 30 - 14, 30], [s * 30, 38], [s * 30 + 14, 30]], 5); p.blob(0, 60, 8, 7, { f: '#9c3a4a', lw: 3.4 }); for (let i = -2; i <= 2; i++) rosette(p, sin(i * 0.42) * 84, 28 - cos(i * 0.42) * 84, i ? 24 : 31, TINT[i + 2], 3.2, 6); } },
};
/** Bubbles in a bunch, see-through but for their shine. */
function foam(p: Pen, l: number[][]) { for (const [x, y, r] of l) { p.blob(x, y, r, r, { f: '#f4fbff', lw: 4, n: 10, w: 0.02 }); p.blob(x + r * 0.12, y + r * 0.14, r * 0.7, r * 0.68, flat('#ddefff')); p.blob(x - r * 0.36, y - r * 0.4, r * 0.24, r * 0.15, { ...flat('#fff'), rot: -0.7 }); } }
function prop(c: C2, q: Prop, boil: number, t: number, roll: number) {
  const d = DRAW[q.k]; if (!shoot(q.x, q.y, q.z)) return; const z = pz * q.s, R = max(d.w, d.h) * z; if (R < 5 || px < -R || px > eye.W + R || py < -R || py > eye.H + R || z > 5) return; const air = q.k[0] === 'f', mist = air ? clamp((2.1 - z) / 0.8) : 1; if (mist <= 0) return; /* foam and lanterns thin out as one goes through them */ c.save(); c.globalAlpha = mist; c.translate(px, py); c.rotate(roll); c.scale(z, z); if (d.base) c.translate(0, -d.h * 0.46);
  if (q.k === 'round') coccus(c, 1, boil); else { if (q.k.startsWith('float')) { c.translate(0, sin(t * 1.3 + q.x) * 14); c.rotate(sin(t * 0.9 + q.y) * 0.09); } sprite(c, 'l02p' + q.k, d.w, d.h, q.k.startsWith('hill') || q.k.startsWith('tree') ? 0 : boil, d.f); } c.restore();
}

// ---- the strand itself
/** Mother-of-pearl: the colour turns slowly along the way, from aqua to pink and back, a light band and a darker one in turn. Upper side, then lower side. */
const PEARLS = Array.from({ length: 48 }, (_, i) => `hsl(${Math.round(262 + 74 * sin((i / 48) * TAU))} 92% ${i % 4 < 2 ? 91 : 87}%)`), SHELLS = Array.from({ length: 48 }, (_, i) => `hsl(${Math.round(262 + 60 * sin((i / 48) * TAU))} 58% ${i % 4 < 2 ? 70 : 66}%)`);
const HALF = 142, SEG = 3, SEGS = floor((KNOTS.length - 1) / SEG);
/** The central trunk, that the whole climb goes round: strands twisted into one. */
const TRUNK = (() => { const k = KNOTS[floor(SPIRAL / RS)], r = (3600 * cos(0.68)) / 8.2, l = hypot(k.r[0], k.r[1]) || 1; return { x: k.p[0] - (k.r[0] / l) * r, y: k.p[1] - (k.r[1] / l) * r, top: KNOTS[floor(CREST / RS)].p[2] + 260 }; })(), SLICE = 230, SLICES = Math.ceil(TRUNK.top / SLICE);
/** Everything there is to paint, from the back to the front. The list is made once and used again for each picture. */
interface Job { z: number; k: number; i: number }
const jobs: Job[] = Array.from({ length: SEGS + SLICES + PROPS.length + 64 }, () => ({ z: -1, k: 0, i: 0 })); let used = 0; const things: Ent[] = [], crew: Racer[] = [];
const job = (z: number, k: number, i: number) => { if (used < jobs.length) { const j = jobs[used++]; j.z = z; j.k = k; j.i = i; } };
/** Ink never gets thinner than a hair, nor thicker than a finger. */
const line = (w: number, top: number) => clamp(w, 1.1, (top * eye.W) / 390), corner = new Float64Array(8), near = new Float64Array(3), away = new Float64Array(3);
function segment(c: C2, i: number, race: Race, v: View, s0: number) {
  const a = KNOTS[i * SEG], b = KNOTS[min(KNOTS.length - 1, (i + 1) * SEG)], q = corner; let w = 0;
  // Its two sides, each cut where it passes under the camera.
  for (const o of [-HALF, HALF]) {
    let d0 = 0, d1 = 0; for (let j = 0; j < 3; j++) { near[j] = a.p[j] + a.r[j] * o; away[j] = b.p[j] + b.r[j] * o; d0 += (near[j] - eye.p[j]) * eye.f[j]; d1 += (away[j] - eye.p[j]) * eye.f[j]; } if (d0 < 27 && d1 < 27) return;
    const f0 = d0 < 27 ? (27 - d0) / (d1 - d0) : 0, f1 = d1 < 27 ? (27 - d0) / (d1 - d0) : 1; for (const [f, n] of o < 0 ? [[f0, 0], [f1, 6]] : [[f0, 2], [f1, 4]]) { if (!shoot(near[0] + (away[0] - near[0]) * f, near[1] + (away[1] - near[1]) * f, near[2] + (away[2] - near[2]) * f)) return; q[n] = px; q[n + 1] = py; w += pz / 4; }
  }
  if (max(q[0], q[2], q[4], q[6]) < -30 || min(q[0], q[2], q[4], q[6]) > eye.W + 30 || max(q[1], q[3], q[5], q[7]) < -30 || min(q[1], q[3], q[5], q[7]) > eye.H + 30) return;
  const above = (k: Knot) => (eye.p[0] - k.p[0]) * k.u[0] + (eye.p[1] - k.p[1]) * k.u[1] + (eye.p[2] - k.p[2]) * k.u[2] > 0, top = above(a);
  // A thread and its bead on either side, now and then, that sway as one goes by.
  if (i % 5 === 1 && w > 0.09) {
    const side = i % 2 ? 1 : -1, lift = 30 * sin(v.t * 3 + i), e = (o: number, d: number, up: number) => shoot(a.p[0] + a.r[0] * side * o + a.t[0] * d + a.u[0] * up, a.p[1] + a.r[1] * side * o + a.t[1] * d + a.u[1] * up, a.p[2] + a.r[2] * side * o + a.t[2] * d + a.u[2] * up);
    if (e(HALF - 6, 0, 0)) { const x0 = px, y0 = py; if (e(HALF + 66, -6, 12)) { const x1 = px, y1 = py; if (e(HALF + 128, 52, 12 + lift)) { c.lineCap = 'round'; for (const [lw, col] of [[19, INK], [11, top ? PEARL : LILAC]] as const) { if (lw < 19 && w < 0.16) break; c.strokeStyle = col; c.lineWidth = line(lw * w, lw); c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(x1, y1, px, py); c.stroke(); } c.save(); c.translate(px, py); c.scale(pz, pz); sprite(c, 'l02lamp' + (i % 3), 70, 70, 0, (p) => bead(p, 0, 0, 27, [ROSE, '#ffe79c', MINT][i % 3], 4.4)); c.restore(); } } }
  }
  // A little longer than it is, so that no seam shows.
  for (let n = 0; n < 2; n++) for (const [g, h] of ENDS) { const d = (q[h + n] - q[g + n]) * 0.05; q[g + n] -= d; q[h + n] += d; }
  c.beginPath(); c.moveTo(q[0], q[1]); c.lineTo(q[2], q[3]); c.lineTo(q[4], q[5]); c.lineTo(q[6], q[7]); c.closePath(); c.fillStyle = (top ? PEARLS : SHELLS)[i % 48]; c.fill();
  const m = (f: number, g: number) => q[g] + (q[g + 2] - q[g]) * f, n = (f: number, g: number) => q[6 + g] + (q[4 + g] - q[6 + g]) * f; // across the near edge, across the far edge
  const strip = (f0: number, f1: number, col: string) => { c.fillStyle = col; c.beginPath(); c.moveTo(m(f0, 0), m(f0, 1)); c.lineTo(m(f1, 0), m(f1, 1)); c.lineTo(n(f1, 0), n(f1, 1)); c.lineTo(n(f0, 0), n(f0, 1)); c.closePath(); c.fill(); };
  if (w < 0.07) { /* too far to tell */ } else if (top) { strip(0.03, 0.1, '#fff'); if (w > 0.12) { strip(0.46, 0.54, 'rgba(255,255,255,.65)'); strip(0.88, 0.97, 'rgba(150,110,220,.28)'); } } else strip(0.4, 0.6, '#c3aef0');
  c.strokeStyle = INK; c.lineWidth = line(8 * w, 6.5); c.lineCap = 'round'; c.beginPath(); c.moveTo(q[0], q[1]); c.lineTo(q[6], q[7]); c.moveTo(q[2], q[3]); c.lineTo(q[4], q[5]); if (top !== above(b)) { c.moveTo(q[6], q[7]); c.lineTo(q[4], q[5]); } /* the fold of a loop, seen from outside */ c.stroke();
  if (!top || w < 0.16) return; const s = i * SEG * RS, y0 = race.level.len && meadow(race).strand.y0 + s;
  for (const b2 of race.level.bandsNear(y0 + 30)) { const cx = race.level.cx(y0);
    if (b2.k === 'rail') { const riding = race.me.rail === b2, near = abs(s - s0 - 120) < 500; if (!near) { c.strokeStyle = DEEP; c.lineWidth = max(1, 7 * w); c.beginPath(); for (let e = 0; e <= 1; e++) { const y = y0 + e * 60; if (spot3(s + e * 60, bandX(b2, clamp(y, b2.y0, b2.y1)) - cx, 5)) c.lineTo(px, py); } c.stroke(); continue; }
      for (const g of [-1, 1]) for (const [lw, col] of [[14, INK], [8, riding && s < s0 ? LIT : g > 0 ? ORCHID : PEARL]] as const) { c.strokeStyle = col; c.lineWidth = line(lw * w, lw * 1.25); c.beginPath(); for (let e = 0; e <= 3; e++) { const y = y0 + e * 20; if (spot3(s + e * 20, bandX(b2, clamp(y, b2.y0, b2.y1)) - cx + g * sin(y / 34) * 12, 7)) c.lineTo(px, py); } c.stroke(); } if (i % 3 === 0 && spot3(s + 30, bandX(b2, clamp(y0 + 30, b2.y0, b2.y1)) - cx + 16, 8)) { c.save(); c.translate(px, py); c.scale(pz * 0.7, pz * 0.7); bloomlet(c, i / 3, v.boil); c.restore(); } }
    else if (b2.k === 'flow') { const e = frac(v.t * 5) * 60; for (const g of w < 0.34 ? [0] : [-1, 1]) { const y = clamp(y0 + e, b2.y0, b2.y1), o = bandX(b2, y) - cx + g * 30; c.strokeStyle = FLUID2; c.lineWidth = line(9 * w, 9); c.beginPath(); let ok = 0; for (const [dx, dy] of CHEV) if (spot3(s + e + dy, o + dx, 5)) { c.lineTo(px, py); ok++; } if (ok === 3) c.stroke(); } } }
}
const ENDS = [[0, 6], [2, 4]] as const, CHEV = [[-22, -14], [0, 14], [22, -14]] as const;
function slice(c: C2, i: number) {
  const z0 = i * SLICE, z1 = min(TRUNK.top, z0 + SLICE + 6), w = 84 - 40 * (z0 / TRUNK.top); if (!shoot(TRUNK.x, TRUNK.y, z0)) return; const x0 = px, y0 = py, s = pz; if (!shoot(TRUNK.x, TRUNK.y, z1)) return; const x1 = px, y1 = py, dx = x1 - x0, dy = y1 - y0, l = hypot(dx, dy) || 1; if (max(x1, x0) < -200 || min(x1, x0) > eye.W + 200) return; c.lineCap = 'butt';
  /** `q`: from the left edge (-1) to the right one (1). `f`: from the foot of the slice to its top. */ const nx = (-dy / l) * w * s, ny = (dx / l) * w * s, to = (q: number, f: number) => [x0 + dx * f - nx * q, y0 + dy * f - ny * q] as const, along2 = (q: number, lw: number, col: string) => { c.strokeStyle = col; c.lineWidth = lw * s; c.beginPath(); c.moveTo(...to(q, 0)); c.lineTo(...to(q, 1)); c.stroke(); };
  along2(0, w * 2.24, INK); along2(0, w * 2, '#cbb2f8'); along2(0.55, w * 0.9, ORCHID); along2(-0.5, w * 0.42, '#f1e7ff');
  // The strands go round, one turn after the other.
  if (s > 0.2) for (const f of [0, 0.5]) { c.strokeStyle = DEEP; c.lineWidth = 9 * s; c.beginPath(); c.moveTo(...to(-1, f)); c.quadraticCurveTo(...to(0.1, f + 0.12), ...to(1, f + 0.5)); c.stroke(); }
  const side = i % 2 ? 1 : -1, m = to(side, 0.5); c.save(); c.translate(m[0], m[1]); c.rotate(Math.atan2(dx, -dy)); c.scale(s * 2.4 * side, s * 2.4); c.translate(38, 0); bud(c, i); c.restore();
}
/** The player's place on the screen, in the picture of the strand. */
const scene3 = (race: Race) => { const g = meadow(race), m = race.me; return m.dig <= 0 && m.y >= g.strand.y0 && m.y < g.strand.y1 + 640; };
const fake: View = { W: 0, H: 0, S: 1, camX: 0, camY: 0, boil: 0, t: 0, anchor: 1, fat: 1 };
function ride(c: C2, v: View, race: Race, t: number): boolean {
  view3 = scene3(race); if (!view3) return false; const g = meadow(race), me = race.me, L = race.level, s = me.y - g.strand.y0, off = me.x - L.cx(me.y); look(s, off, v.W, v.H);
  // Whoever has not moved the camera (the pictures of the menus) gets the same view, wherever the player is.
  spot3(s, off, 16); eye.cx += X(v, me.x) - px; eye.cy += Y(v, me.y) - py; const roll = Math.atan2(eye.r[2], eye.u[2]);
  c.fillStyle = '#9f89ee'; c.fillRect(0, 0, v.W, v.H); below(c, -0.42, '#b3a0f5'); below(c, -0.2, '#cbb9fb'); below(c, -0.07, '#ecdeff'); for (const h of HILLS) prop(c, h, 0, v.t, roll); ground(c); prop(c, EGG3, v.boil, v.t, roll);
  used = 0; things.length = crew.length = 0; for (let i = 0; i < SEGS; i++) { const k = KNOTS[i * SEG + 1]; job(far(k.p[0], k.p[1], k.p[2]), 0, i); } for (let i = 0; i < SLICES; i++) job(far(TRUNK.x, TRUNK.y, (i + 0.5) * SLICE), 1, i); PROPS.forEach((q, i) => job(far(q.x, q.y, q.z), 2, i));
  L.near(me.y - 250, me.y + 2300, (e) => { if ((e.k !== 'ring' && e.k !== 'baby') || e.y > g.strand.y1) return; along(e.y - g.strand.y0, T); things.push(e); job(far(T.p[0], T.p[1], T.p[2]) - 55, 3, things.length - 1); });
  for (const r of race.racers) if (r !== me && r.dig <= 0 && r.y > me.y - 130 && r.y < me.y + 4200) { along(r.y - g.strand.y0, T); crew.push(r); job(far(T.p[0], T.p[1], T.p[2]) - 60, 4, crew.length - 1); }
  for (let i = used; i < jobs.length; i++) jobs[i].z = -1; jobs.sort((a, b) => b.z - a.z);
  for (const j of jobs) {
    if (j.z < 0) break; if (j.k === 0) segment(c, j.i, race, v, s); else if (j.k === 1) slice(c, j.i); else if (j.k === 2) prop(c, PROPS[j.i], v.boil + j.i, v.t, roll);
    else if (j.k === 3) { const e = things[j.i]; if (!spot3(e.y - g.strand.y0, e.x - L.cx(e.y), 26) || pz > 4) continue; fake.W = px * 2; fake.H = py; fake.S = pz; fake.camX = e.x; fake.camY = e.y; fake.boil = v.boil; fake.t = v.t; if (e.k === 'baby') { c.save(); c.translate(px, py); c.scale(pz * 1.2, pz * 1.2); c.rotate(sin(v.t * 6 + e.id) * 0.2); bub(c, e.id, false, v.boil + e.id); c.restore(); } else thing(c, fake, L.world.look, race, e, t); }
    else { const r = crew[j.i], o = r.x - L.cx(r.y); if (!spot3(r.y - g.strand.y0, o, 4) || pz > 4) continue; c.globalAlpha = 0.28; c.fillStyle = INK; c.beginPath(); c.ellipse(px, py, 24 * pz, 11 * pz, 0, 0, 7); c.fill(); c.globalAlpha = 1; spot3(r.y - g.strand.y0, o, 22); const z = pz * 1.12; c.save(); c.translate(px, py); c.scale(z, z); drawSwimmer(c, { skin: r.skin, genome: r.genome, phase: r.phase, drive: r.drive, lean: r.lean, rush: r.rush, mood: r.stun > 0 ? 'hurt' : 'happy', t: v.t, boil: v.boil }); c.restore(); }
  }
  // Wind, once it goes down.
  const f = clamp((me.v - 800) / 700) * (falling(s) || s > RIDE_LEN ? 1 : 0.35); if (f > 0.05) { c.strokeStyle = '#fff'; c.lineCap = 'round'; for (let i = 0; i < 16; i++) { const a = i * 2.39996, q = frac(v.t * (1.7 + (i % 5) * 0.2) + i * 0.317), r0 = (0.24 + 0.5 * q) * v.H, l = (0.05 + 0.13 * f) * v.H * q; c.globalAlpha = 0.6 * f * (1 - q); c.lineWidth = 2 + 4 * q; c.beginPath(); c.moveTo(v.W / 2 + cos(a) * r0, v.H * 0.5 + sin(a) * r0); c.lineTo(v.W / 2 + cos(a) * (r0 + l), v.H * 0.5 + sin(a) * (r0 + l)); c.stroke(); } c.globalAlpha = 1; }
  return true;
}

/** Before the climb: a rosette opens, threads run towards it from everywhere, and the giant strand uncoils out of it, turn after turn. */
function rise(c: C2, v: View, race: Race) {
  const g = meadow(race), y0 = g.strand.y0, me = race.me, d = me.y - (y0 - 1250), f = ease(d / 900); if (d < -200 || me.y > y0 + 40 || view3) return; const x = race.level.cx(y0 + 40), shake = sin(v.t * 60) * 4 * clamp(d / 300 + 0.4), S = v.S, Y0 = y0 + 40;
  put(c, v, x + shake, Y0, 1.1 + 0.6 * f, 0, () => sprite(c, 'l02root', 380, 260, v.boil, (p) => { for (const [a, b, q] of [[-184, -64, 14], [184, -46, -12], [-180, 62, -14], [182, 74, 12]]) p.limb([[a, b], [a * 0.8, b * 0.7 + q], [a * 0.62, b * 0.5], [a * 0.42, b * 0.4]], 9, PEARL, 3.4); rosette(p, 0, 0, 118, LILAC, 5, 12); p.blob(0, 0, 45, 45, { f: '#fff3b8', lw: 4.6 }); })); if (f < 0.04) return;
  const tall = 1500 * f, st = 26, n = floor(tall / st), spin = v.t * 5; c.save(); c.lineCap = c.lineJoin = 'round';
  for (const [k, col] of [[0, ORCHID], [1, ROSE], [2, PEARL]] as const) { const at = (i: number): P => { const h = i * st; return [X(v, x + shake * 0.5 + sin(h / 120 + k * 2.1 - spin) * (16 + 66 * f * (0.35 + h / 1500))), Y(v, Y0 + h)]; }; for (const [w, s] of [[46, INK], [33, col], [8, 'rgba(255,255,255,.7)']] as const) { c.strokeStyle = s; c.lineWidth = w * (0.55 + 0.45 * f) * S; c.beginPath(); for (let i = 0; i <= n; i++) c.lineTo(...at(i)); c.stroke(); } }
  c.restore(); for (let i = 0; i < 9; i++) { const q = frac(v.t * 0.9 + i / 9), a = i * 2.4 + v.t; put(c, v, x + cos(a) * (70 + 150 * q), Y0 + q * tall, (1.1 - q * 0.5) * f, 0, () => sprite(c, 'l02lamp' + (i % 3), 70, 70, 0, (p) => bead(p, 0, 0, 27, [ROSE, '#ffe79c', MINT][i % 3], 4.4))); }
}
/** Bubbles rise all over the picture: `q` from 0 (none) to 1 (nothing else). `warm`: lit by the golden hour. */
function foamy(c: C2, v: View, q: number, warm: boolean) {
  if (q <= 0) return; const { W, H } = v, f = ease(q), R = W * 0.36; if (f > 0.6) { c.globalAlpha = (f - 0.6) / 0.4; c.fillStyle = warm ? '#fff3c8' : '#efe4ff'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
  for (let i = 0; i < 34; i++) { const m = (i * 11) % 34, x = ((m * 0.618) % 1) * W * 1.1 - W * 0.05, y = H * (1.12 - (m / 33) * 1.24), z = clamp(f * 2.1 - (1 - y / H) * 0.9, 0, 1.12) * (0.4 + 0.85 * n2(i, 5) ** 2 + (i < 10 ? 0.35 : 0)); if (z < 0.03) continue; c.save(); c.translate(x + sin(v.t * 3 + i) * 6, y - (1 - f) * 40); c.scale((z * R) / 90, (z * R) / 90); const k = (i % 3) + (warm ? 3 : 0); sprite(c, 'l02bubble' + k, 200, 200, 0, (p) => { p.blob(0, 0, 88, 88, { f: ['#dcf3ff', '#eee2ff', '#ffe6f2', '#fff6d6', '#ffe9b0', '#ffe6f2'][k], lw: 4, n: 14, w: 0.012 }); p.blob(8, 10, 66, 65, { s: '#fff', lw: 5, a: 0.75 }); p.blob(-38, -44, 22, 12, { ...flat('#fff'), rot: -0.75 }); }, 1.2); c.restore(); }
}

/** The golden drop, up there. */
function golden(c: C2, v: View, race: Race) {
  const g = meadow(race), y0 = g.strand.y1, y = y0 + FLIGHT * GOLDEN, me = race.me; if (g.gold > 0 || me.y < y0 + 400) return; const L = race.level, x = me.x + (L.cx(y) - me.x) * clamp((y - me.y) / 700); put(c, v, x, y + 110, 3.4 + sin(v.t * 9) * 0.2, v.t * 0.9, () => { c.globalAlpha = 0.8; sprite(c, 'l02glow', 130, 130, 0, (p) => { p.star(0, 0, 60, { ...flat('#fff8c4'), n: 12, in: 0.55 }); }); }); put(c, v, x, y + 110 + sin(v.t * 5) * 8, 1.35, sin(v.t * 4) * 0.08, () => bigDrop(c, v.boil));
}

// ------------------------------------------------------------------ the Egg of the flora
/** Its colours, layer after layer. */
const YOLK: [string, string, string][] = [['#c4f3d8', '#96dfba', '#effff6'], ['#ffe08a', '#ffc04a', '#fff3c4'], ['#ffad88', '#ff8562', '#ffdcc6']];
function host(c: C2, v: View, race: Race) {
  const L = race.level, me = race.me; if (highest(v) < L.len - 80) return; const x = L.cx(L.len), y = L.len + 440, won = me.fin !== null, heat = race.woke === null ? 0 : won ? 3 : floor(min(2.99, max(0, me.dig) * 3)), S = v.S, age = won ? race.t - me.fin! : 0;
  // It holds on with everything it has, by strands that give way one by one.
  c.save(); c.lineCap = c.lineJoin = 'round'; for (let i = 0; i < 8; i++) { const s = i % 2 ? 1 : -1, k = i >> 1, a = s * (0.5 + k * 0.27), grow = clamp((race.woke === null ? 0.25 : 0.5) + heat * 0.3 - k * 0.08), out = won ? 0.35 : 1, r0 = 372, r1 = r0 + 40 + 190 * grow * out, w = 24 - k * 3, j = sin(v.t * 2.4 + i) * 4, P0 = (r: number, b: number): P => [X(v, x + sin(b) * r), Y(v, y - cos(b) * r)], p = P0(r0, a), q = P0((r0 + r1) / 2, a + s * 0.09 + j * 0.002), e = P0(r1, a - s * 0.03 + j * 0.003), f = P0((r0 + r1) / 2 + 60 * grow, a + s * 0.24); for (const [lw, col] of [[w + 9, INK], [w, k % 2 ? LILAC : PEARL]] as const) { c.strokeStyle = col; c.lineWidth = lw * S; c.beginPath(); c.moveTo(p[0], p[1]); c.quadraticCurveTo(q[0], q[1], e[0], e[1]); c.stroke(); c.lineWidth = lw * 0.55 * S; c.beginPath(); c.moveTo(q[0], q[1]); c.lineTo(f[0], f[1]); c.stroke(); } for (const [b, z] of [[e, 1], [f, 0.7]] as const) { c.save(); c.translate(b[0], b[1]); c.scale(S * z, S * z); sprite(c, 'l02lamp' + (i % 3), 70, 70, 0, (p2) => bead(p2, 0, 0, 27, [ROSE, '#ffe79c', MINT][i % 3], 4.4)); c.restore(); } } c.restore();
  // Its crown: spores that open one after the other as the layers fall. Beaten, it blossoms from top to toe.
  const open = [1, 3, 5, 7][heat], nod = sin(v.t * (2 + heat)) * 0.02 + (me.stun > 0 ? sin(v.t * 26) * 0.04 : 0); for (let i = 6; i >= 0; i--) { const k = i % 2 ? (i + 1) / 2 : -i / 2, a = k * 0.21 + nod, R = 240 + (i ? 0 : 12), z = (i ? 0.95 : 1.25) * (1 + 0.05 * sin(v.t * 4 + i)); put(c, v, x + sin(a) * R, y + cos(a) * R, z, a + sin(v.t * 3 + i) * 0.06, () => (i < open ? sprite(c, 'l02crown' + (i % 4), 140, 140, v.boil + i, (p) => { rosette(p, 0, 0, 60, TINT[(i + 1) % 4], 4, 8); if (!i) calm(p, 0, -2, 1.05); }) : sprite(c, 'l02crownbud' + (i % 4), 100, 100, v.boil + i, (p) => { p.blob(0, 0, 33, 32, { f: PEARL, lw: 4 }); p.blob(0, 0, 25, 24, flat(TINT[(i + 1) % 4])); p.blob(-10, -12, 7, 5, { ...flat('#fff'), rot: -0.6 }); }))); }
  if (won) for (let i = 0; i < 17; i++) { const a = -1.36 + (i / 16) * 2.72, k = clamp((age - i * 0.05) * 4) * (1 + 0.1 * sin(v.t * 6 + i)); if (k > 0) put(c, v, x + sin(a) * 402, y - cos(a) * 402, 0.85 * k, v.t * 0.5 + i, () => sprite(c, 'l02wreath' + (i % 5), 110, 110, 0, (p) => rosette(p, 0, 0, 50, TINT[i % 5], 4))); }
}
/** The flora lets its spores go: they rise like lanterns on both sides of the Egg. */
function release(c: C2, v: View, race: Race) {
  const { len } = race.level, x = race.level.cx(len), age = race.t - race.me.fin!; for (let i = 0; i < 12; i++) { const s = i % 2 ? 1 : -1, q = (age - 0.25 - i * 0.16) * (0.17 + 0.05 * n2(i, 4)); if (q <= 0 || q > 1) continue; const k = 'float' + (i % 3), d = DRAW[k]; put(c, v, x + s * (120 + 120 * n2(i, 6)) + sin(v.t * 1.4 + i) * 16, len - 560 + 1150 * q, 0.62 + 0.3 * n2(i, 7), sin(v.t * 1.1 + i) * 0.12, () => sprite(c, 'l02p' + k, d.w, d.h, v.boil + i, d.f)); }
}
/** Instead of a glove, a bulb full of fluid that empties itself on one half of the picture. */
function jet(c: C2, v: View, race: Race): boolean {
  const d = race.duel, live = d.move === 'goL' || d.move === 'goR', back = !live && (d.was === 'goL' || d.was === 'goR') && d.since < 0.3; if (!live && !back) return true; const s = (live ? d.move : d.was) === 'goL' ? 1 : -1, L = race.level, cx = L.cx(L.len), S = v.S, on = !live ? 1 - d.since / 0.3 : d.phase === 'warn' ? 0 : 1, up = live && d.phase === 'warn' ? ease(d.t / 0.25) : live ? 1 : on, x0 = X(v, cx - s * 20), x1 = s > 0 ? v.W + 20 : -20, y0 = Y(v, L.len + 70);
  c.save(); c.globalAlpha = (on ? 0.5 : 0.26 + 0.12 * sin(v.t * 24)) * up; c.fillStyle = FLUID2; c.beginPath(); c.moveTo(x1, y0); c.lineTo(x0, y0); for (let i = 0; i <= 12; i++) c.lineTo(x0 + s * sin(i * 1.3 + v.t * 9) * 9 * S, y0 + ((v.H - y0) * i) / 12); c.lineTo(x1, v.H + 10); c.closePath(); c.fill(); c.globalAlpha = up; c.strokeStyle = '#fff'; c.lineWidth = 6 * S; c.setLineDash([22 * S, 18 * S]); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0, v.H); c.stroke(); c.setLineDash([]);
  c.lineCap = 'round'; const w = abs(x1 - x0); for (let i = 0; i < 22; i++) { const q = frac(v.t * (on ? 2.6 : 0.9) * (0.85 + 0.3 * n2(i, 9)) + n2(i, 7)), x = min(x0, x1) + ((i + n2(i, 8)) / 22) * w; if (!on && i % 3) continue; c.globalAlpha = (on ? 0.95 : 0.6) * up; c.strokeStyle = i % 2 ? '#fff' : '#d8f4ff'; c.lineWidth = (on ? 7 : 5) * S; const y = y0 + q * (v.H - y0); c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + (on ? 54 : 16) * S); c.stroke(); } c.restore();
  put(c, v, cx + s * (250 - 40 * on), L.len + 150 + 90 * (1 - up) - 20 * on, 1.35, s * (-0.12 - 0.42 * on) + sin(v.t * (on ? 26 : 5)) * 0.03, () => { c.scale(s, 1); bulb(c, v.boil); }); return true;
}
const bulb = (c: C2, boil: number) => sprite(c, 'l02bulb', 300, 260, boil, (p) => {
  p.limb([[-44, 40], [-84, 12], [-106, -36]], 30, '#9fe9da', 4.6); p.blob(26, 10, 88, 78, { f: '#8fe3d2', lw: 5, n: 12 }); p.blob(26, 26, 72, 54, flat(FLUID)); p.blob(26, 2, 66, 22, flat('#a5e4ff')); for (const [x, y, r] of [[-6, 44, 9], [32, 56, 7], [58, 32, 11]]) p.blob(x, y, r, r, { s: '#fff', lw: 3.4 }); p.blob(-22, -34, 12, 22, { ...flat('#fff'), rot: 0.7 });
  for (let i = 0; i < 5; i++) { const a = -2.5 + i * 0.52; bead(p, 26 + cos(a) * 88, 10 + sin(a) * 78, 12, i % 2 ? ROSE : '#fff3b8', 3.4); } p.blob(-112, -48, 32, 19, { f: PEARL, lw: 4.6, rot: -0.5 }); p.blob(-114, -51, 19, 9, { f: FLUID2, lw: 3, rot: -0.5 });
}, 1.2);
/** Spores instead of pimples: a tap, and they open. */
function spores(b: Board, d: Duel) {
  if (!d.on || d.move !== 'pop' || d.phase !== 'act') return; const { c, k } = b, hurry = d.asks ? 1 - max(0, d.len - d.t) / d.len : 0; d.spots.forEach((s, i) => {
    const age = (s.hit ? d.t - s.hit : d.t - i * 0.07); if (age < 0) return; const z = k * min(1, age * 7) * (1 + max(0, 0.3 - age) * 0.9 + (s.hit ? 0.35 : 0.2 * hurry + sin(b.t * (9 + 16 * hurry) + i) * 0.05)); c.save(); c.translate(s.u * b.W, s.v * b.H); c.scale(z, z); if (s.hit) c.rotate(age * 2);
    if (s.hit) sprite(c, 'l02tapped' + (i % 3), 140, 140, b.boil, (p) => { rosette(p, 0, 0, 62, TINT[i % 3], 4.2, 8); calm(p, 0, -2, 1.1); }); else sprite(c, 'l02tap' + (i % 3), 120, 120, b.boil + i, (p) => { p.blob(0, 1, 48, 47, { f: PEARL, lw: 4.8, n: 12 }); p.blob(0, 1, 38, 37, flat(TINT[i % 3])); p.blob(3, 5, 22, 21, { s: '#fff', lw: 4, a: 0.8 }); p.dot(3, 5, 8, '#fff'); p.blob(-17, -20, 10, 6, { ...flat('#fff'), rot: -0.7 }); }); c.restore();
  });
}

// ------------------------------------------------------------------ sounds
const later = (d: number) => { const s = audio.studio(); return s ? s.ac.currentTime + d : 0; }, SCALE = [0, 2, 4, 7, 9];
const snd = {
  /** The strand hums like a harp under whoever climbs it, one string after the other, higher and higher. */ pluck(h: number) { const s = audio.studio(); if (!s) return; const n = floor(h * 17); s.tone(s.hz(55 + SCALE[n % 5] + 12 * floor(n / 5)), 0.2, { type: 'triangle', g: 0.13 }); s.noise(0.03, 1500 + h * 2200, { g: 0.12, q: 5 }); },
  sprout(n: number) { const s = audio.studio(); if (!s) return; const m = 64 + SCALE[(n - 1) % 5] + 12 * floor((n - 1) / 5); s.tone(s.hz(m), 0.4, { type: 'triangle', to: s.hz(m + 12), g: 0.24 }); s.noise(0.3, 500, { to: 2800, g: 0.14, q: 2 }); },
  rumble() { const s = audio.studio(); if (!s) return; s.noise(1.3, 130, { to: 320, g: 0.8, q: 0.7 }); s.tone(38, 1.2, { to: 74, g: 0.5 }); for (let i = 0; i < 9; i++) s.noise(0.05, 900 + i * 260, { g: 0.24, q: 4, at: later(0.2 + i * 0.1) }); },
  /** Ten small voices, all going down together. */ whee(k: number) { const s = audio.studio(); if (!s) return; for (let i = 0; i < k; i++) { const m = 84 + ((i * 5) % 9); s.tone(s.hz(m), 0.75, { type: 'triangle', to: s.hz(m - 7), g: 0.05, a: 0.08, at: later(i * 0.05) }); } },
  /** Everybody is there: five notes going up. */ chime() { const s = audio.studio(); if (!s) return; SCALE.forEach((n, i) => s.tone(s.hz(76 + n), 0.5, { type: 'triangle', g: 0.09, at: later(i * 0.07) })); },
  burst(n: number) { const s = audio.studio(); if (!s) return; s.tone(150 + min(12, n) * 14, 0.18, { to: 55, g: 0.42 }); s.noise(0.16, 900, { to: 240, g: 0.42, q: 1.2 }); s.tone(s.hz(60 + SCALE[n % 5] + 12 * min(2, floor(n / 5))), 0.12, { type: 'triangle', g: 0.14 }); },
};
/** Something happens once, as the player gets past this point of the strand. */
const crossed = (s: number, y: number) => mark < y && s >= y;

export const art: Art = {
  scene: (c, v, race, t) => { fresh(race); last = v; return ride(c, v, race, t); },
  floor(c, v, race, t) { fluid(c, v, race); bursts(c, v, race, t); }, dress, rail: pearly, brood,
  thing(c, v, _b, race, e, t) { item(c, v, race, e, t); },
  under(c, v, race) { if (view3) return; giantess(c, v, race); stems(c, v, race); host(c, v, race); rise(c, v, race); golden(c, v, race); canal(c, v, race); }, skin: YOLK,
  hides(r, race) { return (view3 && r !== race.me) || meadow(race).digs.has(r); },
  over(c, v, race) {
    const g = meadow(race), y = race.me.y, a = g.strand.y0, z = g.strand.y1 + 640; if (race.me.fin !== null) release(c, v, race); if (race.me.dig > 0) return; if (y > a - 300 && y < a + 460) foamy(c, v, y < a ? (y - a + 300) / 300 : 1 - (y - a) / 460, false); else if (y > z - 260 && y < z + 420) foamy(c, v, y < z ? (y - z + 260) / 260 : 1 - (y - z) / 420, true);
  },
  camera(race, q) {
    if (!scene3(race) || !last) return false; const g = meadow(race), m = race.me, { W, H } = last, off = m.x - race.level.cx(m.y); look(m.y - g.strand.y0, off, W, H); spot3(m.y - g.strand.y0, off, 16); q.z = clamp((pz * 400) / W, 0.55, 1.25); const S = (W / 400) * q.z; q.x = m.x - (px - W / 2) / S; q.y = m.y; q.low = clamp(py / H, 0.3, 0.85); return true;
  },
  glove: jet, quiet: (race) => race.me.dig <= 0 && scene3(race),
  hud(b, race) {
    if (race.me.fin !== null) return; if (race.me.dig > 0) { spores(b, race.duel); return; } if (!scene3(race)) return; const g = meadow(race), { k, W, top } = b, s = race.me.y - g.strand.y0; along(s, T); const h = max(0, Math.round(T.p[2] / 14)); b.text(ordinal(race.me.rank), 16 * k, top + 26 * k, 44 * k, { a: 'left', f: '#ffe45c' });
    b.text(String(h), W / 2, top + 72 * k, (40 + 16 * (T.p[2] / PEAK)) * k, { f: falling(s) ? '#ff9ad0' : '#fff' }); b.text(tr('microns de haut', 'microns high'), W / 2, top + 106 * k, 15 * k, { font: BODY });
  },
  event(e, stage) {
    const race = stage.race!, me = race.me, f = audio.fx, t = race.t, g = meadow(race); fresh(race);
    const everybody = () => { if (whole) return; whole = true; snd.chime(); stage.pop(tr('Famille au complet !', 'Whole family aboard!'), '#ff9eb5', true); };
    switch (e.k) {
      case 'mine:enter':
        if (e.a === STRAND) { f.burst(); snd.whee(4); stage.shake = 26; } return true;
      case 'mine:colony': { const n = e.a ?? 1; f.baby(min(10, n)); f.squish(n % 4); stage.shake = max(stage.shake, 5); stage.burst(e.x, e.y, 16, [HONEY, PEACH, '#fff6e6'], 340, 8, 3); if (n >= BROOD) everybody(); return true; }
      case 'baby': if ((e.a ?? 0) >= BROOD) { f.baby(10); stage.burst(e.x, e.y, 6, ['#fff6e6', '#ff9eb5'], 200, 5); everybody(); return true; } return false;
      case 'mine:sprout': { if (e.r !== me) { if (abs(e.y - me.y) < 600) stage.burst(e.x, e.y, 4, [MINT], 200, 5); return true; } const n = e.a ?? 1; snd.sprout(n); f.boing(min(6, n)); stage.shake = max(stage.shake, 6); stage.burst(e.x, e.y, 14 + n * 3, [ORCHID, LILAC, TINT[n % 5]], 320 + n * 20, 6, 3); if (n > 1) stage.pop(tr(`FLORAISON ×${n} !`, `BLOOM ×${n}!`), TINT[(n - 1) % 5], n > 2); return true; }
      case 'mine:dive': f.thud(); f.whoosh(); stage.shake = 16; stage.burst(e.x, e.y, 26, [LILAC, DEEP, LIT], 420, 8, 3); return true;
      case 'mine:out': f.burst(); f.leap(); stage.shake = 15; stage.burst(me.x, me.y, 34, [LILAC, LIT, '#fff'], 520, 9, 3); stage.pop(tr('RACCOURCI !', 'SHORTCUT!'), '#ffe45c', true); return true;
      case 'land': if (e.r !== me) return true; if (me.y > g.field.y0 - 80 && landed < 0) { landed = t; f.crash(); f.impact(); stage.shake = 30; stage.flashIt('#fff', 0.5); stage.burst(me.x, me.y, 50, [ROUND, HONEY, '#fff'], 640, 11, 1); return true; } f.land(0); stage.shake = max(stage.shake, 4); stage.burst(me.x, me.y, 6, [MINT, '#fff'], 220, 5, 3); return true;
      case 'mine:jump': if (e.r === me) { f.leap(); f.whoosh(); snd.whee(8); stage.shake = 14; } return true;
      case 'mine:gold': f.sequence(); stage.shake = 18; stage.flashIt('#ffe45c', 0.7); stage.burst(me.x, me.y + 90, 50, ['#ffd23e', '#fff2a0', '#fff'], 560, 9, 1); stage.pop(tr('GÉANT !', 'GIANT!'), '#ffe45c', true); return true;
      case 'pop': if (e.s !== 'pillar') return false; { const big = (e.a ?? 0) > 120; g.burst = t - g.burstT < 1.6 ? g.burst + 1 : 1; g.burstT = t; splats.push({ x: e.x, y: e.y, t, r: e.a ?? 46, k: e.x % 6 }); if (splats.length > 40) splats.shift(); if (e.r !== me) return true; snd.burst(g.burst); stage.shake = max(stage.shake, big ? 30 : 7 + min(8, g.burst)); stage.burst(e.x, e.y, big ? 90 : 13, [ROUND, '#c5d1ff', ROUND2, '#fff'], big ? 900 : 420, big ? 15 : 9, 3); if (big) { f.crash(); f.burst(); stage.flashIt('#c5d1ff', 0.6); } return true; }
      case 'railend': f.perfect(); stage.burst(e.x, e.y, 20, TINT, 360, 6, 3); return true;
      case 'stretch': return true;
      case 'transe': return scene3(race);
      case 'bosswarn': if (e.r === me && (e.s === 'goL' || e.s === 'goR')) { f.splash(); return false; } return false;
      case 'finish': if (e.r === me) { snd.whee(10); snd.chime(); } return false;
    }
    return e.k.startsWith('mine:');
  },
  tick(race: Race, stage: Stage) {
    const g = meadow(race), me = race.me; if (me.dig > 0 || race.t <= 0) return; const s = me.y - g.strand.y0;
    if (s > -1150 && s < 0) { if (mark > -0.5 && mark === 0) { mark = -1; snd.rumble(); } stage.shake = max(stage.shake, 4 + 8 * (1 + s / 1150)); return; }
    if (s < 0 || s > RIDE_LEN) return; if (mark < 0) mark = 0;
    if (s < CREST && floor(s / 58) !== floor(mark / 58)) snd.pluck(s / CREST);
    if (crossed(s, TOP + 200)) snd.chime();
    if (crossed(s, TIP + 160)) { audio.fx.whoosh(); audio.fx.leap(); snd.whee(10); stage.shake = 16; } if (crossed(s, DROP + 700)) audio.fx.whoosh();
    if (crossed(s, LOOP + 120)) { audio.fx.surf(); snd.whee(8); stage.shake = 12; } if (crossed(s, HELIX + 100)) { audio.fx.whoosh(); snd.whee(6); } mark = max(mark, s);
  },
};
