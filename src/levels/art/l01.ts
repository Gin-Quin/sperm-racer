// What level 1 draws, plays and says by itself (see `Art` in draw/acts.ts): a swimming pool on its busiest day, the giant water slide seen from the top, and an Egg in a bathing cap.
// The crowd costs next to nothing: a few drawings of many swimmers each, laid around the camera.
import { n2 } from '../../../shared/rng';
import * as audio from '../../audio';
import type { Duel } from '../../boss';
import type { Art, Cam } from '../../draw/acts';
import { BODY, DISPLAY, INK, Pen, sprite, type C2, type P } from '../../draw/ink';
import { dial, meter, shout, streak, strip, type Board } from '../../draw/siege';
import { eyesOn } from '../../draw/themes';
import { heartShape, highest, lowest, project, put, X, Y, type View } from '../../draw/things';
import { tr } from '../../i18n';
import { at, type Ent } from '../../level';
import { EGG_OUT, standing, type Race } from '../../race';
import type { Stage } from '../../stage';
import { BOARD, DECK, FLOAT, GUARD, HALL, HUMP, ROPE, RULE, START, TUNNEL, WAVE, WEDGE, type Pool } from '../l01';

const { sin, cos, min, max, abs, exp, floor, PI } = Math, clamp = (v: number, a = 0, b = 1) => min(b, max(a, v)), ease = (f: number) => { const q = clamp(f); return q * q * (3 - 2 * q); }, mod = (a: number, b: number) => ((a % b) + b) % b;
const GOLD = '#ffe45c', WATER = '#5fd3f3', DEEP = '#38b8e0', PINK = '#ff9ac4', ORANGE = '#ffae4a', NEON = ['#ff5fd0', '#5fe0ff', '#ffe45c', '#8ee06a'];
const pool = (race: Race) => race.act as Pool;
/** The last picture, for whoever only gets a board; and when things happened, on the clock of the race. */
let last: View | null = null, owner: Race | null = null, dropT = -9, showerT = -9, chairT = -9;
const fresh = (race: Race) => { if (owner === race) return; owner = race; dropT = showerT = chairT = -9; };

// ------------------------------------------------------------------ the crowd
const SHADES = ['#ffffff', '#fff3d6', '#ffe0ea', '#e4f6ff', '#eee4ff'], CROWD = [34, 15, 6], TILE = 290;
const crowdTile = (c: C2, kind: number, boil: number) => sprite(c, 'l01crowd' + kind, TILE + 40, TILE + 40, boil, (p) => {
  const n = CROWD[kind], cols = Math.ceil(Math.sqrt(n)); for (let i = 0; i < n; i++) {
    const g = TILE / cols, x = -TILE / 2 + g * ((i % cols) + 0.5 + (n2(i, 3 + kind) - 0.5) * 0.75), y = -TILE / 2 + g * (floor(i / cols) + 0.35 + (n2(i, 7 + kind) - 0.5) * 0.7), z = 0.82 + 0.4 * n2(i, 9), w = p.boil * 2.1 + i * 1.7, c2 = p.c;
    c2.save(); c2.translate(x, y); c2.rotate((n2(i, 11) - 0.5) * 0.3); c2.scale(z, z); c2.lineCap = 'round'; c2.strokeStyle = INK; c2.lineWidth = 3.6; c2.beginPath(); c2.moveTo(0, 8); c2.bezierCurveTo(sin(w) * 9, 15, -sin(w) * 9, 23, sin(w + 1) * 6, 31); c2.stroke();
    c2.fillStyle = SHADES[i % 5]; c2.lineWidth = 2.6; c2.beginPath(); c2.ellipse(0, 0, 8.6, 10.5, 0, 0, 7); c2.fill(); c2.stroke(); c2.fillStyle = INK; for (const s of [-1, 1]) { c2.beginPath(); c2.arc(s * 3.2, -2, 1.5, 0, 7); c2.fill(); }
    if (i % 6 === 1) { c2.fillStyle = ['#ff9ac4', '#4aa8ff', '#ffc93c'][floor(i / 6) % 3]; c2.beginPath(); c2.ellipse(0, -5, 8.6, 6, 0, PI, 0); c2.fill(); c2.stroke(); } c2.restore();
  }
}, 0.85, true);
/** Three hundred million at the start, a handful at the end. `y`: how far down the race. */
const thick = (y: number) => (y < 3200 ? 1 : y < 9000 ? 0.75 : y < 20000 ? 0.5 : 0.25);
function crowd(c: C2, v: View, race: Race) {
  const L = race.level, me = race.me, p = max(0, me.y - 260), H = max(2500, v.H / v.S + 500), low = lowest(v) - 200, N = 32, keep = thick(me.y), kind = me.y < 3000 ? 0 : me.y < 13000 ? 1 : 2; if (me.dig > 0) return;
  for (let i = 0; i < N; i++) {
    if (race.t > 0 && n2(i, 31) > keep) continue; const row = floor(i / 4), pace = 0.86 + 0.26 * n2(i, 37), base = 190 - row * 270, raw = base + p * pace, y = race.t <= 0 ? raw : low + mod(raw - low, H); if (y < low + 10 || y > highest(v) + 170) continue;
    const h = L.hw(y), cols = h > 400 ? 4 : h > 230 ? 2 : 1, u = ((i % 4) + 0.5) / 4 * 2 - 1; if (i % 4 >= cols && cols < 4) continue;
    // Wide places keep the middle free: the crowd goes along the sides.
    const q = cols === 4 ? u : cols === 2 ? (i % 2 ? 0.5 : -0.5) : 0, side = cols === 4 && race.t > 0 ? Math.sign(q) * (0.46 + 0.42 * abs(q)) : q, x = L.cx(y) + side * h + sin(race.t * 1.3 + i) * 10; c.globalAlpha = race.t <= 0 ? 1 : 0.42 + 0.2 * (kind === 0 ? 1 : 0); put(c, v, x, y + (race.t <= 0 ? 5 * abs(sin(v.t * 5 + i)) : 0), 1, 0, () => crowdTile(c, race.t <= 0 ? 0 : kind, v.boil + i));
  }
  c.globalAlpha = 1;
}

// ------------------------------------------------------------------ inflatables
const FLOATS: ((p: Pen) => void)[] = [
  (p) => { p.blob(0, 12, 42, 32, { f: '#ffd23e', lw: 4.4, w: 0.02, n: 14 }); p.blob(0, -16, 25, 24, { f: '#ffd23e', lw: 4.4, w: 0.02 }); p.shape([[-13, -8], [0, -13], [13, -8], [9, 2], [0, 5], [-9, 2]], { f: '#ff9a3c', lw: 3.4 }); eyesOn(p, 0, -21, 10, 5); for (const s of [-1, 1]) p.line([[s * 20, 12], [s * 31, 18], [s * 22, 27]], 3.6); p.blob(-22, 0, 5, 8, { f: '#fff', s: false, rot: 0.8 }); },
  (p) => { p.blob(0, 0, 44, 44, { f: '#fff', lw: 4.4, w: 0.01, n: 18 }); for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.4, b = a + 0.78; p.shape([[cos(a) * 43, sin(a) * 43], [cos((a + b) / 2) * 46, sin((a + b) / 2) * 46], [cos(b) * 43, sin(b) * 43], [cos(b) * 21, sin(b) * 21], [cos((a + b) / 2) * 20, sin((a + b) / 2) * 20], [cos(a) * 21, sin(a) * 21]], { f: '#4aa8ff', lw: 2.6 }); } p.blob(0, 0, 19, 19, { f: '#a8ecf5', lw: 4, w: 0.01 }); },
  (p) => { p.blob(0, 0, 41, 41, { f: '#fff', lw: 4.4, w: 0.015, n: 16 }); for (const [i, f] of ['#4aa8ff', '#ffce3a', '#8ee06a'].entries()) { const a = i * 2.094, b = a + 1.05; p.shape([[0, 0], [cos(a) * 38, sin(a) * 38], [cos((a + b) / 2) * 42, sin((a + b) / 2) * 42], [cos(b) * 38, sin(b) * 38]], { f, lw: 2.8 }); } p.blob(0, 0, 7, 7, { f: '#fff', lw: 2.8 }); p.blob(-18, -22, 5, 8, { f: '#fff', s: false, rot: 0.7 }); },
  (p) => { p.blob(0, 14, 42, 28, { f: PINK, lw: 4.4, w: 0.02, n: 14 }); p.blob(0, 14, 17, 10, { f: '#a8ecf5', lw: 3.4 }); p.limb([[26, 6], [40, -14], [22, -26], [20, -42]], 11, PINK, 3.6); p.blob(16, -42, 13, 11, { f: PINK, lw: 3.8 }); p.poly([[6, -45], [-9, -36], [7, -36]], { f: '#fff6e6', lw: 3 }); p.dot(17, -45, 2.6); },
  (p) => { p.shape([[-15, 38], [-19, 0], [-13, -30], [0, -46], [13, -30], [19, 0], [15, 38], [0, 48]], { f: '#7fd66a', lw: 4.4 }); for (const s of [-1, 1]) { p.blob(s * 23, 8, 9, 6, { f: '#7fd66a', lw: 3.4 }); p.blob(s * 21, 30, 8, 6, { f: '#7fd66a', lw: 3.4 }); p.blob(s * 9, -14, 6, 7, { f: '#fff', lw: 2.6 }); p.dot(s * 9, -15, 2.6); } for (const y of [4, 16, 28]) p.poly([[-7, y + 5], [0, y - 4], [7, y + 5]], { f: '#c9f5a8', lw: 2.6 }); p.dot(-4, -38, 1.8); p.dot(4, -38, 1.8); },
];
const inflatable = (c: C2, k: number, boil: number) => sprite(c, 'l01float' + k, 120, 120, boil, FLOATS[k], 1.1);
const bigDuck = (c: C2, boil: number) => sprite(c, 'l01duck', 120, 120, boil, FLOATS[0], 2.6);

// ------------------------------------------------------------------ staff and signs
/** The lifeguard: 0 on duty, 1 out of their depth. */
const guard = (c: C2, mood: number, boil: number) => sprite(c, 'l01guard' + mood, 150, 170, boil, (p) => {
  p.line([[0, 34], [6, 48], [-5, 60], [4, 74]], 7); for (const s of [-1, 1]) p.limb(mood ? [[s * 24, 8], [s * 42, -12], [s * 50, -36]] : s > 0 ? [[24, 8], [40, 2], [46, -22]] : [[-24, 10], [-38, 22], [-26, 32]], 9, '#fff3d6', 3.4);
  p.blob(0, 2, 31, 36, { f: '#fff3d6', lw: 4.6, w: 0.02, n: 14 }); p.shape([[-29, 10], [0, 17], [29, 10], [23, 33], [0, 40], [-23, 33]], { f: '#ffc93c', lw: 4 }); p.shape([[-30, -8], [-27, -32], [0, -43], [27, -32], [30, -8], [0, -17]], { f: '#ff9a3c', lw: 4.2 }); p.blob(0, -29, 9, 7, { f: '#fff', lw: 3 }); p.line([[-4, -29], [4, -29]], 2.6); p.line([[0, -33], [0, -25]], 2.6);
  if (mood) { for (const s of [-1, 1]) { p.blob(s * 11, -2, 9, 10, { f: '#fff', lw: 3 }); p.dot(s * 11, 0, 3); } p.blob(0, 18, 9, 9, { f: '#a8405a', lw: 3.4 }); } else { eyesOn(p, 0, -2, 10, 6); p.line([[-18, -13], [-4, -9]], 4); p.line([[18, -13], [4, -9]], 4); p.blob(3, 14, 8, 6, { f: '#c9cfe0', lw: 3.2 }); }
}, 1.2);
function bubble(c: C2, v: View, x: number, y: number, s: string, z = 1, f = '#fff6e6') {
  put(c, v, x, y, z, 0, () => { c.font = `700 25px ${BODY}`; const w = c.measureText(s).width / 2 + 16; new Pen(c, 5, v.boil).shape([[-w, -22], [0, -26], [w, -22], [w, 15], [9, 19], [0, 36], [-8, 19], [-w, 15]], { f, lw: 4 }); c.fillStyle = INK; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, 0, -3); });
}
/** A board with one or two lines on it. */
function board(c: C2, key: string, big: string, small: string, f: string, boil: number, w = 240, h = 104) {
  sprite(c, `l01sign${key}${big}`, w + 30, h + 30, boil, (p, x) => { p.shape([[-w / 2, -h / 2], [0, -h / 2 - 5], [w / 2, -h / 2], [w / 2 + 4, 0], [w / 2, h / 2], [0, h / 2 + 5], [-w / 2, h / 2], [-w / 2 - 4, 0]], { f, lw: 5 }); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = INK; let z = 38; x.font = `${z}px ${DISPLAY}`; z = min(z, (z * (w - 26)) / x.measureText(big).width); x.font = `${z}px ${DISPLAY}`; x.fillText(big, 0, small ? -15 : 0); if (small) { let q = 25; x.font = `800 ${q}px ${BODY}`; q = min(q, (q * (w - 24)) / x.measureText(small).width); x.font = `800 ${q}px ${BODY}`; x.fillText(small, 0, 24); } }, 1.2);
}
const RULES = () => [[tr('INTERDIT DE COURIR', 'NO RUNNING'), tr('Nagez.', 'Swim.')], [tr('PROFONDEUR', 'DEPTH'), tr('Vous avez pied.', 'You can stand.')], [tr('DÉFENSE DE COULER', 'NO SINKING'), tr('C’est mal vu.', 'It is frowned upon.')]];

/** Buoys on a rope. Nobody waits for the lifeguard to untie it. */
const buoys = (c: C2, w: number) => sprite(c, 'l01rope' + Math.round(w), w + 60, 60, 0, (p) => { p.line([[-w / 2, 0], [0, 3], [w / 2, 0]], 9); p.line([[-w / 2, 0], [0, 3], [w / 2, 0]], 4, '#fff6e6'); const n = Math.round(w / 62); for (let i = 0; i < n; i++) p.blob(-w / 2 + ((i + 0.5) * w) / n, 2, 22, 13, { f: i % 2 ? '#fff' : ORANGE, lw: 4 }); });
function rope(c: C2, v: View, race: Race, e: Ent) {
  const L = race.level, a = at(L.lo, e.y), b = at(L.hi, e.y), w = (b - a) / 2, q = clamp(race.t / 0.8); if (q >= 1) return;
  for (const s of [-1, 1]) { c.save(); c.globalAlpha = 1 - q * q; c.translate(X(v, s < 0 ? a : b), Y(v, e.y + (race.t <= 0 ? 6 * sin(v.t * 5) : 0))); c.scale(v.S, v.S); c.rotate(s * ease(q * 1.3) * 1.35); c.translate(-s * w * 0.5, 0); buoys(c, w); c.restore(); }
}
function starter(c: C2, v: View, race: Race, e: Ent) {
  const t = race.t; if (t > 2.4) return; if (t <= 0) { const x0 = v.camX - v.W / v.S * 0.32; put(c, v, x0, e.y - 80 + 4 * abs(sin(v.t * 6)), 1.35, sin(v.t * 6) * 0.05, () => guard(c, 0, v.boil)); bubble(c, v, x0 + 40, e.y + 42, tr('Un par un !', 'One at a time!'), 1.5); return; }
  // Swept away by three hundred million people.
  const y = max(e.y - 80, 380 + t * 620) + 40, x = e.x - 300 * max(0, 1 - t * 2.5) + sin(t * 4) * 60 + t * t * 120; put(c, v, x, y, 1.35, t * 7, () => guard(c, 1, v.boil)); if (t < 1.5) bubble(c, v, x, y + 130, tr('UN PAR UUUUN !', 'ONE AT A TIIIME!'), 1.5, '#ffe45c');
}

// ------------------------------------------------------------------ on the floor of the pool
const DEPTH = ['0,40 m', '0,41 m'];
function floorOf(c: C2, v: View, race: Race) {
  fresh(race); last = v; const o = pool(race), L = race.level, a = lowest(v) - 80, b = highest(v) + 80, S = v.S;
  // Swimming lanes, and how deep it is, wherever there is room.
  c.save(); c.lineCap = 'butt';
  for (const z of o.own) {
    if ((z.n !== START && z.n !== WAVE && z.n !== HALL) || z.y1 < a || z.y0 > b) continue; const y0 = max(z.y0 - (z.n === START ? 900 : 0), a), y1 = min(z.y1, b);
    c.strokeStyle = z.n === HALL ? '#ffd05c' : '#ffffff'; c.globalAlpha = 0.5; c.lineWidth = 13 * S; c.setLineDash([70 * S, 60 * S]); c.lineDashOffset = Y(v, 0); c.beginPath(); for (const u of [-0.5, 0, 0.5]) { let first = true; for (let y = floor(y0 / 160) * 160; y <= y1 + 159; y += 160) { const q = clamp(y, y0, y1), x = X(v, L.cx(q) + u * L.hw(q)); if (first) c.moveTo(x, Y(v, q)); else c.lineTo(x, Y(v, q)); first = false; } } c.stroke(); c.setLineDash([]);
  }
  c.restore(); c.globalAlpha = 0.55; for (let i = Math.ceil((a - 1300) / 2300); i * 2300 + 1300 < b; i++) { const y = i * 2300 + 1300; if (y < 900 || y > L.len - 900 || o.aloft(y)) continue; const w = min(1.3, L.hw(y) / 190), s = y > o.land ? DEPTH[1] : DEPTH[0], word = tr(s, s.replace(',', '.')); put(c, v, L.cx(y), y, w, 0, () => sprite(c, 'l01deep' + word, 260, 90, 0, (_p, x) => { x.font = `56px ${DISPLAY}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.fillText(word, 0, 0); })); }
  c.globalAlpha = 1; crowd(c, v, race);
}
function thing(c: C2, v: View, _b: unknown, race: Race, e: Ent) {
  if (e.dead) return; const t = race.t;
  if (e.a === ROPE) rope(c, v, race, e); else if (e.a === GUARD) starter(c, v, race, e);
  else if (e.a === FLOAT) { const j = e.tt && t - e.tt < 0.4 ? sin((t - e.tt) * 40) * 0.12 * (1 - (t - e.tt) / 0.4) : 0; put(c, v, e.x, e.y + sin(v.t * 2.4 + e.ph) * 5, (e.r / 42) * 1.08, sin(v.t * 1.3 + e.ph) * 0.14 + j, () => { c.scale(1 + j, 1 - j); if (e.r > 100) bigDuck(c, v.boil); else inflatable(c, e.b, v.boil + e.id); }); }
}
/** A tiled wall with a shower in it: whatever is behind can wait. */
function shower(c: C2, v: View, race: Race, y: number, inside: boolean) {
  const S = v.S, q = Y(v, y), W = v.W, t = v.t, part = inside ? ease((race.t - showerT) / 0.5) : 0; if (q < -20 || q > v.H + 400 * S) return; c.save();
  if (!inside) { const h = q - 150 * S; if (h > 0) { c.fillStyle = '#e8f7fb'; c.fillRect(0, 0, W, h); c.strokeStyle = '#b5dfea'; c.lineWidth = 3 * S; c.beginPath(); for (let k = 0; h - k * 92 * S > 0; k++) { c.moveTo(0, h - k * 92 * S); c.lineTo(W, h - k * 92 * S); } const x0 = mod(X(v, 0), 92 * S); for (let x = x0; x < W; x += 92 * S) { c.moveTo(x, 0); c.lineTo(x, h); } c.stroke(); } }
  // The curtain itself, in folds, and the rod it hangs from.
  const n = 13, x0 = X(v, race.level.cx(y)) - 640 * S, w = (1280 * S) / n, top = q - 165 * S; for (let i = 0; i < n; i++) { const s = i < n / 2 ? -1 : 1, x = x0 + i * w + s * part * W * 1.1, sway = sin(t * 3 + i) * 7 * S; if (x > W + w || x < -w * 1.5) continue; c.fillStyle = i % 2 ? '#ffffff' : PINK; c.strokeStyle = INK; c.lineWidth = 4 * S; c.beginPath(); c.moveTo(x, top); c.lineTo(x + w, top); c.lineTo(x + w + sway, q); c.quadraticCurveTo(x + w / 2 + sway, q + 24 * S, x + sway, q); c.closePath(); c.fill(); c.stroke(); }
  c.fillStyle = INK; c.fillRect(0, top - 17 * S, W, 22 * S); c.fillStyle = '#c9cfe0'; c.fillRect(0, top - 12 * S, W, 11 * S); c.restore();
  if (!inside) put(c, v, race.level.cx(y), y + 330, 1.9, -0.03, () => board(c, 'shower', tr('DOUCHE', 'SHOWER'), tr('Obligatoire. Oui, même ici.', 'Mandatory. Yes, even here.'), GOLD, v.boil));
}

// ------------------------------------------------------------------ the giant slide
interface Lens { k: number; vx: number; vy: number }
/** Seen from the edge, the slide goes down towards a tiny pool. `k`: how much, from 1 at the edge to 0 once on the way. */
const see = (v: View, z: Lens, lip: number, x: number, y: number): [number, number, number] => { const sx = X(v, x), sy = Y(v, y), d = y - lip; if (z.k <= 0 || d <= 0) return [sx, sy, 1]; const m = z.k * (1 - 1 / (1 + d / 520)); return [sx + (z.vx - sx) * m, sy + (z.vy - sy) * m, 1 - m]; };
const parasol = (c: C2, i: number) => sprite(c, 'l01sun' + (i % 4), 110, 110, 0, (p) => { p.blob(6, 9, 43, 43, { f: 'rgba(32,18,63,.16)', s: false }); const f = [PINK, '#ffce3a', '#8ee06a', '#ff9a5c'][i % 4]; p.star(0, 0, 45, { f: '#fff', n: 8, in: 0.86, lw: 4 }); for (let k = 0; k < 4; k++) { const a = k * 1.571, b = a + 0.785; p.poly([[0, 0], [cos(a) * 43, sin(a) * 43], [cos(b) * 43, sin(b) * 43]], { f, lw: 2.4 }); } p.dot(0, 0, 4); });
const palm = (c: C2) => sprite(c, 'l01palm', 130, 130, 0, (p) => { p.blob(8, 12, 46, 46, { f: 'rgba(32,18,63,.14)', s: false }); for (let k = 0; k < 7; k++) { const a = k * 0.8976; p.shape([[0, 0], [cos(a - 0.3) * 34, sin(a - 0.3) * 34], [cos(a) * 56, sin(a) * 56], [cos(a + 0.3) * 34, sin(a + 0.3) * 34]], { f: k % 2 ? '#5fc46a' : '#7fd66a', lw: 3.6 }); } p.blob(0, 0, 8, 8, { f: '#c98a4a', lw: 3 }); });
const cloud = (c: C2, i: number) => sprite(c, 'l01cloud' + (i % 2), 260, 150, 0, (p) => { p.shape([[-112, 34], [-104, -8], [-62, -22], [-30, -56], [22, -50], [48, -20], [98, -14], [112, 32], [50, 48], [-50, 48]], { f: '#ffffff', lw: 5 }); p.line([[-30, 6], [0, 16], [30, 4]], 4, '#cfe9f5'); });
/** The park below, and the pool everybody is going to end up in: a dot at first. */
function below(c: C2, v: View, race: Race, o: Pool): [number, number, number] {
  const { W, H } = v, u = W / 390, y = v.camY, q1 = clamp((y - o.lip) / (o.jump - o.lip)), q2 = clamp((y - o.jump) / (o.land - o.jump)), k = u * (q2 > 0 ? 0.62 * Math.pow(17, q2) : 0.15 * Math.pow(4.1, q1)), hold = 1 - clamp((y - o.lip) / 1500), px = W / 2 - (v.camX - race.level.cx(y)) * 0.12, py = H * (0.4 - 0.2 * hold - 0.02 * q2), R = 330 * k;
  c.fillStyle = '#ffe7b4'; c.fillRect(0, 0, W, H); c.fillStyle = '#ffdc98'; c.beginPath(); for (let i = 0; i < 12; i++) { const a = i * 2.4, d = (420 + i * 90) * k; c.moveTo(px + cos(a) * d + 150 * k, py + sin(a) * d); c.ellipse(px + cos(a) * d, py + sin(a) * d, 150 * k, 105 * k, a, 0, 7); } c.fill();
  // Edge, water, deep water, lanes.
  const ring = (r: number, f: string, lw = 0) => { c.fillStyle = f; c.beginPath(); c.arc(px, py, r, 0, 7); c.fill(); if (lw) { c.strokeStyle = INK; c.lineWidth = lw; c.stroke(); } }; if (R < H * 1.6) { ring(R * 1.13, '#fff', max(1.5, 7 * k)); } ring(R, WATER, R < H * 1.6 ? max(1.2, 6 * k) : 0); ring(R * 0.72, '#4ac6ec'); ring(R * 0.4, DEEP);
  c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = max(1, 5 * k); for (let i = 0; i < 3; i++) { const f = (v.t * 0.35 + i / 3) % 1; c.globalAlpha = 1 - f; c.beginPath(); c.arc(px, py, R * (0.1 + 0.85 * f), 0, 7); c.stroke(); } c.globalAlpha = 1;
  if (k < 5) for (let i = 0; i < 16; i++) { const a = (i / 16) * 2 * PI + (i % 2) * 0.12, d = R * (1.42 + (i % 3) * 0.3), x = px + cos(a) * d, z = py + sin(a) * d, m = 80 * k; if (x < -m || x > W + m || z < -m || z > H + m) continue; c.save(); c.translate(x, z); c.scale(k * 1.2, k * 1.2); if (i % 3 === 1) palm(c); else parasol(c, i); c.restore(); }
  // Clouds come up, and go by.
  const p = clamp((y - o.lip) / (o.land - o.lip)); for (let i = 0; i < 7; i++) { const f = (i / 7 + p * 2.6) % 1, a = i * 2.4 + 0.7, d = (70 + 620 * f * f) * u, x = px + cos(a) * d, z = py + sin(a) * d * 1.25 + 30 * u * (1 - f), s = (0.12 + 1.9 * f * f) * u; c.globalAlpha = 0.9 * min(1, f * 6) * (1 - clamp((f - 0.72) / 0.28)); if (c.globalAlpha < 0.02 || x < -200 * s || x > W + 200 * s) continue; c.save(); c.translate(x, z); c.scale(s, s); cloud(c, i); c.restore(); } c.globalAlpha = 1;
  return [px, py, k];
}
type Slice = { a: (y: number) => number; b: (y: number) => number; y0: number; y1: number; f: string; g: string };
function slide(c: C2, v: View, race: Race): boolean {
  const o = pool(race), L = race.level, me = race.me; if (!o.aloft(me.y) || me.dig > 0) return false; fresh(race); last = v; const S = v.S, t = race.t, lip = o.lip, deck = o.zoneOf(DECK).y0, tun = o.zoneOf(TUNNEL), [h1, h2] = o.walls, fork = o.fork;
  const k = dropT > -9 ? 1 - ease((t - dropT) / 0.85) : ease((me.y - (lip - 640)) / 560), [px, py] = below(c, v, race, o), z: Lens = { k, vx: px, vy: py + 520 * S * 0.9 }, y0 = lowest(v) - 60, y1 = min(o.jump, k > 0 ? lip + 6500 : highest(v) + 80), P0 = (x: number, y: number) => see(v, z, lip, x, y);
  if (me.y < o.jump + 900) {
    const lo = (y: number) => at(L.lo, y), hi = (y: number) => at(L.hi, y), ha = (y: number) => at(h1.lo, y - h1.y0), hb = (y: number) => at(h1.hi, y - h1.y0), hc = (y: number) => at(h2.lo, y - h2.y0), hd = (y: number) => at(h2.hi, y - h2.y0), J = o.join;
    const slices: Slice[] = [{ a: lo, b: hi, y0: deck, y1: fork, f: '#ffffff', g: '#d9f1f7' }]; for (const [a, b, f, g] of [[lo, ha, PINK, '#ffc0da'], [hb, hc, GOLD, '#fff2a8'], [hd, hi, ORANGE, '#ffcf8c']] as const) slices.push({ a, b, y0: fork, y1: lip, f: '#ffffff', g: '#d9f1f7' }, { a, b, y0: lip, y1: J, f, g }); slices.push({ a: lo, b: hi, y0: J, y1: o.jump, f: WATER, g: '#9be8fb' });
    const seen = slices.filter((s) => s.y1 > y0 && s.y0 < y1), rows = (a: number, b: number) => { const l: number[] = [a]; for (let y = floor(a / 90) * 90 + 90; y < b; y += k > 0 && y > lip ? 60 + (y - lip) * 0.22 : 90) l.push(y); l.push(b); return l; };
    const way = (s: Slice, dx = 0, dy = 0) => { const l = rows(max(s.y0, y0), min(s.y1, y1)); l.forEach((y, i) => { const [x, w] = P0(s.a(y), y); if (i) c.lineTo(x + dx, w + dy); else c.moveTo(x + dx, w + dy); }); for (let i = l.length - 1; i >= 0; i--) { const [x, w] = P0(s.b(l[i]), l[i]); c.lineTo(x + dx, w + dy); } c.closePath(); };
    const hush = 1 - k; if (hush > 0.05) { c.globalAlpha = 0.16 * hush; c.fillStyle = INK; c.beginPath(); for (const s of seen) if (s.y0 >= lip) way(s, 70 * S, 110 * S); c.fill(); c.globalAlpha = 1; }
    // The tunnel: night all around, and daylight waiting at the far end.
    const ta = Y(v, tun.y1), tb = Y(v, tun.y0); if (tb > 0 && ta < v.H && k <= 0) { c.fillStyle = '#1d0f45'; c.fillRect(0, max(0, ta), v.W, min(v.H, tb) - max(0, ta)); c.strokeStyle = '#5b3fc0'; c.lineWidth = 5 * S; c.beginPath(); for (let i = 0; i < 14; i++) { const x = ((i * 0.618) % 1) * v.W, y = mod(i * 211 - me.y * 1.7 * (0.7 + (i % 3) * 0.3), 1900), q = Y(v, lowest(v) + y); if (q < ta || q > tb) continue; c.moveTo(x, q); c.lineTo(x, q + 110 * S); } c.stroke(); }
    if (k <= 0) for (const q of [ta, tb]) if (q > -40 * S && q < v.H + 40 * S) { c.fillStyle = INK; c.fillRect(0, q - 22 * S, v.W, 44 * S); c.fillStyle = '#ff5fd0'; c.fillRect(0, q - 14 * S, v.W, 28 * S); }
    for (const s of seen) { c.fillStyle = s.f; c.beginPath(); way(s); c.fill(); }
    // Bands of colour rush past: that is what speed looks like.
    for (const s of seen) { c.fillStyle = s.g; c.beginPath(); for (let y = floor(max(s.y0, y0) / 260) * 260; y < min(s.y1, y1); y += 260) { const a = max(y, s.y0), b = min(y + 130, s.y1); if (b <= a) continue; const q = P0(s.a(a), a), w = P0(s.b(a), a), m = P0((s.a(a) + s.b(a)) / 2, a + 46), q2 = P0(s.a(b), b), w2 = P0(s.b(b), b), m2 = P0((s.a(b) + s.b(b)) / 2, b + 46); c.moveTo(q[0], q[1]); c.quadraticCurveTo(m[0], m[1], w[0], w[1]); c.lineTo(w2[0], w2[1]); c.quadraticCurveTo(m2[0], m2[1], q2[0], q2[1]); c.closePath(); } c.fill(); }
    // Humps on the right: light on top, dark in the dips.
    { const s = slices[6]; for (let i = 0; ; i++) { const y = lip + 500 + (i + 0.5) * HUMP; if (y > J - 500 || y > y1) break; if (y < y0 - 200) continue; const [x, w, m] = P0((s.a(y) + s.b(y)) / 2, y); c.globalAlpha = 0.55; c.fillStyle = '#fff'; c.beginPath(); c.ellipse(x, w, (s.b(y) - s.a(y)) * 0.36 * S * m, 60 * S * m, 0, 0, 7); c.fill(); const [x2, w2, m2] = P0((s.a(y - HUMP / 2) + s.b(y - HUMP / 2)) / 2, y - HUMP / 2); c.globalAlpha = 0.2; c.fillStyle = INK; c.beginPath(); c.ellipse(x2, w2, (s.b(y) - s.a(y)) * 0.44 * S * m2, 40 * S * m2, 0, 0, 7); c.fill(); } c.globalAlpha = 1; }
    c.lineCap = c.lineJoin = 'round'; const rim = (w: number, col: string) => { c.strokeStyle = col; c.lineWidth = w * S; c.beginPath(); for (const s of seen) for (const f of [s.a, s.b]) rows(max(s.y0, y0), min(s.y1, y1)).forEach((y, i) => { const [x, q] = P0(f(y), y); if (i) c.lineTo(x, q); else c.moveTo(x, q); }); c.stroke(); }; if (k > 0.01) { rim(17, INK); rim(8, '#fff'); } else { rim(30, INK); rim(18, '#fff'); }
    // The edge.
    if (lip > y0 && lip < y1) { const a = X(v, lo(lip)), b = X(v, hi(lip)), y = Y(v, lip); c.fillStyle = INK; c.fillRect(a, y - 15 * S, b - a, 30 * S); c.fillStyle = GOLD; for (let x = a + 6 * S, i = 0; x < b - 30 * S; x += 52 * S, i++) c.fillRect(x, y - 9 * S, 30 * S, 18 * S); }
    if (o.jump > y0 && o.jump < y1 + 90 && k <= 0) { const x = X(v, L.cx(o.jump)), h = L.hw(o.jump) * S, y = Y(v, o.jump); c.fillStyle = INK; c.fillRect(x - h - 14 * S, y - 16 * S, 2 * h + 28 * S, 34 * S); c.fillStyle = GOLD; c.fillRect(x - h - 7 * S, y - 9 * S, 2 * h + 14 * S, 20 * S); for (let i = 0; i < 4; i++) put(c, v, L.cx(o.jump - 130 - i * 120), o.jump - 130 - i * 120, 1.5, 0, () => sprite(c, 'l01arrow', 130, 90, 0, (p) => p.poly([[-46, 26], [0, -26], [46, 26], [46, 2], [0, -48], [-46, 2]].map(([x2, y2]) => [x2, y2 + 10] as P), { f: '#fff', lw: 5 }))); }
    // A few of the others, on their way down.
    if (k <= 0) for (let i = 0; i < 5; i++) { const y = lowest(v) - 200 + mod(i * 520 + me.y * (0.12 + i * 0.03), 2600), s = seen.find((q) => q.y0 >= lip && y > q.y0 && y < q.y1 && (q.f === [PINK, ORANGE, GOLD][i % 3] || q.f === WATER)); if (!s) continue; c.globalAlpha = 0.5; put(c, v, (s.a(y) + s.b(y)) / 2, y, min(0.7, (s.b(y) - s.a(y)) / 330), 0, () => crowdTile(c, 2, v.boil + i)); } c.globalAlpha = 1;
    // Hoops to swim through.
    L.near(y0, y1, (e) => { if (e.k !== 'ring' || e.y < deck) return; const [x, y, m] = P0(e.x, e.y); if (m < 0.06) return; c.save(); c.translate(x, y); c.scale(S * m * (e.tt ? 1.25 : 1), S * m * (e.tt ? 1.25 : 1)); if (e.tt) c.globalAlpha = 0.45; sprite(c, 'l01hoop', 150, 90, v.boil, (p) => { p.blob(0, 0, 52, 22, { s: INK, lw: 16, n: 16, w: 0.01 }); p.blob(0, 0, 52, 22, { s: '#ffc93c', lw: 8, n: 16, w: 0.01 }); }); c.restore(); });
    if (fork > y0 - 200 && me.y < lip + 900) gates(c, v, race, o);
    if (k <= 0) neon(c, v, race, tun.y0, tun.y1, false);
  } else { // the dive: swimmers fall all around
    for (let i = 0; i < 7; i++) { const f = mod(i * 0.143 + (me.y - o.jump) / 5200, 1), a = i * 2.2, s = 0.25 + 0.9 * f; c.globalAlpha = 0.75 * min(1, f * 6, (1 - f) * 4); c.save(); c.translate(v.W / 2 + cos(a) * v.W * (0.2 + 0.42 * f), v.H * 0.45 + sin(a) * v.H * (0.12 + 0.42 * f)); c.scale(S * s, S * s); c.rotate(v.t * (i % 2 ? 3 : -2.4)); sprite(c, 'l01diver' + (i % 3), 70, 90, v.boil, (p) => { p.line([[0, 12], [6, 22], [-5, 30], [3, 40]], 4.4); p.blob(0, -4, 17, 20, { f: SHADES[i % 5], lw: 3.6 }); eyesOn(p, 0, -7, 6.5, 4.4); p.blob(0, 6, 4, 5, { f: '#a8405a', lw: 2.4 }); }); c.restore(); } c.globalAlpha = 1;
  }
  return true;
}
/** Three ways down. Two of them are for the public. */
function gates(c: C2, v: View, race: Race, o: Pool) {
  const f = o.fork, [h1, h2] = o.walls, L = race.level, y = f + 330, q = y - f, cx = o.chair.x, t = race.t, since = o.open ? t - o.staff : -1, sx = [(at(L.lo, y) + at(h1.lo, q)) / 2, (at(h1.hi, q) + at(h2.lo, q)) / 2, (at(h2.hi, q) + at(L.hi, y)) / 2];
  const V = race.me.x < cx ? -1 : 1, near = (i: number) => (i === 1 ? 1 : race.me.y > f - 900 && (i - 1) === V ? 1.08 : 1);
  c.globalAlpha = clamp((f + 260 - race.me.y) / 220); if (c.globalAlpha > 0.02) for (const [i, big, small, col] of [[0, tr('VIRAGES', 'BENDS'), tr('et cerceaux', 'and hoops'), PINK], [2, tr('BOSSES', 'BUMPS'), tr('et hop, et hop', 'up, down, up'), ORANGE]] as const) put(c, v, v.camX + clamp(sx[i] + (i - 1) * 30 - v.camX, 160 - v.W / v.S / 2, v.W / v.S / 2 - 160), f + 150, 1.12 * near(i), (i - 1) * 0.04, () => board(c, 'gate', big, small, col, v.boil)); c.globalAlpha = 1;
  if (since < 0) { // striped boards, a high chair, and somebody in charge
    put(c, v, cx, f - WEDGE / 2, 1, 0, () => sprite(c, 'l01boards', 2 * BOARD + 40, WEDGE + 40, v.boil, (p) => { const w = BOARD, h = WEDGE / 2, b = p.poly([[0, h], [w, -h], [-w, -h]], { f: GOLD, lw: 8 }); p.clip(b, () => { for (let i = -5; i < 9; i++) p.line([[-w, -h + i * 56], [w, -h + i * 56 + 110]], 17, INK); }); p.poly([[0, h], [w, -h], [-w, -h]], { lw: 8 }); }));
    const j = t - chairT < 0.6 ? sin((t - chairT) * 45) * 0.1 : 0; put(c, v, cx, f + 26, 1.3, j, () => { sprite(c, 'l01chair', 150, 130, v.boil, (p) => { p.limb([[-46, 52], [-30, 0], [-28, -44]], 9, '#fff', 3.6); p.limb([[46, 52], [30, 0], [28, -44]], 9, '#fff', 3.6); p.line([[-38, 26], [0, 28], [38, 26]], 8); p.poly([[-40, -6], [40, -6], [44, 12], [-44, 12]], { f: '#fff', lw: 5 }); }); c.translate(0, -40); guard(c, t - chairT < 0.7 ? 1 : 0, v.boil); });
    put(c, v, cx, f - 40, 0.62, 0, () => board(c, 'staff', tr('PERSONNEL', 'STAFF ONLY'), tr('Ne pas pousser !', 'Do not push!'), '#fff', v.boil));
    if (t - chairT < 1.3) bubble(c, v, cx, f + 200, tr('On ne pousse pas !', 'No pushing!'), 1.4);
  } else if (since < 0.9) for (const s of [-1, 1]) put(c, v, cx + s * (60 + since * 700), f - 90 + since * 300, 1, s * since * 9, () => sprite(c, 'l01plank', 60, 260, v.boil, (p) => { p.poly([[-16, -110], [16, -110], [16, 110], [-16, 110]], { f: GOLD, lw: 6 }); for (const y2 of [-70, -10, 50]) p.line([[-14, y2 + 14], [14, y2 - 14]], 11); }));

}
const falls = (o: Pool, race: Race) => { const t = race.t - o.staff; if (!o.open || t > 9 || race.me.y > o.join + 2600) return null; const me = race.me, y = max(o.fork + 40 + t * 420, me.y + 330 + 40 * sin(t * 5)), away = max(0, me.y - o.join) / 900; return [o.chair.x + (race.level.cx(y) - o.chair.x) * (y > o.lip ? 1 : 0) + sin(t * 9) * 22 + away * 620, y + away * 300, t] as const; };
/** Hoops of light. The front half goes over the racers. */
function neon(c: C2, v: View, race: Race, a: number, b: number, front: boolean) {
  const L = race.level, y0 = max(a, lowest(v) - 40), y1 = min(b, highest(v) + 40), S = v.S, g = 330; if (y1 <= y0) return; c.save(); c.lineCap = 'round';
  for (let i = Math.ceil(y0 / g); i * g < y1; i++) { const y = i * g, x = X(v, L.cx(y)), q = Y(v, y), rx = (L.hw(y) + 46) * S, ry = 58 * S; c.strokeStyle = NEON[mod(i, 4)]; for (const [w, al] of front ? [[34, 0.25], [12, 1]] : [[26, 0.22], [9, 0.75]]) { c.globalAlpha = al; c.lineWidth = w * S; c.beginPath(); c.ellipse(x, q, rx, ry, 0, front ? 0 : PI, front ? PI : 2 * PI); c.stroke(); } if (front) { c.globalAlpha = 1; c.strokeStyle = '#fff'; c.lineWidth = 4 * S; c.beginPath(); c.ellipse(x, q, rx, ry, 0, 0.1, PI - 0.1); c.stroke(); } }
  c.restore();
}

// ------------------------------------------------------------------ the trainee
/** Bathing cap, flower, armbands: the uniform. `f`: 0 on its head, more once it has flown away. */
function uniform(c: C2, v: View, race: Race) {
  const L = race.level, cy = L.len + EGG_OUT, x = L.cx(L.len), top = Y(v, L.len); if (top < -60 || top > v.H + 1400 * v.S) return; const d = race.duel, me = race.me, heat = d.on ? d.heat : 0, puff = d.on && d.move === 'pop' ? 0.035 : 0, beat = 1 + sin(v.t * (2.2 + heat * 2.4)) * 0.01 + puff, age = me.fin !== null ? race.t - me.fin : -1, fly = clamp((age - 0.55) / 0.9);
  const giggle = d.on && d.beat?.m === 'mash' && d.asks ? sin(v.t * 38) * 5 : 0; for (const s of [-1, 1]) put(c, v, x + s * 372 + giggle, cy - 30, beat, s * (0.12 + 0.05 * sin(v.t * 5)), () => sprite(c, 'l01arm', 170, 220, 0, (p) => { p.blob(0, 0, 66, 92, { f: '#ff9a3c', lw: 9, w: 0.015, n: 16 }); for (const y of [-38, 0, 38]) p.line([[-58, y], [0, y + 12], [58, y]], 6, '#ffd0a0'); p.blob(-24, -44, 10, 20, { f: '#fff', s: false, rot: 0.4 }); }, 0.8));
  if (age > 0.4) { // who was under there all along
    const up = ease((age - 0.6) / 0.35), wake = age > 1.7, hop = wake ? abs(sin(v.t * 9)) * 18 : 0; put(c, v, x, cy + 112 + hop, 1.9 * up, 0, () => sprite(c, 'l01pet' + (wake ? 1 : 0), 130, 130, v.boil, (p) => { p.blob(0, 14, 40, 29, { f: '#ffd23e', lw: 4.4, n: 14, w: 0.02 }); p.blob(0, -14, 24, 23, { f: '#ffd23e', lw: 4.4, w: 0.02 }); p.shape([[-12, -6], [0, -11], [12, -6], [8, 4], [0, 7], [-8, 4]], { f: '#ff9a3c', lw: 3.4 }); if (wake) eyesOn(p, 0, -19, 10, 5.4); else for (const s of [-1, 1]) p.line([[s * 10 - 6, -19], [s * 10, -15], [s * 10 + 6, -19]], 3.4); }, 1.6));
    if (wake && age < 3.4) bubble(c, v, x + 175, cy + 150, tr('Coin ?', 'Quack?'), 1.8); if (wake) for (let i = 0; i < 5; i++) { const q = (v.t * 0.6 + i / 5) % 1; put(c, v, x + (i - 2) * 95 + sin(q * 7 + i) * 24, cy + 200 + q * 260, 1.5 - q * 0.5, sin(q * 6) * 0.3, () => { c.globalAlpha = 1 - q; sprite(c, 'l01love', 60, 60, 0, (p) => heartShape(p, 20, '#ff9ac4', 3.6)); }); } c.globalAlpha = 1;
  }
  if (fly < 1) put(c, v, x + fly * 330 + giggle, cy + 60 + fly * 640, beat * (1 - 0.35 * fly), fly * 3.2, () => sprite(c, 'l01cap', 820, 470, 0, (p) => {
    const pts: P[] = []; for (let i = 0; i <= 14; i++) { const a = PI + (i / 14) * PI; pts.push([cos(a) * 362, 60 + sin(a) * 300]); } pts.push([300, 92], [150, 62], [0, 52], [-150, 62], [-300, 92]); const b = p.shape(pts, { f: '#3fcfd6', lw: 11 }); p.clip(b, () => { for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) p.blob(-340 + i * 85 + (r % 2) * 42, -190 + r * 74, 17, 17, { f: '#fff', s: false }); p.line([[-345, 70], [-150, 36], [0, 26], [150, 36], [345, 70]], 16, '#2aa5b4'); });
    for (let i = 0; i < 6; i++) { const a = i * 1.047; p.blob(205 + cos(a) * 46, -110 + sin(a) * 46, 33, 33, { f: PINK, lw: 7 }); } p.blob(205, -110, 27, 27, { f: '#ffce3a', lw: 6 });
  }, 0.75));
  // Two feathers do the tickling.
  if (d.on && d.beat?.m === 'mash' && d.move === 'mash') { const go = d.asks ? 1 : 0.35; for (const s of [-1, 1]) put(c, v, x + s * (235 + 26 * go * sin(v.t * 30 + s)), cy - 170 + 30 * go * cos(v.t * 26), 1.5, s * (-0.7 + 0.3 * go * sin(v.t * 28)), () => sprite(c, 'l01feather', 90, 190, 0, (p) => { p.shape([[0, 78], [-24, 30], [-26, -30], [0, -82], [26, -30], [24, 30]], { f: s > 0 ? '#8ee06a' : '#c9a4ff', lw: 5.4 }); p.line([[0, 88], [2, 10], [0, -66]], 4.4); for (const y of [-20, 10, 40]) { p.line([[0, y], [-17, y - 14]], 3); p.line([[0, y], [17, y - 14]], 3); } })); }
}
/** A foam noodle sweeps half of the pool. It would not hurt a fly; it is the thought that counts. */
function noodle(c: C2, v: View, race: Race): boolean {
  const d = race.duel, live = d.move === 'goL' || d.move === 'goR', back = !live && (d.was === 'goL' || d.was === 'goR') && d.since < 0.3; if (!live && !back) return true; const s = (live ? d.move : d.was) === 'goL' ? 1 : -1, L = race.level, cx = L.cx(L.len), S = v.S, warn = live && d.phase === 'warn', f = back ? 1 - d.since / 0.3 : warn ? 0 : 1 - clamp((d.len - d.t) / 0.15);
  if (live) { const x0 = X(v, cx - s * 26), x1 = s > 0 ? v.W + 20 : -20, y0 = Y(v, L.len + 40); c.save(); c.globalAlpha = (0.2 + 0.12 * sin(v.t * 24)) * (warn ? 0.7 : 1); c.fillStyle = '#ff4f6d'; c.fillRect(min(x0, x1), y0, abs(x1 - x0), v.H - y0); c.globalAlpha = 0.6; c.strokeStyle = '#ff4f6d'; c.lineWidth = 8 * S; c.setLineDash([26 * S, 20 * S]); c.lineDashOffset = v.t * 90 * S; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0, v.H); c.stroke(); c.restore(); }
  // Held at the shoulder, it leans back, wobbles, then flops down over its half.
  const up = live ? ease(d.t / 0.25 + (warn ? 0 : 1)) : 1, a = -0.25 + 0.14 * sin(v.t * 18) + 2.3 * f, n = 9, l: P[] = [], x0 = cx + s * 250, y0 = L.len + 90 + 40 * f; for (let i = 0; i <= n; i++) { const q = i / n, b = a + 0.5 * q * (1 - 2 * f) + 0.16 * q * sin(v.t * 16 - q * 4), r = 430 * q * up; l.push([X(v, x0 - s * r * sin(b) * (0.62 - 0.35 * f)), Y(v, y0 + r * cos(b))]); }
  c.save(); c.lineCap = c.lineJoin = 'round'; for (const [w, col] of [[78, INK], [62, '#8ee06a'], [16, '#c9f5a8']] as const) { c.strokeStyle = col; c.lineWidth = w * S; c.beginPath(); l.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); c.stroke(); } c.restore(); return true;
}
/** Soap bubbles to burst, big ones, one after the other. */
function soap(b: Board, d: Duel) {
  if (!d.asks || !d.spots.length) return; const { c, k, t } = b, left = max(0, d.len - d.t), hurry = 1 - left / d.len;
  d.spots.forEach((s, i) => { if (s.hit) return; const age = d.t - i * 0.07; if (age < 0) return; const z = k * min(1, age * 7) * (1.12 + 0.14 * hurry + sin(t * 6 + i) * 0.05); c.save(); c.translate(s.u * b.W, s.v * b.H + sin(t * 3 + i * 2) * 6 * k); c.save(); c.scale(z, z * (1 + 0.04 * sin(t * 9 + i))); sprite(c, 'l01soap', 130, 130, b.boil + i, (p) => { p.blob(0, 0, 54, 54, { f: 'rgba(200,240,255,.82)', lw: 5, w: 0.012, n: 16 }); c.lineCap = 'round'; p.line([[-38, 14], [-26, 34], [-6, 42]], 6, '#ff9ac4'); p.line([[38, -14], [30, -30], [12, -40]], 6, '#8ee06a'); p.blob(-19, -22, 10, 15, { f: '#fff', s: false, rot: 0.7 }); p.dot(-8, 4, 3.6); p.dot(12, 4, 3.6); p.line([[-4, 14], [2, 18], [8, 14]], 3.4); }); c.restore();
    c.lineCap = 'round'; for (const [w, col] of [[11, INK], [6, hurry > 0.6 ? '#ff9a3c' : GOLD]] as const) { c.strokeStyle = col; c.lineWidth = w * k; c.beginPath(); c.arc(0, 0, 70 * k, -PI / 2, -PI / 2 + PI * 2 * (1 - hurry)); c.stroke(); } c.restore(); });
}
function move(b: Board, race: Race, d: Duel): boolean {
  if (!d.on || !last) return false; const [px, py] = project(last, ...(standing(race.level, { ...race.me, dig: 0.001, slip: 0 }).slice(0, 2) as P)); if (d.asks && d.beat?.m === 'mash') meter(b, d.count / d.beat.n, px, py, tr('Guili-guili !', 'Coochie-coo!'), '#ff9ac4'); else dial(b, race, px, py); soap(b, d); shout(b, d, race.me); strip(b, d); streak(b, d); return true;
}

// ------------------------------------------------------------------ the jury, and a few sounds
const NOTE = [60, 62, 64, 67, 69], hz = (n: number, s: NonNullable<ReturnType<typeof audio.studio>>) => s.hz(NOTE[mod(n, 5)] + 12 * min(2, floor(n / 5)) + 5);
/** Pouic. Higher and higher. */
function squeak(n: number, big = false) { const s = audio.studio(); if (!s) return; const f = hz(n, s) * (big ? 0.5 : 1.5), a = s.ac.currentTime; s.tone(f, 0.09, { type: 'square', to: f * 1.7, g: 0.09 }); s.tone(f * 1.7, 0.12, { type: 'square', to: f * 0.9, g: 0.08, at: a + 0.085 }); }
/** One hoop after the other, a tune that climbs. */
function chime(n: number) { const s = audio.studio(); if (!s) return; const f = hz(n - 1, s) * 2; s.tone(f, 0.28, { type: 'triangle', g: 0.2 }); s.tone(f * 1.5, 0.2, { type: 'sine', g: 0.09, at: s.ac.currentTime + 0.05 }); s.noise(0.1, 3200, { to: 1200, g: 0.08 }); }
function whistle(from: number, to: number, len: number, g = 0.13) { const s = audio.studio(); if (!s) return; s.tone(from, len, { type: 'triangle', to, g }); s.tone(from * 2, len, { type: 'sine', to: to * 2, g: g * 0.35 }); }
function jury(b: Board, race: Race) {
  const o = pool(race), t = race.t - o.plouf - 0.25; if (o.plouf < 0 || t < 0 || t > 1.9 || race.me.mega > 0 || race.me.dig > 0) return; const { c, W, k } = b, out = clamp((t - 1.6) / 0.3); for (let i = 0; i < 3; i++) {
    const q = clamp((t - i * 0.14) * 5), n = o.marks[i], x = W / 2 + (i - 1) * 112 * k, y = b.top + 165 * k - (1 - ease(q)) * 60 * k - out * 40 * k; if (q <= 0) continue; c.save(); c.globalAlpha = q * (1 - out); c.translate(x, y); c.scale(k * (0.6 + 0.4 * q), k * (0.6 + 0.4 * q)); c.rotate((i - 1) * 0.05 + sin(t * 9 + i) * 0.03);
    c.save(); c.translate(0, 40); sprite(c, 'l01judge' + i, 100, 80, b.boil, (p) => { p.blob(0, 0, 30, 27, { f: ['#fff3d6', '#ffe0ea', '#eee4ff'][i], lw: 4 }); eyesOn(p, 0, -4, 10, 6); if (i === 0) p.shape([[-30, -8], [-24, -28], [0, -34], [24, -28], [30, -8], [0, -16]], { f: '#ff9a3c', lw: 3.6 }); if (i === 2) { for (const s of [-1, 1]) p.blob(s * 11, -4, 11, 11, { lw: 3.4 }); p.blob(0, -33, 13, 10, { f: '#c9cfe0', lw: 3.4 }); } if (i === 1) p.poly([[-14, 20], [0, 26], [14, 20], [14, 32], [0, 26], [-14, 32]], { f: '#4aa8ff', lw: 3 }); p.line([[-7, 11], [0, 15], [7, 11]], 3.2); }); c.restore();
    sprite(c, 'l01card', 90, 80, b.boil, (p) => p.poly([[-36, -32], [36, -32], [36, 24], [-36, 24]], { f: '#fff', lw: 4.6 })); b.text(String(n), 0, -4, 42, { f: n > 9 ? '#ffc93c' : n ? '#8ee06a' : '#c9cfe0', lw: 5 }); c.restore();
  }
}

export const art: Art = {
  floor: floorOf, thing: thing as Art['thing'], scene: slide, move, glove: noodle,
  hides: (r, race) => { const o = pool(race); if (r === race.me || !o.aloft(race.me.y)) return false; return r.y > o.lip + 60 && (dropT < 0 || race.t - dropT < 0.8); }, // swallowed by the void
  under(c, v, race) {
    const o = pool(race), S = v.S; if (!o.aloft(race.me.y)) { race.level.near(lowest(v) - 100, highest(v) + 100, (e) => { if (e.k !== 'own' || e.a !== RULE) return; const [big, small] = RULES()[e.b]; put(c, v, e.x, e.y, 1.05, sin(v.t * 2) * 0.03, () => { const p = new Pen(c, 5, v.boil); p.limb([[0, 40], [0, 100]], 9, '#fff', 3.6); board(c, 'rule' + e.b, big, small, '#fff', v.boil); }); }); uniform(c, v, race); }
    const q = falls(o, race); if (q) { put(c, v, q[0], q[1], 1.35, q[2] * 6, () => guard(c, 1, v.boil)); if (q[2] < 2.4) bubble(c, v, q[0], q[1] + 130, tr('PAS POUSSEEEER !', 'NO PUSHIIIING!'), 1.6, GOLD); }
    // Rings of water where everybody fell in.
    const w = race.t - o.plouf; if (o.plouf > 0 && w < 1.6) { const [x, y] = [X(v, race.level.cx(o.land)), Y(v, o.land)]; c.save(); c.strokeStyle = '#fff'; for (let i = 0; i < 4; i++) { const f = clamp(w * 1.1 - i * 0.13); if (f <= 0 || f >= 1) continue; c.globalAlpha = 0.9 * (1 - f); c.lineWidth = (60 - 40 * f) * S; c.beginPath(); c.ellipse(x, y, 1500 * f * S, 1150 * f * S, 0, 0, 7); c.stroke(); } c.restore(); }
  },
  over(c, v, race) {
    const o = pool(race), S = v.S, me = race.me, aloft = o.aloft(me.y), deck = o.zoneOf(DECK).y0; if (me.dig <= 0 && (aloft ? me.y < o.lip : me.y > deck - 2200 && me.y < deck)) shower(c, v, race, deck, aloft); if (aloft && me.y < o.jump + 300) { const z = o.zoneOf(TUNNEL); neon(c, v, race, z.y0, z.y1, true); }
    for (const q of o.toys) { const y = q.y + q.z * 0.62, s = (q.r / 42) * 1.08 * (1 + q.z / 420); c.globalAlpha = min(1, (q.leak ? 2.6 : 1.5) - q.t); put(c, v, q.x, y, s, q.rot, () => { if (q.leak) bigDuck(c, v.boil); else inflatable(c, q.k, v.boil); }); } c.globalAlpha = 1;
    // Drops on the lens, for a second.
    const w = race.t - o.plouf; if (o.plouf > 0 && w < 0.9) { c.save(); for (let i = 0; i < 16; i++) { const a = i * 2.4, f = ease(w * 1.6), x = v.W / 2 + cos(a) * v.W * (0.15 + 0.62 * f), y = v.H * 0.55 + sin(a) * v.H * (0.12 + 0.6 * f), r = (26 + (i % 4) * 13) * S * (1 + f); c.globalAlpha = 0.85 * (1 - w / 0.9); c.fillStyle = i % 3 ? '#fff' : WATER; c.beginPath(); c.ellipse(x, y, r, r * 1.5, a + 1.57, 0, 7); c.fill(); } c.restore(); }
  },
  quiet: (race) => race.me.fin !== null && race.t - race.me.fin > 1.25,
  hud: jury, face: (f) => (f === 'cross' || f === 'furious' ? 'panic' : f), // never angry: overwhelmed
  camera(race: Race, q: Cam, dt: number) {
    fresh(race); const o = pool(race), me = race.me, L = race.level, k = (s: number) => 1 - exp(-s * dt); if (me.dig > 0) return false;
    if (race.t < 1.5) { const wide = race.t < 0.15; q.z += ((wide ? 0.44 : 0.56) - q.z) * k(wide ? 9 : 1.6); q.low += ((wide ? 0.53 : 0.64) - q.low) * k(5); q.y += (me.y + 30 - q.y) * k(12); q.x += (L.cx(me.y) + me.x * 0.3 - q.x) * k(5); return true; }
    if (!o.aloft(me.y)) return false; const mid = L.span(me.x, me.y), free = (mid[0] + mid[1]) / 2, ride = o.riders.get(me);
    if (me.y < o.lip + 40 && !(ride && !ride.hold)) { const f = clamp((me.y - o.lip + 700) / 700); q.z += (0.56 - 0.06 * f - q.z) * k(3); q.low += (0.62 + 0.2 * f - q.low) * k(4); q.y += (me.y + 20 - q.y) * k(12); q.x += (L.cx(me.y) * 0.7 + me.x * 0.3 - q.x) * k(5); return true; }
    if (me.y < o.jump) { const fast = clamp((me.v - 500) / 1100); q.z += (0.6 - 0.12 * fast - q.z) * k(2); q.low += (0.76 - q.low) * k(2.4); q.y += (me.y + 20 - q.y) * k(16); q.x += (free * 0.65 + me.x * 0.35 - q.x) * k(8); return true; }
    const f = clamp((me.y - o.jump) / (o.land - o.jump)); q.z += (0.42 + 0.3 * f * f - q.z) * k(3); q.low += (0.6 - q.low) * k(3); q.y += (me.y + 20 - q.y) * k(16); q.x += (me.x - q.x) * k(6); return true;
  },
  event(e, stage: Stage) {
    const f = audio.fx, race = stage.race!, o = pool(race), me = e.r === race.me, n = e.a ?? 0; fresh(race);
    switch (e.k) {
      case 'mine:go': f.splash(); f.whoosh(); stage.shake = 12; stage.burst(race.level.cx(330), 330, 26, [ORANGE, '#fff', WATER], 620, 9, 1); return true;
      case 'mine:shower': showerT = race.t; f.splash(); stage.flashIt('#ffffff', 0.9); stage.shake = 6; return true;
      case 'mine:chair': chairT = race.t; f.bump(); return true;
      case 'mine:staff': whistle(1500, 2100, 0.3); f.crash(); stage.shake = 16; stage.flashIt('#fff', 0.4); stage.burst(e.x, e.y, 30, [GOLD, INK, '#fff'], 560, 9, 1); stage.pop(tr('OUPS !', 'OOPS!'), GOLD, true); return true;
      case 'mine:edge': if (me) { audio.hush(true); stage.pop(tr('Euh…', 'Erm…'), '#fff'); f.gust(1); } return true;
      case 'mine:drop': if (me) { dropT = race.t; audio.hush(false); f.leap(); whistle(1500, 260, 1.5); stage.shake = 14; stage.pop(tr('AAAAAAH !', 'AAAAAAH!'), GOLD, true); } return true;
      case 'mine:hump': if (me) { f.boing(1 + (n % 4)); stage.burst(e.x, e.y, 6, ['#fff', WATER], 260, 6); } return true;
      case 'mine:side': if (me) { f.splash(); stage.shake = max(stage.shake, 5); stage.burst(e.x + n * 40, e.y, 9, ['#fff', WATER], 340, 7); } return true;
      case 'mine:hoop': chime(n); stage.burst(e.x, e.y, 6 + min(8, n), [GOLD, '#fff'], 300 + n * 12, 6, 1); if (n > 4 && n % 5 === 0) { f.perfect(); stage.shake = max(stage.shake, 7); stage.pop(`×${n} !`, n > 14 ? '#ff9ac4' : GOLD, n > 9); } return true;
      case 'mine:slip': f.touch(); return true;
      case 'mine:jump': if (me) { f.leap(); stage.shake = 12; stage.flashIt('#fff', 0.55); whistle(400, 1700, 0.8); } return true;
      case 'mine:spin': f.spin(); return true;
      case 'mine:plop': if (abs(e.y - race.me.y) < 1200) f.splash(); stage.burst(e.x, e.y, 10, ['#fff', WATER], 380, 8); return true;
      case 'mine:plouf': f.thud(); f.splash(); f.burst(); { const s = audio.studio(); if (s) { s.tone(120, 0.7, { to: 36, g: 0.6 }); s.noise(1.5, 2400, { to: 240, g: 0.5, q: 0.6, at: s.ac.currentTime + 0.04 }); } } stage.shake = 30; stage.flashIt('#ffffff', 1); stage.burst(e.x, e.y, 60, ['#fff', WATER, '#c9f5ff'], 900, 13, 0); stage.pop('PLOUF !!!', '#fff', true); setTimeout(() => { if (stage.race === race) (o.marks[0] > 9 ? f.sequence : f.perfect)(); }, 700); return true;
      case 'land': return me;
      case 'mine:squeak': squeak(n); stage.shake = max(stage.shake, 2 + min(7, n * 0.4)); stage.burst(e.x, e.y, 5, ['#fff', PINK, GOLD], 280, 5, 1); if (n === 8 || n === 16 || n === 24) stage.pop(tr(`POUIC ×${n} !`, `SQUEAK ×${n}!`), GOLD, true); return true;
      case 'mine:duck': { squeak(0, true); whistle(300, 1900, 2.4, 0.1); f.burst(); stage.shake = 18; stage.burst(e.x, e.y, 30, [GOLD, '#fff'], 620, 9, 1); stage.pop(tr('PFFFFFFUIT !', 'PFFFFFFTT!'), GOLD, true); return true; }
    }
    return e.k.startsWith('mine:');
  },
};

