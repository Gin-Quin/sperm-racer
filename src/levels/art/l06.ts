// A frozen sperm bank, seen from the inside: drawers, labels, ancestors in their Sunday best, and a clerk who is very cold (see `l06.ts` for what they do).
import * as audio from '../../audio';
import type { Art } from '../../draw/acts';
import { BODY, DISPLAY, INK, Pen, sprite, type C2, type P } from '../../draw/ink';
import { highest, lowest, pipe, put, X, Y, type View } from '../../draw/things';
import { EGG_OUT } from '../../race';
import { tr, type Bi, bi } from '../../i18n';
import { at, type Ent } from '../../level';
import type { Race } from '../../race';
import type { Stage } from '../../stage';
import type { Look } from '../../world';
import { CHUTE, DRAWER, HUSH, NUMBER, RUN, SLICK, SLIDE, THAW, TICKET, TUBE, turnOf, type Bank } from '../l06';

const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v), smooth = (f: number) => { const q = clamp(f, 0, 1); return q * q * (3 - 2 * q); };
/** The bank of this race. */
const bank = (race: Race) => race.act as Bank;
/** The drawers on the left, and those on the right: two sections of the same band. */
const LEFT = '#35d6c0', RIGHT = '#ffa02e', PAPER = '#fff6e6', STEEL = '#c3d3ea', ICE = '#bfeaff', NEON = ['#ff4fb4', '#ffe45c', '#4fe3ff', '#9dff6e'];
/** Three digits at a time, the way clerks write. */
const digits = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
const LABELS = [[1204, 1987], [77, 1974], [2310, 1991], [640, 1979], [1815, 1985], [93, 1976], [3021, 1993], [1112, 1983]] as const;

// ------------------------------------------------------------------ the ancestors
/** Seven of them, straight out of a photo album. */
export const STYLES = 7;
const SKINS = ['#ffd9a8', '#ffe9c9', '#ffc9d6', '#d8f0b8', '#ffe0b0', '#fff0dc', '#d9d2ff'];
/** Head up, face to us: hair and accessories say which year it was. `awake`: eyes open and delighted. */
function oldie(p: Pen, k: number, awake: boolean) {
  const f = SKINS[k], hair = (pts: P[], col: string) => p.shape(pts, { f: col, lw: 3.4 });
  if (k === 0) { for (const [x, y, r] of [[-22, -12, 15], [22, -12, 15], [-17, -29, 16], [17, -29, 16], [0, -37, 18], [-26, 4, 10], [26, 4, 10]]) p.blob(x, y, r, r, { f: '#5a2a1c', lw: 3.4 }); p.blob(0, -18, 24, 20, { f: '#5a2a1c', s: false }); }
  if (k === 1) hair([[-23, -6], [-28, 24], [-20, 38], [-10, 24], [10, 24], [20, 38], [28, 24], [23, -6]], '#ffd45c');
  if (k === 2) for (const [x, y] of [[-24, -8], [24, -8], [-20, -24], [20, -24], [0, -32], [-27, 10], [27, 10], [-10, -32], [10, -32]]) p.blob(x, y, 11, 11, { f: '#ff8a3c', lw: 3 });
  if (k === 3) hair([[-7, -16], [-13, -44], [-4, -36], [0, -54], [5, -36], [13, -44], [7, -16]], '#7cf05a');
  p.blob(0, 2, 23, 25, { f, lw: 3.6 });
  if (k === 1) hair([[-23, -4], [-20, -22], [0, -30], [20, -22], [23, -4], [10, -13], [-8, -10]], '#ffd45c');
  if (k === 2) { p.limb([[-23, -7], [0, -11], [23, -7]], 7, '#ff4fb4', 2.4); }
  if (k === 4) { hair([[-23, -3], [-20, -22], [0, -29], [20, -22], [23, -3], [0, -9]], '#4a6cf0'); p.poly([[4, -11], [34, -10], [32, -2], [4, -4]], { f: '#4a6cf0', lw: 3 }); p.line([[-24, 2], [-27, -20], [0, -36], [27, -20], [24, 2]], 4.6); for (const s of [-1, 1]) p.blob(s * 25, 5, 7, 10, { f: '#ff8a3c', lw: 3 }); }
  if (k === 5) { hair([[-22, -6], [-22, -24], [-4, -34], [18, -46], [30, -30], [16, -18], [21, -6], [6, -14], [-10, -12]], '#20123f'); p.poly([[-26, 30], [-22, 18], [0, 30], [22, 18], [26, 30], [12, 42], [0, 34], [-12, 42]], { f: '#fff', lw: 3 }); for (const x of [-15, 15]) p.star(x, 30, 4.5, { f: '#ffc93c', lw: 1.6 }); }
  if (k === 6) { hair([[-23, 0], [-22, -20], [-6, -28], [17, -24], [23, 0], [12, -14], [-14, -8]], '#a8632e'); p.limb([[-20, 25], [0, 31], [20, 25]], 8, '#4fd08a', 2.6); p.limb([[12, 28], [16, 42]], 7, '#ffe45c', 2.6); }
  // Eyes, or what hides them
  const shades = k === 0 || k === 5;
  if (shades && awake) { for (const s of [-1, 1]) p.blob(s * 10, 0, 9.5, 8.5, { f: k ? '#20123f' : '#ff7a2e', lw: 3 }); p.line([[-2, -1], [2, -1]], 3); for (const s of [-1, 1]) p.line([[s * 10 - 4, -3], [s * 10 + 1, -5]], 2, '#fff'); }
  else if (awake) for (const s of [-1, 1]) { p.blob(s * 9.5, 0, 7.5, 9, { f: '#fff', lw: 2.8 }); p.dot(s * 9.5, -1, 3); }
  else for (const s of [-1, 1]) p.line([[s * 9.5 - 6, 1], [s * 9.5, 5], [s * 9.5 + 6, 1]], 3);
  if (k === 6) { for (const s of [-1, 1]) p.blob(s * 10, 0, 11, 11, { s: '#20123f', lw: 3.2 }); p.line([[-1, 0], [1, 0]], 3); }
  if (k === 1 || k === 0) p.shape([[-13, 11], [0, 7], [13, 11], [11, 17], [0, 13], [-11, 17]], { f: k ? '#c98a2c' : '#5a2a1c', lw: 2.4 });
  if (awake) p.shape([[-9, 15], [0, 17], [9, 15], [6, 23], [-6, 23]], { f: '#9c2a48', lw: 2.6 }); else p.blob(0, 17, 3.6, 3, { f: '#9c3a4a', lw: 2.4 });
  for (const s of [-1, 1]) p.blob(s * 17, 10, 4, 3, { f: '#ff9eb5', s: false });
}
const portrait = (c: C2, k: number, awake: boolean, boil: number) => sprite(c, `l06old${k}${awake ? 'a' : 'z'}`, 96, 128, boil, (p) => oldie(p, k, awake), 1.4);
/** Asleep in a block of ice. */
const frozen = (c: C2, k: number, boil: number) => sprite(c, `l06ice${k}`, 116, 128, boil, (p, x) => {
  p.poly([[-46, -52], [40, -56], [50, -30], [48, 50], [-42, 54], [-50, 24]], { f: '#8fd3f5', lw: 3.4 }); x.save(); x.scale(0.94, 0.94); x.translate(0, 4); oldie(p, k, false); x.restore();
  x.globalAlpha = 0.34; p.poly([[-46, -52], [40, -56], [50, -30], [48, 50], [-42, 54], [-50, 24]], { f: '#c9f1ff', s: false }); x.globalAlpha = 0.9; p.line([[-38, -36], [-38, 4]], 5, '#fff'); p.line([[-37, 16], [-37, 24]], 5, '#fff'); p.line([[22, 44], [38, 26]], 4, '#fff');
}, 1.3);
/** One of them on the move: a tail, a hairdo, and a lot of enthusiasm. */
function dancer(c: C2, v: View, x: number, y: number, z: number, k: number, t: number, s = 1, tail = true) {
  if (z > 4) put(c, v, x, y - 14, 1, 0, () => { c.globalAlpha = 0.28; c.fillStyle = INK; c.beginPath(); c.ellipse(0, 0, 24, 11, 0, 0, 7); c.fill(); c.globalAlpha = 1; });
  put(c, v, x, y + z, s * (1 + z / 260), Math.sin(t * 7 + k * 2) * 0.24, () => {
    if (tail) { c.lineCap = c.lineJoin = 'round'; for (const [w, col] of [[11, INK], [5.4, SKINS[k]]] as const) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(0, 24); for (let i = 1; i <= 7; i++) c.lineTo(Math.sin(t * 15 + k - i * 0.9) * (3 + i * 1.7), 24 + i * 8.5); c.stroke(); } }
    portrait(c, k, true, Math.floor(t * 7) + k);
  });
}
const SAYS: Bi[] = [['On est en quelle année ?', 'What year is it?'], ['Où est la fête ?', 'Where is the party?'], ['Mon brushing !', 'My hairdo!'], ['Attendez-moi !', 'Wait for me!'], ['C’est mon tour, non ?', 'My turn, is it not?'], ['J’ai dormi, là ?', 'Did I doze off?'], ['Groovy !', 'Groovy!'], ['Et ma cassette ?', 'Where is my tape?']];
function bubble(c: C2, v: View, x: number, y: number, s: string, a: number) { put(c, v, x, y, 1.15 * Math.max(1, v.fat) * a, -0.03, () => { c.font = `800 18px ${BODY}`; const w = c.measureText(s).width / 2 + 13; new Pen(c, 5, v.boil).shape([[-w, -17], [0, -21], [w, -17], [w, 12], [9, 15], [0, 28], [-7, 15], [-w, 12]], { f: '#fff', lw: 3 }); c.fillStyle = INK; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, 0, -2); }); }

// ------------------------------------------------------------------ the furniture
/** A drawer, from the bank to its front: a steel tray, somebody asleep in it, and a label. Everything is drawn as if it came from the left. */
function drawer(c: C2, v: View, race: Race, e: Ent, t: number) {
  const B = bank(race), o = B.out(e, t), P = turnOf(e), left = e.b < 0, home = left ? e.lo : e.hi, f = B.front(e, t), r = e.r, id = e.id % LABELS.length, col = left ? LEFT : RIGHT;
  const soon = P && o <= 0 ? clamp(1 - ((((e.ph % 1) - t / P) % 1) + 1) % 1 * P / 0.3, 0, 1) : 0, jig = soon ? Math.sin(v.t * 70) * 3 : 0, deep = e.hi - e.lo < 260 ? 0 : 60, w = Math.abs(f - home) + 2; /* how far it goes on inside the bank */
  put(c, v, f + jig, e.y, 1, 0, () => {
    c.save(); if (!left) c.scale(-1, 1);
    if (o > 0) {
      c.fillStyle = INK; c.beginPath(); c.roundRect(-w - deep, -r - 5, w + deep, 2 * r + 10, 8); c.fill(); c.fillStyle = STEEL; c.fillRect(-w - deep, -r, w + deep - 2, 2 * r); c.fillStyle = '#35528f'; c.fillRect(-w - deep, -r + 13, w + deep - 16, 2 * r - 26); c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(-w - deep, -r + 3, w + deep - 16, 5);
      const k = (2 * r - 34) / 116, n = P ? Math.min(3, Math.floor((w - 16) / (128 * k))) : 0;
      for (let i = 0; i < n; i++) { c.save(); c.translate(-26 - (i + 0.5) * 128 * k, 0); c.scale(left ? k : -k, k); frozen(c, (e.id * 3 + i * 2) % STYLES, i); c.restore(); }
      if (!P) { c.save(); c.translate(-w * 0.5, 0); c.scale(left ? 1 : -1, 1); sprite(c, 'l06bed', 90, 90, 0, (p) => { p.shape([[-32, 22], [-34, -8], [-10, -20], [22, -16], [34, 10], [20, 26]], { f: '#fff', lw: 3 }); p.blob(-6, -4, 15, 10, { f: '#d5e8fb', s: false }); p.blob(20, 18, 11, 11, { f: '#ffe45c', lw: 3 }); p.line([[20, 18], [20, 11]], 2.6); p.line([[20, 18], [25, 20]], 2.6); }); c.restore(); }
      c.globalAlpha = 0.5; c.fillStyle = '#fff'; for (let i = 0; i < 4; i++) { const q = (v.t * 0.55 + i * 0.27 + id * 0.1) % 1; c.globalAlpha = 0.42 * (1 - q); c.beginPath(); c.arc(-24 - ((i * 61 + id * 23) % Math.max(30, w - 40)), r - 4 + q * 34, 8 + q * 13, 0, 7); c.fill(); } c.globalAlpha = 1; // cold air pours out
    }
    sprite(c, `l06front${left ? 'L' : 'R'}${r}`, 90, 2 * r + 50, v.boil, (p) => { p.shape([[8, -30], [26, -24], [26, 24], [8, 30]], { lw: 10 }); p.shape([[8, -30], [26, -24], [26, 24], [8, 30]], { s: '#fff6e6', lw: 4 }); p.poly([[-14, -r - 9], [14, -r - 9], [14, r + 9], [-14, r + 9]], { f: col, lw: 5 }); p.line([[-6, -r + 2], [-6, r - 22]], 4, 'rgba(255,255,255,.75)'); for (const y of [-r + 6, r - 6]) p.dot(6, y, 3.4); }); c.restore();
    if (o > 0.25 && w > 120) { const [n, year] = LABELS[id], x = (left ? -1 : 1) * Math.min(w * 0.5, 104); c.save(); c.translate(x, r + 5); sprite(c, `l06tag${id}`, 140, 40, 0, (p, q) => { p.poly([[-62, -13], [62, -14], [61, 13], [-61, 14]], { f: PAPER, lw: 3 }); q.fillStyle = INK; q.font = `800 17px ${BODY}`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(`N° ${digits(n)} · ${year}`, 0, 1); }, 1.3); c.restore(); }
  });
}
/** Windows in the walls: more of them, as far as the eye can see. */
function windows(c: C2, v: View, race: Race, t: number) {
  const L = race.level, B = bank(race), half = v.W / v.S / 2, step = 290;
  for (let i = Math.max(2, Math.floor(lowest(v) / step)); i <= highest(v) / step + 1; i++) for (const s of [-1, 1]) {
    const h = i * 7 + s * 3, y = (i + (s > 0 ? 0.5 : 0)) * step; if (h % 3 === 0 || y > L.len - 500) continue; const x = at(s < 0 ? L.lo : L.hi, y) + s * 74; if (Math.abs(x - v.camX) > half + 50) continue;
    const up = B.thaw > 0, k = Math.abs(h * 5) % STYLES, quiet = !up && B.at(HUSH, y);
    put(c, v, x, y, 0.86, 0, () => { if (up) sprite(c, 'l06hollow', 116, 128, v.boil, (p) => { p.poly([[-44, -50], [40, -53], [48, 48], [-42, 52]], { f: '#243a72', lw: 4 }); p.line([[-30, -36], [-12, -8], [-26, 10]], 4, '#fff'); p.line([[26, 30], [12, 6]], 4, '#fff'); p.poly([[-46, 40], [-20, 30], [6, 44], [34, 32], [50, 46], [48, 56], [-44, 58]], { f: '#fff', lw: 3 }); }); else frozen(c, k, i); });
    if (quiet) for (let j = 0; j < 2; j++) { const q = (t * 0.6 + j * 0.5 + i * 0.3) % 1; put(c, v, x - s * (34 + q * 26), y + 40 + q * 60, 0.8 + q * 0.5, 0.1, () => { c.globalAlpha = 1 - q; c.font = `34px ${DISPLAY}`; c.textAlign = 'center'; c.lineWidth = 7; c.lineJoin = 'round'; c.strokeStyle = INK; c.strokeText('z', 0, 0); c.fillStyle = '#cfe4ff'; c.fillText('z', 0, 0); }); }
  }
}
/** The great filing cabinet: steel between its paths, and a label at the mouth of each, so that one can find one's way next time. */
const files = new WeakMap<Race, { y0: number; y1: number; walls: ReturnType<typeof holes>; tags: [number, number][] }[]>(), holes = (race: Race) => race.level.holes.filter((h) => !h.islet && !h.seal && h.y1 - h.y0 < 1700 && Math.abs(h.hi[4] - h.lo[4]) < 60);
function cabinet(c: C2, v: View, race: Race) {
  const L = race.level, S = v.S; let l = files.get(race); if (!l) { l = []; for (const h of holes(race)) { const q = l.find((z) => z.y0 === h.y0); if (q) q.walls.push(h); else l.push({ y0: h.y0, y1: h.y1, walls: [h], tags: [] }); } for (const q of l) { const y = q.y0 + 150, xs = [at(L.lo, y), ...q.walls.map((h) => (at(h.lo, 150) + at(h.hi, 150)) / 2).sort((a, b) => a - b), at(L.hi, y)]; for (let i = 0; i + 1 < xs.length; i++) q.tags.push([(xs[i] + xs[i + 1]) / 2, y]); } files.set(race, l); }
  l.forEach((q, row) => { if (q.y1 < lowest(v) - 40 || q.y0 > highest(v) + 40) return;
    c.save(); c.lineCap = 'round'; for (const [w, col] of [[30, INK], [21, STEEL], [5, '#ffffff']] as const) { c.strokeStyle = col; c.lineWidth = w * S; c.beginPath(); for (const h of q.walls) { const a = Math.max(h.y0 + 40, lowest(v) - 40), b = Math.min(h.y1 - 40, highest(v) + 40); for (let y = a, i = 0; a < b; y += 60, i++) { const z = Math.min(y, b), x = X(v, (at(h.lo, z - h.y0) + at(h.hi, z - h.y0)) / 2 - (w === 5 ? 5 : 0)); if (i) c.lineTo(x, Y(v, z)); else c.moveTo(x, Y(v, z)); if (z >= b) break; } } c.stroke(); } c.restore();
    q.tags.forEach(([x, y], i) => { const d = Math.hypot(x - race.me.x, y - race.me.y); put(c, v, x, y, 1, 0, () => { c.globalAlpha = d < 150 ? 0.25 : 1; const n = 1970 + row * 5 + i; sprite(c, `l06year${n}`, 116, 54, 0, (p, z) => { p.poly([[-46, -19], [46, -20], [45, 18], [-45, 19]], { f: PAPER, lw: 3.4 }); p.line([[-38, 11], [38, 11]], 2.4, '#ff8a3c'); z.fillStyle = INK; z.font = `26px ${DISPLAY}`; z.textAlign = 'center'; z.textBaseline = 'middle'; z.fillText(String(n), 0, -3); }, 1.2); c.globalAlpha = 1; }); });
  });
}
/** The board: whose turn it is. Hung right across, high above. */
function board(c: C2, v: View, race: Race, y: number) {
  const L = race.level, near = Math.abs(y - race.me.y - 60), a = near < 170 && race.me.dig <= 0 ? 0.3 : 1; if (y < lowest(v) - 90 || y > highest(v) + 90) return;
  put(c, v, L.cx(y), y, 1, 0, () => { c.globalAlpha = a; panel(c, v, race); c.globalAlpha = 1; });
}
function panel(c: C2, v: View, race: Race) {
  const n = bank(race).served(), mine = n >= NUMBER; sprite(c, 'l06board', 290, 126, 0, (p) => { for (const x of [-80, 80]) p.line([[x, -58], [x, -34]], 6); p.poly([[-132, -40], [132, -42], [134, 50], [-133, 48]], { f: '#2b2350', lw: 5 }); p.poly([[-120, -5], [120, -6], [121, 40], [-120, 39]], { f: '#0d0a26', lw: 3 }); });
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff6e6'; c.font = `800 20px ${BODY}`; c.fillText(tr('ON SERT LE', 'NOW SERVING'), 0, -22); c.fillStyle = mine ? (Math.sin(v.t * 18) > 0 ? '#9dff6e' : '#fff') : '#ffb52e'; c.font = `44px ${DISPLAY}`; c.fillText(digits(n), 0, 18);
}
const boards = new WeakMap<Race, number[]>();
const places = (race: Race) => { let l = boards.get(race); if (!l) { const B = bank(race), tk = race.level.ents.find((e) => e.k === 'own' && e.a === TICKET)!; l = [tk.y + 640, ...B.zones.filter((z) => z.n === RUN).slice(1).map((z) => z.y0 - 40), B.zones.find((z) => z.n === THAW)!.y0 + 1500]; boards.set(race, l); } return l; };
/** A ribbon of tickets across the way in. Swimming through it is taking one. */
function tickets(c: C2, v: View, race: Race, e: Ent, t: number) {
  const L = race.level, cut = bank(race).ticket, a = L.cx(e.y) - L.hw(e.y), b = L.cx(e.y) + L.hw(e.y), n = Math.floor((b - a) / 74), x0 = race.me.x; for (let i = 0; i < n; i++) {
    const x = a + ((i + 0.5) / n) * (b - a), d = x - x0, gone = cut ? clamp(1 - Math.abs(d) / 170, 0, 1) : 0, y = e.y + Math.sin(t * 3 + i * 0.7) * 6 + (cut ? 40 * smooth(1 - Math.abs(d) / 320) : 0); if (gone > 0.75) continue;
    put(c, v, x, y, 1, Math.sin(t * 2.4 + i) * 0.05 + (cut ? Math.sign(d) * 0.5 * smooth(1 - Math.abs(d) / 320) : 0), () => sprite(c, `l06tick${i % 3}`, 84, 60, 0, (p, q) => { p.poly([[-37, -22], [37, -22], [37, 22], [-37, 22]], { f: ['#ffe45c', '#fff6e6', '#9be8dc'][i % 3], lw: 3 }); q.setLineDash([4, 5]); p.line([[-37, -20], [-37, 20]], 2.4); q.setLineDash([]); q.fillStyle = INK; q.font = `800 10px ${BODY}`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('N°', 0, -10); q.font = `21px ${DISPLAY}`; q.fillText(String(NUMBER - 1 + (i % 3)), 0, 7); }));
  }
}
/** Black ice: a mirror one should not brake on. */
function ice(c: C2, v: View, e: Ent) {
  put(c, v, e.x, e.y, 1, 0, () => { const p = new Pen(c, e.id, 0, '#ffffff', 0); p.blob(0, 0, e.r, e.b, { f: '#dff7ff', s: '#ffffff', lw: 6, n: 14, w: 0.03, a: 0.9 }); p.blob(0, 0, e.r * 0.78, e.b * 0.86, { f: '#a6e2fb', s: false, n: 14, w: 0.03 }); c.strokeStyle = '#fff'; c.lineCap = 'round'; for (let i = 0; i < 5; i++) { const q = (v.t * 0.9 + i * 0.21) % 1, x = (i - 2) * e.r * 0.27; c.globalAlpha = 0.9 * Math.sin(q * Math.PI); c.lineWidth = 5; c.beginPath(); c.moveTo(x, (q - 0.5) * e.b * 1.3); c.lineTo(x, (q - 0.5) * e.b * 1.3 + 46); c.stroke(); } c.globalAlpha = 1; });
}
/** The floor of a slide: grooves, and the light running down them. */
function grooves(c: C2, v: View, race: Race, y0: number, y1: number) {
  const L = race.level, S = v.S, a = Math.max(y0, lowest(v) - 30), b = Math.min(y1, highest(v) + 30); if (b <= a) return; c.save(); c.lineCap = 'round'; c.strokeStyle = '#fff';
  for (const u of [-0.72, -0.36, 0, 0.36, 0.72]) { c.globalAlpha = 0.5; c.lineWidth = 5 * S; c.setLineDash([150 * S, 90 * S]); c.lineDashOffset = Y(v, 0) + u * 300 * S; c.beginPath(); for (let y = a, i = 0; ; y += 40, i++) { const q = Math.min(y, b), x = X(v, L.cx(q) + u * L.hw(q)); if (i) c.lineTo(x, Y(v, q)); else c.moveTo(x, Y(v, q)); if (q >= b) break; } c.stroke(); } c.restore();
}
/** Saturday night: the floor lights up, tile by tile. */
function floorLights(c: C2, v: View, race: Race, y0: number, y1: number, t: number, a: number) {
  const L = race.level, st = 130, i0 = Math.floor(Math.max(y0, lowest(v)) / st), i1 = Math.ceil(Math.min(y1, highest(v)) / st), beat = Math.floor(t / 0.42); for (let i = i0; i < i1; i++) { const y = (i + 0.5) * st, cx = L.cx(y), h = L.hw(y), n = Math.round((2 * h) / st), w = (2 * h) / n; for (let k = 0; k < n; k++) { const q = (i * 3 + k * 5 + beat * 7) % 11; if (q > 5) continue; c.globalAlpha = a * (q < 2 ? 0.62 : 0.3); c.fillStyle = NEON[(i + k + beat) % 4]; c.fillRect(X(v, cx - h + k * w + 5), Y(v, y + st / 2 - 5), (w - 10) * v.S, (st - 10) * v.S); } } c.globalAlpha = 1;
}
/** The mirror ball, and its beams. `k`: how far down it has come. */
function ball(c: C2, v: View, k: number, x: number, y: number, s: number) {
  c.save(); c.translate(x, y); for (let i = 0; i < 6; i++) { const a = v.t * 0.7 + i * 1.047; c.globalAlpha = 0.13 * k; c.fillStyle = NEON[i % 4]; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * v.H, Math.sin(a) * v.H); c.lineTo(Math.cos(a + 0.24) * v.H, Math.sin(a + 0.24) * v.H); c.closePath(); c.fill(); } c.globalAlpha = 1; c.strokeStyle = INK; c.lineWidth = 5 * s; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -v.H); c.stroke(); c.scale(s, s);
  sprite(c, 'l06ball', 130, 130, Math.floor(v.t * 6) % 3, (p) => { const b = p.blob(0, 0, 54, 54, { f: '#d9e4ff', lw: 5, w: 0.01 }); p.clip(b, () => { for (let i = -4; i < 4; i++) for (let j = -4; j < 4; j++) { const q = (i * 3 + j * 5 + p.boil * 2 + 40) % 7; if (q < 4) { p.c.fillStyle = ['#ffffff', '#ffb0de', '#9fe6ff', '#8ea0e0'][q]; p.c.fillRect(i * 14 + 1, j * 14 + 1, 12, 12); } } }); p.blob(0, 0, 54, 54, { lw: 5, w: 0.01 }); }, 1.2); c.restore();
}

// ------------------------------------------------------------------ the avalanche
/** Everything above its edge is sky, everything below is snow. */
function snow(c: C2, v: View, race: Race, y: number, t: number, top: boolean) {
  const S = v.S, yy = Y(v, y), st = 62, i0 = Math.floor((v.camX - v.W / S / 2 - 80) / st), i1 = Math.ceil((v.camX + v.W / S / 2 + 80) / st); if (yy > v.H + 150 * S) return;
  const puff = (i: number, dy: number, r: number, f: string) => { const x = i * st + Math.sin(t * 5 + i * 1.7) * 9, b = Math.sin(t * 9 + i * 2.3) * 14; c.fillStyle = f; c.beginPath(); c.arc(X(v, x), yy + (dy - b) * S, r * S, 0, 7); c.fill(); };
  if (!top) { // the crest, and what it carries along
    for (let i = i0; i <= i1; i++) puff(i, 0, 57 + ((i * 7) % 5) * 4, INK); for (let i = i0; i <= i1; i++) puff(i, 0, 51 + ((i * 7) % 5) * 4, '#ffffff');
    const L = race.level, cx = L.cx(y), h = Math.min(L.hw(y), v.W / S / 2 - 40); for (let k = 0; k < 4; k++) { const x = cx + h * 0.86 * Math.sin(k * 1.9 + 0.7 + Math.sin(t * 0.8 + k) * 0.5), b = Math.abs(Math.sin(t * 5 + k * 1.3)) * 26; put(c, v, x, y + 26 + b, 0.95, Math.sin(t * 4 + k) * 0.3, () => { sprite(c, `l06sled${k % 2}`, 120, 60, 0, (p) => { p.poly([[-48, -12], [48, -14], [40, 18], [-40, 18]], { f: k % 2 ? LEFT : RIGHT, lw: 4.4 }); p.line([[-14, 4], [14, 4]], 5); }); c.translate(0, -34); portrait(c, (k * 2 + 1) % STYLES, true, v.boil + k); }); }
    return;
  }
  for (let i = i0; i <= i1; i++) puff(i, 58, 60, '#ffffff'); c.fillStyle = '#ffffff'; c.fillRect(0, yy + 62 * S, v.W, Math.max(0, v.H - yy)); for (let i = i0; i <= i1; i++) puff(i * 1 + 0.5, 96, 40, i % 2 ? '#d3e8fa' : '#e6f3ff'); for (let i = i0; i <= i1; i++) if (i % 3 === 0) puff(i, 190, 46, '#d3e8fa');
}
function snowball(c: C2, v: View, x: number, y: number, t: number, back: boolean) { put(c, v, x, y, v.fat, 0, () => { if (back) { sprite(c, 'l06roll', 170, 170, v.boil, (p) => { p.blob(0, 0, 70, 70, { f: '#fff', lw: 5, n: 14, w: 0.05 }); p.blob(14, 16, 44, 42, { f: '#dcedfb', s: false }); }); return; } c.rotate(t * 11); sprite(c, 'l06clump', 150, 150, v.boil, (p) => { p.shape([[-66, 4], [-52, -40], [-34, -30], [-40, 2], [-28, 34], [-50, 40]], { f: '#fff', lw: 4 }); p.shape([[64, -8], [50, 40], [30, 32], [40, 2], [26, -36], [48, -44]], { f: '#fff', lw: 4 }); }); }); }

// ------------------------------------------------------------------ the clerk
/** Its winter outfit, on top of the usual Egg: a crust of ice, spectacles, a visor, a scarf. Then what it wore underneath. */
function outfit(c: C2, v: View, race: Race, t: number) {
  const L = race.level, B = bank(race), me = race.me, D = race.duel, x = L.cx(L.len), y = L.len + EGG_OUT, heat = B.disco ? 2 : me.dig > 0 ? D.heat : 0, fy = y - 122, shiver = !B.disco && race.woke !== null ? Math.sin(v.t * 46) * 2.6 : 0; if (y - 460 > highest(v)) return;
  if (!B.disco) {
    const over = D.on && D.move === 'mash', k = heat ? (over ? 0.8 : 0.45) : 1; // the crust: all of it, then what is left of it, then all of it again whenever it freezes over
    put(c, v, x + shiver, y, 1, 0, () => { c.save(); c.globalAlpha = 0.4 * k; sprite(c, 'l06crust', 800, 800, 0, (p) => { const pts: P[] = []; for (let i = 0; i < 18; i++) { const a = (i / 18) * 6.283, r = 352 + (i % 3) * 14; pts.push([Math.cos(a) * r, Math.sin(a) * r]); } p.poly(pts, { f: '#c9f1ff', s: '#fff', lw: 10 }); for (const [a, b] of [[[-250, 60], [-120, 200]], [[210, -160], [290, 30]], [[-60, -300], [90, -250]], [[120, 230], [230, 160]]] as [P, P][]) p.line([a, b], 12, '#fff'); }, 0.5); c.restore();
      sprite(c, 'l06icicle', 560, 130, 0, (p) => { for (let i = 0; i < 9; i++) { const X0 = (i - 4) * 56, l = 40 + ((i * 5) % 4) * 17, yy = -30 - Math.abs(i - 4) * 5; p.poly([[X0 - 17, yy - 8], [X0 + 17, yy - 8], [X0 + 2, yy + l]], { f: i % 2 ? '#dff7ff' : ICE, lw: 4 }); } }, 0.8);
    });
    put(c, v, x + shiver, fy, 1.18, 0, () => {
      sprite(c, 'l06visor', 330, 130, v.boil, (p) => { p.limb([[-128, 30], [-70, -6], [0, -18], [70, -6], [128, 30]], 20, '#3f9a5c', 4); p.shape([[-104, 16], [-60, -30], [0, -44], [60, -30], [104, 16], [52, -2], [0, -8], [-52, -2]], { f: '#5fd07e', lw: 5, a: 0.94 }); }); 
    });
    put(c, v, x + shiver, fy, 1.18, 0, () => { for (const s of [-1, 1]) { c.beginPath(); c.arc(s * 76, 0, 58, 0, 7); c.fillStyle = 'rgba(214,244,255,.3)'; c.fill(); c.strokeStyle = INK; c.lineWidth = 9; c.stroke(); } c.beginPath(); c.moveTo(-20, 0); c.quadraticCurveTo(0, -14, 20, 0); c.stroke(); });
    put(c, v, x + shiver * 0.5, fy - 150, 1.1, 0, () => sprite(c, 'l06scarf', 560, 200, v.boil, (p) => { p.limb([[-210, -34], [-120, 4], [0, 18], [120, 4], [210, -34]], 50, '#ff8a3c', 5); for (const q of [-150, -75, 0, 75, 150]) p.line([[q - 8, -4 + 15 - Math.abs(q) * 0.13], [q + 8, 34 - Math.abs(q) * 0.13]], 11, '#fff0c8'); p.poly([[88, 0], [134, -6], [150, 78], [104, 84]], { f: '#ff8a3c', lw: 5 }); p.line([[100, 34], [142, 30]], 11, '#fff0c8'); }, 0.8));
    return;
  }
  // 1978. It had been asleep in there all along.
  const q = t - B.disco, z = 1 + 0.5 * Math.max(0, 1 - q * 3), sway = Math.sin(t * 7.4) * 0.05; put(c, v, x, fy, 1.18 * z, sway, () => {
    c.save(); c.translate(0, -120); sprite(c, 'l06afro', 620, 360, v.boil, (p) => { for (const [a, b, r] of [[-190, 70, 62], [190, 70, 62], [-200, 0, 72], [200, 0, 72], [-150, -62, 80], [150, -62, 80], [-70, -98, 84], [70, -98, 84], [0, -108, 66]]) p.blob(a, b, r, r, { f: '#5a2a1c', lw: 7 }); for (const [a, b, r] of [[-170, 10, 74], [170, 10, 74], [-110, -40, 82], [110, -40, 82], [0, -66, 96]]) p.blob(a, b, r, r, { f: '#5a2a1c', s: false }); p.shape([[-190, 74], [-120, 26], [0, 6], [120, 26], [190, 74], [120, 58], [0, 40], [-120, 58]], { f: '#ff4fb4', lw: 6 }); for (const [a, b] of [[-140, -70], [-60, -120], [70, -110], [150, -50]]) p.line([[a - 14, b + 8], [a, b - 4], [a + 14, b + 6]], 6, '#8a4a2c'); }, 0.8); c.restore();
    sprite(c, 'l06stars', 360, 170, v.boil, (p) => { for (const s of [-1, 1]) { p.star(s * 78, 0, 82, { f: '#ff8a1c', lw: 7, in: 0.6 }); p.star(s * 78, 0, 56, { f: '#4a1a6b', lw: 0, s: false, in: 0.6 }); p.line([[s * 78 - 22, -10], [s * 78 - 4, -24]], 7, '#fff'); } p.line([[-16, -6], [16, -6]], 9); });
  });
}
/** Once the clerk has thawed, it dances. In platform boots. */
function stomp(c: C2, v: View, race: Race) {
  const D = race.duel, L = race.level, live = D.move === 'goL' || D.move === 'goR', back = !live && (D.was === 'goL' || D.was === 'goR') && D.since < 0.3; if (!live && !back) return; const s = (live ? D.move : D.was) === 'goL' ? 1 : -1, up = live && D.phase === 'warn' ? smooth(D.t / 0.25) : 1, hit = !live ? 1 - D.since / 0.3 : D.phase === 'warn' ? 0 : clamp(1 - (D.len - D.t) / 0.16, 0, 1);
  put(c, v, L.cx(L.len) + s * (175 + 160 * (1 - up)), L.len - 40 + 190 * (1 - hit) + Math.sin(v.t * 30) * (hit ? 0 : 5), 1.7, s * 0.06, () => sprite(c, 'l06boot', 190, 210, v.boil, (p) => { p.shape([[-34, -92], [30, -92], [36, -20], [70, 6], [74, 36], [-44, 38], [-38, -20]], { f: '#ff4fb4', dots: '#d92f92', dr: 2.4, lw: 6 }); p.poly([[-44, 36], [74, 34], [78, 76], [-48, 78]], { f: '#ffe45c', lw: 6 }); p.line([[-44, 56], [76, 54]], 6, '#ff8a1c'); p.star(4, -44, 24, { f: '#ffe45c', lw: 4 }); }));
}
/** Drawers slam across the cave, on one side or the other. */
function slam(c: C2, v: View, race: Race): boolean {
  const D = race.duel, L = race.level, live = D.move === 'goL' || D.move === 'goR', back = !live && (D.was === 'goL' || D.was === 'goR') && D.since < 0.3; if (!live && !back) return true; const s = (live ? D.move : D.was) === 'goL' ? 1 : -1, cx = L.cx(L.len), S = v.S, up = live && D.phase === 'warn' ? smooth(D.t / 0.25) : 1, hit = !live ? 1 - D.since / 0.3 : D.phase === 'warn' ? 0 : clamp(1 - (D.len - D.t) / 0.16, 0, 1);
  if (live) { const x0 = X(v, cx + s * 26), x1 = s > 0 ? v.W + 20 : -20, y0 = Y(v, L.len + 40); c.save(); c.globalAlpha = (0.2 + 0.14 * Math.sin(v.t * 26)) * up; c.fillStyle = '#ff2f55'; c.fillRect(Math.min(x0, x1), y0, Math.abs(x1 - x0), v.H - y0); c.globalAlpha = 0.55 * up; c.strokeStyle = '#ff2f55'; c.lineWidth = 8 * S; c.setLineDash([26 * S, 20 * S]); c.lineDashOffset = v.t * 90 * S; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0, v.H); c.stroke(); c.restore(); }
  const wall = v.W / S / 2, out = wall - 90 * up - (wall - 66) * hit;
  if (bank(race).disco) return true; // that one comes down in front of everything else: see `stomp`
  put(c, v, cx + s * out, L.len - 74, 1, 0, () => { if (s < 0) c.scale(-1, 1); const w = wall, r = 118; c.fillStyle = INK; c.fillRect(0, -r - 6, w, 2 * r + 12); c.fillStyle = STEEL; c.fillRect(0, -r, w, 2 * r); c.fillStyle = '#35528f'; c.fillRect(0, -r + 18, w, 2 * r - 36); for (const i of [0, 1]) { c.save(); c.translate(96 + i * 150, 0); c.scale(s < 0 ? -1.4 : 1.4, 1.4); frozen(c, i * 3 + 1, v.boil); c.restore(); } sprite(c, 'l06big', 130, 300, v.boil, (p) => { p.shape([[-12, -54], [-44, -40], [-44, 40], [-12, 54]], { lw: 16 }); p.shape([[-12, -54], [-44, -40], [-44, 40], [-12, 54]], { s: '#fff6e6', lw: 7 }); p.poly([[-18, -132], [18, -132], [18, 132], [-18, 132]], { f: '#ff5f8a', lw: 7 }); p.line([[-6, -112], [-6, 80]], 6, '#ffc4d8'); }); }); return true;
}

// ------------------------------------------------------------------ sounds
const later = (d: number) => { const s = audio.studio(); return s ? s.ac.currentTime + d : 0; }, SCALE = [0, 2, 4, 7, 9];
const snd = {
  /** Every drawer of the row at once. */ clunk(even: boolean, g: number) { const s = audio.studio(); if (!s) return; s.tone(even ? 150 : 118, 0.13, { to: 58, type: 'triangle', g: 0.34 * g }); s.noise(0.07, even ? 1900 : 1400, { to: 500, g: 0.24 * g, q: 2 }); },
  note(n: number, near: boolean) { const s = audio.studio(); if (!s) return; const m = 69 + SCALE[(n - 1) % 5] + 12 * (Math.floor((n - 1) / 5) % 3); s.tone(s.hz(m), 0.34, { type: 'triangle', g: 0.17 }); s.tone(s.hz(m + 12), 0.2, { g: 0.07 }); if (near) s.noise(0.16, 2600, { to: 6200, g: 0.16 }); },
  series() { const s = audio.studio(); if (s) [69, 73, 76, 81, 85, 88].forEach((m, i) => { s.tone(s.hz(m), 0.45, { type: 'triangle', g: 0.17, at: later(i * 0.055) }); s.tone(s.hz(m + 12), 0.3, { g: 0.08, at: later(i * 0.055) }); }); },
  ding() { const s = audio.studio(); if (s) [[83, 0], [79, 0.2]].forEach(([m, d]) => { s.tone(s.hz(m), 0.8, { type: 'triangle', g: 0.22, at: later(d) }); s.tone(s.hz(m + 12), 0.4, { g: 0.09, at: later(d) }); }); },
  crack() { const s = audio.studio(); if (!s) return; for (let i = 0; i < 6; i++) s.noise(0.06, 2400 + i * 500, { g: 0.4, q: 3, at: later(i * 0.05) }); s.tone(240, 0.5, { to: 40, g: 0.6 }); },
  /** Wah-wah, and a bass that has been waiting since 1978. */ funk() { const s = audio.studio(); if (!s) return; [[45, 0], [45, 0.21], [57, 0.32], [48, 0.53], [50, 0.74], [57, 0.95]].forEach(([m, d]) => { s.tone(s.hz(m), 0.17, { type: 'sawtooth', g: 0.2, at: later(d) }); s.tone(s.hz(m - 12), 0.2, { g: 0.4, at: later(d) }); }); [0, 0.42, 0.84].forEach((d) => { for (const m of [69, 72, 76, 79]) s.tone(s.hz(m), 0.12, { type: 'square', g: 0.04, at: later(d + 0.1) }); s.noise(0.05, 8000, { type: 'highpass', g: 0.2, at: later(d + 0.21) }); }); },
  five(n: number) { const s = audio.studio(); if (!s) return; s.noise(0.07, 2600, { to: 900, g: 0.5, q: 0.8 }); const m = 64 + SCALE[(n - 1) % 5] + 12 * Math.min(2, Math.floor((n - 1) / 5)); for (const d of [0, 7, 12]) s.tone(s.hz(m + d), 0.22, { type: 'sawtooth', g: 0.06 }); },
  rumble(g: number) { const s = audio.studio(); if (!s) return; s.noise(0.42, 170, { to: 90, g: 0.75 * g, q: 0.7 }); s.tone(52, 0.36, { to: 34, g: 0.36 * g }); },
  snore(up: boolean) { const s = audio.studio(); if (s) { if (up) s.noise(0.7, 260, { to: 520, g: 0.17, q: 5 }); else s.tone(520, 0.55, { to: 230, g: 0.05, a: 0.1 }); } },
};
const mem = { beat: -1, snore: 0, rumble: 0, hush: false, race: null as Race | null };

export const art: Art = {
  floor(c, v, race, t) {
    const B = bank(race); if (!B?.zones) return; for (const z of B.zones) { if (z.y1 < lowest(v) || z.y0 > highest(v)) continue; if (z.n === CHUTE || (z.n === SLIDE && B.snow)) grooves(c, v, race, z.y0, z.y1); if (z.n === THAW && B.thaw) floorLights(c, v, race, z.y0 - 500, z.y1, t, smooth((t - B.thaw) / 0.4)); }
    race.level.near(lowest(v) - 330, highest(v) + 330, (e) => { if (e.k === 'own' && e.a === SLICK) ice(c, v, e); });
  },
  thing(c, v, b: Look, race, e, t) { if (e.a === DRAWER) drawer(c, v, race, e, t); else if (e.a === TICKET) tickets(c, v, race, e, t); else if (e.a === TUBE) { const q = bank(race).tubes.get(e.id); if (q) pipe(c, v, b, q, false); } },
  under(c, v, race, t) {
    const B = bank(race); if (!B?.zones) return; windows(c, v, race, t); cabinet(c, v, race); B.tubes.forEach((q) => { if (q.y0 < highest(v) + 80 && q.y1 > lowest(v) - 80) pipe(c, v, race.level.world.look, q, false); });
    for (const o of B.oldies) dancer(c, v, o.x, o.y, o.z, o.id % STYLES, t, 1.08);
    if (B.snow) snow(c, v, race, B.snow.y, t, false); B.balls.forEach((_, r) => snowball(c, v, r.x, r.y, t, true));
    outfit(c, v, race, t);
    if (B.disco) { const L = race.level; stomp(c, v, race); for (let i = 0; i < 4; i++) { const s = i % 2 ? 1 : -1, x = L.cx(L.len) + s * ((i > 1 ? 0.68 : 0.8) * v.W / v.S / 2 - (i > 1 ? 0 : 30)), y = lowest(v) + (i > 1 ? 290 : 160) - 200 * (1 - smooth((t - B.disco - i * 0.12) / 0.5)); dancer(c, v, x, y, 26 * Math.abs(Math.sin(t * 7.4 + i)), i % STYLES, t, 1.15); } }
  },
  over(c, v, race, t) {
    const B = bank(race), me = race.me, L = race.level; if (!B?.zones) return; const k = v.W / 400;
    B.tubes.forEach((q) => { if (q.y0 < highest(v) + 80 && q.y1 > lowest(v) - 80) pipe(c, v, L.world.look, q, true); }); B.balls.forEach((_, r) => snowball(c, v, r.x, r.y, t, false)); if (B.snow) snow(c, v, race, B.snow.y, t, true);
    for (const y of places(race)) board(c, v, race, y); if (me.dig > 0) { const a = 0.62; c.save(); c.translate(88 * k, v.H - 74 * k); c.scale(k * a, k * a); panel(c, v, race); c.restore(); }
    // Whoever is closest has something to say
    let best = null as null | (typeof B.oldies)[number]; for (const o of B.oldies) if (o.y > me.y + 60 && o.y < me.y + 620 && t - o.born > 0.5 && (!best || o.y < best.y) && o.id % 3 === 0) best = o; if (best && !v.hush) bubble(c, v, clamp(best.x, v.camX - v.W / v.S / 2 + 120, v.camX + v.W / v.S / 2 - 120), best.y + 84, bi(SAYS[(best.id >> 1) % SAYS.length]), smooth((t - best.born - 0.5) * 5));
    const party = B.thaw && !B.snow && me.y < L.len - 9000 ? smooth((t - B.thaw) / 0.7) : B.snow && !B.disco ? 1 - smooth((t - B.snow.t) / 0.6) : B.disco ? smooth((t - B.disco) / 0.7) : 0; if (party > 0.01) ball(c, v, party, B.disco ? v.W - 62 * k : v.W / 2, (B.disco ? 175 : 150) * k * party - 90 * k * (1 - party), 0.72 * k);
  },
  camera(race, q, dt) { // with that much snow behind, one wants to see it coming
    const B = bank(race), me = race.me, w = B?.snow; if (!w || w.gone || me.dig > 0) return false; const L = race.level, e = (r: number) => 1 - Math.exp(-r * dt), a = L.cx(me.y + 160), h = L.hw(me.y + 160), half = 200 / q.z, free = Math.max(0, h + 30 - half);
    q.z += (0.6 - q.z) * e(2.2); q.low += (0.5 - q.low) * e(2.4); q.y += (me.y + 40 - q.y) * e(13); q.y = Math.max(q.y, me.y - 40); q.x += (a + clamp(me.x - a, -free, free) - q.x) * e(5.2); return true;
  },
  glove: slam,
  event(e, st: Stage) {
    const f = audio.fx, r = st.race!, me = r.me, mine = e.r === me, close = Math.abs(e.y - me.y) < 900; switch (e.k) {
      case 'mine:ticket': snd.ding(); st.pop(`N° ${digits(NUMBER)}`, '#ffe45c', true); st.say(tr('Bonjour. On sert le n° 37.', 'Good morning. Now serving no. 37.'), true, true); st.burst(e.x, e.y, 16, ['#ffe45c', PAPER, '#9be8dc'], 420, 9, 1); return true;
      case 'mine:note': snd.note(e.a ?? 1, e.s === 'near'); st.burst(me.x, me.y + 20, e.s === 'near' ? 7 : 3, ['#fff', '#ffe45c'], 260, 5, 1); if (e.s === 'near') st.shake = Math.max(st.shake, 4); return true;
      case 'mine:series': snd.series(); st.flashIt('#fff', 0.4); st.shake = Math.max(st.shake, 9); st.burst(me.x, me.y, 26, [LEFT, RIGHT, '#fff', '#ffe45c'], 520, 8, 1); st.pop((e.a ?? 1) > 1 ? tr(`SÉRIE PARFAITE ×${e.a}`, `PERFECT RUN ×${e.a}`) : tr('SÉRIE PARFAITE !', 'PERFECT RUN!'), '#ffe45c', true); return true;
      case 'mine:shove': f.thud(); st.shake = Math.max(st.shake, 7); st.burst(e.x, me.y, 6, ['#fff', ICE], 260, 6); return true;
      case 'mine:slam': if (!mine) return true; f.door(); f.clack(); st.shake = 16; st.burst(e.x, e.y, 18, [STEEL, '#fff', ICE], 480, 8, 1); st.pop(tr('VLAN ! Fermé.', 'SLAM! Shut.'), '#9be8dc', true); return true;
      case 'mine:smash': if (close) { f.crash(); f.glass(); if (mine) st.shake = 20; st.burst(e.x, e.y, 30, [STEEL, PAPER, '#ffe45c', ICE], 720, 13, 1); if (mine) st.pop(tr('Désarchivé !', 'Unfiled!'), '#ffe45c'); } return true;
      case 'mine:slick': f.whoosh(); st.burst(me.x, me.y - 20, 8, ['#fff', ICE], 300, 6); return true;
      case 'mine:hush': audio.hush(true); mem.hush = true; st.pop(tr('CHUT !', 'SHHH!'), '#cfe4ff', true); st.say(tr('Ils dorment depuis 1974.', 'They have been asleep since 1974.'), true, true); return true;
      case 'mine:thaw': audio.hush(false); mem.hush = false; snd.crack(); f.crash(); snd.funk(); st.shake = 26; st.flashIt('#fff', 0.85); st.pop(tr('LES ANCÊTRES !', 'THE ANCESTORS!'), '#ffe45c', true); st.say(tr('Ils veulent leur course, eux aussi.', 'They want their race too.'), true, true); st.burst(me.x, me.y + 240, 50, [ICE, '#fff', ...NEON], 820, 11, 1); return true;
      case 'mine:five': snd.five(e.a ?? 1); st.shake = Math.max(st.shake, 6); st.burst(e.x, e.y, 12, NEON, 420, 7, 1); st.pop((e.a ?? 1) > 1 ? tr(`TAPE M’EN ${(e.a ?? 1) * 5} !`, `HIGH ${(e.a ?? 1) * 5}!`) : tr('TAPE M’EN CINQ !', 'HIGH FIVE!'), NEON[(e.a ?? 1) % 4], (e.a ?? 1) > 1); return true;
      case 'mine:slide': f.siren(); snd.rumble(1); snd.crack(); st.shake = 28; st.flashIt('#fff', 0.7); st.pop(tr('AVALANCHE !', 'AVALANCHE!'), '#8fe3ff', true); return true;
      case 'mine:ball': f.squish(3); f.whoosh(); st.shake = 18; st.flashIt('#fff', 0.8); st.pop(tr('BOULE DE NEIGE !', 'SNOWBALL!'), '#8fe3ff', true); return true;
      case 'mine:unball': if (mine) { f.pop(); f.strike(3); st.shake = 14; st.burst(me.x, me.y, 34, ['#fff', '#dcedfb', ICE], 560, 12, 0); } return true;
      case 'mine:settled': snd.rumble(0.7); st.say(tr('L’avalanche a pris un ticket. Elle attend.', 'The avalanche took a ticket. It is waiting.'), true, true); return true;
      case 'mine:disco': snd.crack(); snd.funk(); st.shake = 26; st.flashIt('#ff4fb4', 0.6); st.pop(tr('IL A DÉGELÉ !', 'IT HAS THAWED!'), '#ffe45c', true); st.say(tr('Il était au frais depuis 1978, lui aussi.', 'It had been on ice since 1978, too.'), true, true); return true;
      case 'hit': if (mine && e.s === 'drawer') { f.clack(); f.hit(e.a ?? 0); st.shake = 12; st.flashIt('#ff4f6d', 0.35); st.burst(e.x, e.y, 12, [STEEL, '#fff'], 300, 7); st.pop(tr('Le tiroir !', 'Mind the drawer!'), '#ff8fa3'); return true; } return false;
      case 'finish': if (mine) st.say(tr(`Numéro ${digits(NUMBER)} ? C’est à vous !`, `Number ${digits(NUMBER)}? Your turn!`), true, true); return false;
    }
    return false;
  },
  tick(race, st, dt) {
    const B = bank(race), me = race.me; if (!B?.zones) return; if (mem.race !== race) { mem.race = race; mem.beat = -1; if (mem.hush) { audio.hush(false); mem.hush = false; } } const z = me.dig > 0 ? null : B.zones.find((q) => q.n === RUN && me.y > q.y0 - 500 && me.y < q.y1);
    if (z && race.t > 0) { const n = Math.floor((race.t / z.v) * 2); if (n !== mem.beat) { if (mem.beat >= 0) snd.clunk(n % 2 === 0, 1); mem.beat = n; } } else mem.beat = -1;
    if (mem.hush && (mem.snore -= dt) <= 0) { mem.snore = 0.8; snd.snore(Math.floor(race.t / 0.8) % 2 === 0); }
    const w = B.snow; if (w && !w.gone && me.dig <= 0) { const near = clamp(1 - (me.y - w.y) / 620, 0, 1); st.shake = Math.max(st.shake, 2 + 6 * near); if ((mem.rumble -= dt) <= 0) { mem.rumble = 0.2; snd.rumble(0.35 + 0.65 * near); } }
  },
};

