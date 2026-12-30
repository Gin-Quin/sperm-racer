// What is written on screen while racers dig into the Egg: the alarm, how far everybody is, and the pace of the thumb.
import { BEAT_WINDOW, type Duel, type MoveKind } from '../boss';
import { bi, tr } from '../i18n';
import { LAYERS, layerOf, TOP_RATE, type Race, type Racer } from '../race';
import { LAYER_COL } from './egg';
import { BODY, INK, sprite, type C2 } from './ink';
import { MOVE_TXT } from '../text';
import { spermSprite } from './swimmer';

type Text = (s: string, x: number, y: number, size: number, o?: { f?: string; a?: CanvasTextAlign; font?: string; lw?: number; w?: number }) => void;
/** `k`: size of a unit when the screen is 400 wide. */
export interface Board { c: C2; W: number; H: number; k: number; top: number; t: number; boil: number; text: Text }

/** Something enormous is ahead. */
export function alarm(b: Board, age: number, gold: boolean, name: string, line: string) {
  const { c, W, H, k } = b, a = Math.min(1, age * 5, (2.5 - age) * 4); if (a <= 0) return; const y = H * 0.27, h = 122 * k * a;
  c.fillStyle = '#ff4f6d'; c.globalAlpha = 0.16 * a * (0.5 + 0.5 * Math.sin(age * 12)); c.fillRect(0, 0, W, H); c.globalAlpha = 1; c.save(); c.translate(W / 2, y); c.rotate(-0.045); c.fillStyle = INK; c.globalAlpha = 0.9; c.fillRect(-W, -h / 2, W * 2, h); c.globalAlpha = 1;
  for (const s of [-1, 1]) { c.save(); c.beginPath(); c.rect(-W, s * (h / 2) - 8 * k, W * 2, 16 * k); c.clip(); c.fillStyle = '#ffe45c'; c.fillRect(-W, s * (h / 2) - 8 * k, W * 2, 16 * k); c.fillStyle = INK; for (let x = -W - 40 * k + ((age * 90 * s * k) % (36 * k)); x < W; x += 36 * k) { c.beginPath(); c.moveTo(x, s * (h / 2) + 8 * k); c.lineTo(x + 18 * k, s * (h / 2) + 8 * k); c.lineTo(x + 34 * k, s * (h / 2) - 8 * k); c.lineTo(x + 16 * k, s * (h / 2) - 8 * k); c.fill(); } c.restore(); }
  if (a > 0.8) { const z = 1 + Math.max(0, 0.4 - age) * 2.5; if (gold) b.text(tr('en or', 'golden edition'), 0, -42 * k, 19 * k, { f: '#ffd23e' }); b.text(name, 0, (gold ? -4 : -9) * k, 46 * k * z, { f: gold ? '#ffd23e' : '#ff7aa8', w: W - 40 * k }); b.text(line, 0, 33 * k, 16 * k, { font: BODY, w: W - 40 * k }); }
  c.restore();
}

/** Red edges, beating faster and faster. */
export function pulse(b: Board, race: Race) {
  const heat = layerOf(race.me.dig), beat = Math.pow(0.5 + 0.5 * Math.sin(b.t * (5 + heat * 4)), 3), c = b.c; c.save(); c.globalAlpha = 0.35 + heat * 0.12 + beat * (0.12 + heat * 0.12); c.scale(b.W / 100, b.H / 200); c.translate(50, 100);
  sprite(c, 'edge' + heat, 100, 200, 0, (_p, x) => { x.scale(1, 2); const g = x.createRadialGradient(0, 0, 34, 0, 0, 72), col = ['32,18,63', '120,20,70', '200,20,60'][heat]; g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(1, `rgba(${col},.95)`); x.fillStyle = g; x.fillRect(-50, -50, 100, 100); }); c.restore();
}

/** Everybody's way through the three layers, on one line. */
export function standings(b: Board, race: Race) {
  const { c, W, k, t } = b, me = race.me, x0 = 24 * k, w = W - 74 * k, y = b.top + 104 * k, h = 15 * k, X = (d: number) => x0 + w * Math.min(1, d);
  c.fillStyle = INK; c.beginPath(); c.roundRect(x0 - 4 * k, y - 4 * k, w + 8 * k, h + 8 * k, 12 * k); c.fill();
  for (let i = 0; i < LAYERS; i++) { const a = X(i / LAYERS) + (i ? 2 * k : 0), z = X((i + 1) / LAYERS) - (i < LAYERS - 1 ? 2 * k : 0), f = Math.max(0, Math.min(1, me.dig * LAYERS - i)); c.fillStyle = LAYER_COL[i]; c.globalAlpha = 0.28; c.beginPath(); c.roundRect(a, y, z - a, h, 6 * k); c.fill(); c.globalAlpha = 1; if (f > 0.01) { c.beginPath(); c.roundRect(a, y, Math.max(6 * k, (z - a) * f), h, 6 * k); c.fill(); c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(a + 4 * k, y + 3 * k, Math.max(0, (z - a) * f - 8 * k), 3 * k); } }
  c.save(); c.translate(X(1) + 24 * k, y + h / 2); const z = k * (1 + 0.08 * Math.sin(t * 7)); c.scale(z, z); sprite(c, 'hudegg', 40, 40, b.boil, (p) => { p.blob(0, 0, 14, 14, { f: '#ffe08a', lw: 3 }); p.dot(-4, -1, 2); p.dot(4, -1, 2); p.line([[-3, 6], [0, 5], [3, 6]], 1.8); }); c.restore();
  // Rivals above the line: a face for friends and for the three most dangerous, a dot for the rest.
  const rivals = race.order.filter((r) => r !== me && r.dig > 0 && r.fin === null); for (let i = rivals.length - 1; i >= 0; i--) {
    const r = rivals[i], x = X(r.dig), hot = r.dig > 0.85; if (i > 2 && r.bot) { c.fillStyle = INK; c.beginPath(); c.arc(x, y - 7 * k, 5 * k, 0, 7); c.fill(); c.fillStyle = '#ff8a3c'; c.beginPath(); c.arc(x, y - 7 * k, 3 * k, 0, 7); c.fill(); continue; }
    c.save(); c.translate(x + (hot ? Math.sin(t * 50) * 1.6 * k : 0), y - 17 * k - Math.abs(Math.sin(r.phase / 2)) * 4 * k); const q = 0.62 * k * (hot ? 1.18 : 1); c.scale(q, q); c.rotate(Math.sin(r.phase / 2) * 0.16); spermSprite(c, r.skin.pack, b.boil); c.restore();
  }
  if (me.fin !== null) return; const x = X(me.dig), hot = me.dig > 0.85; c.save(); c.translate(x, y + h + 15 * k + Math.abs(Math.sin(me.phase / 2)) * 3 * k); c.scale(0.82 * k, 0.82 * k); spermSprite(c, me.skin.pack, b.boil, true); c.restore();
  const left = me.dig > 0.72; b.text(`${Math.floor(me.dig * 100)} %`, x + (left ? -22 : 22) * k, y + h + 17 * k, (hot ? 26 : 22) * k, { a: left ? 'right' : 'left', f: hot ? '#ff7aa8' : '#ffe45c' });
}

const WORDS = () => [tr('Mollo…', 'Barely…'), tr('Ça chatouille', 'It tickles'), tr('Ça gratte !', 'It scratches!'), tr('Ça perce !', 'Drilling!'), tr('TURBO-FRÉTILLE !', 'TURBO WIGGLE!'), tr('SUPERSONIQUE !', 'SUPERSONIC!')], WORD_AT = [3, 5, 7, 9, 13], TINT = ['#ffffff', '#ffe45c', '#ffb03c', '#ff7a4f', '#ff4fa0', '#c86bff'];
/** Place of a pace on the dial, from 0 to 1: tighter and tighter, so that the needle always has somewhere to go. */
const SPOT = (rate: number) => (1 - Math.exp(-rate / 10)) / (1 - Math.exp(-TOP_RATE / 10));
/** The one thing that matters: a dial under the player's tail, for the pace of the thumb. */
export function dial(b: Board, race: Race, x: number, y0: number) {
  if (race.duel.asks && race.duel.spots.length) return;
  const { c, k, t } = b, y = y0 - 38 * k, me = race.me, f = Math.min(1, SPOT(me.rate)), n = WORD_AT.filter((q) => me.rate >= q).length, col = TINT[n], air = race.air, R = 150 * k, A = (q: number) => Math.PI * (0.74 - 0.48 * q), arc = (p: number, q: number, w: number, s: string, r = R) => { c.strokeStyle = s; c.lineWidth = w; c.beginPath(); c.arc(x, y, r, A(q), A(p)); c.stroke(); };
  c.lineCap = 'round'; arc(0, 1, 24 * k, INK); c.globalAlpha = 0.25; arc(0, 1, 14 * k, '#fff'); c.globalAlpha = 1; if (f > 0.02) arc(0, f, 14 * k, col);
  c.lineCap = 'butt'; for (const q of WORD_AT) arc(SPOT(q) - 0.003, SPOT(q) + 0.003, 14 * k, INK);
  // When it blows, the needle has to stay in the green.
  if (air) { const q = SPOT(race.hold); c.globalAlpha = air > 0 ? 0.55 + 0.45 * Math.sin(t * 16) : 1; arc(q, 1, 6 * k, '#8ee06a', R + 16 * k); c.globalAlpha = 1; const a = A(q); c.save(); c.translate(x + Math.cos(a) * (R + 19 * k), y + Math.sin(a) * (R + 19 * k)); c.rotate(a + Math.PI / 2); c.fillStyle = '#8ee06a'; c.strokeStyle = INK; c.lineWidth = 3 * k; c.beginPath(); c.moveTo(0, 13 * k); c.lineTo(9 * k, -5 * k); c.lineTo(-9 * k, -5 * k); c.closePath(); c.stroke(); c.fill(); c.restore(); }
  const a = A(f) + (n > 2 ? Math.sin(t * 55) * 0.02 * n : 0); c.fillStyle = INK; c.beginPath(); c.arc(x + Math.cos(a) * R, y + Math.sin(a) * R, 14 * k, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(x + Math.cos(a) * R, y + Math.sin(a) * R, 9 * k, 0, 7); c.fill();
  const d = race.duel; if (d.asks) return; if (me.open > 0 && me.brake <= 0) { b.text(tr('Point faible : fonce !', 'Weak spot: go!'), x, y + R + 34 * k, (27 + Math.sin(t * 20) * 2) * k, { f: '#8ee06a', w: b.W - 40 * k }); return; }
  const word = air < 0 ? (me.rate >= race.hold ? tr('Tu tiens bon !', 'Holding on!') : tr('PLUS VITE !', 'FASTER!')) : air > 0 ? tr('Accroche-toi…', 'Hold tight…') : race.level.world.story ? '' : WORDS()[n], j = n > 3 || (air < 0 && me.rate < race.hold) ? 2.5 * k : 0;
  if (word) b.text(word, x + (Math.random() - 0.5) * j, y + R + 34 * k + (Math.random() - 0.5) * j, (21 + n * 2.5) * k, { f: air < 0 ? (me.rate >= race.hold ? '#8ee06a' : '#ff8fa3') : col, w: b.W - 40 * k });
  b.text(tr(`${me.rate.toFixed(1).replace('.', ',')} frétillements par seconde`, `${me.rate.toFixed(1)} wiggles per second`), x, y + R + (word ? 58 : 34) * k, 13 * k, { font: BODY });
}

/** The lid of the jar, in place of the dial: a ring that fills up as it comes undone. */
export function lid(b: Board, d: Duel, x: number, y0: number) {
  const { c, k, t } = b, y = y0 + 100 * k, R = 78 * k, f = Math.min(1, Math.abs(d.turned) / d.need), a0 = -Math.PI / 2, dir = d.turned < 0 ? -1 : 1; c.lineCap = 'round';
  for (const [w, s, q] of [[26, INK, 1], [15, '#5b4a86', 1], [15, '#8ee06a', f]] as const) { if (q < 0.01) continue; c.strokeStyle = s; c.lineWidth = w * k; c.beginPath(); c.arc(x, y, R, a0, a0 + dir * q * Math.PI * 2, dir < 0); c.stroke(); }
  for (let i = 0; i < 3; i++) { const a = d.turned + t * 1.5 * dir + i * 2.094, q = R + 27 * k; c.save(); c.translate(x + Math.cos(a) * q, y + Math.sin(a) * q); c.rotate(a + (dir > 0 ? Math.PI : 0)); c.fillStyle = '#ffe45c'; c.strokeStyle = INK; c.lineWidth = 5 * k; c.lineJoin = 'round'; c.beginPath(); c.moveTo(0, -11 * k); c.lineTo(8 * k, 6 * k); c.lineTo(-8 * k, 6 * k); c.closePath(); c.stroke(); c.fill(); c.restore(); }
  const left = Math.ceil((1 - f) * (d.need / 6.283) - 0.02); b.text(String(Math.max(1, left)), x, y + 2 * k, 46 * k, { f: '#fff' });
}
/** Strokes to give in a burst, or a run-up to hold: a bar under the player that fills up. `mark`: from where it is enough. */
export function meter(b: Board, f: number, x: number, y0: number, label: string, col: string, mark = 0) {
  const { c, k, t } = b, w = 214 * k, h = 26 * k, y = y0 + 104 * k, q = Math.min(1, f), j = q > 0.5 ? Math.sin(t * 60) * 3 * (q - 0.5) * k : 0, x0 = x - w / 2 + j;
  c.fillStyle = INK; c.beginPath(); c.roundRect(x0 - 6 * k, y - 6 * k, w + 12 * k, h + 12 * k, 19 * k); c.fill(); c.fillStyle = '#5b4a86'; c.beginPath(); c.roundRect(x0, y, w, h, 13 * k); c.fill();
  if (q > 0.03) { c.fillStyle = col; c.beginPath(); c.roundRect(x0, y, Math.max(h, w * q), h, 13 * k); c.fill(); c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(x0 + 9 * k, y + 5 * k, Math.max(0, w * q - 20 * k), 4 * k); }
  if (mark) { c.fillStyle = '#fff'; c.fillRect(x0 + w * mark - 2 * k, y - 5 * k, 4 * k, h + 10 * k); } b.text(label, x, y + h / 2 + 1 * k, 22 * k, { w: w - 20 * k });
}

/** Pimples all over the screen, swelling until they go off. Or rings closing in on their middle: that is when to tap. */
export function pimples(b: Board, d: Duel) {
  if (!d.asks || !d.spots.length) return; const { c, k, t } = b, left = Math.max(0, d.len - d.t), hurry = 1 - left / d.len, first = d.spots.findIndex((s) => !s.hit);
  d.spots.forEach((s, i) => {
    if (s.hit) return; if (s.at !== undefined) {
      const preview = 1.35, wait = s.at - d.t; if (wait > preview) return; const x = s.u * b.W, y = s.v * b.H, a = Math.min(1, (preview - wait) * 5), due = Math.abs(wait) <= BEAT_WINDOW, z = k * (due ? 1.14 : 1); c.save(); c.globalAlpha = a; c.translate(x, y); c.save(); c.scale(z, z);
      sprite(c, 'ringtap' + (due ? 1 : 0), 104, 104, b.boil + i, (p) => { p.blob(0, 0, 40, 40, { f: due ? '#8ee06a' : '#4aa8ff', lw: 4.4 }); p.blob(0, 0, 24, 24, { f: '#fff', lw: 3.4 }); }); c.restore(); b.text(String(i + 1), 0, 1 * k, 26 * k, { lw: 0, f: INK });
      const R = (49 + Math.max(0, wait - BEAT_WINDOW) * 35) * k; for (const [w, col] of [[10, INK], [5, due ? '#8ee06a' : i === first ? '#ffe45c' : '#fff']] as const) { c.strokeStyle = col; c.lineWidth = w * k; c.beginPath(); c.arc(0, 0, R, 0, 7); c.stroke(); } c.restore(); return;
    }
    const age = d.t - i * 0.07; if (age < 0) return; const x = s.u * b.W, y = s.v * b.H, pop = Math.min(1, age * 7), z = k * pop * (1 + Math.max(0, 0.3 - age) * 0.8 + 0.22 * hurry + Math.sin(t * (9 + 20 * hurry) + i) * 0.05);
    c.save(); c.translate(x + (hurry > 0.6 ? Math.sin(t * 60 + i) * 2.5 * k : 0), y); c.save(); c.scale(z, z);
    sprite(c, 'pimple', 112, 112, b.boil + i, (p) => { p.blob(0, 3, 42, 40, { f: '#ff6f86', dots: '#e0415f', dr: 1.8, lw: 4.4 }); p.blob(0, -4, 21, 19, { f: '#fff6c8', lw: 3.6 }); p.blob(-6, -10, 5, 4, { f: '#fff', s: false }); p.line([[-28, 10], [-24, 20]], 3, '#ffc0cc'); }); c.restore();
    c.lineCap = 'round'; for (const [w, col] of [[11, INK], [6, hurry > 0.6 ? '#ff4f6d' : '#ffe45c']] as const) { c.strokeStyle = col; c.lineWidth = w * k; c.beginPath(); c.arc(0, 0, 56 * k, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - hurry)); c.stroke(); } c.restore();
  });
}

/** A small sign for each move. */
export function sign(c: C2, m: MoveKind) {
  const arrow = (a: number) => { c.save(); c.rotate(a); c.beginPath(); c.moveTo(0, 9); c.lineTo(0, -9); c.moveTo(-6.5, -2.5); c.lineTo(0, -9.5); c.lineTo(6.5, -2.5); c.stroke(); c.restore(); };
  c.beginPath(); switch (m) {
    case 'up': arrow(0); return; case 'upL': arrow(-0.75); return; case 'upR': arrow(0.75); return; case 'goL': arrow(-1.571); return; case 'goR': arrow(1.571); return; case 'back': arrow(3.1416); return;
    case 'charge': arrow(3.1416); c.beginPath(); c.moveTo(-8, -9.5); c.lineTo(8, -9.5); c.stroke(); return;
    case 'pop': for (const [x, y] of [[-5.5, -4], [6, -1], [-2, 6.5]]) { c.moveTo(x + 2.6, y); c.arc(x, y, 2.6, 0, 7); } c.fill(); return;
    case 'beat': c.arc(0, 0, 9, 0, 7); c.stroke(); c.beginPath(); c.arc(0, 0, 3, 0, 7); c.fill(); return;
    case 'turn': c.arc(0, 0, 7.5, -0.4, 4.7); c.stroke(); c.beginPath(); c.moveTo(-4, -11); c.lineTo(3, -7.5); c.lineTo(-3, -3.4); c.closePath(); c.fill(); return;
    case 'freeze': c.fillRect(-7, -8, 5, 16); c.fillRect(2, -8, 5, 16); return;
    case 'mash': c.moveTo(-10, 3); c.lineTo(-5, -5); c.lineTo(0, 5); c.lineTo(5, -5); c.lineTo(10, 3); c.stroke(); return;
  }
}
/** The combo under way, move by move: what is done, what is asked, what comes next. */
export function strip(b: Board, d: Duel, y = stripY(b)) {
  const n = d.combo.length; if (!d.on || n < 2) return; const { c, k, t } = b, gap = Math.min(46, 320 / n) * k, x0 = b.W / 2 - ((n - 1) * gap) / 2;
  c.fillStyle = INK; c.globalAlpha = 0.6; c.beginPath(); c.roundRect(x0 - 24 * k, y - 20 * k, (n - 1) * gap + 48 * k, 40 * k, 20 * k); c.fill(); c.globalAlpha = 1;
  d.combo.forEach((q, i) => {
    const done = i < d.at || (i === d.at && d.phase === 'act' && !d.asks && d.result === 'won'), now = i === d.at && !done, bad = now && d.result === 'lost' && d.phase === 'act', z = (now ? 1.3 + Math.sin(t * 16) * 0.05 : 0.92) * k;
    c.save(); c.translate(x0 + i * gap, y); c.scale(z, z); c.lineCap = c.lineJoin = 'round'; c.fillStyle = INK; c.beginPath(); c.arc(0, 0, 18, 0, 7); c.fill(); c.fillStyle = bad ? '#ff4f6d' : done ? '#8ee06a' : now ? '#ffe45c' : '#cfc6e6'; c.beginPath(); c.arc(0, 0, 15, 0, 7); c.fill();
    c.strokeStyle = c.fillStyle = INK; c.lineWidth = 3.6; if (done) { c.beginPath(); c.moveTo(-6, 0); c.lineTo(-1.5, 5); c.lineTo(7, -5); c.stroke(); } else sign(c, q.m);
    if (now && d.phase === 'act' && d.asks) { c.strokeStyle = '#ff4f6d'; c.lineWidth = 3.4; c.beginPath(); c.arc(0, 0, 18.5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0, 1 - d.t / d.len)); c.stroke(); } c.restore();
  });
}

/** Height of the badges of a combo; the words come right below. */
export const stripY = (b: Board) => Math.max(b.H * 0.21, b.top + 175 * b.k);
/** What to do right now, in two or three words, across the forehead of the Egg. */
export function shout(b: Board, d: Duel, me: Racer) {
  if (!d.on) return; const { k, t } = b, warn = d.phase === 'warn', y = d.combo.length > 1 ? stripY(b) + 46 * k : stripY(b), say = (s: string, f: string, z = 38) => b.text(s, b.W / 2, y, (Math.min(z, b.H < b.W * 1.9 ? 34 : 42) + Math.sin(t * 22) * 1.6) * k, { f, w: b.W - 36 * k }), m = d.move;
  if (!m) { const left = d.len - d.t; if (d.old && d.kind === 'guard' && left < 1.5 && me.stun <= 0) say(left > 0.75 ? tr('Un…', 'One…') : tr('Deux…', 'Two…'), left > 0.75 ? '#fff' : '#ffe45c', left > 0.75 ? 34 : 40); return; }
  if (!warn && !d.asks) return; const own = d.plan?.words?.[m], [soon, now] = MOVE_TXT[m], word = own ?? now;
  if (m === 'beat') return say(bi(warn ? soon : word), warn ? '#ffe45c' : '#8ee06a', 34);
  if (m === 'freeze') { if (warn) return say(d.combo.length > 1 ? bi(soon) : tr('Trois…', 'Three…'), '#ffb03c', 46); say(bi(word), '#ff4f6d', 54); b.text(tr('Ne bouge plus !', 'Do not move!'), b.W / 2, y + 37 * k, 21 * k, {}); return; }
  if (m === 'back') return say(me.brake > 0 ? (warn ? tr('C’est bien, reste là', 'Good, stay there') : tr('Tiens bon…', 'Hold it…')) : bi(word), me.brake > 0 ? '#8ee06a' : '#ff4f6d', me.brake > 0 ? 28 : 54);
  if (m === 'charge') { const full = !!d.beat && me.brake >= d.beat.n; return say(full ? tr('LÂCHE !', 'LET GO!') : bi(word), full ? '#8ee06a' : '#ffe45c', full ? 56 : 34); }
  if (m === 'pop' || m === 'turn') return say(bi(warn ? soon : word), warn ? '#ffb03c' : '#ffe45c', warn ? 33 : 46);
  say(bi(word), m === 'goL' || m === 'goR' ? '#ff4f6d' : '#ffe45c', m === 'mash' ? 52 : 44);
}
/** Combos in a row without a slip. */
export function streak(b: Board, d: Duel) { if (!d.on || d.streak < 2 || d.move) return; b.text(tr(`Sans faute ×${d.streak}`, `Flawless ×${d.streak}`), 24 * b.k, b.top + 150 * b.k, (15 + Math.min(6, d.streak) * 1.4) * b.k, { a: 'left', f: ['#ffe45c', '#ffb03c', '#ff7aa8'][Math.min(2, d.streak - 2)] }); }
