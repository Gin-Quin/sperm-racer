// What level 3 draws, plays and says by itself (see `Art` in draw/acts.ts): the tablecloth and its cakes, the straw, the top of the wedding cake, the giant flan and the whole table seen from the sky, and an Egg that bounces and asks for seconds.
import * as audio from '../../audio';
import type { Duel } from '../../boss';
import type { Art } from '../../draw/acts';
import { LIFT, soar } from '../../draw/circuit';
import { BODY, DISPLAY, INK, Pen, sprite, type C2, type P } from '../../draw/ink';
import { strip, type Board } from '../../draw/siege';
import { spermSprite } from '../../draw/swimmer';
import { eyesOn } from '../../draw/themes';
import { highest, lowest, put, X, Y, type View } from '../../draw/things';
import { getLang, tr } from '../../i18n';
import { at, type Ent, type Level, type Zone } from '../../level';
import type { Race, Racer } from '../../race';
import { ALMOND, BUFFET, CARD, CLOTH, CREAM, DECK, FINE, FLAN, LAST, LOFT, STRAW, TABLE, treatX, type Snack } from '../l03';

const CARAMEL = '#c4742a', CUSTARD = '#ffdc85', MILK = '#fff9ec', PINK = '#ffb3d0', MINT = '#a8ecd0', SKYB = '#a9dcff', LEMON = '#ffe98f', LILAC = '#d9c2ff', GOLD = '#ffc93c';
const PASTEL = [PINK, MINT, SKYB, LEMON, LILAC];
const snack = (race: Race) => race.act as Snack;
/** The Egg on its spring, what the picture remembers, and the tally of the moment. */
let owner: Race | null = null, egg = { y: 0, v: 0, t: 0, down: -9, flat: -9, tickle: 0 }, shot = { t: -9, ok: false, taken: false }, count = { n: 0, t: -9, fine: false }, seen = -1, bump = -9;
const fresh = (race: Race) => { if (owner === race) return; owner = race; egg = { y: 0, v: 0, t: race.t, down: -9, flat: -9, tickle: 0 }; shot = { t: -9, ok: false, taken: false }; count = { n: 0, t: -9, fine: false }; seen = -1; bump = -9; };
/** Jelly after a shock: from 1 down to nothing, back and forth. */
const jelly = (q: number, slow = 1) => (q < 0 || q > 2.4 * slow ? 0 : Math.exp((-q * 3.4) / slow) * Math.cos((q * 17) / slow));

// ------------------------------------------------------------------ on the floor
/** Outline of the track between two heights, `out` units wider. */
function path(c: C2, v: View, L: Level, y0: number, y1: number, out = 0) {
  const n = Math.max(1, Math.ceil((y1 - y0) / 70)), y = (i: number) => y0 + ((y1 - y0) * i) / n; c.beginPath();
  for (let i = 0; i <= n; i++) { const x = X(v, at(L.lo, y(i)) - out); if (i) c.lineTo(x, Y(v, y(i))); else c.moveTo(x, Y(v, y(i))); } for (let i = n; i >= 0; i--) c.lineTo(X(v, at(L.hi, y(i)) + out), Y(v, y(i))); c.closePath();
}
/** Gingham: bands across and bands along, half see-through, so that they darken where they meet. */
function gingham(c: C2, v: View, x0: number, x1: number, y0: number, y1: number, cell: number, col: string, cx: number) {
  c.fillStyle = col; const a = Math.max(x0, v.camX - v.W / v.S / 2 - cell), b = Math.min(x1, v.camX + v.W / v.S / 2 + cell), S = v.S;
  for (let k = Math.floor((a - cx) / cell / 2) * 2; cx + k * cell < b; k += 2) c.fillRect(X(v, cx + k * cell), Y(v, y1), cell * S, (y1 - y0) * S); for (let k = Math.floor(y0 / cell / 2) * 2; k * cell < y1; k += 2) c.fillRect(X(v, a), Y(v, (k + 1) * cell), (b - a) * S, cell * S);
}
/** Lace, or blobs of cream, all along both banks. */
function beads(c: C2, v: View, L: Level, y0: number, y1: number, r: number, f: string, step: number, out = 0) {
  c.beginPath(); for (let i = Math.ceil(y0 / step); i * step < y1; i++) for (const s of [-1, 1]) { const y = i * step, x = X(v, at(s < 0 ? L.lo : L.hi, y) + s * out), yy = Y(v, y), q = r * (0.86 + 0.14 * ((i * 7) % 3)) * v.S; c.moveTo(x + q, yy); c.arc(x, yy, q, 0, 7); } c.lineWidth = 5 * v.S; c.strokeStyle = INK; c.stroke(); c.fillStyle = f; c.fill();
}
function invitation(p: Pen, c: C2) {
  p.poly([[-205, -330], [205, -330], [205, 330], [-205, 330]], { f: MILK, lw: 7 }); for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { p.blob(-180 + i * 45, s * 318, 20, 16, { f: i % 2 ? PINK : MINT, lw: 3.4 }); }
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = INK; const say = (s: string, y: number, z: number, f = DISPLAY) => { c.font = `${f === BODY ? '700 ' : ''}${z}px ${f}`; c.fillText(s, 0, y, 370); };
  say(tr('GRAND GOÛTER', 'BIG BIRTHDAY TEA'), -236, 46); say(tr('de naissance', 'for a birth'), -188, 34);
  p.shape([[-92, 20], [92, 20], [74, 104], [-74, 104]], { f: SKYB, lw: 6 }); p.shape([[-92, 24], [-96, -56], [-40, -104], [6, -76], [10, 22]], { f: '#7cc4f5', lw: 6 }); p.line([[-96, 128], [-40, 112], [40, 112], [96, 128]], 8); for (let i = 0; i < 5; i++) p.blob(-66 + i * 33, 24, 18, 12, { f: '#fff', lw: 3.4 });
  c.font = `64px ${DISPLAY}`; c.fillStyle = MILK; c.strokeStyle = INK; c.lineWidth = 9; c.lineJoin = 'round'; c.strokeText('?', 0, 68); c.fillText('?', 0, 68); c.fillStyle = INK;
  say(tr('Prévue dans', 'Due in'), 178, 30, BODY); say(tr('NEUF MOIS', 'NINE MONTHS'), 224, 50); say(tr('(on a pris de l’avance)', '(we got a head start)'), 272, 23, BODY);
}
function floor(c: C2, v: View, race: Race, t: number) {
  const L = race.level, a = lowest(v) - 80, b = highest(v) + 80, S = v.S; fresh(race); c.save();
  for (const z of snack(race).own) {
    const y0 = Math.max(a, z.y0), y1 = Math.min(b, z.y1); if (y0 >= y1) continue; const cx = L.cx((y0 + y1) / 2);
    if (z.n === CARD) put(c, v, L.cx(800), 800, 1.04, -0.05, () => sprite(c, 'l03card' + getLang(), 460, 700, 0, invitation));
    else if (z.n === CLOTH || z.n === FLAN) { path(c, v, L, y0 - 2, y1 + 2); c.save(); c.clip(); c.fillStyle = '#fffaf2'; c.fillRect(0, 0, v.W, v.H); gingham(c, v, cx - 700, cx + 700, y0, y1, 130, z.y0 < 30000 ? 'rgba(98,190,235,.4)' : 'rgba(190,120,225,.36)', cx); c.restore(); beads(c, v, L, y0, y1, 21, '#fff', 44); }
    else if (z.n === BUFFET) { path(c, v, L, y0, y1); c.fillStyle = '#ffe3f0'; c.fill(); c.fillStyle = '#ffcfe4'; c.beginPath(); for (let i = Math.floor(y0 / 120); i * 120 < y1; i++) for (let k = -5; k <= 5; k++) { const x = X(v, cx + (k + (i & 1) * 0.5) * 120), y = Y(v, i * 120), r = 26 * S; if (Math.abs(k) * 120 < 480) { c.moveTo(x + r, y); c.arc(x, y, r, 0, 7); } } c.fill(); beads(c, v, L, y0, y1, 26, LEMON, 62); }
    else if (z.n === STRAW) { path(c, v, L, y0, y1); c.fillStyle = '#ffe25e'; c.fill(); c.fillStyle = '#fff3b0'; c.beginPath(); for (let i = Math.floor(y0 / 74); i * 74 < y1; i++) { const u = ((i * 0.618) % 1) * 1.6 - 0.8, y = i * 74 + ((t * 420) % 74), r = (6 + (i % 3) * 4) * S, x = X(v, L.cx(y) + u * 80), yy = Y(v, y); c.moveTo(x + r, yy); c.arc(x, yy, r, 0, 7); } c.fill(); }
    else if (z.n === CREAM) { path(c, v, L, y0, y1); c.fillStyle = 'rgba(255,252,244,.72)'; c.fill(); c.strokeStyle = '#ffdcb8'; c.lineWidth = 9 * S; c.lineCap = 'round'; c.beginPath(); for (let i = Math.floor(y0 / 150); i * 150 < y1; i++) { const y = i * 150, s = i & 1 ? 1 : -1; c.moveTo(X(v, L.cx(y) - s * 190), Y(v, y)); c.quadraticCurveTo(X(v, L.cx(y)), Y(v, y + 130), X(v, L.cx(y + 40) + s * 190), Y(v, y + 40)); } c.stroke(); beads(c, v, L, y0, y1, 34, '#fffdf6', 54); }
  }
  c.restore();
}

// ------------------------------------------------------------------ things to eat, who are delighted about it
const TREATS: ((p: Pen, joy: boolean) => void)[] = [
  (p, joy) => { p.blob(0, 4, 74, 70, { f: '#a75c1e', lw: 5 }); const n = 14, pts: P[] = []; for (let i = 0; i < n * 2; i++) { const a = (i / n) * Math.PI, r = i % 2 ? 68 : 61; pts.push([Math.cos(a) * r, Math.sin(a) * r - 2]); } p.shape(pts, { f: CUSTARD, lw: 5 }); p.blob(0, -6, 46, 43, { f: CARAMEL, dots: '#a75c1e', dr: 1.6, lw: 4 }); p.blob(-20, -26, 11, 7, { f: '#f0a95a', s: false, rot: -0.6 }); face(p, 0, joy); }, // a flan
  (p, joy) => { p.blob(0, 8, 74, 68, { f: '#fff', lw: 5 }); const pts: P[] = []; for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, r = i % 2 ? 66 : 54; pts.push([Math.cos(a) * r, Math.sin(a) * r]); } p.shape(pts, { f: '#7fdc9a', dots: '#54c07a', dr: 1.7, lw: 5 }); p.blob(-6, -14, 34, 26, { f: '#b6f2c4', s: false }); p.blob(-26, -28, 9, 6, { f: '#fff', s: false, rot: -0.6 }); face(p, 2, joy); }, // a jelly
  (p, joy) => { for (let i = 0; i < 7; i++) { const a = i * 0.9; p.blob(Math.cos(a) * 42, Math.sin(a) * 40, 28, 27, { f: '#e9a858', lw: 5 }); } p.blob(0, 0, 50, 47, { f: '#f3bd70', dots: '#e09a48', dr: 1.6, lw: 4.4 }); p.shape([[-40, -8], [-26, -36], [0, -44], [28, -36], [40, -8], [26, 2], [12, -6], [0, 6], [-14, -6], [-28, 2]], { f: '#fff', lw: 4 }); face(p, 16, joy); }, // a cream puff
  (p, joy) => { p.shape([[-58, -44], [0, -58], [58, -44], [66, 0], [58, 46], [0, 60], [-58, 46], [-66, 0]], { f: '#ffd3e6', lw: 5 }); p.shape([[-44, -36], [0, -46], [44, -36], [46, -14], [0, -6], [-46, -14]], { f: '#fff1f8', s: false }); face(p, 8, joy); }, // a marshmallow
  (p, joy) => { p.blob(0, 8, 70, 64, { f: '#8d6bd8', lw: 5 }); p.blob(0, 3, 67, 58, { f: '#fff3d8', lw: 4 }); p.blob(0, -5, 66, 58, { f: '#b99aff', dots: '#a07ff0', dr: 1.6, lw: 5 }); p.blob(-24, -30, 12, 7, { f: '#e4d6ff', s: false, rot: -0.6 }); face(p, 0, joy); }, // a macaron
];
function face(p: Pen, y: number, joy: boolean) {
  if (joy) { for (const s of [-1, 1]) p.line([[s * 17 - 7, y + 1], [s * 17, y - 7], [s * 17 + 7, y + 1]], 4.4); p.shape([[-13, y + 10], [0, y + 13], [13, y + 10], [8, y + 25], [-8, y + 25]], { f: '#8a2f55', lw: 3.6 }); }
  else { eyesOn(p, 0, y, 16, 7); p.line([[-8, y + 13], [0, y + 18], [8, y + 13]], 3.8); }
  for (const s of [-1, 1]) p.blob(s * 32, y + 10, 7, 4.6, { f: '#ff9ab5', s: false, a: 0.8 });
}
function thing(c: C2, v: View, _b: unknown, race: Race, e: Ent, t: number) {
  if (e.a === ALMOND || Math.abs(e.x - v.camX) > v.W / v.S / 2 + 130 || e.y < lowest(v) - 110 || e.y > highest(v) + 110) return; const me = race.me, q = e.tt ? t - e.tt : 9;
  if (e.a === 1) {
    const x = treatX(e, t), w = jelly(q) * 0.3, idle = Math.sin(t * 4 + e.id) * 0.025, A = snack(race), aim = me.dig <= 0 && me.hop && Math.abs(me.hop.y1 - e.y) < 3 && !!A.zone(e.y, CLOTH);
    put(c, v, x, e.y, e.r / 62, Math.sin(t * 2.3 + e.id) * 0.05, () => { c.fillStyle = 'rgba(32,18,63,.22)'; c.beginPath(); c.ellipse(6, 14, 76, 72, 0, 0, 7); c.fill(); if (aim) { const z = 1.2 + 0.06 * Math.sin(v.t * 13); c.fillStyle = '#fff'; c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); c.ellipse(0, 0, 74 * z, 71 * z, 0, 0, 7); c.fill(); c.stroke(); c.fillStyle = GOLD; c.beginPath(); c.ellipse(0, 0, 66 * z, 63 * z, 0, 0, 7); c.fill(); } c.scale(1 + w + idle, 1 - w - idle); sprite(c, `l03t${e.b}${q < 0.9 ? 'j' : ''}`, 170, 170, v.boil + e.id, (p) => TREATS[e.b](p, q < 0.9)); if (A.lift === e.y && (A.floors.get(me) ?? 0) >= FINE - 1 && e.y >= me.y) { const z = 1 + 0.14 * Math.sin(v.t * 15); c.rotate(v.t * 1.5); c.scale(z, z); sprite(c, 'l03star', 90, 90, v.boil, (p) => p.star(0, 0, 34, { f: '#fff', lw: 6, in: 0.5 })); } });
  } else { // marshmallows of the buffet: soft for everybody, crumbs for a giant
    const w = jelly(q) * 0.34 + Math.sin(t * 5 + e.id) * 0.03, scared = me.mega > 0 && me.dig <= 0 && e.y > me.y && e.y - me.y < 420; put(c, v, e.x + (scared ? Math.sin(t * 38 + e.id) * 3 : 0), e.y, e.r / 44, Math.sin(e.id * 7) * 0.3, () => { c.fillStyle = 'rgba(32,18,63,.2)'; c.beginPath(); c.ellipse(4, 9, 44, 42, 0, 0, 7); c.fill(); c.scale(1 + w, 1 - w); sprite(c, `l03p${e.b}${scared ? 's' : ''}`, 110, 110, v.boil + e.id, (p) => {
      const f = [PINK, MINT, LEMON, LILAC][e.b]; p.shape([[-36, -30], [0, -40], [36, -30], [43, 0], [36, 32], [0, 41], [-36, 32], [-43, 0]], { f, lw: 4.6 }); p.shape([[-28, -26], [0, -33], [28, -26], [28, -12], [0, -7], [-28, -12]], { f: '#ffffffaa', s: false }); if (scared) { eyesOn(p, 0, 2, 11, 7, 0); p.blob(0, 20, 6, 8, { f: '#8a2f55', lw: 3 }); } else { eyesOn(p, 0, 4, 11, 5); p.line([[-6, 15], [0, 19], [6, 15]], 3.2); } }); });
  }
}
/** A sugared almond, up in the air. */
function almond(c: C2, v: View, e: Ent, race: Race, t: number) {
  if (e.dead) return; const s = (e.b > DECK + 60 ? 1.15 : 0.95) * soar(e.b) * Math.max(1, v.fat * 0.9), i = e.id % 4; if (race.me.y > e.y + 40) return;
  put(c, v, e.x, e.y + e.b * LIFT, s, Math.sin(t * 2.2 + e.id) * 0.4, () => sprite(c, 'l03al' + i, 56, 66, v.boil, (p) => { p.shape([[0, -25], [15, -8], [16, 11], [0, 23], [-16, 11], [-15, -8]], { f: [PINK, SKYB, '#fff', LEMON][i], lw: 4 }); p.blob(-5, -7, 4, 7, { f: '#fff', s: false, rot: 0.4 }); }));
}

// ------------------------------------------------------------------ the straw
function straw(c: C2, v: View, race: Race, z: Zone) {
  const L = race.level, y0 = Math.max(z.y0, lowest(v) - 60), y1 = Math.min(z.y1, highest(v) + 60), S = v.S; if (y0 >= y1) return; const wide = 66; c.save(); c.lineCap = 'butt';
  for (const s of [-1, 1]) { const B = s < 0 ? L.lo : L.hi, edge = (o: number, rev = false) => { const n = Math.ceil((y1 - y0) / 60); for (let i = 0; i <= n; i++) { const y = y0 + ((y1 - y0) * (rev ? n - i : i)) / n; c.lineTo(X(v, at(B, y) + s * o), Y(v, y)); } };
    c.beginPath(); edge(-3); edge(wide, true); c.closePath(); c.fillStyle = '#fff'; c.fill(); c.save(); c.clip(); c.fillStyle = '#ff86b8'; c.beginPath(); for (let y = Math.floor(y0 / 150) * 150 - 150; y < y1; y += 150) { const x = at(B, Math.max(z.y0, y)), a = s * 90; c.moveTo(X(v, x - a), Y(v, y)); c.lineTo(X(v, x + a), Y(v, y + 90)); c.lineTo(X(v, x + a), Y(v, y + 165)); c.lineTo(X(v, x - a), Y(v, y + 75)); c.closePath(); } c.fill(); c.restore();
    c.strokeStyle = INK; c.lineWidth = 7 * S; c.beginPath(); edge(-3); c.stroke(); c.beginPath(); edge(wide); c.stroke(); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 8 * S; c.beginPath(); edge(wide * 0.62); c.stroke(); }
  // Both ends of it
  for (const y of [z.y0, z.y1]) { if (y < y0 - 1 || y > y1 + 1) continue; const x0 = at(L.lo, y) - wide - 8, x1 = at(L.hi, y) + wide + 8; new Pen(c, 5, v.boil).poly([[X(v, x0), Y(v, y + 26)], [X(v, x1), Y(v, y + 26)], [X(v, x1), Y(v, y - 22)], [X(v, x0), Y(v, y - 22)]], { f: '#ff86b8', lw: 7 * S }); path(c, v, L, y - 26, y + 30, -4); c.fillStyle = '#ffe25e'; c.fill(); }
  c.restore();
}

// ------------------------------------------------------------------ the wedding cake that waits for a wedding, or for whoever comes first
function cake(c: C2, v: View, race: Race, z: Zone, t: number) {
  const a = Math.max(z.y0 - 420, lowest(v) - 300), b = Math.min(z.y1 + 420, highest(v) + 200); if (a >= b) return; const xs = z.lanes[0].xs, mid = (y: number) => at(xs, Math.max(0, Math.min(z.y1 - z.y0, y - z.y0))), up = DECK * LIFT, S = v.S;
  // The bottom layers, icing and all
  const w = (y: number) => 300 * Math.sqrt(Math.max(0, Math.min(1, (y - z.y0 + 160) / 700))) * Math.sqrt(Math.max(0, Math.min(1, (z.y1 + 160 - y) / 700))), slab = (k: number, o: number, f: string, lw: number) => { const n = 26, l: P[] = [], r: P[] = []; for (let i = 0; i <= n; i++) { const y = z.y0 - 155 + ((z.y1 - z.y0 + 310) * i) / n; if (y < a - 300 || y > b + 300) continue; const q = w(y) * k + 14 * Math.sin(i * 1.9); l.push([X(v, mid(y) - q), Y(v, y + o)]); r.push([X(v, mid(y) + q), Y(v, y + o)]); } if (l.length > 1) new Pen(c, 7, v.boil).shape([...l, ...r.reverse()], { f, lw: lw * S }); };
  slab(1, 0, '#ffc7dd', 8); slab(0.93, 34, '#fff', 7); slab(0.7, 48, '#ffd9e8', 7); slab(0.62, 76, '#fff', 6);
  // The way along the top: nougat, with cream puffs on either side
  const y0 = Math.max(z.y0, a), y1 = Math.min(z.y1, b), n = Math.max(1, Math.ceil((y1 - y0) / 80)); if (y1 <= y0) return; c.beginPath(); for (let i = 0; i <= n; i++) { const y = y0 + ((y1 - y0) * i) / n; c.lineTo(X(v, mid(y) - 96), Y(v, y + up)); } for (let i = n; i >= 0; i--) { const y = y0 + ((y1 - y0) * i) / n; c.lineTo(X(v, mid(y) + 96), Y(v, y + up)); } c.closePath(); c.lineJoin = 'round'; c.lineWidth = 12 * S; c.strokeStyle = INK; c.stroke(); c.fillStyle = '#ffe0a3'; c.fill();
  c.fillStyle = '#f2bf6c'; c.beginPath(); for (let y = Math.ceil(y0 / 64) * 64; y < y1; y += 64) { const x = X(v, mid(y) + 62 * Math.sin(y * 1.7)), yy = Y(v, y + up), r = 9 * S; c.moveTo(x + r, yy); c.arc(x, yy, r, 0, 7); } c.fill();
  for (let i = Math.floor(y1 / 78); i * 78 > y0; i--) for (const s of [-1, 1]) { const y = i * 78; put(c, v, mid(y) + s * 118, y + up, 0.52, i * s, () => sprite(c, 'l03choux' + (((i % 3) + 3) % 3), 120, 120, 0, (p) => { for (let k = 0; k < 6; k++) p.blob(Math.cos(k * 1.05) * 26, Math.sin(k * 1.05) * 26, 24, 24, { f: '#e6a24e', lw: 5 }); p.blob(0, 0, 34, 33, { f: '#f5c47c', lw: 4 }); p.shape([[-24, 6], [-16, -20], [6, -26], [25, -8], [18, 10], [4, 4], [-8, 14]], { f: [PINK, '#fff', MINT][((i % 3) + 3) % 3], lw: 4 }); })); }
  // Right at the end, whoever all this is for has not turned up yet
  put(c, v, mid(z.y1), z.y1 + up + 70, 1.5 + 0.03 * Math.sin(t * 4), Math.sin(t * 2) * 0.05, () => sprite(c, 'l03crib' + getLang(), 180, 170, v.boil, (p, x) => { p.shape([[-58, -4], [58, -4], [46, 48], [-46, 48]], { f: SKYB, lw: 5 }); p.shape([[-58, 0], [-62, -46], [-26, -72], [4, -52], [6, 0]], { f: '#7cc4f5', lw: 5 }); for (let i = 0; i < 4; i++) p.blob(-42 + i * 28, 0, 15, 9, { f: '#fff', lw: 3 }); x.textAlign = 'center'; x.textBaseline = 'middle'; p.poly([[-78, 34], [78, 34], [78, 70], [-78, 70]], { f: MILK, lw: 4 }); x.fillStyle = INK; x.font = `800 21px ${BODY}`; x.fillText(tr('dans 9 mois', 'in 9 months'), 0, 53, 146); }));
}

// ------------------------------------------------------------------ THE flan
function flan(c: C2, v: View, race: Race, t: number) {
  const A = snack(race), z = A.flan, S = v.S, y = z.y0 + 625, x = race.level.cx(y); if (y + 800 < lowest(v) || y - 800 > highest(v)) return;
  let w = 0.03 * Math.sin(t * 2.6); for (const f of A.flops) w += jelly(t - f.t, 1.5) * 0.056 * f.big; const lean = Math.sin(t * 1.9) * 34, p = new Pen(c, 11, v.boil, INK, 1.2), at_ = (o: number, up: number, k: number, f: () => void) => { c.save(); c.translate(X(v, x + lean * o), Y(v, y + up)); c.scale((1 + w * (0.5 + k)) * S, (1 - w * (0.5 + k)) * S); f(); c.restore(); }, flute = (r: number, d: number): P[] => Array.from({ length: 44 }, (_, i) => { const a = (i / 44) * Math.PI * 2, q = r + (i % 2 ? d : -d); return [Math.cos(a) * q, Math.sin(a) * q * 0.98]; });
  at_(0, -16, 0.1, () => p.blob(0, 0, 648, 632, { f: '#fff', lw: 9, n: 26, w: 0.008 })); at_(0, -14, 0.1, () => p.blob(0, 0, 612, 596, { f: '#b96a22', s: false, n: 18, w: 0.03 }));
  at_(0.1, 0, 0.2, () => p.shape(flute(566, 17), { f: '#f2b950', lw: 9 })); at_(0.45, 34, 0.55, () => p.shape(flute(528, 14), { f: CUSTARD, s: false })); at_(0.8, 66, 0.85, () => p.shape(flute(492, 11), { f: '#ffe9a9', lw: 7 }));
  at_(1, 86, 1, () => {
    const drip: P[] = []; for (let i = 0; i < 30; i++) { const a = (i / 30) * Math.PI * 2, q = 440 + (i % 2 ? 26 : -16) + 16 * Math.sin(i * 2.3); drip.push([Math.cos(a) * q, Math.sin(a) * q]); } p.shape(drip, { f: CARAMEL, lw: 8 }); p.blob(0, -8, 392, 384, { f: '#d98a3a', s: false, n: 20 }); p.shape([[-300, -170], [-190, -300], [-40, -350], [-60, -318], [-180, -262], [-262, -150]], { f: '#ffcf8c', s: false });
    // Waves, from wherever somebody has just come down
    c.lineWidth = 11; for (const f of A.flops) { const q = (t - f.t) / 1.1; if (q > 1) continue; c.globalAlpha = (1 - q) * Math.min(1, f.big); c.strokeStyle = '#ffe3b0'; for (const o of [0, 90]) { const r = q * 520 * Math.min(1, 0.4 + f.big * 0.4) - o; if (r < 6) continue; c.beginPath(); c.ellipse(f.x - x, -(f.y - y) + 40, r, r * 0.92, 0, 0, 7); c.stroke(); } } c.globalAlpha = 1;
    // Never been so happy
    const glad = A.start !== null, hit = A.flops.some((f) => f.big >= 1 && t - f.t < 0.3); for (const s of [-1, 1]) { if (hit) p.line([[s * 130 - 46, -120], [s * 130, -152], [s * 130 + 46, -120]], 16); else { p.blob(s * 130, -140, 50, 56, { f: '#fff', lw: 8 }); const lx = Math.max(-1, Math.min(1, (race.me.x - x) / 300)) * 18; p.dot(s * 130 + lx, -140 + (glad ? -6 : 24), 25); p.dot(s * 130 + lx - 8, -150 + (glad ? -6 : 24), 8, '#fff'); } p.blob(s * 236, -58, 46, 28, { f: '#ff9f7a', s: false, a: 0.75 }); }
    if (glad) p.shape([[-120, -56], [0, -34], [120, -56], [92, 44], [0, 82], [-92, 44]], { f: '#7c2748', lw: 8 }); else p.line([[-84, -34], [0, 4], [84, -34]], 13); if (glad) p.shape([[-56, 48], [0, 26], [56, 48], [0, 76]], { f: '#ff9ab5', s: false });
  });
  // Where to come down
  if (A.start !== null && A.flown < 0 && race.me.fin === null) { const [hx, hy] = A.heart(t), q = 1 + 0.08 * Math.sin(v.t * 14), k = A.beat(t).k; if (k < LAST.length) put(c, v, hx, hy + 40, q, 0, () => sprite(c, 'l03heart', 250, 230, v.boil, (p) => { p.blob(0, 0, 108, 98, { f: '#fff', lw: 6 }); p.blob(0, 0, 88, 79, { f: GOLD, lw: 5 }); p.star(0, 0, 54, { f: '#fff', lw: 5 }); })); }
}

// ------------------------------------------------------------------ the whole table, from up there
type Draw = (p: Pen, c: C2) => void;
const guest = (f: string, ears: 'round' | 'long' | 'none', hat: string): Draw => (p) => { for (const s of [-1, 1]) { if (ears === 'round') p.blob(s * 50, -52, 26, 26, { f, lw: 6 }); if (ears === 'long') p.blob(s * 34, -92, 20, 56, { f, lw: 6, rot: s * 0.2 }); p.limb([[s * 58, 50], [s * 104, 10], [s * 112, -44]], 28, f, 6); } p.blob(0, 74, 76, 62, { f, lw: 6 }); p.blob(0, -8, 74, 68, { f, lw: 6 }); p.poly([[-34, -62], [0, -138], [34, -62]], { f: hat, lw: 6 }); p.blob(0, -138, 13, 13, { f: '#fff', lw: 5 }); if (ears === 'none') p.shape([[-26, 14], [0, 4], [26, 14], [0, 32]], { f: '#ff9f3c', lw: 5 }); else { p.blob(0, 18, 30, 23, { f: '#fff', lw: 4 }); p.blob(0, 10, 9, 6, { f: INK, s: false }); p.line([[-10, 23], [0, 29], [10, 23]], 4); } eyesOn(p, 0, -14, 27, 10); };
const SPREAD: [string, number, number, Draw][] = [
  ['bottle', 250, 520, (p) => { p.shape([[-84, 230], [-92, -70], [-60, -120], [60, -120], [92, -70], [84, 230]], { f: '#e6f6ff', lw: 8 }); p.shape([[-76, 222], [-82, 20], [0, 8], [82, 20], [76, 222]], { f: '#fff', lw: 5 }); for (let i = 0; i < 5; i++) p.line([[30, 180 - i * 46], [66, 180 - i * 46]], 6); p.poly([[-76, -118], [76, -118], [76, -164], [-76, -164]], { f: '#5fb8f0', lw: 7 }); p.shape([[-54, -164], [-40, -196], [-18, -204], [-16, -238], [16, -238], [18, -204], [40, -196], [54, -164]], { f: '#ffd9a0', lw: 7 }); eyesOn(p, 0, 96, 26, 11); p.line([[-14, 122], [0, 132], [14, 122]], 6); }],
  ['plate', 420, 420, (p) => { p.blob(0, 0, 194, 190, { f: '#fff', lw: 8, n: 18, w: 0.01 }); p.blob(0, 0, 146, 142, { f: '#dff3ff', lw: 5, n: 18, w: 0.01 }); for (const [x, y] of [[-62, -40], [20, -66], [78, 0], [-20, 28], [44, 66], [-74, 52]] as P[]) { p.blob(x, y, 42, 40, { f: '#efb364', lw: 5 }); p.shape([[x - 28, y], [x - 12, y - 28], [x + 16, y - 26], [x + 28, y + 2], [x, y + 8]], { f: '#fff', lw: 4 }); } }],
  ['pot', 440, 380, (p) => { p.limb([[120, 10], [186, -50], [196, -84]], 34, '#ffd45c', 7); p.limb([[-126, -44], [-196, -20], [-180, 62], [-118, 62]], 22, '#ffd45c', 7); p.blob(0, 20, 146, 134, { f: LEMON, lw: 8 }); p.blob(0, 0, 104, 92, { f: '#fff3c0', lw: 6 }); p.blob(0, -4, 26, 24, { f: '#ff86b8', lw: 6 }); eyesOn(p, 0, 60, 34, 12); p.line([[-14, 90], [0, 100], [14, 90]], 6); }],
  ['macarons', 340, 360, (p) => { for (const [x, y, f] of [[-74, 70, '#8ee0b0'], [74, 74, PINK], [0, 80, LEMON], [-38, 0, SKYB], [40, 4, LILAC], [0, -72, '#ffb98a']] as [number, number, string][]) { p.blob(x, y + 10, 70, 56, { f, lw: 6 }); p.blob(x, y + 2, 66, 48, { f: '#fff3d8', lw: 5 }); p.blob(x, y - 10, 68, 50, { f, lw: 6 }); } }],
  ['rattle', 260, 420, (p) => { p.limb([[0, 160], [0, -20]], 30, '#fff', 7); p.blob(0, 166, 42, 40, { f: MINT, lw: 7 }); p.blob(0, -90, 100, 98, { f: PINK, lw: 8 }); p.star(0, -90, 58, { f: '#fff', lw: 5 }); }],
  ['cakes', 460, 460, (p) => { p.blob(0, 0, 214, 208, { f: '#fff', lw: 8, n: 18, w: 0.01 }); for (const [r, f] of [[172, PINK], [126, '#fff'], [84, MINT], [44, '#fff']] as [number, string][]) { p.blob(0, 0, r, r * 0.97, { f, lw: 7, n: 18, w: 0.02 }); for (let i = 0; i < Math.round(r / 11); i++) { const a = (i / Math.round(r / 11)) * Math.PI * 2; p.blob(Math.cos(a) * r, Math.sin(a) * r * 0.97, 15, 15, { f: f === '#fff' ? '#ffd0e2' : '#fff', lw: 4 }); } } p.line([[0, 6], [0, -30]], 9, '#ff9f3c'); p.shape([[0, -66], [13, -42], [0, -28], [-13, -42]], { f: GOLD, lw: 4 }); }],
  ['bear', 270, 330, guest('#d99a5b', 'round', '#6fb7ff')], ['rabbit', 270, 340, guest('#f3e2f5', 'long', LEMON)], ['duck', 270, 330, guest('#ffdf5e', 'none', '#b38cf0')],
];
/** Where it all stands: what, how far from the middle, how far along the table (from 0 to 1), how big, how turned. */
const LAID: [number, number, number, number, number][] = [[6, -500, 0.05, 1.1, 0.3], [7, 505, 0.09, 1.1, -0.3], [1, -215, 0.13, 0.95, 0], [0, 290, 0.2, 1, 0.5], [8, -505, 0.27, 1.1, 0.3], [2, -120, 0.32, 1, 0], [6, 510, 0.37, 1.1, -0.3], [5, 170, 0.47, 1.25, 0], [3, -330, 0.5, 1, 0.1], [7, -520, 0.62, 1.1, 0.3], [0, -170, 0.66, 0.95, -0.7], [8, 505, 0.6, 1.1, -0.3], [1, 250, 0.72, 0.9, 0.4], [4, -300, 0.83, 0.9, 0.5], [2, 120, 0.87, 0.95, 0], [6, 500, 0.86, 1.1, -0.3], [7, -505, 0.93, 1.1, 0.3]];
function table(c: C2, v: View, race: Race, t: number) {
  const A = snack(race), z = A.table, y0 = A.flan.y0 + 560, y1 = z.y1 + 40, a = Math.max(y0, lowest(v) - 40), b = Math.min(y1, highest(v) + 40); if (a >= b) return; const cx = race.level.cx(y0), S = v.S;
  if (y1 < highest(v) + 80) { c.beginPath(); for (let i = -14; i <= 14; i++) { const x = X(v, cx + i * 76), y = Y(v, y1); c.moveTo(x + 42 * S, y); c.arc(x, y, 42 * S, 0, 7); } c.strokeStyle = INK; c.lineWidth = 9 * S; c.stroke(); c.fillStyle = '#fff'; c.fill(); }
  c.fillStyle = '#fffaf2'; c.fillRect(0, Y(v, b), v.W, (b - a) * S + 1); gingham(c, v, cx - 1500, cx + 1500, a, b, 180, 'rgba(190,120,225,.32)', cx); const flying = race.me.hop?.k === 'fly';
  for (const [k, x, q, s, rot] of LAID) { const y = z.y0 + 60 + q * (z.y1 - z.y0 - 120), [name, w, h, draw] = SPREAD[k]; if (y > b + 320 || y < a - 320) continue; const who = k > 5, near = flying && Math.abs(y - race.me.y - 500) < 900, hop = who && near ? Math.abs(Math.sin(t * 9 + x)) * 46 : 0; put(c, v, cx + x, y + hop, s * (who && near ? 1.08 : 1), who ? rot + Math.sin(t * 7 + x) * (near ? 0.14 : 0.03) : rot, () => { c.fillStyle = 'rgba(32,18,63,.16)'; c.beginPath(); c.ellipse(14, 26, w * 0.4, h * 0.36, 0, 0, 7); c.fill(); sprite(c, 'l03' + name, w, h, who ? v.boil : 0, draw, 1, true); }); }
}

/** Strings of little flags over the first stretch, candles all along the evening. */
function bunting(c: C2, v: View, race: Race, t: number) {
  const L = race.level, a = lowest(v), b = highest(v), S = v.S, eve = snack(race).own.filter((z) => z.n === CLOTH)[1];
  for (let i = Math.max(0, Math.floor((a - 400) / 1150)); i < 7; i++) { const y = 1750 + i * 1150; if (y < a - 100 || y > b + 200) continue; const x0 = at(L.lo, y) - 10, x1 = at(L.hi, y) + 10, n = 9, p = (f: number): P => [X(v, x0 + (x1 - x0) * f), Y(v, y + (i & 1 ? 70 * f : 70 * (1 - f)) - 260 * f * (1 - f) + 6 * Math.sin(t * 3 + f * 9))]; c.strokeStyle = INK; c.lineWidth = 6 * S; c.beginPath(); for (let k = 0; k <= 14; k++) c.lineTo(...p(k / 14)); c.stroke(); c.lineJoin = 'round'; for (let k = 0; k < n; k++) { const [ax, ay] = p((k + 0.14) / n), [bx, by] = p((k + 0.86) / n), sw = Math.sin(t * 4 + k) * 7 * S; c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.lineTo((ax + bx) / 2 + sw, (ay + by) / 2 + 48 * S); c.closePath(); c.fillStyle = PASTEL[(k + i) % 5]; c.fill(); c.lineWidth = 5 * S; c.stroke(); } }
  if (eve) for (let i = Math.floor(Math.max(eve.y0, a - 100) / 330); i * 330 < Math.min(eve.y1, b + 100); i++) for (const s of [-1, 1]) { const y = i * 330 + (s > 0 ? 165 : 0); if (y < eve.y0) continue; put(c, v, at(s < 0 ? L.lo : L.hi, y) - s * 6, y, 1.25, 0, () => { c.globalAlpha = 0.26 + 0.07 * Math.sin(t * 9 + i); c.fillStyle = '#ffe45c'; c.beginPath(); c.arc(0, -52, 60, 0, 7); c.fill(); c.globalAlpha = 1; sprite(c, 'l03candle' + (i & 1), 70, 150, v.boil + i, (p) => { p.poly([[-12, 48], [-12, -28], [12, -28], [12, 48]], { f: i & 1 ? PINK : SKYB, lw: 4.4 }); for (const q of [-8, 14, 36]) p.line([[-11, q + 8], [11, q - 4]], 5, '#fff'); p.shape([[0, -72], [13, -46], [0, -32], [-13, -46]], { f: GOLD, lw: 4 }); p.blob(0, -44, 5, 7, { f: '#fff', s: false }); }); }); }
}

function under(c: C2, v: View, race: Race, t: number) {
  const A = snack(race), a = lowest(v), b = highest(v), S = v.S; fresh(race);
  for (const z of A.own) if (z.y1 > a - 600 && z.y0 < b + 600) { if (z.n === STRAW) straw(c, v, race, z); else if (z.n === LOFT) cake(c, v, race, z, t); else if (z.n === TABLE) table(c, v, race, t); }
  bunting(c, v, race, t); flan(c, v, race, t);
  // Where this bounce comes down
  const me = race.me, H = me.hop; if (H && me.z > 8 && me.dig <= 0 && !A.guests.has(me) && (H.k === 'fly' || A.zone(H.y1, CLOTH))) { const q = 1 + 0.1 * Math.sin(v.t * 16), x = me.x + race.level.cx(H.y1) - race.level.cx(me.y); c.lineCap = 'round'; for (const [w, s] of [[13, INK], [7, '#fff']] as const) { c.strokeStyle = s; c.lineWidth = w * S; c.beginPath(); c.ellipse(X(v, x), Y(v, H.y1), 30 * q * S, 28 * q * S, 0, 0, 7); c.stroke(); } c.fillStyle = '#ff9ad0'; c.beginPath(); c.arc(X(v, x), Y(v, H.y1), 11 * S, 0, 7); c.fill(); }
  race.level.near(a - 400, b + 60, (e) => { if (e.k === 'own' && e.a === ALMOND) almond(c, v, e, race, t); });
}

// ------------------------------------------------------------------ the camera steps back as one goes up
function camera(race: Race, q: { x: number; y: number; z: number; low: number }, dt: number): boolean {
  const A = snack(race), me = race.me, L = race.level, k = (s: number) => 1 - Math.exp(-s * dt);
  if (me.dig > 0) { if (egg.y < 12 && Math.abs(q.z - 0.6 - 0.05 * me.dig) < 0.03) return false; if (me.fin !== null) return false; const z = 0.6 + 0.05 * me.dig - Math.min(0.13, egg.y / 1500); q.z += (z - q.z) * k(4); q.low += (0.655 + Math.min(0.06, egg.y / 4200) - q.low) * k(4); q.y += (L.len - q.y) * k(5); q.x += (L.cx(L.len) - q.x) * k(4); return true; }
  const z = A.zone(me.y), H = me.hop, fly = H?.k === 'fly', on = A.guests.has(me), deck = A.deck.has(me), over = !!H && (z?.n === CLOTH || !!A.zone(H.y1, CLOTH)); if (!fly && !on && !deck && !over) return false;
  const h = on ? (A.start === null ? 0 : [260, 400, 640][Math.min(2, A.beat(race.t).k)]) : deck ? (A.deck.get(me) ? 250 : 520) : H!.h, want = on ? 0.5 - h / 5200 : fly ? 0.36 : Math.max(0.42, 0.73 - (h * 0.75 + me.z * 0.25) / 1750); q.z += (want - q.z) * k(want < q.z ? 3 : 1.8); q.low += ((on ? 0.6 : fly ? 0.72 : 0.72) - q.low) * k(2.4);
  const c = L.cx(me.y), side = fly || on ? 0.35 : deck ? 0.5 : 0.62; q.y += (me.y + (on ? 60 : 20) - q.y) * k(13); q.x += (c + (me.x - c) * side - q.x) * k(5); return true;
}

// ------------------------------------------------------------------ the Egg: a big wobbly pudding that will not stay down
/** Its own spring follows the fight: up it goes when it is asked to be sent back, higher with each bounce in a row. */
function spring(race: Race) {
  const d = race.duel, { t } = race, dt = Math.min(0.05, Math.max(0, t - egg.t)); egg.t = t; if (race.me.fin !== null) { egg.y *= Math.exp(-6 * dt); return; } let row = 0; for (let i = 0; i <= d.at && i < d.combo.length; i++) row = d.combo[i].m === 'up' ? row + 1 : 0;
  const top = 90 + 75 * Math.min(3, row); let want = 0; if (d.on && d.move === 'up') { const q = Math.min(1, d.t / Math.max(0.1, d.len)); want = d.phase === 'warn' ? (q < 0.25 ? -14 : top * Math.sin(((q - 0.25) / 0.75) * 1.57)) : d.asks ? top * (1 - q * q) : d.result === 'won' ? top * 1.15 : 0; } else if (d.on && d.was === 'up' && d.result === 'won' && d.since < 0.4) want = top * (1 - d.since / 0.4);
  const was = egg.y; egg.y += (want - egg.y) * (1 - Math.exp(-15 * dt)); if (was > 26 && egg.y <= 26) egg.down = t; egg.tickle += ((d.on && d.move === 'mash' && d.asks ? 1 : 0) - egg.tickle) * (1 - Math.exp(-9 * dt));
}
function pose(race: Race) {
  fresh(race); if (race.woke === null) { const q = Math.sin(race.t * 2.4) * 0.014; return { x: 0, y: 0, sx: 1 + q, sy: 1 - q }; }
  const { t } = race, w = jelly(t - egg.down, 1.2) * 0.11 + jelly(t - egg.flat, 1.4) * 0.2 + jelly(t - bump, 0.8) * 0.05 + Math.sin(t * 5) * 0.012, low = egg.y < 0 ? -egg.y / 160 : -Math.min(0.06, egg.y / 4200); return { x: Math.sin(t * 34) * 13 * egg.tickle, y: Math.max(0, egg.y), sx: 1 + w + low, sy: 1 - w - low };
}
/** Caramel on its head, a dollop of cream, a napkin round its neck. */
function wear(c: C2, S: number, race: Race, v: View) {
  const p = new Pen(c, 23, v.boil, INK, 1.2), k = 340 * S, u = (x: number, y: number): P => [x * k, y * k], sway = Math.sin(race.t * 5) * 0.012, lw = 6 * S;
  p.shape([u(-0.86, -0.42), u(-0.72, -0.72), u(-0.4, -0.96), u(0, -1.04), u(0.4, -0.96), u(0.72, -0.72), u(0.86, -0.42), u(0.74, -0.3), u(0.62, -0.46), u(0.48, -0.5), u(0.36, -0.2), u(0.22, -0.44), u(0.04, -0.5), u(-0.12, -0.3), u(-0.28, -0.48), u(-0.44, -0.46), u(-0.56, -0.16), u(-0.7, -0.4)], { f: CARAMEL, dots: '#a75c1e', dr: 2.2, lw }); p.shape([u(-0.62, -0.62), u(-0.36, -0.82), u(-0.08, -0.9), u(-0.3, -0.74), u(-0.5, -0.56)], { f: '#f0a95a', s: false });
  for (const [x, y, r] of [[-0.24, -0.92, 0.17], [0.24, -0.92, 0.17], [0, -1.0, 0.2], [0.02 + sway, -1.16, 0.13]]) p.blob(x * k, y * k, r * k, r * k * 0.86, { f: '#fff', lw }); p.blob((0.03 + sway * 2) * k, -1.32 * k, 0.085 * k, 0.085 * k, { f: GOLD, lw });
  p.shape([u(-0.62, 0.72), u(0, 0.78), u(0.62, 0.72), u(0.36, 0.92), u(0, 0.995), u(-0.36, 0.92)], { f: '#fff', lw }); c.save(); c.globalAlpha = 0.75; for (let i = -2; i <= 2; i++) p.dot(i * 0.2 * k, (0.86 - Math.abs(i) * 0.02) * k, 0.045 * k, i % 2 ? '#7cc4f5' : '#ff9ad0'); c.restore(); for (const s of [-1, 1]) p.shape([u(s * 0.6, 0.7), u(s * 0.86, 0.6), u(s * 0.8, 0.78)], { f: '#fff', lw });
}
/** A serving spoon, over the half of the plate it is about to help itself to. */
function glove(c: C2, v: View, race: Race): boolean {
  const d = race.duel, live = d.move === 'goL' || d.move === 'goR', back = !live && (d.was === 'goL' || d.was === 'goR') && d.since < 0.3; if (!live && !back) return true;
  const s = (live ? d.move : d.was) === 'goL' ? 1 : -1, L = race.level, cx = L.cx(L.len), S = v.S, f = !live ? 1 - d.since / 0.3 : d.phase === 'warn' ? 0 : Math.max(0, 1 - (d.len - d.t) / 0.15), up = live && d.phase === 'warn' ? Math.min(1, d.t / 0.25) : 1, k = v.W / 400;
  if (live) { const x0 = X(v, cx + s * 26), x1 = s > 0 ? v.W + 20 : -20, y0 = Y(v, L.len + 40); c.save(); c.globalAlpha = (0.24 + 0.08 * Math.sin(v.t * 14)) * up; c.fillStyle = '#ffb03c'; c.fillRect(Math.min(x0, x1), y0, Math.abs(x1 - x0), v.H - y0); c.globalAlpha = 0.7 * up; c.strokeStyle = '#fff'; c.lineWidth = 7 * S; c.setLineDash([26 * S, 20 * S]); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0, v.H); c.stroke(); c.restore();
    // The way out, on the other side
    const ax = X(v, cx) - s * (92 + 9 * Math.sin(v.t * 13)) * k, ay = Y(v, L.len - 30); c.save(); c.translate(ax, ay); c.scale(-s * k * 0.62 * up, k * 0.62 * up); sprite(c, 'l03way', 150, 120, v.boil, (p) => p.poly([[-54, -17], [8, -17], [8, -42], [58, 0], [8, 42], [8, 17], [-54, 17]], { f: '#8ee06a', lw: 7 })); c.restore(); }
  const hx = cx + s * (215 - 70 * f), hy = L.len + 250 - 285 * f + (1 - up) * 420 + (live && d.phase === 'act' ? Math.sin(v.t * 26) * 8 : 0);
  put(c, v, hx, hy, 1.35 + 0.35 * f, -s * (0.5 - 0.5 * f), () => sprite(c, 'l03spoon', 180, 560, v.boil, (p) => { p.limb([[0, -262], [0, 60]], 24, '#d5dcea', 6); p.shape([[-40, 60], [0, 40], [40, 60], [68, 128], [56, 208], [0, 246], [-56, 208], [-68, 128]], { f: '#eef3fb', lw: 7 }); p.shape([[-38, 100], [0, 84], [38, 100], [46, 150], [0, 214], [-46, 150]], { f: '#c3cde0', s: false }); p.shape([[-40, 128], [-20, 92], [16, 88], [42, 122], [36, 172], [0, 196], [-36, 172]], { f: CUSTARD, lw: 5 }); p.shape([[-26, 124], [0, 102], [28, 122], [16, 140], [0, 132], [-14, 144]], { f: CARAMEL, lw: 4 }); })); return true;
}
/** Say cheese: a frame around everybody. */
function move(b: Board, race: Race, d: Duel): boolean {
  if (!d.on || d.move !== 'freeze' || (!d.asks && d.phase !== 'warn')) return false; const { c, k, t, W, H } = b, on = d.asks, m = 26 * k, y0 = H * 0.15, y1 = H * 0.9, l = 46 * k; c.save(); c.lineCap = c.lineJoin = 'round'; for (const [w, s] of [[13 * k, INK], [6 * k, on ? '#ffe45c' : '#fff']] as const) { c.strokeStyle = s; c.lineWidth = w; c.beginPath(); for (const [x, y, sx, sy] of [[m, y0, 1, 1], [W - m, y0, -1, 1], [m, y1, 1, -1], [W - m, y1, -1, -1]]) { c.moveTo(x + sx * l, y); c.lineTo(x, y); c.lineTo(x, y + sy * l); } c.stroke(); } c.restore();
  if (on) { b.text(tr('ON NE BOUGE PLUS !', 'NOBODY MOVE!'), W / 2, H * 0.72, (34 + Math.sin(t * 20)) * k, { f: '#ffe45c', w: W - 60 * k }); const q = Math.min(1, d.t / d.len), z = 34 * k; c.fillStyle = INK; c.beginPath(); c.arc(W / 2, H * 0.8, z, 0, 7); c.fill(); c.fillStyle = '#8ee06a'; c.beginPath(); c.moveTo(W / 2, H * 0.8); c.arc(W / 2, H * 0.8, z * 0.8, -1.57, -1.57 + 6.28 * q); c.closePath(); c.fill(); }
  else b.text(tr('SOURIEZ !', 'SAY CHEESE!'), W / 2, H * 0.72, (46 + Math.sin(t * 20)) * k, { f: '#fff', w: W - 60 * k }); strip(b, d); return true;
}

/** The souvenir: everybody around the Egg, or a blur. */
function souvenir(b: Board, race: Race) {
  const age = race.me.fin === null ? -1 : race.t - race.me.fin - 0.9; if (age < 0) return; const { c, k, W, H } = b, q = Math.min(1, age * 2.6), z = k * (1.12 + (1 - q) * (1 - q) * 1.1), blur = shot.taken && !shot.ok, pals = [race.me, ...race.order.filter((r) => r !== race.me)].slice(0, 5); if (seen < 1) { seen = 1; audio.fx.near(); }
  c.save(); c.globalAlpha = Math.min(1, age * 5); c.translate(W / 2, H * 0.79 + (1 - q) * 130 * k); c.rotate(-0.07 + (1 - q) * 0.5); c.scale(z, z); c.fillStyle = 'rgba(32,18,63,.35)'; c.fillRect(-92, -84, 196, 190); sprite(c, `l03pola${+blur}${getLang()}`, 210, 200, 0, (p, x) => {
    p.poly([[-98, -92], [98, -92], [98, 92], [-98, 92]], { f: '#fff', lw: 4 }); x.save(); x.beginPath(); x.rect(-86, -80, 172, 124); x.clip(); x.fillStyle = '#bfe9ff'; x.fillRect(-86, -80, 172, 124); for (let i = 0; i < 9; i++) { x.fillStyle = PASTEL[i % 5]; x.beginPath(); x.moveTo(-86 + i * 20, -80); x.lineTo(-68 + i * 20, -80); x.lineTo(-77 + i * 20, -60); x.fill(); }
    for (const o of blur ? [-13, 11, 0] : [0]) { x.globalAlpha = blur ? 0.45 : 1; p.blob(o, -8, 52, 48, { f: '#ffe08a', lw: 4 }); p.shape([[-44 + o, -26], [-24 + o, -54], [o, -60], [24 + o, -54], [44 + o, -26], [22 + o, -34], [8 + o, -22], [-10 + o, -36], [-26 + o, -24]], { f: CARAMEL, lw: 3.4 }); for (const s of [-1, 1]) p.line([[o + s * 18 - 7, -7], [o + s * 18, -14], [o + s * 18 + 7, -7]], 3.6); p.shape([[o - 16, 4], [o, 8], [o + 16, 4], [o + 8, 20], [o - 8, 20]], { f: '#8a2f55', lw: 3 }); } x.restore(); p.poly([[-86, -80], [86, -80], [86, 44], [-86, 44]], { lw: 3.4 });
    x.fillStyle = INK; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `800 17px ${BODY}`; x.fillText(blur ? tr('Quelqu’un a bougé.', 'Somebody moved.') : tr('Merci à toute la bande !', 'Thanks for coming!'), 0, 60, 176); x.font = `600 13px ${BODY}`; x.fillText(tr('(Avec neuf mois d’avance.)', '(Nine months early.)'), 0, 79, 176);
  });
  c.save(); c.beginPath(); c.rect(-85, -79, 170, 122); c.clip(); pals.forEach((r: Racer, i) => { const x = [0, -48, 48, -74, 74][i], y = [34, 30, 30, 16, 16][i]; for (const o of blur ? [-9, 9] : [0]) { c.save(); c.translate(x + o, y); c.rotate([0, 0.2, -0.2, 0.4, -0.4][i]); c.scale(i ? 0.62 : 0.8, i ? 0.62 : 0.8); if (blur) c.globalAlpha *= 0.5; spermSprite(c, r.skin.pack, b.boil, !i); c.restore(); } }); c.restore(); if (age < 0.25) { c.globalAlpha = 1 - age * 4; c.fillStyle = '#fff'; c.fillRect(-86, -80, 172, 124); } c.restore();
}

// ------------------------------------------------------------------ what it sounds like
const SCALE = [60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84, 86, 88, 91, 93, 96];
const ding = (n: number, g = 0.16, type: OscillatorType = 'triangle') => { const s = audio.studio(); if (s) { const m = SCALE[Math.max(0, Math.min(SCALE.length - 1, n))]; s.tone(s.hz(m), 0.28, { type, g }); s.tone(s.hz(m + 12), 0.2, { type: 'sine', g: g * 0.5 }); } };
/** The belly of a pudding. */
const flop = (n: number) => { const s = audio.studio(); if (!s) return; s.tone(120 - n * 12, 0.5, { type: 'sine', to: 46, g: 0.5 }); s.tone(210, 0.55, { type: 'triangle', to: 90 + n * 30, g: 0.22 }); s.noise(0.24, 500, { to: 160, g: 0.35 }); };
/** Up it goes, and the higher it goes the longer it lasts. */
const whee = (len: number, top: number) => { const s = audio.studio(); if (s) { s.tone(260, len, { type: 'sine', to: top, g: 0.16 }); s.tone(390, len, { type: 'triangle', to: top * 1.5, g: 0.07 }); } };

export const art: Art = {
  floor, thing, under, camera, pose, wear, glove, move, meek: true, won: 4.2,
  // Nobody is cross at a birthday tea. A new flavour for each layer: vanilla, strawberry, pistachio
  mood: (g, race) => (g === 'cross' && race.me.fin === null || g === 'furious' ? (race.duel.move === 'goL' || race.duel.move === 'goR' ? 'in' : 'glad') : g === 'stare' ? 'laugh' : g === 'panic' && race.duel.result !== 'won' ? 'glad' : g),
  skin: [['#ffe39a', '#ffc95c', '#fff6d2'], ['#ffc2da', '#ff9cc2', '#ffe9f3'], ['#cdeea0', '#a8d870', '#f0ffd8']],
  size: (r, race) => (r.mega > 0 && race.me === r ? 1.25 : 1) * (r.hop && r.dig <= 0 ? 1 + r.z / (r === race.me ? (r.hop.k === 'fly' ? 1500 : 950) : 1500) : 1),
  // Up there, nothing but the view
  quiet: (race) => { const A = snack(race); return A.deck.has(race.me) || (A.flown > 0 && race.t - A.flown < 2.4 && !!race.me.hop); },
  hud(b, race) { souvenir(b, race); },
  over(c, v, race, t) {
    // The tally of the bounces, right next to the head
    const me = race.me, age = t - count.t; if (count.n > 1 && me.hop && me.dig <= 0 && age < 1.6 && !snack(race).deck.has(me)) { const n = count.n, side = X(v, me.x) > v.W * 0.7 ? -1 : 1, z = v.fat * (1 + Math.max(0, 0.18 - age) * 4) * (0.95 + n * 0.09); put(c, v, me.x + side * 92 * v.fat * soar(me.z * 0.6), me.y + me.z * LIFT + 20, z, Math.sin(v.t * 18) * 0.03, () => { c.font = `34px ${DISPLAY}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = 9; c.strokeStyle = INK; c.strokeText(`×${n}`, 0, 0); c.fillStyle = count.fine ? '#8ee06a' : n > 5 ? '#ff9ad0' : GOLD; c.fillText(`×${n}`, 0, 0); }); }
  },
  tick(race) { fresh(race); spring(race); },
  event(e, stage) {
    const f = audio.fx, race = stage.race!, me = race.me, t = race.t, big = (fr: string, en: string, col = '#ffe45c') => stage.pop(tr(fr, en), col, true), mine = e.r === me;
    switch (e.k) {
      case 'mine:enter': if (e.a === STRAW) { f.whoosh(); big('SLUUUURP !', 'SLUUUURP!', '#ffe25e'); } else if (e.a === BUFFET) big('À TABLE !', 'DIG IN!', '#ff9ad0'); return true;
      case 'mine:spit': if (mine) { f.boing(4); f.pop(); stage.shake = 12; stage.burst(e.x, e.y + 30, 30, ['#ffe25e', '#fff', '#fff3b0'], 520, 9); big('PLOP !', 'PLOP!'); } else stage.burst(e.x, e.y + 30, 6, ['#ffe25e', '#fff'], 300, 7); return true;
      case 'mine:bounce': { const n = e.a ?? 1, fine = e.s === 'fine'; count = { n, t, fine }; f.boing(Math.min(10, n)); ding(n + 2); if (fine) { ding(n + 4, 0.12, 'square'); f.near(); } stage.shake = Math.max(stage.shake, 3 + n * 0.6); stage.burst(e.x, e.y, 8 + n * 2, fine ? ['#8ee06a', '#fff', GOLD] : ['#fff', PINK, GOLD], 260 + n * 26, 6, fine ? 1 : 0); if (fine && n > 2) stage.pop(tr('EN PLEIN CŒUR !', 'DEAD CENTRE!'), '#8ee06a', n > 5); else if (n === 8) big('TOUT LÀ-HAUT !', 'SKY HIGH!', '#ff9ad0'); return true; }
      case 'mine:cloth': count = { n: 0, t, fine: false }; f.bump(); stage.burst(e.x, e.y, 7, ['#fff', SKYB], 200, 5); if ((e.a ?? 0) > 2) stage.pop(tr('À côté !', 'Missed!'), '#fff'); return true;
      case 'mine:up': whee(1, 1500); big('TOUT EN HAUT !', 'RIGHT TO THE TOP!', '#ff9ad0'); return true;
      case 'mine:deck': f.perfect(); stage.shake = 10; stage.burst(e.x, e.y + DECK * LIFT, 26, ['#fff', PINK, GOLD], 420, 7, 1); return true;
      case 'mine:down': f.leap(); whee(0.7, 1200); return true;
      case 'mine:almond': { const n = e.a ?? 1; ding(2 + n, 0.17); stage.burst(e.x, e.y + me.z * LIFT, 5, ['#fff', PINK, SKYB], 220, 5, 1); if (n === 7) stage.pop(tr('Collier de dragées !', 'All in a row!'), '#ff9ad0'); return true; }
      case 'mine:puff': { const n = e.a ?? 0, col = [PINK, MINT, LEMON, LILAC][Number(e.s) || 0]; if (!n) return true; f.squish(n % 5); ding(n % 14, 0.12); stage.shake = Math.max(stage.shake, 7); stage.burst(e.x, e.y, 14, [col, '#fff'], 460, 11); if (n % 5 === 0) big(`MIAM ×${n} !`, `YUM ×${n}!`, '#ff9ad0'); return true; }
      case 'mine:soft': f.squish(0); stage.burst(e.x, e.y, 4, ['#fff'], 150, 5); return true;
      case 'mine:flan': flop(0); f.impact(); stage.shake = 16; stage.flashIt('#fff0c0', 0.4); big('LE FLAN GÉANT !', 'THE GIANT FLAN!', '#ffdc85'); whee(LAST[0] * 0.5, 700); return true;
      case 'mine:flop': { const k = e.a ?? 1, fine = e.s === 'fine'; flop(k); f.boing(3 + k * 3); if (fine) f.perfect(); stage.shake = 14 + k * 5; stage.burst(e.x, e.y + 40, 24 + k * 12, fine ? ['#8ee06a', '#fff', GOLD] : [GOLD, CUSTARD, '#fff'], 460 + k * 120, 9, fine ? 1 : 0); if (k < 3) { whee(LAST[k] * 0.5, 800 + k * 400); if (k === 1) big('TOUS ENSEMBLE !', 'ALL TOGETHER!'); else big('ENCORE PLUS HAUT !', 'EVEN HIGHER!', '#ff9ad0'); } return true; }
      case 'mine:leap': f.leap(); f.burst(); whee(1.5, 2100); stage.shake = 26; stage.flashIt('#fff', 0.7); stage.burst(me.x, me.y + 60, 60, [GOLD, CUSTARD, '#fff', PINK], 800, 11, 1); big('BOÏÏÏÏNG !!!', 'BOIIIIING!!!'); for (let i = 0; i < 10; i++) window.setTimeout(() => { if (stage.race === race) ding(4 + i, 0.07); }, 700 + i * 170); return true;
      case 'land': if (snack(race).zone(e.y, CLOTH) || snack(race).zone(e.y, FLAN)) return true; if (mine && race.t - snack(race).flown < 5 && snack(race).flown > 0) { flop(1); f.land(e.a ?? 0); stage.shake = 24; stage.flashIt('#fff', 0.5); stage.burst(e.x, e.y, 70, ['#fff', '#fffdf6', PINK], 760, 13); big((e.a ?? 0) > 1 ? 'SPLOTCH PARFAIT !' : 'SPLOTCH !', (e.a ?? 0) > 1 ? 'PERFECT SPLAT!' : 'SPLAT!', '#fff'); return true; } return false;
      case 'stretch': f.stretch(); return true; // everybody is still up in the air
      // ---- the Egg
      case 'dig': if (mine) bump = Math.max(bump, t - 0.12); return false;
      case 'bosswarn': case 'bossact': if (!mine || !race.duel.on) return false; if (e.s === 'up') { if (e.k === 'bosswarn') whee(0.4, 700 + 260 * (e.a ?? 0)); return true; } if (e.s === 'freeze') { if (e.k === 'bosswarn') { ding(5); window.setTimeout(() => ding(5), 260); } else { ding(9); shot.taken = true; shot.ok = false; } return true; } if (e.s === 'goL' || e.s === 'goR') { if (e.k === 'bosswarn') ding(1, 0.2, 'square'); return true; } return false;
      case 'bossstep': case 'bosswin': if (mine) { if (e.s === 'up') { f.boing(2 + (e.a ?? 1) * 2); flop(1); } if (e.s === 'freeze') { shot = { t, ok: true, taken: true }; stage.flashIt('#fff', 1); f.pop(); stage.pop(tr('DANS LA BOÎTE !', 'GOT IT!'), '#8ee06a', true); } if (e.k === 'bosswin' && race.duel.combo.filter((q) => q.m === 'up').length > 2) big('QUEL JONGLEUR !', 'WHAT A JUGGLER!', '#ff9ad0'); } return false;
      case 'bosslose': if (mine) { egg.flat = t; flop(2); if (e.s === 'freeze') { shot = { t, ok: false, taken: true }; stage.flashIt('#fff', 1); f.laugh(); stage.pop(tr('FLOU !', 'BLURRY!'), '#fff', true); return true; } if (e.s === 'goL' || e.s === 'goR') { f.squish(3); f.laugh(); stage.shake = 16; stage.burst(e.x, e.y, 40, ['#fff', CUSTARD, CARAMEL], 520, 11); stage.pop(tr('TARTINÉ !', 'CREAMED!'), '#ffdc85', true); return true; } if (e.s === 'up') { f.laugh(); stage.shake = 16; stage.burst(e.x, e.y, 30, ['#fff', CUSTARD], 460, 9); stage.pop(tr('SCHPLOF !', 'SPLODGE!'), '#ffdc85', true); return true; } } return false;
    }
    return e.k.startsWith('mine:');
  },
};
