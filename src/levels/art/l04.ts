// What level 4 draws, plays and says by itself (see `Art` in draw/acts.ts): a wood that snores, an alarm clock, the Great March and its paper banners, and a shop steward who signs, then changes its mind.
import * as audio from '../../audio';
import type { Duel } from '../../boss';
import type { Art } from '../../draw/acts';
import { BODY, DISPLAY, INK, Pen, sprite, type C2, type P } from '../../draw/ink';
import { dial, meter, shout, sign, streak, stripY, type Board } from '../../draw/siege';
import { spermSprite } from '../../draw/swimmer';
import { eyesOn } from '../../draw/themes';
import { highest, lowest, project, put, X, Y, type View } from '../../draw/things';
import { bi, tr, type Bi } from '../../i18n';
import { at, type Ent } from '../../level';
import { standing, type Race } from '../../race';
import type { Look } from '../../world';
import { CLOCK, COURSE, GLADE, HUSH, MARCH, PAPER, RANKS, small, SNORER, UP, type Strike } from '../l04';

const CREAM = '#fff6e6', GOLD = '#ffd45c', GREEN = '#8ee06a', YELLOW = '#ffe45c', PINK = '#ff7dab', BLUE = '#4aa8ff';
const act = (race: Race) => race.act as Strike;
/** Asleep, shoved while asleep, brushed against while on strike, and thrown up in the air by a giant. */
const MUMBLE: Bi[] = [['Cinq minutes…', 'Five minutes…'], ['Mmmh…', 'Mmmh…'], ['Moins fort…', 'Keep it down…'], ['Encore un rêve…', 'One more dream…'], ['Éteignez…', 'Lights out…']], PARDON: Bi[] = [['MMMH ?!', 'MMMH?!'], ['MA COUETTE !', 'MY DUVET!'], ['QUI EST LÀ ?', 'WHO IS THERE?']];
const CROSS: Bi[] = [['ON NE TOUCHE PAS !', 'DO NOT TOUCH!'], ['HÉ !', 'OI!'], ['ÇA PIQUE, HEIN ?', 'STINGS, EH?'], ['REGARDE DEVANT !', 'EYES FRONT!']], SHOVED: Bi[] = [['HÉ !', 'OI!'], ['DANS LE RANG !', 'BACK IN LINE!'], ['AÏE, MON PIED !', 'OW, MY FOOT!'], ['ON DÉFILE, LÀ !', 'WE ARE MARCHING!']];
const VEXED: Bi[] = [['MA PANCARTE !', 'MY SIGN!'], ['JE ME PLAINDRAI !', 'I SHALL COMPLAIN!'], ['PLUS AUCUN RESPECT !', 'NO RESPECT!'], ['QUELLES MANIÈRES !', 'SUCH MANNERS!'], ['JE NOTE TON NOM !', 'I HAVE YOUR NAME!'], ['C’EST UN MONDE !', 'WELL I NEVER!']];
const RISE: Bi[] = [['MA SIESTE !', 'MY NAP!'], ['QUI A FAIT ÇA ?!', 'WHO DID THAT?!'], ['C’EST UN SCANDALE !', 'AN OUTRAGE!']];
const SIGNS: Bi[] = [['CHUT, ON DORT', 'HUSH, SLEEPING'], ['CHUUUT…', 'SHHHH…'], ['RIEN À VOIR ICI', 'NOTHING TO SEE']];
/** Frère Jacques, up to the bells. */
const LULLABY = [0, 2, 4, 0, 0, 2, 4, 0, 4, 5, 7, 4, 5, 7, 7, 9, 7, 5, 4, 0, 7, 9, 7, 5, 4, 0], UPWARDS = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
interface Said { x: number; y: number; t: number; s: Bi; big: number }
interface Flung { x: number; y: number; vx: number; t: number; k: number }
interface Ink { s: number; t: number; a: number }
let owner: Race | null = null, said: Said[] = [], flung: Flung[] = [], stamps: Ink[] = [], poked = { x: 0, y: 0, t: -9 }, mute = -9, bars = 0, last: View | null = null, poem: { n: number; w: string[]; t: number; done: boolean } | null = null, found = -9, signed: { u: number; v: number; t: number }[] = [];
const fresh = (race: Race) => { if (owner === race) return; owner = race; said = []; flung = []; stamps = []; signed = []; poked = { x: 0, y: 0, t: -9 }; mute = found = -9; bars = 0; poem = null; };
const say = (x: number, y: number, t: number, s: Bi, big = 1) => { said = said.filter((q) => t - q.t < 1.2).slice(-2); said.push({ x, y, t, s, big }); };
/** Each line in turn, never the same twice running. */
let turn = 0; const pick = <T>(l: T[]) => l[(turn += 1 + Math.floor(Math.random() * (l.length - 1))) % l.length];
const label = (c: C2, s: string, x: number, y: number, size: number, f = INK, font = DISPLAY, w?: number) => { c.fillStyle = f; c.font = `${font === BODY ? '800 ' : ''}${size}px ${font}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y, w); };

// ------------------------------------------------------------------ the grumpies
/** One of them, about 60 units across. `k`: which character, `up`: 0 asleep, 1 with one eye open, 2 on strike, 3 taken aback. */
function grump(c: C2, b: Look, boil: number, k: number, up: number) {
  sprite(c, `@l04g${k}.${up}`, 92, 92, boil, (p) => {
    p.star(0, 2, 29, { f: b.danger, n: 11, in: 0.6, lw: 3 }); p.blob(0, 3, 17, 17, { f: b.danger2, lw: 2.4 });
    if (up < 2) {
      if (up) { p.blob(6, 0, 5, 5.5, { f: '#fff', lw: 2 }); p.dot(5, 0, 2.2); p.line([[-10, 0], [-6, 2.5], [-2, 0]], 2.6); p.line([[1, -8], [12, -7]], 2.6); } else for (const s of [-1, 1]) p.line([[s * 6 - 4, 0], [s * 6, 3], [s * 6 + 4, 0]], 2.6);
      p.blob(0, 11, up ? 4 : 2.8, up ? 2 : 3.2, { f: '#7a1f3d', lw: 1.8 });
      const f = [BLUE, '#8a5fd0', '#4fc9b0', GOLD][k % 4]; p.shape([[-16, -8], [-13, -20], [0, -27], [15, -24], [29, -12], [26, -8], [14, -14], [15, -8], [0, -12]], { f, lw: 2.8 }); p.line([[-15, -9], [0, -13], [14, -9]], 4.4, CREAM); p.blob(28, -8, 5, 5, { f: '#fff', lw: 2.2 }); return;
    }
    if (up === 3) { p.blob(-6, 0, 5.4, 6.4, { f: '#fff', lw: 2 }); p.blob(6, 0, 5.4, 6.4, { f: '#fff', lw: 2 }); p.dot(-6, 0, 1.8); p.dot(6, 0, 1.8); p.blob(0, 12, 3.4, 3.6, { f: '#7a1f3d', lw: 1.8 }); }
    else { eyesOn(p, 0, 1, 6, 4.2); for (const s of [-1, 1]) p.line([[s * 12, -7], [s * 2, -3]], 3); }
    if (k % 4 === 0) p.shape([[-16, -8], [-12, -20], [0, -25], [13, -20], [16, -8], [24, -5], [0, -11]], { f: BLUE, lw: 2.6 }); else if (k % 4 === 1) p.shape([[-13, 10], [-4, 6], [0, 8], [4, 6], [13, 10], [5, 13], [0, 11], [-5, 13]], { f: INK, lw: 1.5 });
    else if (k % 4 === 2) { p.shape([[-17, -7], [0, -14], [17, -7], [15, -13], [0, -20], [-15, -13]], { f: YELLOW, lw: 2.4 }); if (up === 2) { p.blob(0, 11, 6, 4.8, { f: '#7a1f3d', lw: 2.2 }); p.line([[-3.4, 9.4], [3.4, 9.4]], 2, '#fff'); } }
    else { p.line([[-13, 1], [13, 1]], 2.2); for (const s of [-1, 1]) p.blob(s * 6, 1, 6.4, 6.2, { s: INK, lw: 2.4 }); }
    if (up === 2 && k % 4 !== 2 && k % 4 !== 1) p.line([[-4, 12], [0, 10], [4, 12]], 2.4);
  });
}
/** A thing of the usual kind that has a life of its own here: an urchin that sleeps, then goes on strike. */
function dress(c: C2, v: View, b: Look, race: Race, e: Ent, t: number): boolean {
  if (e.k !== 'spike') return false; const A = act(race), asleep = A.asleep(e.y, t), z = e.r / 17, k = e.id, near = Math.max(0, 1 - Math.hypot(race.me.x - e.x, race.me.y - e.y) / 170);
  if (asleep) {
    const woke = t - poked.t < 1.6 && Math.hypot(poked.x - e.x, poked.y - e.y) < 70, q = Math.sin(t * 2.1 + k * 1.7); put(c, v, e.x, e.y, z * (1 + q * 0.05), Math.sin(k * 2.3) * 0.22, () => { c.scale(1 + q * 0.025, 1 - q * 0.025); grump(c, b, v.boil + k, k, woke ? 1 : 0); });
    if (k % 2 === 0) { const f = (t * 0.55 + k * 0.37) % 1; put(c, v, e.x + 24 + f * 22 + Math.sin(f * 9) * 5, e.y + 26 + f * 54, 0.7 + f * 0.7, 0.15, () => { c.globalAlpha = Math.min(1, (1 - f) * 1.8); sprite(c, 'l04z', 34, 36, 0, (_p, x) => { x.lineJoin = 'round'; x.strokeStyle = INK; x.lineWidth = 6; x.font = `26px ${DISPLAY}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.strokeText('z', 0, 0); x.fillStyle = '#fff'; x.fillText('z', 0, 0); }); c.globalAlpha = 1; }); }
    return true;
  }
  // Just out of bed: a jump, and wide eyes for a moment.
  const since = t - A.rang - 0.5 - (k % 5) * 0.05, jump = since > 0 && since < 0.5 ? Math.sin((since / 0.5) * Math.PI) : 0, bounce = Math.abs(Math.sin(t * 4.6 + k)) * 3; put(c, v, e.x, e.y + jump * 34 + bounce, z * (1 + jump * 0.35 + near * 0.1), Math.sin(t * 5 + k) * 0.1, () => grump(c, b, v.boil + k, k, since < 1 || near > 0.55 ? 3 : 2)); return true;
}

// ------------------------------------------------------------------ single things
function thing(c: C2, v: View, b: Look, race: Race, e: Ent, t: number) {
  const A = act(race);
  if (e.a === SNORER) { // half out of the bank, and louder than all the others
    const s = e.b, q = e.tt ? t - e.tt : 9, z = Math.sin(t * 1.9 + e.id), out = q < 0.7 ? 1 - q / 0.7 : 0; put(c, v, e.x, e.y, 1 + z * 0.04 + out * 0.12, s * -0.12, () => { c.scale(1 + z * 0.03, 1 - z * 0.03); sprite(c, `@l04big${s}`, 320, 320, v.boil, (p) => {
      p.star(0, 6, 128, { f: b.danger, n: 17, in: 0.76, lw: 7 }); p.blob(0, 10, 84, 82, { f: b.danger2, lw: 5.5 }); for (const o of [-1, 1]) p.line([[o * 34 - 20, 0], [o * 34, 12], [o * 34 + 20, 0]], 7); for (const o of [-1, 1]) p.blob(o * 56, 30, 13, 8, { f: PINK, s: false, a: 0.7 }); p.blob(-s * 8, 48, 17, 20, { f: '#7a1f3d', lw: 5 });
      p.shape([[-78, -34], [-62, -92], [0, -124], [70, -112], [130, -58], [118, -40], [66, -66], [74, -34], [0, -54]].map(([x, y]) => [-s * x, y] as P), { f: BLUE, dots: '#2f86dd', dr: 2.2, lw: 6 }); p.line(([[-74, -36], [0, -58], [72, -36]] as P[]).map(([x, y]) => [-s * x, y] as P), 15, CREAM); p.blob(-s * 126, -42, 17, 17, { f: '#fff', lw: 5 });
    }); });
    const n = 3; for (let i = 0; i < n; i++) { const f = q < 0.8 ? q / 0.8 - i * 0.12 : ((t * 0.5 + i / n) % 1) * 0.55; if (f <= 0 || f >= 1) continue; const big = q < 0.8 ? 1.7 : 1; put(c, v, e.x - s * (70 + f * 190 * big), e.y - 30 + f * 90 * big, (0.8 + f) * big, 0, () => { c.globalAlpha = (1 - f) * 0.9; sprite(c, 'l04puff', 70, 60, i, (p) => { p.blob(0, 0, 24, 19, { f: '#fff', lw: 3.4, n: 8, w: 0.12 }); }); c.globalAlpha = 1; }); }
    if (q < 0.8) put(c, v, e.x - s * 190, e.y + 110 + q * 60, 1.6 * Math.min(1, q * 8), -s * 0.12, () => { c.globalAlpha = Math.min(1, (0.8 - q) * 4); c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = 9; c.font = `30px ${DISPLAY}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.strokeText('RRRON !', 0, 0); c.fillStyle = '#fff'; c.fillText('RRRON !', 0, 0); c.globalAlpha = 1; });
  } else if (e.a === CLOCK) {
    const q = A.rang < 0 ? -1 : t - A.rang, off = Math.max(0, q - 1), dir = A.who && A.who.x < e.x ? 1 : -1; if (off > 1.2) return; const shake = q >= 0 ? Math.sin(t * 90) * 7 : 0;
    put(c, v, e.x + shake + dir * off * 420, e.y + Math.abs(Math.sin(off * 7)) * 120 + (q >= 0 ? 0 : Math.sin(t * 2) * 3), 1 + (q >= 0 ? 0.16 : 0), q >= 0 ? Math.sin(t * 60) * 0.1 + dir * off * 3 : Math.sin(t * 1.4) * 0.04, () => sprite(c, 'l04clock' + (q >= 0 ? 1 : 0), 230, 250, v.boil, (p) => {
      for (const s of [-1, 1]) { p.limb([[s * 34, 58], [s * 50, 88]], 11, GOLD, 4); p.shape([[s * 14, -66], [s * 26, -98], [s * 60, -92], [s * 74, -56], [s * 44, -58]], { f: GOLD, lw: 5 }); } p.limb([[0, -70], [0, -100]], 8, '#c9cfe0', 3); p.blob(0, -104, 11, 9, { f: '#c9cfe0', lw: 4 });
      p.blob(0, 0, 74, 74, { f: '#4fc9b0', lw: 6, n: 16, w: 0.01 }); p.blob(0, 0, 58, 58, { f: CREAM, lw: 5, n: 16, w: 0.01 }); for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; p.dot(Math.sin(a) * 48, Math.cos(a) * 48, i % 3 ? 2.6 : 5); }
      if (q >= 0) { for (const s of [-1, 1]) { p.blob(s * 20, -10, 14, 16, { f: '#fff', lw: 4 }); p.dot(s * 20, -10, 5); p.line([[s * 34, -36], [s * 12, -30]], 5); } p.blob(0, 26, 21, 16, { f: '#7a1f3d', lw: 4.4 }); for (const s of [-1, 1]) for (const [x, y] of [[92, -96], [104, -70], [80, -116]]) p.line([[s * x, y], [s * (x + 9), y - 6]], 5, YELLOW); }
      else { for (const s of [-1, 1]) p.line([[s * 20 - 11, -8], [s * 20, -1], [s * 20 + 11, -8]], 5); p.blob(0, 22, 7, 6, { f: '#7a1f3d', lw: 3.4 }); }
    }));
    if (q < 0) { const w = 0.5 + 0.5 * Math.sin(t * 5); c.save(); c.globalAlpha = 0.4 + 0.4 * w; c.strokeStyle = YELLOW; c.lineWidth = 6 * v.S; c.setLineDash([18 * v.S, 14 * v.S]); c.lineDashOffset = -t * 40 * v.S; c.beginPath(); c.arc(X(v, e.x), Y(v, e.y), 96 * v.S, 0, 7); c.stroke(); c.restore(); }
  }
}
/** Wooden signs along the banks. */
function boards(c: C2, v: View, race: Race, t: number) { for (const e of act(race).boards) if (e.y > lowest(v) - 150 && e.y < highest(v) + 150) put(c, v, e.x, e.y, 1.25, Math.sin(t * 1.6 + e.id) * 0.03 - 0.04, () => { const w = bi(SIGNS[e.b]); sprite(c, `l04sign${w}`, 200, 170, 0, (p, x) => { p.limb([[0, 0], [0, 70]], 11, '#b98a5a', 4); p.poly([[-82, -44], [80, -50], [84, 14], [-78, 18]], { f: '#d9a86c', lw: 5 }); p.line([[-66, -34], [-30, -36]], 2.6, '#b98a5a'); p.line([[20, 8], [66, 5]], 2.6, '#b98a5a'); label(x, w, 1, -16, w.length > 9 ? 21 : 30, INK, DISPLAY, 148); }); }); }
/** Ferns that hang over a hole in the bank. They have nothing to hide, they say. */
function bush(c: C2, v: View, race: Race, t: number) {
  const e = act(race).bush; if (e.y < lowest(v) - 200 || e.y > highest(v) + 200) return; const near = Math.max(0, 1 - Math.hypot(race.me.x - e.x, race.me.y - e.y) / 150), q = t - found, open = q < 3 ? Math.min(1, q * 6) : near * 0.8;
  for (const s of [-1, 1]) for (const i of [0, 1]) put(c, v, e.x + s * (30 + i * 26 + open * 46), e.y + (i ? 34 : -10), 1.15, s * (0.25 + i * 0.3 + open * 0.7) + Math.sin(t * 2.2 + i + s) * 0.05, () => { c.scale(s, 1); sprite(c, 'l04fern' + i, 150, 170, v.boil, (p) => { p.shape([[-34, 62], [-52, 10], [-30, -40], [4, -70], [30, -44], [44, 6], [24, 58]], { f: i ? '#2fa05c' : '#4fc06a', dots: '#2b8a52', dr: 2, lw: 5 }); p.line([[0, 56], [0, 0], [4, -54]], 4); for (const y of [-26, 4, 32]) { p.line([[0, y + 10], [-26, y - 6]], 3.2); p.line([[0, y + 10], [26, y - 4]], 3.2); } }); });
}

// ------------------------------------------------------------------ the Great March
/** Nobody drums any more, and everybody is looking at you. */
const hushed = (race: Race) => { const A = act(race), i = A.ahead(race.me); return A.off >= 0 && i === 10 && !!A.torn[9] && race.t - A.torn[9]!.t < 1.5; };
function march(c: C2, v: View, race: Race, t: number) {
  const A = act(race), z = A.own.find((q) => q.n === MARCH)!, L = race.level, lo = lowest(v) - 160, hi = highest(v) + 160; if (z.y1 < lo - 600 || z.y0 > hi || race.me.dig > 0) return; const b = L.world.look, S = v.S, half = v.W / S / 2 + 60, mine = A.ahead(race.me), still = hushed(race);
  for (let i = RANKS.length - 1; i >= 0; i--) {
    const y = A.rankY(i); if (y < lo || y > hi) continue; const q = RANKS[i], a = at(L.lo, y), e = at(L.hi, y), x = A.rankX(i, y), cut = A.torn[i], age = cut ? t - cut.t : 9, walk = still ? 0 : A.off < 0 ? 0.3 : 1;
    if (!q.head) for (const s of [-1, 1]) for (let k = 0, px = x + s * (PAPER + 24); s < 0 ? px > a - 20 : px < e + 20; k++, px += s * 54) {
      if (Math.abs(px - v.camX) > half) continue; const id = i * 7 + k * 3 + (s > 0 ? 1 : 0), push = cut && !cut.ok && age < 0.6 && Math.abs(px - cut.x) < 80 ? 1 - age / 0.6 : 0, hop = Math.abs(Math.sin(t * 6.28 + (id % 2) * 1.57)) * 9 * walk;
      if (k % 3 === 1) put(c, v, px, y + 34 + hop, 1, Math.sin(t * 6.28 + id) * 0.14 * walk, () => { const w = ['ZZZ', '!', tr('NON', 'NO'), '♥ ZZ', '?!'][id % 5]; sprite(c, `l04mini${w}`, 84, 90, 0, (p, g) => { p.limb([[0, 4], [0, 40]], 5, '#b98a5a', 2.4); p.poly([[-31, -36], [31, -38], [30, 4], [-30, 5]], { f: CREAM, lw: 3.4 }); label(g, w, 0, -16, 21, INK, DISPLAY, 52); }); });
      if (k === 2 && i % 2 === 0) put(c, v, px, y + hop, 1.25, 0, () => { grump(c, b, v.boil + id, 0, still ? 3 : 2); c.translate(0, 27); const hit = Math.max(0, Math.cos(t * 12.57)) ** 4 * walk; c.scale(1 + hit * 0.12, 1 - hit * 0.1); sprite(c, 'l04drum', 80, 60, 0, (p) => { p.poly([[-27, -14], [27, -14], [24, 18], [-24, 18]], { f: '#4fc9b0', lw: 3.4 }); p.line([[-26, -14], [-12, 18], [0, -14], [12, 18], [26, -14]], 2.4, CREAM); p.blob(0, -14, 27, 8, { f: CREAM, lw: 3.4 }); }); });
      else put(c, v, px + Math.sign(px - (cut?.x ?? 0)) * push * 26, y + hop, 1.12 + push * 0.12, Math.sin(t * 6.28 + id) * 0.09 * walk + push * push * 6, () => grump(c, b, v.boil + id, id, still || push > 0.1 ? 3 : 2));
    }
    // The banner between two poles: paper, luckily.
    const w = q.head ? (e - a) / 2 : PAPER, mx = q.head ? (a + e) / 2 : x, h = q.head ? 62 : 34, up = 20 + (still ? 0 : Math.sin(t * 6.28) * 5), next = i === mine, c0 = next ? YELLOW : CREAM, words = tr(q.w[0], q.w[1]);
    for (const s of [-1, 1]) put(c, v, mx + s * w, y + up, 1, s * Math.sin(t * 3 + i) * 0.04, () => sprite(c, 'l04pole' + (q.head ? 1 : 0), 40, 200, 0, (p) => { p.limb([[0, -(h + 14)], [0, h + 16]], 8, '#b98a5a', 3.4); p.blob(0, -(h + 16), 8, 8, { f: GOLD, lw: 3 }); }));
    if (!cut?.ok && !(q.head && A.through >= 0)) put(c, v, mx, y + up, 1, 0, () => {
      const wave = (u: number) => Math.sin(t * 7 + u * 5 + i) * 3.4, top: P[] = [], low: P[] = []; for (let k = 0; k <= 6; k++) { const u = k / 6; top.push([-w + 2 * w * u, -h + wave(u)]); low.push([-w + 2 * w * u, h + wave(u)]); } c.beginPath(); top.forEach(([px, py], k) => (k ? c.lineTo(px, py) : c.moveTo(px, py))); low.reverse().forEach(([px, py]) => c.lineTo(px, py)); c.closePath(); c.lineJoin = 'round'; c.fillStyle = c0; c.fill(); c.strokeStyle = INK; c.lineWidth = 6; c.stroke();
      if (q.head) { const [m, n] = words.split(', '); label(c, m + ',', 0, -24, 50, INK, DISPLAY, w * 1.8); label(c, n, 0, 28, 50, '#7a3fc0', DISPLAY, w * 1.8); } else label(c, words, 0, 2, 44, INK, DISPLAY, w * 1.72);
    }); else if (cut) for (const s of [-1, 1]) { // two halves, flapping, then gone
      const f = Math.min(1, age / 0.9); if (f >= 1) { put(c, v, mx + s * (w - 14), y + up, 1, 0, () => sprite(c, 'l04rag' + s, 60, 100, v.boil, (p) => p.poly([[s * 14, -32], [-s * 10, -26], [s * 2, -10], [-s * 16, 4], [s * 3, 14], [-s * 8, 30], [s * 14, 33]], { f: CREAM, lw: 4 }))); continue; }
      put(c, v, mx + s * w * (0.52 + f * 0.75), y + up + Math.sin(f * 3.14) * 40, 1 - f * 0.25, s * f * 1.5, () => { c.globalAlpha = Math.min(1, (1 - f) * 2.4); const r = w * 0.48; c.beginPath(); c.moveTo(s * r, -h); c.lineTo(-s * r * 0.9, -h); for (const [k, j] of [[-0.5, 0.7], [-0.1, 1.15], [0.3, 0.75], [0.7, 1.1]]) c.lineTo(-s * r * j, h * k); c.lineTo(-s * r * 0.8, h); c.lineTo(s * r, h); c.closePath(); c.fillStyle = CREAM; c.fill(); c.strokeStyle = INK; c.lineWidth = 6; c.lineJoin = 'round'; c.stroke(); c.save(); c.clip(); label(c, words, -s * w * 0.5, 2, q.head ? 46 : 44, INK, DISPLAY, w * 1.72); c.restore(); c.globalAlpha = 1; });
    }
  }
  if (still) { const y = race.me.y + 250; put(c, v, L.cx(y), y, 1.6, 0, () => bubble(c, v, tr('C’EST QUI, ÇA ?', 'WHO IS THAT?'), 24)); }
}
function bubble(c: C2, v: View, w: string, size: number) { c.font = `800 ${size}px ${BODY}`; const q = c.measureText(w).width / 2 + size * 0.66, k = size / 18; new Pen(c, 5, v.boil).shape([[-q, -16 * k], [0, -20 * k], [q, -16 * k], [q, 12 * k], [9, 15 * k], [0, 27 * k], [-7, 15 * k], [-q, 12 * k]], { f: '#fffaf0', lw: 3 }); label(c, w, 0, -2 * k, size, INK, BODY); }

/** They have mistaken you for the one who leads them. Your face is everywhere. */
function fans(c: C2, v: View, race: Race, t: number) {
  const z = act(race).own.find((q) => q.n === GLADE)!, L = race.level, lo = Math.max(lowest(v) - 120, z.y0 + 420), hi = Math.min(highest(v) + 120, z.y1 - 100); if (hi < lo || race.me.dig > 0) return;
  for (let i = Math.ceil(lo / 330); i * 330 < hi; i++) { const s = i % 2 ? 1 : -1, y = i * 330, x = L.cx(y) + COURSE(Math.min(1, (y - z.y0) / 3250)) * L.hw(y) + s * 262, hop = Math.abs(Math.sin(t * 6 + i)) * 22; if (Math.abs(x - v.camX) > v.W / v.S / 2 + 120) continue;
    put(c, v, x, y + hop, 1.5, 0, () => grump(c, L.world.look, v.boil + i, i, 2)); put(c, v, x, y + 100 + hop, 1.3, Math.sin(t * 5 + i) * 0.16, () => { sprite(c, 'l04fan', 140, 170, 0, (p) => { p.limb([[0, 20], [0, 74]], 8, '#b98a5a', 3); p.poly([[-54, -66], [54, -68], [53, 30], [-53, 30]], { f: '#8fe3ff', lw: 5 }); }); c.save(); c.translate(0, -30); c.scale(1.15, 1.15); spermSprite(c, race.me.skin.pack, v.boil, true); c.restore(); label(c, tr('NOTRE CHEF !', 'OUR LEADER!'), 0, 18, 17, INK, DISPLAY, 98); }); }
}

// ------------------------------------------------------------------ the Egg: shop steward
/** Its cap, its moustache, and a megaphone when it has a slogan to share. */
function steward(c: C2, v: View, race: Race) {
  const L = race.level, d = race.duel, cx = L.cx(L.len); if (L.len > highest(v) + 200) return; const loud = d.on && d.move === 'blow', talk = d.on && d.phase !== 'calm', w = Math.sin(v.t * (talk ? 17 : 2.4)) * (talk ? 0.07 : 0.02);
  put(c, v, cx, L.len + 505, 1, Math.sin(v.t * 1.7) * 0.03, () => sprite(c, 'l04cap', 440, 230, v.boil, (p) => { p.shape([[-160, 30], [-178, -34], [-120, -88], [0, -104], [128, -86], [176, -30], [158, 30], [0, 4]], { f: BLUE, dots: '#2f86dd', dr: 2.4, lw: 8 }); p.shape([[-150, 34], [0, 8], [150, 34], [196, 62], [100, 74], [0, 60], [-108, 74]], { f: '#2f5fb8', lw: 7 }); p.blob(-76, -30, 30, 30, { f: YELLOW, lw: 6 }); }));
  if (race.me.fin === null) put(c, v, cx, L.len + 216, 1.5, w, () => sprite(c, 'l04tache', 200, 70, v.boil, (p) => p.shape([[-84, 12], [-66, -6], [-34, -18], [0, -8], [34, -18], [66, -6], [84, 12], [50, 14], [24, 10], [0, 2], [-24, 10], [-50, 14]], { f: '#4a2c6e', lw: 5 })));
  if (loud) { const q = d.phase === 'act' ? 1 : Math.min(1, d.t * 5); put(c, v, cx, L.len + 130, (1.5 + (d.phase === 'act' ? Math.sin(v.t * 46) * 0.06 : 0)) * q, 0, () => sprite(c, 'l04horn', 190, 170, v.boil, (p) => { p.poly([[-22, -56], [22, -56], [70, 46], [-70, 46]], { f: YELLOW, lw: 6 }); p.blob(0, 46, 72, 20, { f: '#5b2a5e', lw: 6 }); p.poly([[-28, -72], [28, -72], [24, -52], [-24, -52]], { f: '#c9cfe0', lw: 5 }); }));
    if (d.phase === 'act') for (let i = 0; i < 6; i++) { const f = (v.t * 1.5 + i / 6) % 1, a = (i % 3) - 1; put(c, v, cx + a * (60 + f * 190), L.len + 70 - f * 460, 0.8 + f * 1.3, a * -0.2, () => { c.globalAlpha = Math.min(1, (1 - f) * 2); c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = 8; c.font = `30px ${DISPLAY}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.strokeText('BLA', 0, 0); c.fillStyle = '#fff'; c.fillText('BLA', 0, 0); c.globalAlpha = 1; }); } }
}
/** The mark it leaves. */
const mark = (c: C2) => { const w = tr('REFUSÉ', 'DENIED'); sprite(c, 'l04mark' + w, 330, 150, 0, (p, x) => { p.poly([[-146, -54], [146, -54], [146, 54], [-146, 54]], { s: '#e0305a', lw: 12 }); label(x, w, 0, 4, 66, '#e0305a', DISPLAY, 262); }); };
/** A rubber stamp as big as half the cave, in place of the usual glove. The other half is safe. */
function stamp(c: C2, v: View, race: Race, top = false): boolean {
  const d = race.duel, L = race.level, cx = L.cx(L.len), S = v.S, live = d.move === 'goL' || d.move === 'goR', back = !live && (d.was === 'goL' || d.was === 'goR') && d.since < 0.34; last = v;
  if (!top) for (const q of stamps) { const age = race.t - q.t; if (age > 4 || age < 0) continue; put(c, v, cx + q.s * 165, L.len - 250, 0.86 + Math.max(0, 0.12 - age), q.a, () => { c.globalAlpha = Math.min(0.8, (4 - age) * 0.6); mark(c); c.globalAlpha = 1; }); }
  if (!live && !back) return true; const s = (live ? d.move : d.was) === 'goL' ? 1 : -1, warn = d.phase === 'warn', fall = !live ? 1 - d.since / 0.34 : warn ? 0 : Math.max(0, 1 - (d.len - d.t) / 0.13), up = live && warn ? Math.min(1, d.t / 0.2) : 1;
  if (live && !top) { const x0 = X(v, cx - s * 26), x1 = s > 0 ? v.W + 20 : -20, y0 = Y(v, L.len + 40), k = warn ? 0.5 : 1; c.save(); c.globalAlpha = (0.2 + 0.14 * Math.sin(v.t * 26)) * k * up; c.fillStyle = '#ff2f55'; c.fillRect(Math.min(x0, x1), y0, Math.abs(x1 - x0), v.H - y0); c.globalAlpha = 0.5 * k * up; c.strokeStyle = '#ff2f55'; c.lineWidth = 8 * S; c.setLineDash([26 * S, 20 * S]); c.lineDashOffset = v.t * 90 * S; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0, v.H); c.stroke(); c.restore(); }
  const y = L.len + 190 * up + (1 - up) * 420 - fall * 330; if (!top) { c.fillStyle = 'rgba(32,18,63,.28)'; c.beginPath(); c.ellipse(X(v, cx + s * 165), Y(v, L.len - 250), (90 + 60 * fall) * S, (30 + 26 * fall) * S, 0, 0, 7); c.fill(); return true; }
  put(c, v, cx + s * (178 - 10 * fall), y, 1.1 + 0.22 * fall, s * 0.1 * (1 - fall) + (live && !warn ? Math.sin(v.t * 34) * 0.03 : 0), () => sprite(c, 'l04stamp', 320, 330, v.boil, (p, x) => { p.blob(0, -112, 44, 38, { f: '#c98a4a', lw: 7 }); p.shape([[-24, -84], [24, -84], [30, -10], [62, 24], [-62, 24], [-30, -10]], { f: '#b0713a', lw: 7 }); p.poly([[-138, 18], [138, 18], [138, 74], [-138, 74]], { f: '#5b4a86', lw: 7 }); p.poly([[-130, 74], [130, 74], [126, 118], [-126, 118]], { f: '#ff4f6d', lw: 7 }); label(x, tr('REFUSÉ', 'DENIED'), 0, 47, 42, '#fff', DISPLAY, 240); })); return true;
}
/** One big hand, and yours to shake. */
function hand(c: C2, v: View, race: Race) {
  const d = race.duel, on = d.on && d.move === 'mash', gone = d.was === 'mash' && d.since < 0.4 && d.result === 'won'; if (!on && !gone) return; const me = race.me, up = on ? Math.min(1, d.phase === 'warn' ? d.t * 5 : 1) : 1 - d.since / 0.4, sh = on ? Math.sin(d.count * 3.14 + Math.min(1, v.t * 20 % 1) * 0.6) * 22 : 0;
  put(c, v, me.x + 6, me.y + 128 + (1 - up) * 200 + sh, 1.35 * (0.6 + 0.4 * up), sh * 0.006, () => sprite(c, 'l04hand', 190, 230, v.boil, (p) => { p.poly([[-42, -104], [42, -104], [38, -36], [-38, -36]], { f: BLUE, lw: 6 }); p.poly([[-46, -44], [46, -44], [44, -24], [-44, -24]], { f: '#fff', lw: 5 }); p.shape([[-40, -28], [40, -28], [50, 14], [44, 62], [-34, 66], [-50, 18]], { f: '#ffd9a8', lw: 6 }); p.shape([[42, -6], [66, 10], [66, 40], [50, 46], [40, 22]], { f: '#ffd9a8', lw: 5.4 }); for (const x of [-24, -2, 20]) p.line([[x, 34], [x + 1, 62]], 4.4); p.blob(-22, -4, 9, 7, { f: '#ffeccc', s: false }); }));
}

// ------------------------------------------------------------------ the fight, on the screen
/** Pages to sign, in place of the usual pimples. A tap, a scrawl, next page. */
function pages(b: Board, d: Duel, now: number) {
  const { c, k, t } = b, one = (u: number, v: number, z: number, i: number, done: number, hurry: number) => { c.save(); c.translate(u * b.W, v * b.H); c.scale(k * z, k * z); c.rotate(((i % 3) - 1) * 0.1 + Math.sin(t * (4 + hurry * 24) + i) * 0.03); sprite(c, `l04page${i % 3}${tr('f', 'e')}`, 116, 144, b.boil + i, (p, x) => { p.poly([[-46, -60], [32, -60], [47, -44], [46, 60], [-46, 60]], { f: '#fffdf4', lw: 4.6 }); p.line([[32, -60], [32, -44], [47, -44]], 3); label(x, tr('CONTRAT', 'CONTRACT'), -7, -42, 13, INK, DISPLAY, 66); for (const y of [-26, -14, -2]) p.line([[-34, y], [y === -2 ? 12 : 34, y]], 3, '#b9aed6'); p.line([[-32, 42], [32, 42]], 3); p.poly([[-30, 24], [-22, 34], [-14, 24]], { f: '#ff8a2c', lw: 2.4 }); });
    if (done >= 0) { const q = Math.min(1, done * 7); c.strokeStyle = '#2f5fe0'; c.lineWidth = 5; c.lineCap = c.lineJoin = 'round'; c.beginPath(); const n = Math.ceil(12 * q); for (let j = 0; j <= n; j++) { const x = -30 + j * 5.2, y = 34 + Math.sin(j * 1.9 + i) * 11 * (1 - j / 22); if (j) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke(); }
    c.restore(); };
  signed = signed.filter((s) => now - s.t < 0.55 && now >= s.t); signed.forEach((s, i) => { const q = now - s.t; c.globalAlpha = Math.min(1, (0.55 - q) * 4); one(s.u, s.v - Math.max(0, q - 0.25) * 0.5, 1.1, i, q, 0); c.globalAlpha = 1; });
  if (!d.asks || d.move !== 'pop') return; const hurry = 1 - Math.max(0, d.len - d.t) / d.len;
  d.spots.forEach((s, i) => { const age = d.t - i * 0.07; if (s.hit || age < 0) return; one(s.u, s.v, Math.min(1, age * 7) * (1 + Math.max(0, 0.3 - age) + 0.1 * hurry + Math.sin(t * 9 + i) * 0.03), i, -1, hurry); });
  c.lineCap = 'round'; const w = 150 * k, x = b.W / 2 - w / 2, y = stripY(b) + 84 * k; c.fillStyle = INK; c.beginPath(); c.roundRect(x - 4 * k, y - 4 * k, w + 8 * k, 16 * k, 8 * k); c.fill(); c.fillStyle = hurry > 0.65 ? '#ff4f6d' : YELLOW; c.beginPath(); c.roundRect(x, y, Math.max(8 * k, w * (1 - hurry)), 8 * k, 4 * k); c.fill();
}
/** The usual badges, except that the small print stays small. */
function badges(b: Board, d: Duel) {
  const n = d.combo.length, { c, k, t } = b, y = stripY(b), gap = 46 * k, x0 = b.W / 2 - ((n - 1) * gap) / 2; if (n < 2) return; c.fillStyle = INK; c.globalAlpha = 0.6; c.beginPath(); c.roundRect(x0 - 24 * k, y - 20 * k, (n - 1) * gap + 48 * k, 40 * k, 20 * k); c.fill(); c.globalAlpha = 1;
  d.combo.forEach((q, i) => {
    const done = i < d.at || (i === d.at && d.phase === 'act' && !d.asks && d.result === 'won'), now = i === d.at && !done, bad = now && d.result === 'lost' && d.phase === 'act', star = small(d, i) && i > d.at, z = (now ? 1.3 + Math.sin(t * 16) * 0.05 : 0.92) * k; c.save(); c.translate(x0 + i * gap, y); c.scale(z, z); c.lineCap = c.lineJoin = 'round';
    c.fillStyle = INK; c.beginPath(); c.arc(0, 0, 18, 0, 7); c.fill(); c.fillStyle = bad ? '#ff4f6d' : done ? GREEN : now ? YELLOW : star ? '#ffb7e0' : '#cfc6e6'; c.beginPath(); c.arc(0, 0, 15, 0, 7); c.fill(); c.strokeStyle = c.fillStyle = INK; c.lineWidth = 3.4;
    if (done) { c.beginPath(); c.moveTo(-6, 0); c.lineTo(-1.5, 5); c.lineTo(7, -5); c.stroke(); } else if (star) { c.beginPath(); for (let j = 0; j < 3; j++) { const a = (j / 3) * 3.1416 + 0.52; c.moveTo(-Math.cos(a) * 8, -Math.sin(a) * 8); c.lineTo(Math.cos(a) * 8, Math.sin(a) * 8); } c.stroke(); }
    else if (q.m === 'pop') { c.lineWidth = 2.6; c.strokeRect(-6, -8.5, 12, 17); c.beginPath(); c.moveTo(-3, -3.5); c.lineTo(3, -3.5); c.moveTo(-3, 0); c.lineTo(3, 0); c.moveTo(-3, 4.6); c.lineTo(-1, 3); c.lineTo(1, 5); c.lineTo(3, 3); c.stroke(); } else sign(c, q.m);
    if (now && d.asks) { c.strokeStyle = '#ff4f6d'; c.lineWidth = 3.4; c.beginPath(); c.arc(0, 0, 18.5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0, 1 - d.t / d.len)); c.stroke(); } c.restore();
  });
}
function move(b: Board, race: Race, d: Duel): boolean {
  if (!d.on || !last) return false; if (!d.combo.length) { pages(b, d, race.t); return false; } const me = race.me, m = d.move, { k, t } = b, [px, py] = project(last, ...(standing(race.level, { ...me, dig: 0.001, slip: 0 }).slice(0, 2) as P));
  if (d.asks && m === 'mash') meter(b, d.count / d.beat!.n, px, py, tr('Secoue !', 'Shake!'), '#ff4fa0'); else if (m === 'charge') { const need = d.beat!.n, full = me.brake >= need; meter(b, me.brake / (need * 2), px, py, full ? tr('Lâche !', 'Let go!') : tr('Recule…', 'Pull back…'), full ? GREEN : '#ffb03c', 0.5); } else dial(b, race, px, py);
  pages(b, d, race.t); if (small(d, d.at) && d.phase === 'warn' && d.t < d.len * 0.5) b.text(tr('SAUF QUE…*', 'EXCEPT…*'), b.W / 2, stripY(b) + 50 * k, (50 + Math.sin(t * 22) * 2) * k, { f: '#ff9ad5', w: b.W - 36 * k }); else shout(b, d, me);
  badges(b, d); streak(b, d); return true;
}

// ------------------------------------------------------------------ sounds
/** The music steps back for a moment, and comes back by itself, whatever happens to the race. */
function hushFor(sec: number) { const s = audio.studio(); if (!s || !audio.prefs.music) return; const g = s.music.gain, t = s.ac.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0.04, t + 0.4); g.setValueAtTime(0.04, t + sec); g.linearRampToValueAtTime(0.42, t + sec + 0.5); }
function loudAgain() { const s = audio.studio(); if (!s) return; s.music.gain.cancelScheduledValues(s.ac.currentTime); s.music.gain.setValueAtTime(audio.prefs.music ? 0.42 : 0, s.ac.currentTime); }
const drum = (g: number, low: boolean) => { const s = audio.studio(); if (!s || g < 0.03) return; s.tone(low ? 105 : 190, low ? 0.3 : 0.12, { to: low ? 40 : 110, g: 0.75 * g }); s.noise(low ? 0.08 : 0.12, low ? 400 : 2600, { g: (low ? 0.2 : 0.3) * g }); };
const bell = (m: number, when = 0, g = 0.2) => { const s = audio.studio(); if (!s) return; const at = s.ac.currentTime + when; s.tone(s.hz(m), 0.7, { type: 'triangle', g, at }); s.tone(s.hz(m + 12), 0.5, { g: g * 0.5, at }); s.tone(s.hz(m) * 2.76, 0.2, { g: g * 0.2, at }); };

const PRAISE: Bi[] = [['PASSÉ !', 'THROUGH!'], ['ENCORE PASSÉ !', 'THROUGH AGAIN!'], ['INTOUCHABLE !', 'UNTOUCHABLE!'], ['INSAISISSABLE !', 'UNCATCHABLE!']];
export const art: Art = {
  dress, thing, move, glove: (c, v, race) => stamp(c, v, race),
  under(c, v, race, t) { fresh(race); last = v; boards(c, v, race, t); march(c, v, race, t); fans(c, v, race, t); steward(c, v, race); },
  over(c, v, race, t) {
    const me = race.me, L = race.level; bush(c, v, race, t); if (me.dig > 0 && me.fin === null) { hand(c, v, race); if (race.duel.on) stamp(c, v, race, true); }
    flung = flung.filter((q) => t - q.t < 1.1 && t >= q.t); for (const q of flung) { const f = (t - q.t) / 1.1; put(c, v, q.x + q.vx * f, q.y + 620 * f + Math.sin(f * 3.14) * 170, 1.1 + Math.sin(f * 3.14) * 1.3, f * 11 * Math.sign(q.vx), () => grump(c, L.world.look, v.boil, q.k, 3)); }
    for (const s of said) { const age = t - s.t; if (age < 0 || age > 1.2) continue; const z = Math.min(1, age * 9) * Math.min(1, (1.2 - age) * 6) * Math.max(1, v.fat) * s.big; if (z <= 0.02) continue; const lim = Math.max(0, v.W / 2 / v.S - 110); put(c, v, Math.max(v.camX - lim, Math.min(v.camX + lim, s.x)), s.y + 62, z, 0, () => bubble(c, v, bi(s.s), 18)); }
    // First in: signed at last. Terms and conditions apply.
    const won = me.fin === null ? -1 : t - me.fin - 1; if (won > 0) { const z = Math.min(1, won * 5) * (1 + Math.max(0, 0.3 - won) * 0.8); put(c, v, L.cx(L.len), standing(L, me)[1] - 200, z * 1.25, -0.05 + Math.sin(v.t * 3) * 0.02, () => { new Pen(c, 9, v.boil).poly([[-160, -74], [160, -74], [160, 86], [-160, 86]], { f: '#fffdf4', lw: 7 }); const ok = me.rank <= 3; label(c, ok ? tr('CONTRAT SIGNÉ !', 'CONTRACT SIGNED!') : tr('POSTE POURVU !', 'POSITION FILLED!'), 0, -40, 34, INK, DISPLAY, 290); label(c, ok ? tr('Neuf mois, nourri, logé.', 'Nine months, room and board.') : tr('On garde ta candidature.', 'We will keep you on file.'), 0, -4, 20, '#5b4a86', BODY, 290); label(c, ok ? tr('* renouvelable en cas de jumeaux', '* renewable in case of twins') : tr('* au fond d’un tiroir', '* at the back of a drawer'), 0, 20, 13, '#8a7ab0', BODY, 290); c.save(); c.translate(84, 58); c.rotate(-0.14); c.scale(0.4, 0.4); if (!ok) mark(c); else sprite(c, 'l04ok' + tr('f', 'e'), 330, 130, 0, (p, x) => { p.poly([[-140, -46], [140, -46], [140, 46], [-140, 46]], { s: '#2fa05c', lw: 12 }); label(x, tr('ACCEPTÉ', 'ACCEPTED'), 0, 4, 60, '#2fa05c', DISPLAY, 250); }); c.restore(); }); }
  },
  /** The slogan being torn, word after word, in big letters. */
  hud(b, race, _stage) {
    if (!poem || race.me.dig > 0) return; const age = race.t - poem.t, end = poem.done ? 1.5 : 1.1; if (age < 0 || age > end) return; const { k } = b, rows: string[] = []; for (const w of poem.w) { if (rows.length && (rows[rows.length - 1] + ' ' + w).length < 14) rows[rows.length - 1] += ' ' + w; else rows.push(w); } const a = Math.min(1, (end - age) * 4), z = 1 + Math.max(0, 0.14 - age) * 2.4; b.c.globalAlpha = a; rows.slice(-4).forEach((w, i, l) => b.text(w, b.W / 2, b.H * 0.235 + (i * 42 - (l.length - 1) * 12) * k, (i === l.length - 1 ? 44 * z : 40) * k, { f: poem!.done ? '#8ee06a' : i === l.length - 1 ? YELLOW : '#fff', w: b.W - 40 * k })); b.c.globalAlpha = 1;
  },
  event(e, stage) {
    const f = audio.fx, race = stage.race!, me = race.me, t = race.t, A = act(race), L = race.level; fresh(race);
    switch (e.k) {
      case 'mine:note': { const n = LULLABY[(e.a ?? 0) % LULLABY.length]; bell(60 + n, 0, 0.16); if (t - mute > 2.2 && (e.a ?? 0) % 3 === 1) { mute = t; say(e.x, e.y, t, pick(MUMBLE), 0.95); } return true; }
      case 'mine:snore': { const s = audio.studio(); s?.noise(0.5, 180, { to: 900, g: 0.4, q: 3 }); s?.tone(70, 0.45, { type: 'sawtooth', to: 130, g: 0.12 }); f.whoosh(); stage.shake = Math.max(stage.shake, 6); stage.burst(me.x, me.y - 20, 10, ['#fff', '#d6fff2'], 300, 6); return true; }
      case 'mine:enter':
        if (e.a === HUSH) { hushFor(6); stage.pop(tr('CHUUUT…', 'SHHHH…'), '#d6fff2', true); } else if (e.a === UP) { for (const i of [0, 1, 2]) say(me.x + [-110, 100, -20][i], me.y + 150 + i * 80, t + 0.12 * i, RISE[i], 1.1); } else if (e.a === GLADE) { stage.pop(me.rank === 1 ? tr('PREMIER DE CORTÈGE !', 'HEAD OF THE MARCH!') : tr('LA VOIE EST LIBRE !', 'ALL CLEAR!'), YELLOW, true); stage.confetti(); } return true;
      case 'mine:ring': { loudAgain(); for (let i = 0; i < 16; i++) bell(i % 2 ? 91 : 88, i * 0.055, 0.2); for (const [i, m] of [72, 67, 72].entries()) bell(m, 1 + i * 0.3, 0.26); stage.shake = 20; stage.flashIt(YELLOW, 0.6); stage.burst(e.x, e.y, 40, [YELLOW, '#fff', PINK], 620, 8, 1); stage.pop(tr('DRRRING !', 'RRRING!'), YELLOW, true); const who = e.a ? tr('OUPS… C’EST TOI !', 'OOPS… THAT WAS YOU!') : tr(`BRAVO, ${(e.s ?? '').toUpperCase()} !`, `NICE ONE, ${(e.s ?? '').toUpperCase()}!`), R = stage.race; window.setTimeout(() => { if (stage.race !== R || !R) return; stage.pop(who, e.a ? PINK : '#fff', true); f.growl(); }, 750); window.setTimeout(() => { if (stage.race === R && R) { stage.pop(tr('TOUT LE MONDE EN GRÈVE !', 'EVERYBODY ON STRIKE!'), '#ffb03c', true); f.whistle(); } }, 2100); return true; }
      case 'mine:slip': { const n = e.a ?? 1; f.perfect(); for (let i = 0; i <= Math.min(4, n); i++) bell(72 + UPWARDS[n - 1 + i], i * 0.06, 0.16); stage.shake = Math.max(stage.shake, 5 + n); stage.burst(me.x, me.y, 16 + n * 4, [GREEN, YELLOW, '#fff'], 380 + n * 30, 6, 1); stage.pop(bi(PRAISE[Math.min(PRAISE.length, n) - 1]), GREEN, true); return true; }
      case 'sequence': { const R = stage.race; if (e.r === me) window.setTimeout(() => { if (stage.race === R && me.mega > 0 && me.dig <= 0) stage.pop(tr('FONCE DANS LE TAS !', 'CHARGE RIGHT IN!'), YELLOW, true); }, 700); return false; }
      case 'slipped': return !e.a;
      case 'transe': if (e.r === me && A.off >= 0 && A.through < 0) { f.transe(); return true; } return false;
      case 'mine:found': found = t; f.burst(); stage.shake = 8; stage.flashIt('#fff', 0.35); stage.burst(me.x, me.y, 26, [GREEN, YELLOW, '#fff'], 420, 7, 1); stage.pop(tr('PASSAGE SECRET !', 'SECRET PASSAGE!'), YELLOW, true); return true;
      case 'mine:march': f.whistle(); stage.pop(tr('LA GRANDE MANIF !', 'THE GREAT MARCH!'), '#ffb03c', true); return true;
      case 'mine:rip': { const i = e.a ?? 0, q = RANKS[i], n = A.rips, s = audio.studio(), all = e.s === 'all'; s?.noise(0.22, 1500, { to: 6500, g: 0.5, q: 0.7 }); drum(1, true); bell(60 + UPWARDS[Math.min(10, n - 1)], 0, 0.22); bell(67 + UPWARDS[Math.min(10, n - 1)], 0.05, 0.12); stage.shake = Math.max(stage.shake, 5); stage.burst(e.x, e.y, 14, [CREAM, YELLOW, '#fff'], 420, 8, 1); if (!poem || poem.n !== q.n) poem = { n: q.n, w: [], t, done: false }; poem.w.push(bi(q.w)); poem.t = t; if (all) { poem.done = true; for (const [j, m] of [72, 76, 79, 84].entries()) bell(m, 0.08 + j * 0.07, 0.2); stage.shake = 9; stage.burst(e.x, e.y, 26, [GREEN, YELLOW, PINK, '#fff'], 560, 8, 1); } return true; }
      case 'mine:shove': f.bump(); f.slap(); stage.shake = Math.max(stage.shake, 9); stage.burst(e.x, e.y, 9, ['#fff', PINK], 260, 5); poem = null; say(e.x, e.y + 20, t, pick(SHOVED), 1.1); return true;
      case 'mine:bowl': case 'mine:dodge': f.boing(1); stage.shake = Math.max(stage.shake, 8); for (const s of [-1, 1]) flung.push({ x: e.x + s * 20, y: e.y, vx: s * (200 + Math.random() * 160), t, k: Math.floor(Math.random() * 4) }); if (e.k === 'mine:bowl' && t - mute > 0.5) { mute = t; say(e.x, e.y + 60, t, pick(VEXED), 1.1); } return true;
      case 'mine:through': poem = null; f.burst(); f.layer(1); hushFor(1); stage.shake = 24; stage.flashIt('#fff', 0.8); stage.burst(e.x, e.y, 60, [CREAM, YELLOW, PINK, GREEN, '#fff'], 780, 10, 1); return true;
      case 'pop': if (e.s === 'spike' && e.r === me) { f.pop(); f.boing(1 + (flung.length % 5)); stage.shake = Math.max(stage.shake, 7); stage.burst(e.x, e.y, 8, [L.world.look.danger, '#fff'], 320, 6); flung = flung.slice(-9); flung.push({ x: e.x, y: e.y, vx: (e.x > me.x ? 1 : -1) * (140 + Math.random() * 260), t, k: Math.floor(Math.random() * 4) }); if (t - mute > 0.55) { mute = t; say(e.x, e.y + 80, t, pick(VEXED), 1.15); } return true; } return false;
      case 'hit': if (e.r === me && (e.s === 'spike' || !e.s)) { poked = { x: me.x, y: me.y, t }; say(me.x + 30, me.y + 30, t, pick(A.asleep(me.y, t) ? PARDON : CROSS)); } return false;
      case 'bossstep': case 'bosswin': case 'bosslose': if (e.r === me && (e.s === 'goL' || e.s === 'goR')) { f.thud(); stamps = stamps.slice(-3); stamps.push({ s: e.s === 'goL' ? 1 : -1, t, a: (Math.random() - 0.5) * 0.5 }); } if (e.k === 'bosslose' && e.r && e.r !== me && t - mute > 1.6) { mute = t; say(e.x, e.y - 40, t, ['REFUSÉ !', 'DENIED!'], 0.9); } return false;
      case 'bosspop': { const s = race.duel.spots[e.a ?? 0]; if (s) signed.push({ u: s.u, v: s.v, t }); const q = audio.studio(); q?.noise(0.2, 3200, { to: 5200, g: 0.26, q: 4 }); f.ui(); return true; }
      case 'bosswarn': if (small(race.duel, race.duel.at)) f.laugh(); return false;
    }
    return e.k.startsWith('mine:');
  },
  tick(race, stage) {
    fresh(race); const A = act(race), me = race.me, t = race.t; if (A.off < 0 || A.through >= 0 || me.dig > 0) return; const n = Math.floor(t * 4); if (n === bars) return; bars = n; if (hushed(race)) return;
    const i = A.ahead(me), g = Math.max(0, Math.min(1, 1.15 - Math.max(0, A.rankY(Math.min(i, RANKS.length - 1)) - me.y) / 2400)); if (n % 4 !== 3) drum(g * 0.9, n % 4 < 1 || n % 4 === 2); else { drum(g * 0.7, false); } if (g > 0.4 && n % 4 === 0) stage.shake = Math.max(stage.shake, 3 * g);
  },
};
