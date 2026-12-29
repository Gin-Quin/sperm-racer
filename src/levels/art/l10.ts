// What level 10 draws, plays and says by itself (see `Art` in draw/acts.ts): the fair, its mirrors, the reflection that walks out of one of them, and an Egg with two heads.
import * as audio from '../../audio';
import type { Duel } from '../../boss';
import { stunt } from '../../draw/circuit';
import type { Art } from '../../draw/acts';
import { BODY, INK, Pen, sprite, type C2, type P } from '../../draw/ink';
import { dial, lid, meter, pimples, shout, sign, streak, stripY, type Board } from '../../draw/siege';
import { eyesOn } from '../../draw/themes';
import { highest, lowest, project, put, X, Y, type View } from '../../draw/things';
import { bi, tr, type Bi } from '../../i18n';
import { at, type Ent, type Level, type Zone } from '../../level';
import { standing, type Race } from '../../race';
import { BIG, GLASS, HILLS, MAZE, REAL, slope, SLIDE, SLY, SMALL, special, type Fair } from '../l10';

const MINT = '#7dffe0', PINK = '#ff5fae', GOLD = '#ffd45c', RED = '#e0305a';
const SAYS: Bi[] = [['Le vrai, c’est moi !', 'I am the real one!'], ['Copieur !', 'Copycat!'], ['Après moi !', 'After me!'], ['T’es qui, toi ?', 'Who are you?'], ['J’ai le ticket !', 'I have the ticket!']];
const fair = (race: Race) => race.act as Fair;
/** The last picture: where things are on the screen, for whoever only gets a board. */
let last: View | null = null;
/** Skittles in the air, pieces of the glass wall. */
interface Bit { x: number; y: number; vx: number; vy: number; t: number; k: number }
let bits: Bit[] = [], clock = 0, owner: Race | null = null;
/** The two heads: when they came out, which one holds the ticket (-1: the left one), and since when. */
let heads = { t: -9, side: -1, was: -1, moved: -9, key: '' };
const fresh = (race: Race) => { if (owner === race) return; owner = race; bits = []; heads = { t: -9, side: -1, was: -1, moved: -9, key: '' }; };

// ------------------------------------------------------------------ on the floor
/** A shape painted across the whole track between two heights. */
function band(c: C2, v: View, L: Level, y0: number, y1: number, a0 = 0, a1 = 1) {
  const x = (y: number, u: number) => X(v, at(L.lo, y) + (at(L.hi, y) - at(L.lo, y)) * u), n = Math.max(1, Math.ceil((y1 - y0) / 60)); c.beginPath();
  for (let i = 0; i <= n; i++) { const y = y0 + ((y1 - y0) * i) / n; if (i) c.lineTo(x(y, a0), Y(v, y)); else c.moveTo(x(y, a0), Y(v, y)); } for (let i = n; i >= 0; i--) { const y = y0 + ((y1 - y0) * i) / n; c.lineTo(x(y, a1), Y(v, y)); } c.closePath(); c.fill();
}
function floor(c: C2, v: View, race: Race) {
  const L = race.level, a = lowest(v) - 60, b = highest(v) + 60, k = L.world.look, S = v.S; c.save();
  for (const z of fair(race).own) {
    const y0 = Math.max(a, z.y0), y1 = Math.min(b, z.y1); if (y0 >= y1) continue;
    if (z.n === HILLS) { // sleepers, two rails, and the light on the slopes
      for (let y = Math.floor(y0 / 90) * 90; y < y1; y += 90) { const s = slope(z, y + 45); if (Math.abs(s) > 0.06) { c.globalAlpha = Math.abs(s) * 0.3; c.fillStyle = s > 0 ? '#fff' : INK; band(c, v, L, Math.max(y, y0), Math.min(y + 91, y1)); } }
      c.globalAlpha = 0.85; c.lineCap = 'butt'; for (let y = Math.ceil(y0 / 74) * 74; y < y1; y += 74) { const l = at(L.lo, y), h = at(L.hi, y); for (const [w, col] of [[17, INK], [10, '#c98a4a']] as const) { c.strokeStyle = col; c.lineWidth = w * S; c.beginPath(); c.moveTo(X(v, l + 8), Y(v, y)); c.lineTo(X(v, h - 8), Y(v, y)); c.stroke(); } }
      c.globalAlpha = 1; for (const u of [0.13, 0.87]) for (const [w, col] of [[15, INK], [8, GOLD]] as const) { c.strokeStyle = col; c.lineWidth = w * S; c.beginPath(); for (let y = y0; y <= y1; y += 50) { const x = X(v, at(L.lo, y) + (at(L.hi, y) - at(L.lo, y)) * u); if (y === y0) c.moveTo(x, Y(v, y)); else c.lineTo(x, Y(v, y)); } c.stroke(); }
    } else if (z.n === SLIDE) { c.fillStyle = k.accent; c.globalAlpha = 0.34; for (let y = Math.floor(y0 / 260) * 260; y < y1; y += 260) if (y > z.y0) band(c, v, L, y, Math.min(z.y1, y + 130)); }
    else if (z.n === MAZE) { c.fillStyle = k.dark ? '#fff' : INK; c.globalAlpha = 0.1; const n = 10; for (let y = Math.floor(y0 / 86) * 86, i = Math.floor(y0 / 86); y < y1; y += 86, i++) for (let j = i & 1; j < n; j += 2) band(c, v, L, y, y + 86, j / n, (j + 1) / n); }
    else if (z.n === BIG) { c.fillStyle = '#d9914f'; c.globalAlpha = 0.5; band(c, v, L, y0, y1); c.fillStyle = INK; c.globalAlpha = 0.22; for (let i = 1; i < 10; i++) band(c, v, L, y0, y1, i / 10 - 0.0025, i / 10 + 0.0025); }
    else if (z.n === SMALL) { c.fillStyle = MINT; c.globalAlpha = 0.18; band(c, v, L, y0, y1); }
  }
  c.restore();
}

// ------------------------------------------------------------------ things
function thing(c: C2, v: View, b: Parameters<NonNullable<Art['thing']>>[2], race: Race, e: Ent, t: number) {
  if (e.a === GLASS) { stunt(c, v, b, race, { ...e, k: 'pane', a: 0 }, t); if (e.tt && t - e.tt < 0.6) { const q = (t - e.tt) / 0.6; c.save(); c.strokeStyle = MINT; c.globalAlpha = 1 - q; c.lineWidth = 6 * v.S; c.beginPath(); c.ellipse(X(v, e.x), Y(v, e.y + 26), (20 + 90 * q) * v.S, (12 + 40 * q) * v.S, 0, 0, 7); c.stroke(); c.restore(); } return; }
  const w = e.tt ? t - e.tt : 9, a = w < 1.6 ? Math.sin(w * 13) * 0.7 * (1 - w / 1.6) : 0; put(c, v, e.x, e.y, 1, a, () => skittle(c, e.id, !e.ph));
}
const skittle = (c: C2, i: number, first: boolean) => sprite(c, first ? 'l10pin1' : 'l10pin', 54, 84, i, (p) => { p.shape([[0, -36], [11, -28], [8, -10], [18, 12], [14, 32], [0, 36], [-14, 32], [-18, 12], [-8, -10], [-11, -28]], { f: '#fff', lw: 3.6 }); p.line([[-9, -12], [0, -9], [9, -12]], 5, first ? '#ffb000' : '#ff4f6d'); p.line([[-10, -4], [0, -1], [10, -4]], 4, first ? '#ffb000' : '#ff4f6d'); eyesOn(p, 0, -23, 5, 3); p.blob(0, 14, 4, 5, { f: INK, lw: 1 }); });

/** A frame across the track: what the mirror behind it does to you. */
function arch(c: C2, v: View, L: Level, y: number, k: number) {
  if (y < lowest(v) - 90 || y > highest(v) + 90) return; const a = X(v, at(L.lo, y)), b = X(v, at(L.hi, y)), yy = Y(v, y), S = v.S; c.save(); c.lineCap = 'round';
  for (let i = 0; i < 3; i++) { c.globalAlpha = 0.9 - i * 0.2; c.strokeStyle = i % 2 ? '#fff' : k === BIG ? GOLD : MINT; c.lineWidth = (16 - i * 4) * S; c.beginPath(); for (let j = 0; j <= 16; j++) { const q = j / 16, x = a + (b - a) * q, o = (Math.sin(q * Math.PI) * (k === BIG ? 46 : -46) + Math.sin(j * 1.2 + v.t * 7 + i * 2) * 6 - i * 15) * S; if (j) c.lineTo(x, yy - o); else c.moveTo(x, yy - o); } c.stroke(); } c.restore();
  put(c, v, L.cx(y), y + (k === BIG ? 46 : -30), 1.35 + Math.sin(v.t * 7) * 0.08, 0, () => sprite(c, 'l10arch' + k, 150, 110, v.boil, (p) => {
    p.blob(0, 0, 64, 44, { f: k === BIG ? GOLD : MINT, lw: 5 }); const one = (x: number, r: number) => { p.line([[x, r * 0.6], [x + r * 0.5, r * 1.3], [x - r * 0.3, r * 1.9]], Math.max(3, r * 0.3)); p.blob(x, 0, r, r * 1.1, { f: '#fff', lw: 3.4 }); eyesOn(p, x, -r * 0.1, r * 0.42, r * 0.34); };
    if (k === BIG) { one(-38, 8); one(22, 23); } else { one(-26, 23); one(36, 8); } p.poly([[k === BIG ? -20 : 4, -6], [k === BIG ? -8 : 16, 0], [k === BIG ? -20 : 4, 6]], { f: INK, lw: 2 });
  }));
}
/** The pane of glass between you and your double, and what three knocks do to it. */
function wall(c: C2, v: View, race: Race) {
  const f = fair(race), z = f.wall; if (!z) return; const end = f.twin ? f.from[1] - 330 : z.y1 - 10, L = race.level, S = v.S, y0 = Math.max(lowest(v) - 40, z.y0 + 90), y1 = Math.min(highest(v) + 40, end); if (y0 >= y1) return;
  const line = (w: number, col: string) => { c.strokeStyle = col; c.lineWidth = w * S; c.beginPath(); for (let y = y0; ; y += 40) { const q = Math.min(y, y1), x = X(v, L.cx(q)); if (y === y0) c.moveTo(x, Y(v, q)); else c.lineTo(x, Y(v, q)); if (q >= y1) break; } c.stroke(); };
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round'; line(56, INK); line(46, GOLD); line(30, '#d9f6ff'); c.setLineDash([60 * S, 90 * S]); c.lineDashOffset = Y(v, 0) % (150 * S); line(9, '#fff'); c.setLineDash([]);
  if (f.crack > 0 && !f.twin) { // cracks run up the glass, just ahead of whoever is knocking
    const m = race.me; for (let i = 0; i < f.knocks; i++) put(c, v, L.cx(m.y + 60 - i * 60), m.y + 60 - i * 60, 1.1 + 0.25 * f.knocks, i * 1.3, () => sprite(c, 'l10crack', 130, 130, 0, (p) => { for (let q = 0; q < 8; q++) { const a = q * 0.785 + 0.2, r = 34 + (q % 3) * 14; p.line([[0, 0], [Math.cos(a) * r * 0.5 + 5, Math.sin(a) * r * 0.5], [Math.cos(a + 0.2) * r, Math.sin(a + 0.2) * r]], 4); } p.blob(0, 0, 9, 9, { f: '#fff', lw: 3 }); }));
  } c.restore();
}

// ------------------------------------------------------------------ the two heads of the Egg
const HX = 128, HY = 330;
function twins(c: C2, v: View, race: Race) {
  const d = race.duel; if (race.me.fin !== null || !race.duel.on || d.heat !== 2 || heads.t < 0) return; const L = race.level, age = v.t - heads.t, up = Math.min(1, age / 0.45), cx = L.cx(L.len), cy = L.len + HY;
  // A puppet booth pulled over its face.
  put(c, v, cx, cy + (1 - up) * 500, 1, 0, () => sprite(c, 'l10booth', 580, 400, 0, (p) => {
    p.shape([[-272, -150], [0, -168], [272, -150], [276, 150], [-276, 150]], { f: '#5b1238', lw: 8 }); for (let i = 0; i < 9; i++) p.poly([[-262 + i * 60, -140], [-232 + i * 60, -140], [-226 + i * 60, 140], [-268 + i * 60, 140]], { f: '#7d1a48', s: false });
    for (const s of [-1, 1]) p.shape([[s * 280, -170], [s * 236, -160], [s * 246, 0], [s * 228, 160], [s * 284, 170]], { f: RED, lw: 7 });
    for (let i = 0; i < 8; i++) p.shape([[-280 + i * 70, -186], [-210 + i * 70, -186], [-212 + i * 70, -132], [-245 + i * 70, -112], [-278 + i * 70, -132]], { f: i % 2 ? '#fff6e6' : RED, lw: 6 }); p.poly([[-286, 138], [286, 138], [280, 180], [-280, 180]], { f: GOLD, lw: 7 });
  }));
  if (up < 1) return; const b = d.beat, key = `${d.n - (d.phase === 'act' ? 1 : 0)}:${d.at}`;
  if (special(b) === REAL && heads.key !== key) { heads.key = key; const to = b!.m === 'upL' ? -1 : 1; heads.was = heads.side; heads.side = to; heads.moved = v.t; if (heads.was !== to) audio.fx.shuffle(); }
  const q0 = Math.min(1, (v.t - heads.moved) / 0.32), q = q0 * q0 * (3 - 2 * q0), real = heads.was + (heads.side - heads.was) * q, off = heads.was === heads.side ? 0 : Math.sin(q * Math.PI) * 74, asked = special(b) === REAL, z0 = Math.min(1, (age - 0.45) * 5) * 1.02;
  const mood = d.result === 'lost' && d.since < 1.2 ? 2 : d.result === 'won' && d.since < 0.6 ? 1 : 0;
  for (const it of [false, true]) { const s = it ? real : -real, hot = it && asked && q0 >= 1, z = z0 * (hot ? 1.12 + Math.sin(v.t * 18) * 0.05 : 1), dy = (it ? 1 : -1) * off + Math.sin(v.t * 6 + (it ? 0 : 2)) * 7; put(c, v, cx + s * HX, cy + (squat(v) ? -34 : 6) + dy, z, Math.sin(v.t * 4 + (it ? 1 : 0)) * 0.05, () => head(c, it, mood, v.boil)); }
}
/** One of the two: the one with the ticket, or its reflection. */
const head = (c: C2, real: boolean, mood: number, boil: number) => sprite(c, `l10head${+real}${mood}`, 330, 320, boil, (p) => {
  if (!real) { p.blob(0, -2, 112, 120, { f: GOLD, lw: 7, w: 0.015, n: 16 }); p.blob(0, -2, 98, 106, { f: '#bff2ff', lw: 5, w: 0.015, n: 16 }); }
  const k = real ? 1 : 0.88; p.blob(0, 0, 96 * k, 100 * k, { f: real ? '#ffb08a' : '#d8f9ff', dots: real ? '#ea7c58' : '#9fdcec', dr: 2, lw: real ? 7 : 4, w: 0.02, n: 14 });
  for (const s of [-1, 1]) { const x = s * 34 * k; if (mood === 2) p.line([[x - 16, -14], [x, -30], [x + 16, -14]], 7); else { p.blob(x, -20, 19 * k, (mood ? 25 : 21) * k, { f: '#fff', lw: 4.6 }); p.dot(x + 3, -14, (mood ? 5 : 8) * k); } if (mood !== 2) p.line(mood ? [[x - s * 14, -58], [x + s * 18, -48]] : [[x - s * 20, -38], [x + s * 20, -54]], 8); }
  if (mood === 1) p.blob(0, 34, 17, 14, { f: '#9c2a48', lw: 5 }); else if (mood === 2) p.shape([[-34, 14], [0, 20], [34, 14], [22, 48], [0, 56], [-22, 48]], { f: '#9c2a48', lw: 5 }); else p.shape([[-28, 20], [0, 16], [28, 20], [26, 42], [0, 46], [-26, 42]], { f: '#fff', lw: 4.6 });
  if (real) { p.c.save(); p.c.translate(4, 78); p.c.rotate(-0.12); p.poly([[-66, -28], [66, -28], [66, -9], [57, 0], [66, 9], [66, 28], [-66, 28], [-66, 9], [-57, 0], [-66, -9]], { f: '#ffe14a', lw: 6 }); p.star(0, 0, 20, { f: '#ff8a1c', lw: 4 }); p.line([[-42, -16], [-42, 16]], 4); p.line([[42, -16], [42, 16]], 4); p.c.restore(); }
  else for (const x of [-46, -22]) p.line([[x + 30, -86], [x - 30, 40]], x < -30 ? 13 : 6, '#ffffff');
});

// ------------------------------------------------------------------ the fight, on the screen
/** True while the Egg keeps the answer to itself: the glove and the weak spot only show up halfway through. */
const coy = (race: Race) => { const d = race.duel, n = special(d.beat); return !!n && (d.phase === 'warn' || (d.asks && d.t < d.len * 0.5)); };
/** A short phone: things have to be smaller, or elsewhere. */
const squat = (b: { W: number; H: number }) => b.H < b.W * 1.9;
/** A hand mirror held up by the Egg, and in it, the opposite of what has to be done. */
function looking(b: Board, d: Duel) {
  const { c, k, t, W } = b, m = d.move!, fit = squat(b) ? 0.7 : 1, y = Math.max(b.H * 0.445, stripY(b) + (72 + 118 * fit) * k), dir = m === 'goL' || m === 'upL' ? 1 : -1, slide = m === 'goL' || m === 'goR', warn = d.phase === 'warn', z = Math.min(1, warn ? d.t * 7 : 1) * k * fit; c.save(); c.translate(W / 2, y); c.save(); c.scale(z, z); c.rotate(Math.sin(t * 5) * 0.04);
  sprite(c, 'l10mirror', 300, 380, b.boil, (p) => { p.limb([[0, 100], [0, 172]], 26, GOLD, 5); p.blob(0, 0, 134, 116, { f: GOLD, lw: 7, w: 0.015, n: 18 }); p.blob(0, 0, 112, 95, { f: '#c9f7ff', lw: 5, w: 0.012, n: 18 }); p.line([[-60, -62], [-88, 6]], 12, '#fff'); p.line([[-34, -76], [-50, -36]], 7, '#fff'); });
  c.scale(dir * (1 + Math.sin(t * 16) * 0.05), 1 + Math.sin(t * 16) * 0.05); if (!slide) c.rotate(-0.8); sprite(c, 'l10arrow', 190, 150, b.boil, (p) => p.poly([[-68, -20], [10, -20], [10, -50], [74, 0], [10, 50], [10, 20], [-68, 20]], { f: PINK, lw: 7 })); c.restore();
  b.text(tr('À L’ENVERS !', 'THE OTHER WAY!'), 0, stripY(b) + 50 * k - y, 34 * k, { f: '#ff9ad0', w: W - 40 * k }); c.restore();
  if (!warn && d.asks && d.t > d.len * 0.5) { const s = -dir, x = W / 2 + s * 160 * k; c.save(); c.translate(x, b.H * 0.62); c.scale(k * s * 0.62, k * 0.62); if (!slide) c.rotate(-0.8); sprite(c, 'l10true', 190, 150, b.boil, (p) => p.poly([[-68, -20], [10, -20], [10, -50], [74, 0], [10, 50], [10, 20], [-68, 20]], { f: '#8ee06a', lw: 8 })); c.restore(); }
}
/** The combo under way: what is seen in a mirror is shown the wrong way round, what depends on the ticket is a question mark. */
function badges(b: Board, d: Duel) {
  const n = d.combo.length, { c, k, t } = b, y = stripY(b), gap = Math.min(46, 320 / n) * k, x0 = b.W / 2 - ((n - 1) * gap) / 2; if (n < 2) return; c.fillStyle = INK; c.globalAlpha = 0.6; c.beginPath(); c.roundRect(x0 - 24 * k, y - 20 * k, (n - 1) * gap + 48 * k, 40 * k, 20 * k); c.fill(); c.globalAlpha = 1;
  d.combo.forEach((q, i) => {
    const done = i < d.at || (i === d.at && d.phase === 'act' && !d.asks && d.result === 'won'), now = i === d.at && !done, bad = now && d.result === 'lost' && d.phase === 'act', kind = special(q), z = (now ? 1.3 + Math.sin(t * 16) * 0.05 : 0.92) * k; c.save(); c.translate(x0 + i * gap, y); c.scale(z, z); c.lineCap = c.lineJoin = 'round';
    c.fillStyle = kind === SLY ? GOLD : INK; c.beginPath(); c.arc(0, 0, 18, 0, 7); c.fill(); c.fillStyle = bad ? '#ff4f6d' : done ? '#8ee06a' : kind === SLY ? '#c9f7ff' : now ? '#ffe45c' : '#cfc6e6'; c.beginPath(); c.arc(0, 0, 15, 0, 7); c.fill(); c.strokeStyle = c.fillStyle = INK; c.lineWidth = 3.6;
    if (done) { c.beginPath(); c.moveTo(-6, 0); c.lineTo(-1.5, 5); c.lineTo(7, -5); c.stroke(); } else if (kind === SLY) { c.strokeStyle = '#d8247c'; sign(c, q.m === 'goL' ? 'goR' : q.m === 'goR' ? 'goL' : q.m === 'upL' ? 'upR' : 'upL'); } else if (kind === REAL) { c.fillStyle = '#ff8a1c'; c.fillRect(-10, -6, 20, 12); c.strokeStyle = INK; c.lineWidth = 2.4; c.strokeRect(-10, -6, 20, 12); } else sign(c, q.m);
    if (now && d.asks) { c.strokeStyle = '#ff4f6d'; c.lineWidth = 3.4; c.beginPath(); c.arc(0, 0, 18.5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0, 1 - d.t / d.len)); c.stroke(); } c.restore();
  });
}
function move(b: Board, race: Race, d: Duel): boolean {
  if (!d.on || !last || !d.combo.some((q) => special(q))) return false; const me = race.me, m = d.move, [px, py] = project(last, ...(standing(race.level, { ...me, dig: 0.001, slip: 0 }).slice(0, 2) as P)), n = special(d.beat), q = d.beat;
  if (d.asks && m === 'turn') lid(b, d, px, py); else if (d.asks && m === 'mash') meter(b, d.count / q!.n, px, py, tr('À fond !', 'Flat out!'), '#ff4fa0'); else if (m === 'charge') { const full = me.brake >= q!.n; meter(b, me.brake / (q!.n * 2), px, py, full ? tr('Lâche !', 'Let go!') : tr('Recule…', 'Pull back…'), full ? '#8ee06a' : '#ffb03c', 0.5); } else dial(b, race, px, py);
  pimples(b, d); if (n === SLY && (d.phase === 'warn' || d.asks)) looking(b, d); else if (n === REAL) { if (d.phase === 'warn' || d.asks) b.text(tr('FRAPPE LE VRAI !', 'HIT THE REAL ONE!'), b.W / 2, squat(b) ? b.H * 0.63 : stripY(b) + 50 * b.k, (40 + Math.sin(b.t * 22) * 1.6) * b.k, { f: '#ffe45c', w: b.W - 36 * b.k }); } else shout(b, d, me);
  badges(b, d); streak(b, d); return true;
}

export const art: Art = {
  size: (r, race) => fair(race)?.sizeOf(r) ?? 1, coy, floor, thing, move,
  under(c, v, race) {
    fresh(race); last = v; const L = race.level, f = fair(race); wall(c, v, race); twins(c, v, race); for (const z of f.own) if (z.n === BIG || z.n === SMALL) arch(c, v, L, z.y0, z.n);
    const w = f.twin; if (w && w.gulp <= 0) { const [x, y] = standing(L, w); put(c, v, x, y + w.z * 0.62, v.fat * f.sizeOf(w) * (w.mega > 0 ? 1.7 : 1), 0, () => { c.fillStyle = 'rgba(125,255,224,.42)'; c.beginPath(); c.arc(0, 4, 34, 0, 7); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 3.4; c.setLineDash([9, 7]); c.lineDashOffset = -v.t * 30; c.stroke(); c.setLineDash([]); }); }
  },
  over(c, v, race, t) {
    const f = fair(race), w = f.twin, dt = Math.max(0, Math.min(0.05, v.t - clock)); clock = v.t; for (const b of bits) { b.t += dt; b.x += b.vx * dt; b.y += b.vy * dt; const a = Math.min(1, (0.9 - b.t) * 4); if (a <= 0) continue; c.globalAlpha = a; put(c, v, b.x, b.y + Math.sin(Math.min(1, b.t / 0.9) * Math.PI) * 90, 1 + Math.sin(Math.min(1, b.t / 0.9) * Math.PI) * 0.5, b.t * 11 + b.x, () => { if (b.k) sprite(c, 'l10shard' + (b.k % 3), 60, 60, 0, (p) => p.poly(([[[-18, -20], [16, -8], [-4, 22]], [[-22, -6], [10, -18], [18, 16]], [[-10, -24], [14, -2], [-2, 20], [-16, 6]]] as P[][])[b.k % 3], { f: '#d9f6ff', lw: 3 })); else skittle(c, 0, false); }); } c.globalAlpha = 1; bits = bits.filter((b) => b.t < 0.9);
    // The reflection has something to say.
    const age = t - f.said; if (w && w.dig <= 0 && age > 0 && age < 1.7 && !v.hush) { const s = bi(SAYS[f.says]), z = Math.min(1, age * 8) * Math.max(1, v.fat); put(c, v, w.x, w.y + w.z * 0.62 + 92, z * 1.15, 0, () => { c.font = `800 19px ${BODY}`; const q = c.measureText(s).width / 2 + 13; new Pen(c, 5, v.boil).shape([[-q, -18], [0, -22], [q, -18], [q, 13], [9, 16], [0, 30], [-7, 16], [-q, 13]], { f: '#eafff8', lw: 3 }); c.fillStyle = INK; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, 0, -2); }); }
    // First through the shell, with the other one right behind: the news of the day.
    const me = race.me, won = me.fin === null ? -1 : t - me.fin - 1; if (w && won > 0) { const y = standing(race.level, me)[1], z = Math.min(1, won * 5) * (1 + Math.max(0, 0.3 - won) * 0.8); put(c, v, race.level.cx(race.level.len), y - 190, z * 1.25, Math.sin(v.t * 3) * 0.03, () => { new Pen(c, 9, v.boil).poly([[-150, -46], [150, -46], [134, 0], [150, 46], [-150, 46], [-134, 0]], { f: MINT, lw: 6 }); c.fillStyle = INK; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `800 22px ${BODY}`; c.fillText(tr('Félicitations :', 'Congratulations:'), 0, -17); c.font = `800 30px ${BODY}`; c.fillText(tr('des jumeaux !', 'it’s twins!'), 0, 16); }); }
    // A door that has just moved.
    for (const r of f.rows) if (r.t && t - r.t < 0.7) { const q = (t - r.t) / 0.7, e = r.l[r.to]; put(c, v, e.x, e.y + 30, 1 + q, 0, () => { c.globalAlpha = 1 - q; c.strokeStyle = MINT; c.lineWidth = 9; c.beginPath(); c.ellipse(0, 0, e.r * 0.8, 46, 0, 0, 7); c.stroke(); c.globalAlpha = 1; }); }
  },
  event(e, stage) {
    const f = audio.fx, race = stage.race!, me = race.me;
    switch (e.k) {
      case 'zone': if (e.s === 'mirror' && e.y > 20000) { f.twin(true); stage.pop(tr('Deux pour le prix d’un !', 'Two for the price of one!'), MINT, true); return true; } return false;
      case 'mine:enter':
        if (e.a === BIG) { f.sequence(); stage.shake = 14; stage.flashIt(GOLD, 0.5); stage.pop(tr('ÉNORME !', 'HUGE!'), '#ffe45c', true); } else if (e.a === SMALL) { f.twin(false); stage.flashIt(MINT, 0.5); stage.pop(tr('minuscule', 'tiny'), MINT); }
        else if (e.a === MAZE) { f.flip(); stage.pop(tr('LE PALAIS DES GLACES', 'THE HALL OF MIRRORS'), '#bfe4ff', true); } else if (e.a === SLIDE) { f.leap(); stage.shake = 10; stage.pop(tr('LE TOBOGGAN !', 'THE BIG SLIDE!'), '#ffe45c', true); } else if (e.a === HILLS) { for (let i = 0; i < 7; i++) window.setTimeout(() => f.tick(i / 7), i * 110); stage.pop(tr('LE GRAND HUIT !', 'THE ROLLER COASTER!'), '#ffe45c', true); } return true;
      case 'mine:leave': if (e.a === SMALL || e.a === BIG) { f.flip(); stage.flashIt('#fff', 0.35); } return true;
      case 'mine:down': f.leap(); stage.shake = 8; stage.pop(tr('WOUUUUH !', 'WHEEEEE!'), '#fff', true); return true;
      case 'mine:pin': f.pop(); bits.push({ x: e.x, y: e.y, vx: (e.x - me.x) * 5 + (Math.random() - 0.5) * 260, vy: me.v + 260 + Math.random() * 240, t: 0, k: 0 }); return true;
      case 'mine:strike': f.strike(5); f.disco(); stage.shake = 20; stage.flashIt('#fff', 0.5); stage.burst(e.x, e.y + 90, 40, ['#ffe45c', '#ff4f6d', '#4aa8ff', '#fff'], 620, 9, 1); stage.pop('STRIKE !', '#ffe45c', true); return true;
      case 'mine:smash': f.strike(3); stage.pop(tr('EN PLEIN DANS TA FACE !', 'RIGHT IN YOUR OWN FACE!'), '#ffe45c', true); return true;
      case 'mine:knock': f.thud(); f.glass(); stage.shake = 8 + 4 * (e.a ?? 1); stage.burst(e.x, e.y, 10 + 5 * (e.a ?? 1), ['#d9f6ff', '#fff'], 330, 7, 3); stage.pop(tr('TOC !', 'KNOCK!'), '#fff', true); return true;
      case 'mine:out': f.burst(); f.glass(); f.laugh(); stage.shake = 28; stage.flashIt('#fff', 0.95); stage.burst(e.x, e.y, 60, ['#d9f6ff', '#fff', MINT], 700, 10, 3); for (let i = 0; i < 26; i++) bits.push({ x: e.x + (Math.random() - 0.5) * 60, y: e.y - 340 + i * 26, vx: (Math.random() - 0.5) * 900, vy: me.v * 0.8 + (Math.random() - 0.4) * 500, t: 0, k: 1 + (i % 3) }); stage.pop(tr('TON REFLET S’ÉVADE !', 'YOUR REFLECTION IS OUT!'), MINT, true); return true;
      case 'mine:swap': f.flip(); stage.burst(e.x, e.y, 8, [MINT, '#fff'], 260, 6, 1); return true;
      case 'mine:split': heads = { t: last?.t ?? 0, side: -1, was: -1, moved: -9, key: '' }; f.glass(); f.twin(true); stage.shake = 22; stage.pop(tr('ILS SONT DEUX !', 'THERE ARE TWO!'), '#ffe45c', true); return true;
    }
    return e.k.startsWith('mine:');
  },
};
