// What level 1 draws, plays and says by itself (see `Art` in draw/acts.ts): the nursery where sperms are born, the great departure seen from the edge, and the youngest of all the Eggs.
// The crowd costs next to nothing: a few drawings of many newborns each, laid around the camera.
// Whatever only decorates has a soft mauve outline and stays pale. Ink is kept for what can be touched.
import { n2 } from '../../../shared/rng';
import * as audio from '../../audio';
import type { Art, Cam } from '../../draw/acts';
import { BODY, DISPLAY, INK, Pen, sprite, type C2, type P } from '../../draw/ink';
import type { Board } from '../../draw/siege';
import { eyesOn } from '../../draw/themes';
import { heartShape, highest, lowest, put, X, Y, type View } from '../../draw/things';
import { tr } from '../../i18n';
import { at, type Ent } from '../../level';
import { EGG_OUT, type Race } from '../../race';
import type { Stage } from '../../stage';
import { CELL, CRADLE, CUSHION, EDGE, FILM, HALL, HUMP, NURSE, START, TUNNEL, WAVE, WEDGE, type Nursery } from '../l01';

const { sin, cos, min, max, abs, floor, PI } = Math, clamp = (v: number, a = 0, b = 1) => min(b, max(a, v)), ease = (f: number) => { const q = clamp(f); return q * q * (3 - 2 * q); }, mod = (a: number, b: number) => ((a % b) + b) % b;
const GOLD = '#ffe45c', ROSE = '#ff9dbd', BLUSH = '#ffc9d8', HONEY = '#ffd35c', PEACH = '#ffb488', LILAC = '#c9adff', MILK = '#fff6ec', MAUVE = '#a5709f', NIGHT = '#341560', GLOW = ['#ff8fc4', '#ffe07a', '#cfaeff', '#ffb68a'];
const act = (race: Race) => race.act as Nursery;
/** When things happened, on the clock of the race. */
let owner: Race | null = null, dropT = -9, veilT = -9, shutT = -9;
const fresh = (race: Race) => { if (owner === race) return; owner = race; dropT = veilT = shutT = -9; };
/** Eyes closed, and at peace. */
const asleep = (p: Pen, x: number, y: number, d: number, r: number, lw = 3, col = INK) => { for (const s of [-1, 1]) p.line([[x + s * d - r, y], [x + s * d, y + r * 0.8], [x + s * d + r, y]], lw, col); };
const smile = (p: Pen, x: number, y: number, w: number, lw = 3, col = INK) => p.line([[x - w, y], [x, y + w * 0.6], [x + w, y]], lw, col);
const cheeks = (p: Pen, y: number, d: number, r: number) => { for (const s of [-1, 1]) p.blob(s * d, y, r * 1.3, r * 0.8, { f: '#ff8fae', s: false, a: 0.6 }); };

// ------------------------------------------------------------------ the newborns
const SHADES = ['#fffaf2', '#ffeadb', '#ffe0ea', '#f1e6ff', '#fff2cf'], CROWD = [34, 15, 6], TILE = 290;
const crowdTile = (c: C2, kind: number, boil: number) => sprite(c, 'l01crowd' + kind, TILE + 40, TILE + 40, boil, (p) => {
  const n = CROWD[kind], cols = Math.ceil(Math.sqrt(n)); for (let i = 0; i < n; i++) {
    const g = TILE / cols, x = -TILE / 2 + g * ((i % cols) + 0.5 + (n2(i, 3 + kind) - 0.5) * 0.75), y = -TILE / 2 + g * (floor(i / cols) + 0.35 + (n2(i, 7 + kind) - 0.5) * 0.7), z = 0.98 + 0.4 * n2(i, 9), w = p.boil * 2.1 + i * 1.7, c2 = p.c;
    c2.save(); c2.translate(x, y); c2.rotate((n2(i, 11) - 0.5) * 0.3); c2.scale(z, z); c2.lineCap = 'round'; c2.strokeStyle = MAUVE; c2.lineWidth = 3.4; c2.beginPath(); c2.moveTo(0, 8); c2.bezierCurveTo(sin(w) * 9, 15, -sin(w) * 9, 23, sin(w + 1) * 6, 31); c2.stroke();
    c2.fillStyle = SHADES[i % 5]; c2.lineWidth = 2.4; c2.beginPath(); c2.ellipse(0, 0, 8.6, 10.5, 0, 0, 7); c2.fill(); c2.stroke();
    if (i % 5 === 3) { c2.lineWidth = 1.8; c2.beginPath(); for (const s of [-1, 1]) { c2.moveTo(s * 3.4 - 1.9, -2.4); c2.quadraticCurveTo(s * 3.4, -0.4, s * 3.4 + 1.9, -2.4); } c2.stroke(); } else { c2.fillStyle = '#6d3f74'; for (const s of [-1, 1]) { c2.beginPath(); c2.arc(s * 3.2, -2, 1.5, 0, 7); c2.fill(); } } c2.restore();
  }
}, 0.85, true);
/** Millions at the start, a handful at the end. `y`: how far down the race. */
const thick = (y: number) => (y < 3200 ? 1 : y < 9000 ? 0.75 : y < 20000 ? 0.5 : 0.25);
function crowd(c: C2, v: View, race: Race) {
  const L = race.level, me = race.me, p = max(0, me.y - 260), H = max(2500, v.H / v.S + 500), low = lowest(v) - 200, N = 32, keep = thick(me.y), kind = me.y < 3000 ? 0 : me.y < 13000 ? 1 : 2; if (me.dig > 0) return;
  for (let i = 0; i < N; i++) {
    if (race.t > 0 && n2(i, 31) > keep) continue; const row = floor(i / 4), pace = 0.86 + 0.26 * n2(i, 37), base = 190 - row * 270, raw = base + p * pace, y = race.t <= 0 ? raw : low + mod(raw - low, H); if (y < low + 10 || y > highest(v) + 170) continue;
    const h = L.hw(y), cols = h > 400 ? 4 : h > 230 ? 2 : 1, u = ((i % 4) + 0.5) / 4 * 2 - 1; if (i % 4 >= cols && cols < 4) continue;
    // Wide places keep the middle free: the crowd goes along the sides.
    const q = cols === 4 ? u : cols === 2 ? (i % 2 ? 0.5 : -0.5) : 0, side = cols === 4 && race.t > 0 ? Math.sign(q) * (0.46 + 0.42 * abs(q)) : q, x = L.cx(y) + side * h + sin(race.t * 1.3 + i) * 10; c.globalAlpha = race.t <= 0 ? 1 : 0.5 + 0.2 * (kind === 0 ? 1 : 0); put(c, v, x, y + (race.t <= 0 ? 5 * abs(sin(v.t * 5 + i)) : 0), 1, 0, () => crowdTile(c, race.t <= 0 ? 0 : kind, v.boil + i));
  }
  c.globalAlpha = 1;
}

// ------------------------------------------------------------------ those who look after them
/** A nurse cell: 0 with a newborn in her arms, 1 waving goodbye. */
const nurse = (c: C2, mood: number, boil: number) => sprite(c, 'l01nurse' + mood, 260, 250, boil, (p) => {
  const w = mood ? (p.boil - 1) * 9 : 0; if (mood) p.limb([[70, 16], [98, -8], [104 + w, -52]], 17, '#ffdbe6', 4); else p.limb([[74, 28], [98, 44], [60, 62]], 17, '#ffdbe6', 4);
  p.blob(0, 14, 86, 82, { f: '#ffdbe6', lw: 5.4, w: 0.012, n: 18 }); p.blob(8, 40, 56, 42, { f: '#ffecf2', s: false, w: 0.02, n: 14 }); p.blob(-56, -12, 9, 16, { f: '#fff', s: false, rot: 0.5 });
  p.shape([[-66, -28], [-58, -72], [-24, -92], [0, -84], [24, -92], [58, -72], [66, -28], [30, -44], [0, -48], [-30, -44]], { f: MILK, lw: 5 }); p.shape([[0, -78], [9, -63], [0, -55], [-9, -63]], { f: HONEY, lw: 3 }); // a cap, and a drop of nectar
  eyesOn(p, 0, -8, 24, 11); smile(p, 0, 18, 15, 4.4); cheeks(p, 14, 48, 9);
  p.limb([[-74, 28], [-90, 50], [-46, 66], [mood ? -34 : 12, 60]], 17, '#ffdbe6', 4);
  if (!mood) { p.line([[18, 52], [44, 60], [38, 76], [58, 82]], 4.4, MAUVE); p.blob(-2, 48, 20, 17, { f: '#fff6d8', lw: 3.8, rot: 0.3 }); asleep(p, -3, 46, 7, 4, 2.4); smile(p, -3, 54, 4, 2.2); p.limb([[70, 42], [52, 70], [20, 70]], 15, '#ffdbe6', 4); }
}, 1.2);
/** A cradle cell with somebody asleep inside, seen from above. */
const cradle = (c: C2, k: number, boil: number) => sprite(c, 'l01cradle' + (k % 3), 150, 150, boil, (p) => {
  p.jit = 0.4; p.blob(0, 0, 62, 58, { f: ['#ffd3df', '#ffe1c4', '#e6d8ff'][k % 3], s: MAUVE, lw: 3.6, n: 16, w: 0.015 }); p.blob(2, 4, 45, 41, { f: MILK, s: false, n: 14, w: 0.02 }); p.blob(-36, -30, 11, 6, { f: '#fff', s: false, rot: -0.7 });
  p.line([[12, 12], [28, 8], [30, -14], [12, -24]], 4, MAUVE); p.blob(-4, 8, 17, 15, { f: SHADES[(k + 1) % 5], s: MAUVE, lw: 3, rot: -0.2 }); asleep(p, -5, 6, 6, 3.4, 2, '#6d3f74');
}, 1);

/** The membrane of the start. Everybody leans on it, until it opens in the middle and slips away to the sides. */
function film(c: C2, v: View, race: Race, e: Ent) {
  const L = race.level, a = at(L.lo, e.y), b = at(L.hi, e.y), m = (a + b) / 2, w = (b - a) / 2, t = race.t, q = clamp(t / 0.8), S = v.S; if (q >= 1) return; const go = ease(q * 1.25), breath = t <= 0 ? 30 + 9 * sin(v.t * 5) : 30 * (1 - q);
  c.save(); c.globalAlpha = 1 - q * q; c.lineJoin = c.lineCap = 'round';
  for (const s of t <= 0 ? [0] : [-1, 1]) {
    const x0 = s ? m + s * w : a, x1 = s ? m + s * w * go : b, n = s ? 9 : 16, hi: P[] = [], lo: P[] = [];
    for (let i = 0; i <= n; i++) { const f = i / n, x = x0 + (x1 - x0) * f, u = (x - m) / w, up = breath * (1 - u * u) + (s ? 16 * q * sin(f * 11 + t * 26) : 3 * sin(i * 1.9 + v.t * 6)), th = 24 * (1 + q * 0.9) * (s && i === n ? 0.45 : 1); hi.push([X(v, x), Y(v, e.y + up + th)]); lo.push([X(v, x), Y(v, e.y + up - th)]); }
    c.beginPath(); hi.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); for (let i = n; i >= 0; i--) c.lineTo(lo[i][0], lo[i][1]); c.closePath(); c.fillStyle = 'rgba(255,150,186,.78)'; c.fill(); c.strokeStyle = INK; c.lineWidth = 6 * S; c.stroke();
    c.beginPath(); hi.forEach(([x, y], i) => (i ? c.lineTo(x, y + 13 * S) : c.moveTo(x + 6 * S, y + 13 * S))); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 7 * S; c.stroke();
  }
  c.restore();
}

// ------------------------------------------------------------------ round things that bounce
const CELLS: ((p: Pen) => void)[] = [
  (p) => { p.blob(0, 0, 43, 42, { f: ROSE, lw: 4.4, w: 0.015, n: 16 }); p.blob(3, 5, 31, 29, { f: BLUSH, s: false, w: 0.03 }); p.blob(-22, -24, 6, 10, { f: '#fff', s: false, rot: 0.8 }); eyesOn(p, 0, -3, 11, 6); smile(p, 0, 11, 7); },
  (p) => { p.blob(0, 0, 42, 42, { f: '#fff3cf', lw: 4.4, w: 0.01, n: 18 }); p.shape([[0, -23], [13, -3], [14, 11], [0, 22], [-14, 11], [-13, -3]], { f: '#ffc044', lw: 3.2 }); p.blob(-5, 7, 3.4, 6, { f: '#fff3cf', s: false, rot: 0.3 }); p.blob(-24, -22, 5, 9, { f: '#fff', s: false, rot: 0.8 }); },
  (p) => { p.shape([[-44, 0], [-34, -27], [-12, -28], [0, -17], [12, -28], [34, -27], [44, 0], [34, 27], [12, 28], [0, 17], [-12, 28], [-34, 27]], { f: '#a9e3dc', lw: 4.4 }); for (const s of [-1, 1]) { p.blob(s * 21, 1, 14, 16, { f: '#d6f6f0', s: false }); eyesOn(p, s * 21, -3, 6, 4); smile(p, s * 21, 6, 4, 2.6); } },
  (p) => { p.blob(0, 0, 35, 46, { f: LILAC, lw: 4.4, w: 0.012, n: 18 }); p.blob(2, 6, 24, 32, { f: '#e4d6ff', s: false, w: 0.03 }); p.blob(-17, -28, 5, 9, { f: '#fff', s: false, rot: 0.7 }); asleep(p, 0, -5, 11, 5.6); smile(p, 0, 9, 5); },
  (p) => { p.blob(0, 0, 45, 45, { f: '#ffe9d6', lw: 4.4, w: 0.01, n: 18 }); for (const [x, y] of [[-15, -16], [17, -14], [-17, 15], [15, 17]]) { p.blob(x, y, 18, 17.5, { f: PEACH, lw: 3.4, w: 0.02 }); p.blob(x - 5, y - 6, 3.6, 5, { f: '#fff1e6', s: false, rot: 0.6 }); } },
];
const round = (c: C2, k: number, boil: number) => sprite(c, 'l01cell' + k, 120, 120, boil, CELLS[k], 1.1);
/** The mother cell, and the little ones she carries. */
const mother = (c: C2, boil: number) => sprite(c, 'l01mother', 370, 360, boil, (p) => {
  p.blob(0, 0, 162, 154, { f: '#ffb6cd', lw: 9, w: 0.01, n: 22 }); p.blob(8, 14, 132, 120, { f: '#ffd3e0', s: false, w: 0.015, n: 20 });
  for (const [x, y, r, f] of [[-98, 52, 27, '#fff0c4'], [100, 44, 29, '#e4d6ff'], [-58, 98, 23, '#ffd0b0'], [62, 100, 25, '#fff0c4'], [2, 112, 21, '#e4d6ff'], [-92, -62, 20, '#ffd0b0'], [92, -66, 21, '#fff0c4']] as const) { p.blob(x, y, r, r * 0.96, { f, lw: 4, a: 0.9 }); p.blob(x + 2, y + 3, r * 0.42, r * 0.38, { f: ROSE, s: false, a: 0.7 }); }
  p.blob(-88, -104, 15, 27, { f: '#fff', s: false, rot: 0.8 }); asleep(p, 0, -18, 42, 19, 7.4); smile(p, 0, 20, 21, 6.6); cheeks(p, 14, 78, 15);
}, 0.95);

// ------------------------------------------------------------------ on the floor
/** Thin vessels run along the wide places, with a row of cradles on each side. */
function floorOf(c: C2, v: View, race: Race) {
  fresh(race); const o = act(race), L = race.level, a = lowest(v) - 80, b = highest(v) + 80, S = v.S, half = v.W / S / 2;
  for (const z of o.own) {
    if ((z.n !== START && z.n !== WAVE && z.n !== HALL) || z.y1 < a || z.y0 > b) continue; const y0 = max(z.y0 - (z.n === START ? 900 : 0), a), y1 = min(z.y1, b), ux = (s: number, y: number) => L.cx(y) + s * (0.4 * L.hw(y) + 30 * sin(y / 210 + s));
    c.save(); c.lineCap = c.lineJoin = 'round'; c.strokeStyle = MILK; c.globalAlpha = 0.9; for (const [w, d] of [[11, 0], [5, 26]]) { c.lineWidth = w * S; c.beginPath(); for (const s of [-1, 1]) { let first = true; for (let y = floor(y0 / 90) * 90; y <= y1 + 89; y += 90) { const q = clamp(y, y0, y1), x = X(v, ux(s, q) + s * d + (d ? 14 * sin(q / 130) : 0)); if (first) c.moveTo(x, Y(v, q)); else c.lineTo(x, Y(v, q)); first = false; } } c.stroke(); }
    c.globalAlpha = 0.85; for (let i = Math.ceil(y0 / 430); i * 430 < y1; i++) for (const s of [-1, 1]) { const y = i * 430 + (s > 0 ? 215 : 0), x = ux(s, y) + s * 92; if (y < z.y0 - 900 || y > z.y1 - 60 || abs(x - v.camX) > half + 80) continue; put(c, v, x, y, 0.86, 0.06 * sin(v.t * 1.6 + i * 2 + s), () => cradle(c, i + (s > 0 ? 1 : 0), 0)); } c.restore();
  }
  c.globalAlpha = 1; crowd(c, v, race);
}
function thing(c: C2, v: View, _b: unknown, race: Race, e: Ent) {
  if (e.dead) return; const t = race.t;
  if (e.a === FILM) film(c, v, race, e);
  else if (e.a === NURSE) { const q = ease(t / 0.9); put(c, v, e.x + 40 * q, e.y + 4 * sin(v.t * 3), 1.3, 0.03 * sin(v.t * 2.2), () => { c.scale(-1, 1); nurse(c, t > 0.1 ? 1 : 0, v.boil); }); }
  else if (e.a === CELL) { const j = e.tt && t - e.tt < 0.4 ? sin((t - e.tt) * 40) * 0.12 * (1 - (t - e.tt) / 0.4) : 0; put(c, v, e.x, e.y + sin(v.t * 2.4 + e.ph) * 5, e.r > 100 ? 1 : (e.r / 42) * 1.08, sin(v.t * 1.3 + e.ph) * (e.r > 100 ? 0.05 : 0.14) + j, () => { c.scale(1 + j, 1 - j); if (e.r > 100) { const q = 0.015 * sin(v.t * 2); c.scale(1 + q, 1 - q); mother(c, v.boil); } else round(c, e.b, v.boil + e.id); }); }
}
/** A veil across the whole way: what is behind can wait. */
function veil(c: C2, v: View, race: Race, y: number, inside: boolean) {
  const S = v.S, q = Y(v, y), W = v.W, t = v.t, part = inside ? ease((race.t - veilT) / 0.55) : 0; if (q < -20 || q > v.H + 460 * S || part >= 1) return; c.save(); const top = q - 230 * S, cx = X(v, race.level.cx(y));
  if (!inside && top > 0) { // plump tissue, row after row
    c.fillStyle = '#ffb9cd'; c.fillRect(0, 0, W, top + 4); c.fillStyle = '#ffc8d8'; c.beginPath(); const g = 118 * S; for (let k = 0, h = top - g * 0.55; h > -g; k++, h -= g * 0.86) for (let x = mod(cx, g) - g + (k % 2) * g * 0.5; x < W + g; x += g) { c.moveTo(x + g * 0.43, h); c.arc(x, h, g * 0.43, 0, 7); } c.fill();
  }
  // Long soft petals. They part in the middle.
  c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = 5 * S; const n = 10, w = (1320 * S) / n; for (const back of [true, false]) for (let i = 0; i < n; i++) { if ((i % 2 === 0) !== back) continue; const s = i < n / 2 ? -1 : 1, x = cx + (i + 0.5 - n / 2) * w + s * part * W * 1.15, sway = sin(t * 2.4 + i * 1.3) * 9 * S; if (x > W + w || x < -w) continue; const low = q + (back ? -16 : 14) * S; c.fillStyle = back ? '#ff9dbd' : '#ffd5e1'; c.beginPath(); c.moveTo(x - w * 0.56, top); c.bezierCurveTo(x - w * 0.72, (top + low) / 2, x - w * 0.56 + sway, low, x + sway, low); c.bezierCurveTo(x + w * 0.56 + sway, low, x + w * 0.72, (top + low) / 2, x + w * 0.56, top); c.closePath(); c.fill(); c.stroke(); if (!back) { c.save(); c.strokeStyle = '#ffeef3'; c.lineWidth = 9 * S; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - w * 0.24, top + 40 * S); c.quadraticCurveTo(x - w * 0.34, (top + low) / 2, x - w * 0.2 + sway * 0.6, low - 56 * S); c.stroke(); c.restore(); } }
  if (part < 0.6) { c.globalAlpha = 1 - part / 0.6; c.fillStyle = '#ffb9cd'; c.beginPath(); const g = 118 * S; for (let x = mod(cx, g) - g; x < W + g; x += g) { c.moveTo(x + g * 0.62, top); c.arc(x, top, g * 0.62, 0, 7); } c.fill(); } c.restore();
}

// ------------------------------------------------------------------ the great departure
interface Lens { k: number; vx: number; vy: number }
/** Seen from the edge, the channels go down towards a tiny light. `k`: how much, from 1 at the edge to 0 once on the way. */
const see = (v: View, z: Lens, lip: number, x: number, y: number): [number, number, number] => { const sx = X(v, x), sy = Y(v, y), d = y - lip; if (z.k <= 0 || d <= 0) return [sx, sy, 1]; const m = z.k * (1 - 1 / (1 + d / 520)); return [sx + (z.vx - sx) * m, sy + (z.vy - sy) * m, 1 - m]; };
/** What lies around the basin: cells huddled in threes, and more cradles. */
const huddle = (c: C2, i: number) => sprite(c, 'l01huddle' + (i % 3), 130, 130, 0, (p) => { const f = ['#f5abc9', '#f8c3a4', '#d9bdf8'][i % 3]; for (const [x, y, q] of [[-24, 18, 32], [27, 15, 28], [2, -26, 30]]) { p.blob(x, y, q, q * 0.96, { f, s: MAUVE, lw: 3.2 }); p.blob(x + 3, y + 4, q * 0.42, q * 0.38, { f: '#fff2ec', s: false, a: 0.85 }); } });
const puff = (c: C2, i: number) => sprite(c, 'l01puff' + (i % 2), 240, 200, 0, (p) => { for (const [x, y, r] of [[-46, 18, 46], [34, -14, 60], [78, 48, 26], [-78, -42, 20]]) { p.blob(x, y, r, r, { f: '#fff4f8', s: '#ffffff', lw: 5, a: 0.62, n: 16, w: 0.01 }); p.blob(x - r * 0.42, y - r * 0.42, r * 0.2, r * 0.3, { f: '#fff', s: false, rot: 0.7 }); } });
/** The tissue below, and the basin everybody is going to end up in: a spark at first. */
function below(c: C2, v: View, race: Race, o: Nursery): [number, number, number] {
  const { W, H } = v, u = W / 390, y = v.camY, q1 = clamp((y - o.lip) / (o.jump - o.lip)), q2 = clamp((y - o.jump) / (o.land - o.jump)), k = u * (q2 > 0 ? 0.62 * Math.pow(17, q2) : 0.15 * Math.pow(4.1, q1)), hold = 1 - clamp((y - o.lip) / 1500), px = W / 2 - (v.camX - race.level.cx(y)) * 0.12, py = H * (0.4 - 0.2 * hold - 0.02 * q2), R = 330 * k;
  c.fillStyle = '#d9a0d8'; c.fillRect(0, 0, W, H); c.fillStyle = '#cd90cf'; c.beginPath(); for (let i = 0; i < 12; i++) { const a = i * 2.4, d = (420 + i * 90) * k; c.moveTo(px + cos(a) * d + 150 * k, py + sin(a) * d); c.ellipse(px + cos(a) * d, py + sin(a) * d, 150 * k, 105 * k, a, 0, 7); } c.fill();
  // Light all around, the rim, and nectar, brighter and brighter towards the middle.
  const ring = (r: number, f: string, lw = 0) => { c.fillStyle = f; c.beginPath(); c.arc(px, py, r, 0, 7); c.fill(); if (lw) { c.strokeStyle = INK; c.lineWidth = lw; c.stroke(); } }; if (R < H * 1.6) { c.fillStyle = 'rgba(255,240,190,.4)'; c.beginPath(); for (let i = 0; i < 12; i++) { const a = v.t * 0.12 + i * 0.5236; c.moveTo(px, py); c.lineTo(px + cos(a) * R * 2.3, py + sin(a) * R * 2.3); c.lineTo(px + cos(a + 0.24) * R * 2.3, py + sin(a + 0.24) * R * 2.3); } c.fill(); ring(R * 1.13, '#ff9dbd', max(1.5, 7 * k)); } ring(R, '#ffdb84', R < H * 1.6 ? max(1.2, 6 * k) : 0); ring(R * 0.74, '#ffe7a8'); ring(R * 0.42, '#fff6d6');
  c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = max(1, 5 * k); for (let i = 0; i < 3; i++) { const f = (v.t * 0.35 + i / 3) % 1; c.globalAlpha = 1 - f; c.beginPath(); c.arc(px, py, R * (0.1 + 0.85 * f), 0, 7); c.stroke(); } c.globalAlpha = 1;
  if (k < 5) for (let i = 0; i < 16; i++) { const a = (i / 16) * 2 * PI + (i % 2) * 0.12, d = R * (1.42 + (i % 3) * 0.3), x = px + cos(a) * d, z = py + sin(a) * d, m = 80 * k; if (x < -m || x > W + m || z < -m || z > H + m) continue; c.save(); c.translate(x, z); c.scale(k * 1.1, k * 1.1); if (i % 3 === 1) cradle(c, i, 0); else huddle(c, i); c.restore(); }
  // Bubbles come up, and go by.
  const p = clamp((y - o.lip) / (o.land - o.lip)); for (let i = 0; i < 7; i++) { const f = (i / 7 + p * 2.6) % 1, a = i * 2.4 + 0.7, d = (70 + 620 * f * f) * u, x = px + cos(a) * d, z = py + sin(a) * d * 1.25 + 30 * u * (1 - f), s = (0.12 + 1.9 * f * f) * u; c.globalAlpha = 0.8 * min(1, f * 6) * (1 - clamp((f - 0.72) / 0.28)); if (c.globalAlpha < 0.02 || x < -200 * s || x > W + 200 * s) continue; c.save(); c.translate(x, z); c.scale(s, s); puff(c, i); c.restore(); } c.globalAlpha = 1;
  return [px, py, k];
}
type Slice = { a: (y: number) => number; b: (y: number) => number; y0: number; y1: number; f: string; g: string };
/** The channel they all join gets brighter all the way down. */
const LIGHT = [['#ff9dbd', '#ffb8cf'], ['#ffaeb0', '#ffc9c4'], ['#ffc294', '#ffd9b0'], ['#ffd684', '#ffe9b0']];
function descent(c: C2, v: View, race: Race): boolean {
  const o = act(race), L = race.level, me = race.me; if (!o.aloft(me.y) || me.dig > 0) return false; fresh(race); const S = v.S, t = race.t, lip = o.lip, edge = o.zoneOf(EDGE).y0, tun = o.zoneOf(TUNNEL), [h1, h2] = o.walls, fork = o.fork;
  const k = dropT > -9 ? 1 - ease((t - dropT) / 0.85) : ease((me.y - (lip - 640)) / 560), [px, py] = below(c, v, race, o), z: Lens = { k, vx: px, vy: py + 520 * S * 0.9 }, y0 = lowest(v) - 60, y1 = min(o.jump, k > 0 ? lip + 6500 : highest(v) + 80), P0 = (x: number, y: number) => see(v, z, lip, x, y);
  if (me.y < o.jump + 900) {
    const lo = (y: number) => at(L.lo, y), hi = (y: number) => at(L.hi, y), ha = (y: number) => at(h1.lo, y - h1.y0), hb = (y: number) => at(h1.hi, y - h1.y0), hc = (y: number) => at(h2.lo, y - h2.y0), hd = (y: number) => at(h2.hi, y - h2.y0), J = o.join, soft = ['#fff3ea', '#ffe3da'] as const;
    const slices: Slice[] = [{ a: lo, b: hi, y0: edge, y1: fork, f: soft[0], g: soft[1] }]; for (const [a, b, f, g] of [[lo, ha, '#ff9dbd', '#ffbdd2'], [hb, hc, '#ffd35c', '#ffe594'], [hd, hi, '#ffad78', '#ffcba4']] as const) slices.push({ a, b, y0: fork, y1: lip, f: soft[0], g: soft[1] }, { a, b, y0: lip, y1: J, f, g });
    for (const [i, [f, g]] of LIGHT.entries()) slices.push({ a: lo, b: hi, y0: J + ((o.jump - J) * i) / 4, y1: J + ((o.jump - J) * (i + 1)) / 4, f, g });
    const seen = slices.filter((s) => s.y1 > y0 && s.y0 < y1), rows = (a: number, b: number) => { const l: number[] = [a]; for (let y = floor(a / 90) * 90 + 90; y < b; y += k > 0 && y > lip ? 60 + (y - lip) * 0.22 : 90) l.push(y); l.push(b); return l; };
    const way = (s: Slice, dx = 0, dy = 0) => { const l = rows(max(s.y0, y0), min(s.y1, y1)); l.forEach((y, i) => { const [x, w] = P0(s.a(y), y); if (i) c.lineTo(x + dx, w + dy); else c.moveTo(x + dx, w + dy); }); for (let i = l.length - 1; i >= 0; i--) { const [x, w] = P0(s.b(l[i]), l[i]); c.lineTo(x + dx, w + dy); } c.closePath(); };
    const hush = 1 - k; if (hush > 0.05) { c.globalAlpha = 0.16 * hush; c.fillStyle = INK; c.beginPath(); for (const s of seen) if (s.y0 >= lip) way(s, 70 * S, 110 * S); c.fill(); c.globalAlpha = 1; }
    // The tunnel: dusk all around, and the light waiting at the far end.
    const ta = Y(v, tun.y1), tb = Y(v, tun.y0); if (tb > 0 && ta < v.H && k <= 0) { c.fillStyle = NIGHT; c.fillRect(0, max(0, ta), v.W, min(v.H, tb) - max(0, ta)); c.strokeStyle = '#7d4bb0'; c.lineWidth = 5 * S; c.beginPath(); for (let i = 0; i < 14; i++) { const x = ((i * 0.618) % 1) * v.W, y = mod(i * 211 - me.y * 1.7 * (0.7 + (i % 3) * 0.3), 1900), q = Y(v, lowest(v) + y); if (q < ta || q > tb) continue; c.moveTo(x, q); c.lineTo(x, q + 110 * S); } c.stroke(); }
    if (k <= 0) for (const q of [ta, tb]) if (q > -40 * S && q < v.H + 40 * S) { c.fillStyle = INK; c.fillRect(0, q - 22 * S, v.W, 44 * S); c.fillStyle = '#ff9dbd'; c.fillRect(0, q - 14 * S, v.W, 28 * S); }
    for (const s of seen) { c.fillStyle = s.f; c.beginPath(); way(s); c.fill(); }
    // Bands of colour rush past: that is what speed looks like.
    for (const s of seen) { c.fillStyle = s.g; c.beginPath(); for (let y = floor(max(s.y0, y0) / 260) * 260; y < min(s.y1, y1); y += 260) { const a = max(y, s.y0), b = min(y + 130, s.y1); if (b <= a) continue; const q = P0(s.a(a), a), w = P0(s.b(a), a), m = P0((s.a(a) + s.b(a)) / 2, a + 46), q2 = P0(s.a(b), b), w2 = P0(s.b(b), b), m2 = P0((s.a(b) + s.b(b)) / 2, b + 46); c.moveTo(q[0], q[1]); c.quadraticCurveTo(m[0], m[1], w[0], w[1]); c.lineTo(w2[0], w2[1]); c.quadraticCurveTo(m2[0], m2[1], q2[0], q2[1]); c.closePath(); } c.fill(); }
    // Humps on the right: light on top, dark in the dips.
    { const s = slices[6]; for (let i = 0; ; i++) { const y = lip + 500 + (i + 0.5) * HUMP; if (y > J - 500 || y > y1) break; if (y < y0 - 200) continue; const [x, w, m] = P0((s.a(y) + s.b(y)) / 2, y); c.globalAlpha = 0.55; c.fillStyle = '#fff'; c.beginPath(); c.ellipse(x, w, (s.b(y) - s.a(y)) * 0.36 * S * m, 60 * S * m, 0, 0, 7); c.fill(); const [x2, w2, m2] = P0((s.a(y - HUMP / 2) + s.b(y - HUMP / 2)) / 2, y - HUMP / 2); c.globalAlpha = 0.2; c.fillStyle = INK; c.beginPath(); c.ellipse(x2, w2, (s.b(y) - s.a(y)) * 0.44 * S * m2, 40 * S * m2, 0, 0, 7); c.fill(); } c.globalAlpha = 1; }
    c.lineCap = c.lineJoin = 'round'; const rim = (w: number, col: string) => { c.strokeStyle = col; c.lineWidth = w * S; c.beginPath(); for (const s of seen) for (const f of [s.a, s.b]) rows(max(s.y0, y0), min(s.y1, y1)).forEach((y, i) => { const [x, q] = P0(f(y), y); if (i) c.lineTo(x, q); else c.moveTo(x, q); }); c.stroke(); }; if (k > 0.01) { rim(17, INK); rim(8, MILK); } else { rim(30, INK); rim(18, MILK); }
    if (k > 0) { const [x, y] = P0(L.cx(o.jump), o.jump); for (const [q, al] of [[46, 0.35], [31, 0.6], [17, 1]]) { c.globalAlpha = al * k; c.fillStyle = '#fff8dc'; c.beginPath(); c.arc(x, y, q * (v.W / 400) * (1 + 0.06 * sin(v.t * 4 + q)), 0, 7); c.fill(); } c.globalAlpha = 1; } // so far away that only its light shows
    // The edge: a soft lip, and a row of pearls.
    if (lip > y0 && lip < y1) { const a = X(v, lo(lip)), b = X(v, hi(lip)), y = Y(v, lip); c.fillStyle = INK; c.beginPath(); c.roundRect(a - 8 * S, y - 17 * S, b - a + 16 * S, 34 * S, 17 * S); c.fill(); c.fillStyle = ROSE; c.beginPath(); c.roundRect(a - 2 * S, y - 11 * S, b - a + 4 * S, 22 * S, 11 * S); c.fill(); c.fillStyle = MILK; c.beginPath(); for (let x = a + 22 * S; x < b - 10 * S; x += 44 * S) { c.moveTo(x + 6 * S, y); c.arc(x, y, 6 * S, 0, 7); } c.fill(); }
    if (o.jump > y0 && o.jump < y1 + 90 && k <= 0) { const x = X(v, L.cx(o.jump)), h = L.hw(o.jump) * S, y = Y(v, o.jump); c.fillStyle = INK; c.beginPath(); c.roundRect(x - h - 16 * S, y - 18 * S, 2 * h + 32 * S, 36 * S, 18 * S); c.fill(); c.fillStyle = ROSE; c.beginPath(); c.roundRect(x - h - 9 * S, y - 11 * S, 2 * h + 18 * S, 22 * S, 11 * S); c.fill(); for (let i = 0; i < 4; i++) put(c, v, L.cx(o.jump - 130 - i * 120), o.jump - 130 - i * 120, 1.5, 0, () => sprite(c, 'l01arrow', 130, 90, 0, (p) => p.poly([[-46, 26], [0, -26], [46, 26], [46, 2], [0, -48], [-46, 2]].map(([x2, y2]) => [x2, y2 + 10] as P), { f: '#fff', lw: 5 }))); }
    // A few of the others, on their way down.
    if (k <= 0) for (let i = 0; i < 5; i++) { const y = lowest(v) - 200 + mod(i * 520 + me.y * (0.12 + i * 0.03), 2600), s = seen.find((q) => q.y0 >= lip && y > q.y0 && y < q.y1 && (q.y0 >= J || q.f === [slices[2].f, slices[6].f, slices[4].f][i % 3])); if (!s) continue; c.globalAlpha = 0.6; put(c, v, (s.a(y) + s.b(y)) / 2, y, min(0.7, (s.b(y) - s.a(y)) / 330), 0, () => crowdTile(c, 2, v.boil + i)); } c.globalAlpha = 1;
    // Hoops to go through.
    L.near(y0, y1, (e) => { if (e.k !== 'ring' || e.y < edge) return; const [x, y, m] = P0(e.x, e.y); if (m < 0.06) return; c.save(); c.translate(x, y); c.scale(S * m * (e.tt ? 1.25 : 1), S * m * (e.tt ? 1.25 : 1)); if (e.tt) c.globalAlpha = 0.45; sprite(c, 'l01hoop', 150, 90, v.boil, (p) => { p.blob(0, 0, 52, 22, { s: INK, lw: 16, n: 16, w: 0.01 }); p.blob(0, 0, 52, 22, { s: '#ffc93c', lw: 8, n: 16, w: 0.01 }); }); c.restore(); });
    // Two nurses by the edge, to say goodbye.
    if (lip > y0 - 200 && lip < y1 + 200) for (const s of [-1, 1]) put(c, v, L.cx(lip) + s * 214, lip - 90 + 6 * sin(v.t * 4 + s), 0.86, s * 0.06, () => { c.scale(s, 1); nurse(c, 1, v.boil + s); });
    if (fork > y0 - 200 && me.y < lip + 900) gates(c, v, race, o);
    if (k <= 0) glow(c, v, race, tun.y0, tun.y1, false);
  } else { // the dive: newborns fall all around
    for (let i = 0; i < 7; i++) { const f = mod(i * 0.143 + (me.y - o.jump) / 5200, 1), a = i * 2.2, s = 0.25 + 0.9 * f; c.globalAlpha = 0.8 * min(1, f * 6, (1 - f) * 4); c.save(); c.translate(v.W / 2 + cos(a) * v.W * (0.2 + 0.42 * f), v.H * 0.45 + sin(a) * v.H * (0.12 + 0.42 * f)); c.scale(S * s, S * s); c.rotate(v.t * (i % 2 ? 3 : -2.4)); sprite(c, 'l01diver' + (i % 3), 70, 90, v.boil, (p) => { p.line([[0, 12], [6, 22], [-5, 30], [3, 40]], 4.2, MAUVE); p.blob(0, -4, 17, 20, { f: SHADES[i % 5], s: MAUVE, lw: 3.4 }); for (const e of [-1, 1]) p.dot(e * 6.5, -7, 2.8, '#6d3f74'); smile(p, 0, 2, 5, 2.6, '#6d3f74'); }); c.restore(); } c.globalAlpha = 1;
  }
  return true;
}
/** A soft label with one or two lines on it. */
function label(c: C2, key: string, big: string, small: string, f: string, boil: number, w = 240, h = 100) {
  sprite(c, `l01label${key}${big}`, w + 30, h + 30, boil, (p, x) => { p.shape([[-w / 2 + 6, -h / 2 + 8], [-w / 4, -h / 2 - 4], [w / 4, -h / 2 - 4], [w / 2 - 6, -h / 2 + 8], [w / 2 + 12, 0], [w / 2 - 6, h / 2 - 8], [w / 4, h / 2 + 4], [-w / 4, h / 2 + 4], [-w / 2 + 6, h / 2 - 8], [-w / 2 - 12, 0]], { f, lw: 5 }); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = INK; let z = 38; x.font = `${z}px ${DISPLAY}`; z = min(z, (z * (w - 34)) / x.measureText(big).width); x.font = `${z}px ${DISPLAY}`; x.fillText(big, 0, small ? -15 : 0); if (small) { let q = 25; x.font = `800 ${q}px ${BODY}`; q = min(q, (q * (w - 34)) / x.measureText(small).width); x.font = `800 ${q}px ${BODY}`; x.fillText(small, 0, 24); } }, 1.2);
}
/** The cell that sleeps in the middle channel: 0 asleep, 1 woken up, 2 out of the way and glad. */
const keeper = (c: C2, mood: number, boil: number) => sprite(c, 'l01keeper' + mood, 220, 200, boil, (p) => {
  p.blob(0, 0, 90, 80, { f: PEACH, lw: 6, w: 0.012, n: 18 }); p.blob(6, 12, 68, 54, { f: '#ffd0b0', s: false, w: 0.02, n: 16 }); p.blob(-52, -42, 9, 16, { f: '#fff', s: false, rot: 0.8 });
  if (mood === 1) { for (const s of [-1, 1]) { p.blob(s * 24, -8, 14, 15, { f: '#fff', lw: 4 }); p.dot(s * 24, -6, 5); } p.blob(0, 26, 8, 7, { f: '#b5485f', lw: 3.6 }); } else { if (mood) eyesOn(p, 0, -8, 24, 11); else asleep(p, 0, -8, 26, 12, 5); smile(p, 0, 16, mood ? 16 : 9, 4.6); } cheeks(p, 14, 50, 9);
}, 1.1);
/** Three ways down. Two of them are open. */
function gates(c: C2, v: View, race: Race, o: Nursery) {
  const f = o.fork, [h1, h2] = o.walls, L = race.level, y = f + 330, q = y - f, cx = o.keeper.x, t = race.t, since = o.open ? t - o.opened : -1, sx = [(at(L.lo, y) + at(h1.lo, q)) / 2, (at(h1.hi, q) + at(h2.lo, q)) / 2, (at(h2.hi, q) + at(L.hi, y)) / 2];
  const V = race.me.x < cx ? -1 : 1, near = (i: number) => (i === 1 ? 1 : race.me.y > f - 900 && (i - 1) === V ? 1.08 : 1);
  c.globalAlpha = clamp((f + 260 - race.me.y) / 220); if (c.globalAlpha > 0.02) for (const [i, big, small, col] of [[0, tr('VIRAGES', 'BENDS'), tr('et cerceaux', 'and hoops'), ROSE], [2, tr('BOSSES', 'BUMPS'), '', PEACH]] as const) put(c, v, v.camX + clamp(sx[i] + (i - 1) * 30 - v.camX, 160 - v.W / v.S / 2, v.W / v.S / 2 - 160), f + 150, 1.12 * near(i), (i - 1) * 0.04, () => label(c, 'gate', big, small, col, v.boil)); c.globalAlpha = 1;
  const half = (s: number) => { c.scale(s, 1); sprite(c, 'l01cushion', CUSHION + 60, WEDGE + 60, v.boil, (p) => { const h = WEDGE / 2, x0 = -(CUSHION + 60) / 2 + 20; p.shape([[x0 - 4, h + 6], [x0 + 20, h - 30], [x0 + 62, 0], [x0 + CUSHION + 8, -h + 40], [x0 + CUSHION, -h - 6], [x0 + 40, -h - 12], [x0 - 4, -h - 6]], { f: ROSE, lw: 7 }); p.line([[x0 + 12, h - 60], [x0 + 46, -20], [x0 + 78, -h + 40]], 9, BLUSH); }, 1.1); };
  if (since < 0) { // a cushion in the way, and somebody asleep on it
    for (const s of [-1, 1]) put(c, v, cx + s * (CUSHION + 60) / 2 - s * 20, f - WEDGE / 2, 1, 0, () => half(s));
    const beat = 0.5 + 0.5 * sin(v.t * 7); for (let i = 0; i < 2; i++) put(c, v, cx, f - WEDGE + 58 + i * 40 + beat * 8, 0.72, 0, () => sprite(c, 'l01push', 90, 60, 0, (p) => p.line([[-26, 14], [0, -12], [26, 14]], 12, '#fff')));
    const j = t - shutT < 0.6 ? sin((t - shutT) * 45) * 0.1 : 0, z = 1 + 0.025 * sin(v.t * 2.4); put(c, v, cx, f + 14, 1.14 * z, j, () => keeper(c, t - shutT < 0.9 ? 1 : 0, v.boil));
    put(c, v, cx, f - 98, 0.66, 0, () => label(c, 'push', tr('COUP SEC !', 'FLICK UP!'), '', '#fff', v.boil));
  } else { // everything gives way, and rolls to the side
    if (since < 0.7) for (const s of [-1, 1]) { c.globalAlpha = 1 - since / 0.7; put(c, v, cx + s * ((CUSHION + 60) / 2 + since * 420), f - WEDGE / 2 + since * 260, 1, s * since * 1.5, () => half(s)); } c.globalAlpha = 1;
    const g = ease(since / 0.85), yy = f + 14 + 420 * g, w = yy - f, side = (at(h1.lo, w) + at(h1.hi, w)) / 2; put(c, v, cx + (side - cx) * ease(since / 0.6), yy + 6 * abs(sin(v.t * 6)) * g, 1.14 - 0.36 * g, -g * 2 * PI, () => keeper(c, since < 0.5 ? 1 : 2, v.boil));
  }
}
/** Rings of light. The front half goes over the racers. */
function glow(c: C2, v: View, race: Race, a: number, b: number, front: boolean) {
  const L = race.level, y0 = max(a, lowest(v) - 40), y1 = min(b, highest(v) + 40), S = v.S, g = 330; if (y1 <= y0) return; c.save(); c.lineCap = 'round';
  for (let i = Math.ceil(y0 / g); i * g < y1; i++) { const y = i * g, x = X(v, L.cx(y)), q = Y(v, y), rx = (L.hw(y) + 46) * S, ry = 58 * S; c.strokeStyle = GLOW[mod(i, 4)]; for (const [w, al] of front ? [[34, 0.25], [12, 1]] : [[26, 0.22], [9, 0.75]]) { c.globalAlpha = al; c.lineWidth = w * S; c.beginPath(); c.ellipse(x, q, rx, ry, 0, front ? 0 : PI, front ? PI : 2 * PI); c.stroke(); } if (front) { c.globalAlpha = 1; c.strokeStyle = '#fff'; c.lineWidth = 4 * S; c.beginPath(); c.ellipse(x, q, rx, ry, 0, 0.1, PI - 0.1); c.stroke(); } }
  c.restore();
}

// ------------------------------------------------------------------ the youngest of all the Eggs
/** A curl on its head, two nurses beside it, and hearts once somebody is in. */
function newborn(c: C2, v: View, race: Race) {
  const L = race.level, cy = L.len + EGG_OUT, x = L.cx(L.len), top = Y(v, L.len); if (top < -60 || top > v.H + 1400 * v.S) return; const me = race.me, age = me.fin !== null ? race.t - me.fin : -1, tickle = me.dig > 0 && me.fin === null ? sin(v.t * 38) * min(4, me.rate * 0.5) : 0;
  put(c, v, x + tickle, cy + 268 + 4 * sin(v.t * 2.2), 1, 0.05 * sin(v.t * 2.2) + tickle * 0.01, () => sprite(c, 'l01curl', 260, 200, v.boil, (p) => { p.jit = 1.6; for (const [pts, w] of [[[[-14, 84], [-46, 30], [-40, -22], [-4, -22], [-6, 12]], 15], [[[2, 84], [10, 20], [52, -34], [84, -4], [58, 22]], 15], [[[-4, 84], [-10, 24], [6, -40], [22, -66]], 13]] as [P[], number][]) p.limb(pts, w, '#ffb04a', 6); }, 0.9));
  if (age < 0) return; const up = ease((age - 0.3) / 0.4); for (const s of [-1, 1]) put(c, v, x + s * 252, L.len - 150 - (1 - up) * 420 + 7 * abs(sin(v.t * 6 + s)), 0.9, s * 0.05, () => { c.scale(s, 1); nurse(c, 1, v.boil + s); });
  if (age > 0.5) for (let i = 0; i < 6; i++) { const q = (v.t * 0.4 + i / 6) % 1; put(c, v, x + (i - 2.5) * 100 + sin(q * 7 + i) * 24, cy - 60 + q * 520, 1.5 - q * 0.5, sin(q * 6) * 0.3, () => { c.globalAlpha = min(1, q * 6) * (1 - q); sprite(c, 'l01love' + (i % 2), 60, 60, 0, (p) => heartShape(p, 20, i % 2 ? '#ff9dbd' : '#ffd97a', 3.6)); }); } c.globalAlpha = 1;
}

// ------------------------------------------------------------------ the mark, and a few sounds
const NOTE = [60, 62, 64, 67, 69], hz = (n: number, s: NonNullable<ReturnType<typeof audio.studio>>) => s.hz(NOTE[mod(n, 5)] + 12 * min(2, floor(n / 5)) + 5);
/** Something round and soft bounces away. Higher and higher. */
function boop(n: number, deep = false) { const s = audio.studio(); if (!s) return; const f = hz(n, s) * (deep ? 0.5 : 1), a = s.ac.currentTime; s.tone(f, 0.2, { type: 'triangle', to: f * 1.5, g: 0.24 }); s.tone(f * 2, 0.16, { type: 'sine', to: f * 3, g: 0.1, at: a + 0.04 }); s.noise(0.07, 900, { to: 300, g: 0.14, q: 1.4 }); }
/** One hoop after the other, a tune that climbs. */
function chime(n: number) { const s = audio.studio(); if (!s) return; const f = hz(n - 1, s) * 2; s.tone(f, 0.28, { type: 'triangle', g: 0.2 }); s.tone(f * 1.5, 0.2, { type: 'sine', g: 0.09, at: s.ac.currentTime + 0.05 }); s.noise(0.1, 3200, { to: 1200, g: 0.08 }); }
/** After the splash: a big figure, and the two things that made it, hoops and turns. */
function mark(b: Board, race: Race) {
  const o = act(race), t = race.t - o.landed - 0.25; if (o.landed < 0 || t < 0 || t > 1.9 || race.me.mega > 0 || race.me.dig > 0) return; const s = o.riders.get(race.me), { c, W, k } = b, q = clamp(t * 5), out = clamp((t - 1.6) / 0.3), z = k * (0.6 + 0.4 * ease(q)) * (1 + 0.05 * sin(t * 9)); c.save(); c.globalAlpha = q * (1 - out); c.translate(W / 2, b.top + 178 * k - out * 40 * k); c.scale(z, z);
  sprite(c, 'l01mark', 190, 190, b.boil, (p) => { p.blob(0, 0, 82, 78, { f: ROSE, lw: 6, n: 20, w: 0.012 }); p.blob(0, 2, 64, 60, { f: MILK, s: false, n: 18, w: 0.012 }); p.blob(-54, -46, 7, 13, { f: '#fff', s: false, rot: 0.8 }); });
  b.text(String(o.mark), 0, -8, o.mark > 9 ? 62 : 70, { f: o.mark > 8 ? '#ffc93c' : '#ff9dbd', lw: 8 }); b.text('/ 10', 0, 34, 20, { lw: 5 });
  if (s) for (const [i, n] of [s.got, s.spins].entries()) { if (!n) continue; c.save(); c.translate((i ? 1 : -1) * 118, 8); sprite(c, 'l01why' + i, 60, 50, 0, (p) => { if (i) { p.line([[-14, 6], [-12, -10], [4, -16], [16, -4], [10, 12], [-2, 13]], 10); p.line([[-14, 6], [-12, -10], [4, -16], [16, -4], [10, 12], [-2, 13]], 5, '#fff'); p.poly([[-22, 2], [-5, 4], [-15, 17]], { f: '#fff', lw: 3 }); } else { p.blob(0, 0, 22, 12, { s: INK, lw: 11, w: 0.01, n: 14 }); p.blob(0, 0, 22, 12, { s: '#ffc93c', lw: 5.6, w: 0.01, n: 14 }); } }); b.text(String(n), 0, 34, 25, { lw: 6 }); c.restore(); }
  c.restore();
}

export const art: Art = {
  floor: floorOf, thing: thing as Art['thing'], scene: descent,
  hides: (r, race) => { const o = act(race); if (r === race.me || !o.aloft(race.me.y)) return false; return r.y > o.lip + 60 && (dropT < 0 || race.t - dropT < 0.8); }, // already far below
  under(c, v, race) {
    const o = act(race), S = v.S; if (!o.aloft(race.me.y)) { race.level.near(lowest(v) - 100, highest(v) + 100, (e) => { if (e.k !== 'own' || e.a !== CRADLE) return; put(c, v, e.x, e.y, 0.82, 0.04 * sin(v.t * 2), () => nurse(c, 0, v.boil)); put(c, v, e.x, e.y - 170, 1, 0.07 * sin(v.t * 1.6), () => cradle(c, e.b, v.boil)); }); newborn(c, v, race); }
    // Rings of nectar where everybody fell in.
    const w = race.t - o.landed; if (o.landed > 0 && w < 1.6) { const [x, y] = [X(v, race.level.cx(o.land)), Y(v, o.land)]; c.save(); c.strokeStyle = '#fff'; for (let i = 0; i < 4; i++) { const f = clamp(w * 1.1 - i * 0.13); if (f <= 0 || f >= 1) continue; c.globalAlpha = 0.9 * (1 - f); c.lineWidth = (60 - 40 * f) * S; c.beginPath(); c.ellipse(x, y, 1500 * f * S, 1150 * f * S, 0, 0, 7); c.stroke(); } c.restore(); }
  },
  over(c, v, race) {
    const o = act(race), S = v.S, me = race.me, aloft = o.aloft(me.y), edge = o.zoneOf(EDGE).y0; if (me.dig <= 0 && (aloft ? me.y < o.lip : me.y > edge - 2200 && me.y < edge)) veil(c, v, race, edge, aloft); if (aloft && me.y < o.jump + 300) { const z = o.zoneOf(TUNNEL); glow(c, v, race, z.y0, z.y1, true); }
    for (const q of o.toys) { const y = q.y + q.z * 0.62, s = (q.r / 42) * 1.08 * (1 + q.z / 420); c.globalAlpha = min(1, 1.5 - q.t); put(c, v, q.x, y, s, q.rot, () => round(c, q.k, v.boil)); } c.globalAlpha = 1;
    // Drops of nectar on the lens, for a second.
    const w = race.t - o.landed; if (o.landed > 0 && w < 0.9) { c.save(); for (let i = 0; i < 16; i++) { const a = i * 2.4, f = ease(w * 1.6), x = v.W / 2 + cos(a) * v.W * (0.15 + 0.62 * f), y = v.H * 0.55 + sin(a) * v.H * (0.12 + 0.6 * f), r = (26 + (i % 4) * 13) * S * (1 + f); c.globalAlpha = 0.85 * (1 - w / 0.9); c.fillStyle = i % 3 ? '#ffd35c' : '#ff9dbd'; c.beginPath(); c.ellipse(x, y, r, r * 1.5, a + 1.57, 0, 7); c.fill(); } c.restore(); }
  },
  hud: mark, mood: (f) => (f === 'cross' ? 'glad' : f === 'furious' || f === 'panic' ? 'laugh' : f), // never angry: it tickles
  skin: [['#fff0c2', '#ffdf98', '#ffffff'], ['#ffe2bd', '#ffc997', '#fff8ec'], ['#ffd3c9', '#ffb3a8', '#fff3ee']],
  camera(race: Race, q: Cam, dt: number) {
    fresh(race); const o = act(race), me = race.me, L = race.level, k = (s: number) => 1 - Math.exp(-s * dt); if (me.dig > 0) return false;
    if (race.t < 1.5) { const wide = race.t < 0.15; q.z += ((wide ? 0.44 : 0.56) - q.z) * k(wide ? 9 : 1.6); q.low += ((wide ? 0.53 : 0.64) - q.low) * k(5); q.y += (me.y + 30 - q.y) * k(12); q.x += (L.cx(me.y) + me.x * 0.3 - q.x) * k(5); return true; }
    if (!o.aloft(me.y)) return false; const mid = L.span(me.x, me.y), free = (mid[0] + mid[1]) / 2, ride = o.riders.get(me);
    if (me.y < o.lip + 40 && !(ride && !ride.hold)) { const f = clamp((me.y - o.lip + 700) / 700); q.z += (0.56 - 0.06 * f - q.z) * k(3); q.low += (0.62 + 0.2 * f - q.low) * k(4); q.y += (me.y + 20 - q.y) * k(12); q.x += (L.cx(me.y) * 0.7 + me.x * 0.3 - q.x) * k(5); return true; }
    if (me.y < o.jump) { const fast = clamp((me.v - 500) / 1100); q.z += (0.6 - 0.12 * fast - q.z) * k(2); q.low += (0.76 - q.low) * k(2.4); q.y += (me.y + 20 - q.y) * k(16); q.x += (free * 0.65 + me.x * 0.35 - q.x) * k(8); return true; }
    const f = clamp((me.y - o.jump) / (o.land - o.jump)); q.z += (0.42 + 0.3 * f * f - q.z) * k(3); q.low += (0.6 - q.low) * k(3); q.y += (me.y + 20 - q.y) * k(16); q.x += (me.x - q.x) * k(6); return true;
  },
  event(e, stage: Stage) {
    const f = audio.fx, race = stage.race!, o = act(race), me = e.r === race.me, n = e.a ?? 0; fresh(race);
    switch (e.k) {
      case 'mine:go': f.snap(); f.whoosh(); stage.shake = 12; stage.burst(race.level.cx(330), 330, 26, [ROSE, '#fff', HONEY], 620, 9, 1); return true;
      case 'mine:veil': veilT = race.t; f.whoosh(); f.gust(1); stage.flashIt('#ffe9f0', 0.6); stage.shake = 4; return true;
      case 'mine:shut': shutT = race.t; f.bump(); return true;
      case 'mine:open': f.crash(); f.boing(3); stage.shake = 16; stage.flashIt('#fff', 0.4); stage.burst(e.x, e.y, 30, [ROSE, PEACH, '#fff'], 560, 9, 1); return true;
      case 'mine:edge': if (me) { audio.hush(true); f.gust(1); f.heart(); } return true;
      case 'mine:drop': if (me) { dropT = race.t; audio.hush(false); f.leap(); f.whoosh(); stage.shake = 14; stage.pop(tr('LE GRAND DÉPART !', 'HERE WE GO!'), GOLD, true); } return true;
      case 'mine:hump': if (me) { f.boing(1 + (n % 4)); stage.burst(e.x, e.y, 6, ['#fff', PEACH], 260, 6); } return true;
      case 'mine:side': if (me) { f.touch(); f.gust(1); stage.shake = max(stage.shake, 5); stage.burst(e.x + n * 40, e.y, 9, ['#fff', ROSE], 340, 7); } return true;
      case 'mine:hoop': chime(n); stage.burst(e.x, e.y, 6 + min(8, n), [GOLD, '#fff'], 300 + n * 12, 6, 1); if (n > 4 && n % 5 === 0) { f.perfect(); stage.shake = max(stage.shake, 7); stage.pop(`×${n} !`, n > 14 ? '#ff9ac4' : GOLD, n > 9); } return true;
      case 'mine:slip': f.touch(); return true;
      case 'mine:jump': if (me) { f.leap(); stage.shake = 12; stage.flashIt('#fff', 0.55); } return true;
      case 'mine:spin': f.spin(); return true;
      case 'mine:plop': if (abs(e.y - race.me.y) < 1200) f.splash(); stage.burst(e.x, e.y, 10, ['#fff', HONEY], 380, 8); return true;
      case 'mine:splash': f.thud(); f.splash(); f.burst(); { const s = audio.studio(); if (s) { s.tone(120, 0.7, { to: 36, g: 0.6 }); s.noise(1.5, 2400, { to: 240, g: 0.5, q: 0.6, at: s.ac.currentTime + 0.04 }); } } stage.shake = 30; stage.flashIt('#fff3cf', 1); stage.burst(e.x, e.y, 60, ['#fff', HONEY, ROSE], 900, 13, 0); setTimeout(() => { if (stage.race === race) (o.mark > 9 ? f.sequence : f.perfect)(); }, 450); return true;
      case 'land': return me;
      case 'mine:boop': boop(n); stage.shake = max(stage.shake, 2 + min(7, n * 0.4)); stage.burst(e.x, e.y, 5, ['#fff', ROSE, HONEY], 280, 5, 1); return true;
      case 'mine:mother': { boop(0, true); f.burst(); for (let i = 0; i < 8; i++) setTimeout(() => { if (stage.race === race) boop(2 + i); }, 60 + i * 70); stage.shake = 18; stage.flashIt('#ffe3ec', 0.5); stage.burst(e.x, e.y, 34, [ROSE, '#fff', HONEY], 640, 9, 1); return true; }
    }
    return e.k.startsWith('mine:');
  },
};
