// What level 8 draws, plays and says by itself (see `Art` in draw/acts.ts): the jam and the backs one hops across, the Queen and her empty carpet, the big squeeze, and an Egg that shuts its doors.
import * as audio from '../../audio';
import type { Duel } from '../../boss';
import type { Art } from '../../draw/acts';
import { BODY, INK, Pen, sprite, type C2, type P } from '../../draw/ink';
import { dial, meter, pimples, shout, sign, streak, stripY, type Board } from '../../draw/siege';
import { eyesOn } from '../../draw/themes';
import { highest, lowest, project, put, X, Y, type View } from '../../draw/things';
import { someone } from '../../draw/tubes';
import { bi, tr, type Bi } from '../../i18n';
import { at, type Ent, type Folk, type Level } from '../../level';
import { standing, type Race } from '../../race';
import { ahead, ALLEY, BACK, CARPET, gapSide, HOME, JAM, QUEEN, SHIFT, special, SURGE, SWING, type Rush } from '../l08';

const GOLD = '#ffd45c', CREAM = '#fff6e6', VIOLET = '#8a5fd0', PINK = '#ff7dab', GREEN = '#8ee06a';
const rush = (race: Race) => race.act as Rush;
/** What people say when somebody squeezes past, and when somebody lands on their head. */
const OH: Bi[] = [['Hé ho !', 'Oi!'], ['Pardon ?!', 'Excuse me?!'], ['La file !', 'The queue!'], ['Mes orteils !', 'My toes!'], ['Quel culot !', 'The cheek!'], ['Oh !', 'Oh!'], ['Ça chatouille !', 'That tickles!'], ['Encore toi ?', 'You again?']];
const HEADS: Bi[] = [['MA TÊTE !', 'MY HEAD!'], ['AÏE !', 'OUCH!'], ['MON CHAPEAU !', 'MY HAT!']];
/** The Queen’s fanfare, one trumpet after the other. */
const FANFARE = [67, 67, 67, 72, 67, 72, 76, 72, 76, 79, 76, 79, 84, 88];
interface Said { x: number; y: number; t: number; s: Bi; big: number }
/** Hats in the air, whoever got squashed on the lens, and what is being said. */
interface Hat { x: number; y: number; vx: number; t: number; k: number }
let owner: Race | null = null, said: Said[] = [], hats: Hat[] = [], lens = { t: -9, k: 0 }, last: View | null = null, count = { n: 0, t: -9 }, turned = -9, mute = -9;
const fresh = (race: Race) => { if (owner === race) return; owner = race; said = []; hats = []; lens = { t: -9, k: 0 }; count = { n: 0, t: -9 }; turned = mute = -9; };
const say = (x: number, y: number, t: number, s: Bi, big = 1) => { said = said.filter((q) => t - q.t < 1.1).slice(-2); said.push({ x, y, t, s, big }); };
const pick = <T>(l: T[]) => l[Math.floor(Math.random() * l.length)];

// ------------------------------------------------------------------ on the floor
/** A shape painted across the track between two heights, `a0` to `a1` being shares of its width. */
function band(c: C2, v: View, L: Level, y0: number, y1: number, a0 = 0, a1 = 1) {
  const x = (y: number, u: number) => X(v, at(L.lo, y) + (at(L.hi, y) - at(L.lo, y)) * u), n = Math.max(1, Math.ceil((y1 - y0) / 60)); c.beginPath();
  for (let i = 0; i <= n; i++) { const y = y0 + ((y1 - y0) * i) / n; if (i) c.lineTo(x(y, a0), Y(v, y)); else c.moveTo(x(y, a0), Y(v, y)); } for (let i = n; i >= 0; i--) { const y = y0 + ((y1 - y0) * i) / n; c.lineTo(x(y, a1), Y(v, y)); } c.closePath(); c.fill();
}
const KINDS: Folk['k'][] = ['chubby', 'lacto', 'chubby', 'mucus', 'chubby'], ROW = 78, COL = 62;
/** Everybody who is stuck here, shoulder to shoulder, as far as the eye can see. They duck when somebody comes down on them. */
function jam(c: C2, v: View, race: Race, y0: number, y1: number, t: number) {
  const L = race.level, half = v.W / v.S / 2 + 40, hit = rush(race).bumps; c.fillStyle = '#5b2a5e'; band(c, v, L, y0, y1); let j = Math.ceil(y0 / ROW); for (; j * ROW < y1; j++) {
    const y = j * ROW, lo = at(L.lo, y) + 26, hi = at(L.hi, y) - 26, n = Math.max(1, Math.round((hi - lo) / COL)); for (let i = 0; i <= n; i++) {
      const id = Math.floor((Math.abs(Math.sin(j * 12.9898 + i * 78.233) * 43758.5453) % 1) * 997), x = lo + ((hi - lo) * i) / n + ((j & 1) - 0.5) * 26; if (Math.abs(x - v.camX) > half) continue; let low = 0; for (const b of hit) { const d = Math.hypot(b.x - x, b.y - y), q = t - b.t; if (q < 0.5 && d < 130) low = Math.max(low, (1 - q / 0.5) * (1 - d / 130)); }
      put(c, v, x + Math.sin(t * 5 + id) * 3, y + Math.sin(t * 6.4 + id * 1.3) * 4, 1.02 - low * 0.34, Math.sin(t * 3 + id) * 0.09 + low * 0.5, () => someone(c, { k: KINDS[id % 5], id, v: 1, round: false }, v.boil));
    }
  }
  c.fillStyle = '#2a1245'; c.globalAlpha = 0.34; band(c, v, L, y0, y1); c.globalAlpha = 1; // a step back, so that the backs and the racers stand out
}
function floor(c: C2, v: View, race: Race, t: number) {
  const L = race.level, a = lowest(v) - 70, b = highest(v) + 70, S = v.S; fresh(race); c.save();
  for (const z of rush(race).own) {
    const y0 = Math.max(a, z.y0), y1 = Math.min(b, z.y1); if (y0 >= y1) continue;
    if (z.n === JAM) jam(c, v, race, y0, y1, t);
    else if (z.n === CARPET) { // hers alone: a runner of velvet, gold all along, and petals thrown on it
      for (const [w, f] of [[0.34, INK], [0.325, GOLD], [0.29, VIOLET]] as const) { c.fillStyle = f; band(c, v, L, y0, y1, 0.5 - w, 0.5 + w); } c.fillStyle = '#a97bea'; for (let y = Math.floor(y0 / 240) * 240; y < y1; y += 240) band(c, v, L, Math.max(y0, y), Math.min(y1, y + 120), 0.21, 0.79);
      for (let i = Math.floor(y0 / 70); i * 70 < y1; i++) { const u = Math.abs(Math.sin(i * 12.99) * 43758.5) % 1, y = i * 70 + 20; if (y < y0) continue; put(c, v, at(L.lo, y) + (at(L.hi, y) - at(L.lo, y)) * (0.22 + u * 0.56), y, 1, i * 2.1 + Math.sin(t * 2 + i) * 0.3, () => { c.fillStyle = i % 3 ? '#ffd3ea' : '#ffe9a8'; c.beginPath(); c.ellipse(0, 0, 11, 6, 0, 0, 7); c.fill(); }); }
    } else if (z.n === SURGE) { if (race.me.dig > 0) continue; // folds of muscle, and a bright pocket right in front of each squeeze
      c.fillStyle = INK; c.globalAlpha = 0.12; for (let y = Math.floor(y0 / 130) * 130; y < y1; y += 130) if (y > z.y0) band(c, v, L, y, y + 46); c.globalAlpha = 1;
      for (let y = y0 - ahead(y0, t) - 1; y < y1 + 400; y += 1700) for (const [p, q, g] of [[-110, 190, 0.3], [-60, 130, 0.35]] as const) { const e = Math.max(z.y0, y + p), f = Math.min(z.y1, y + q); if (f <= e || f < a || e > b) continue; c.fillStyle = '#ffe45c'; c.globalAlpha = g; band(c, v, L, e, f); c.globalAlpha = 1; }
    } else if (z.n === SWING && rush(race).zone(race.me.y) === z) { // the whole floor blinks before it changes its mind
      const left = 2.7 - (t % 2.7); if (left < 0.9) { c.fillStyle = '#ffe45c'; c.globalAlpha = 0.22 + 0.22 * Math.sin(t * 26); band(c, v, L, y0, y1); } else if (t - turned < 0.35) { const q = (t - turned) / 0.35, y = race.me.y - 400 + q * 1500; c.fillStyle = '#fff'; c.globalAlpha = 0.6 * (1 - q); band(c, v, L, y, y + 160); } c.globalAlpha = 1;
    }
  }
  c.lineWidth = S; c.restore();
}

// ------------------------------------------------------------------ things
function thing(c: C2, v: View, _b: unknown, race: Race, e: Ent, t: number) {
  if (e.a === BACK) {
    let low = 0; for (const b of rush(race).bumps) if (b.ok && Math.hypot(b.x - e.x, b.y - e.y) < 90) { const q = t - b.t; if (q < 0.7) low = Math.exp(-q * 5) * Math.cos(q * 19); }
    const next = race.me.hop && Math.abs(race.me.hop.y1 - e.y) < 4 && race.me.y < e.y; put(c, v, e.x, e.y, 1.42, Math.sin(t * 2 + e.id) * 0.05, () => { c.fillStyle = 'rgba(18,8,40,.4)'; c.beginPath(); c.ellipse(5, 9, 40, 92, 0, 0, 7); c.fill(); c.scale(1 + low * 0.2, 1 - low * 0.14); someone(c, { k: 'giant', id: e.id, v: 1, round: false }, v.boil); });
    if (next) { const q = 1 + Math.sin(v.t * 16) * 0.06; for (const [w, s] of [[13, INK], [7, '#fff']] as const) { c.strokeStyle = s; c.lineWidth = w * v.S; c.beginPath(); c.ellipse(X(v, e.x), Y(v, e.y), 74 * q * v.S, 74 * q * v.S, 0, 0, 7); c.stroke(); } }
  } else if (e.a === QUEEN) queen(c, v, race, e, t);
  else { // a guard with a trumpet: tall hat, puffed cheeks, and a note that flies off
    const q = e.tt ? t - e.tt : 9, blow = q < 0.5 ? 1 - q / 0.5 : 0, s = e.x > race.level.cx(e.y) ? 1 : -1; put(c, v, e.x, e.y, 1.35 + blow * 0.18, -s * blow * 0.12, () => { c.scale(s, 1); sprite(c, 'l08horn' + (blow > 0.3 ? 1 : 0), 150, 140, v.boil, (p) => guard(p, true, blow > 0.3)); });
    if (q < 0.9) put(c, v, e.x - s * (60 + q * 70), e.y + 30 + q * 90, 1.4 * (1 - q * 0.6), Math.sin(q * 9) * 0.3, () => sprite(c, 'l08note', 50, 60, 0, (p) => { p.line([[6, 14], [6, -22], [20, -14]], 6, INK); p.blob(0, 15, 9, 7, { f: '#ffe45c', lw: 3 }); }));
  }
}
/** One of the Queen's guards, seen from the front. */
function guard(p: Pen, horn: boolean, loud: boolean) {
  p.shape([[-24, 58], [-27, 20], [-20, 2], [20, 2], [27, 20], [24, 58]], { f: '#5a6be8', lw: 4 }); for (const y of [16, 30, 44]) p.dot(0, y, 3.4, GOLD); p.blob(0, -6, 24, 19, { f: '#ffd3b8', lw: 4 }); eyesOn(p, 0, -9, 9, 5.4); if (loud) for (const s of [-1, 1]) p.blob(s * 17, 3, 9, 8, { f: PINK, lw: 2.6 });
  p.shape([[-24, -18], [-30, -44], [-18, -64], [18, -64], [30, -44], [24, -18], [0, -23]], { f: '#3a2350', lw: 4 }); p.line([[-22, -20], [0, -25], [22, -20]], 5, GOLD); if (!horn) { p.line([[-6, 4], [6, 4]], 3); return; }
  p.limb([[-6, 6], [-34, 4], [-46, 2]], 7, GOLD, 3); p.shape([[-44, -4], [-64, -18], [-67, 2], [-64, 22], [-44, 9]], { f: GOLD, lw: 4 });
}
/** The one everybody is waiting for: an Egg on a litter, a crown of fluffy cells, four porters, and no intention whatsoever of hurrying. */
function queen(c: C2, v: View, race: Race, e: Ent, t: number) {
  const q = t - rush(race).ouch, low = q < 1.4 ? Math.exp(-q * 3.4) * Math.cos(q * 17) : 0, sway = Math.sin(t * 3.2);
  for (const [x, y, k] of [[-215, 150, 0], [215, 150, 1], [-215, -140, 2], [215, -140, 3]] as const) put(c, v, e.x + x, e.y + y + Math.abs(Math.sin(t * 6.4 + k)) * 12, 1.5, 0, () => sprite(c, 'l08guard', 110, 150, v.boil + k, (p) => guard(p, false, false)));
  put(c, v, e.x, e.y, 1, sway * 0.03, () => {
    sprite(c, 'l08litter', 520, 400, 0, (p) => { for (const y of [-120, 120]) p.limb([[-236, y], [236, y]], 20, '#c98a4a', 5); p.shape([[-168, -152], [168, -152], [190, 0], [168, 158], [-168, 158], [-190, 0]], { f: VIOLET, lw: 7 }); p.shape([[-146, -130], [146, -130], [164, 0], [146, 136], [-146, 136], [-164, 0]], { f: '#a97bea', dots: '#8a5fd0', dr: 2, lw: 5 }); for (const x of [-168, 168]) for (const y of [-150, 154]) p.blob(x, y, 20, 20, { f: GOLD, lw: 5 }); });
    c.scale(1 + low * 0.24, 1 - low * 0.28); for (let i = 0; i < 18; i++) { const a = (i / 18) * 6.283 + t * 0.2, r = 132 + Math.sin(t * 5 + i) * 3; c.save(); c.translate(Math.cos(a) * r, Math.sin(a) * r); sprite(c, 'l08fluff' + (i % 3), 74, 74, v.boil + i, (p) => { p.blob(0, 0, 27, 27, { f: ['#ff9ec4', '#ffb3d0', '#ffe9a8'][i % 3], lw: 4 }); p.blob(-8, -9, 5, 7, { f: '#fff', s: false, a: 0.7, rot: 0.6 }); }); c.restore(); }
    const cross = q > 0 && q < 2; sprite(c, 'l08queen' + +cross, 290, 310, v.boil, (p) => {
      p.blob(0, 0, 124, 124, { f: '#ffc9a0', dots: '#f5a67c', dr: 2.2, lw: 7, n: 18, w: 0.012 }); for (const s of [-1, 1]) { p.blob(s * 40, 0, 26, 27, { f: '#fff', lw: 5 }); p.dot(s * 40 + (cross ? 0 : 7), cross ? 9 : -9, 11); if (cross) p.line([[s * 66, -36], [s * 18, -18]], 9); else { p.shape([[s * 12, 0], [s * 14, -22], [s * 40, -32], [s * 66, -22], [s * 68, 0], [s * 40, -8]], { f: '#c98af0', lw: 5 }); for (const k of [0, 1, 2]) p.line([[s * (56 + k * 6), -18 + k * 7], [s * (68 + k * 7), -28 + k * 7]], 4.5); } p.blob(s * 74, 38, 17, 10, { f: PINK, s: false, a: 0.7 }); }
      if (cross) p.shape([[-34, 46], [0, 38], [34, 46], [26, 78], [0, 86], [-26, 78]], { f: '#9c2a48', lw: 6 }); else p.shape([[-18, 54], [-6, 48], [0, 52], [6, 48], [18, 54], [0, 66]], { f: '#e0305a', lw: 4 });
      p.poly([[-58, -84], [-72, -138], [-34, -112], [0, -148], [34, -112], [72, -138], [58, -84]], { f: GOLD, lw: 7 }); for (const [x, y] of [[-72, -138], [0, -148], [72, -138]]) p.dot(x, y, 8, '#fff'); for (const [x, f] of [[-32, '#4fc9b0'], [0, PINK], [32, '#5a6be8']] as const) p.blob(x, -98, 8, 8, { f, lw: 3 });
    });
  });
}

// ------------------------------------------------------------------ the big squeeze, and what hangs across the alley
/** Two fat folds of muscle that close in from both banks and run along the track. */
function squeeze(c: C2, v: View, race: Race, t: number) {
  const z = rush(race).own.find((q) => q.n === SURGE); if (!z || race.me.dig > 0) return; const L = race.level, a = lowest(v) - 200, b = highest(v) + 200; if (z.y1 < a || z.y0 > b) return; const s0 = Math.max(a, z.y0);
  for (let y = s0 - ahead(s0, t); y < b; y += 1700) { if (y < z.y0 - 100 || y > z.y1 - 60 || y < a) continue;
    for (const s of [-1, 1]) for (const [dy, r, f] of [[-170, 74, '#e0567f'], [-55, 104, '#ff7d9f'], [60, 62, '#ff9ab5']] as const) { const yy = y + dy, x = s < 0 ? at(L.lo, yy) : at(L.hi, yy); put(c, v, x + s * 34, yy, 1 + Math.sin(t * 17 + dy) * 0.05, 0, () => sprite(c, 'l08fold' + r, r * 2.6, r * 2.6, v.boil, (p) => { p.blob(0, 0, r, r, { f, lw: 6, n: 14, w: 0.02 }); p.blob(-r * 0.3, -r * 0.35, r * 0.2, r * 0.3, { f: '#ffd3e0', s: false, rot: 0.6 }); })); }
    for (let i = 0; i < 5; i++) { const u = (i + 0.5) / 5, yy = y - 70 + Math.sin(u * 3.14) * 60, x = at(L.lo, yy) + (at(L.hi, yy) - at(L.lo, yy)) * u; put(c, v, x, yy + Math.sin(t * 9 + i) * 8, 1.5, 0, () => sprite(c, 'l08chev', 80, 60, 0, (p) => p.poly([[-30, 14], [0, -20], [30, 14], [30, 26], [0, -4], [-30, 26]], { f: '#fff', lw: 4 }))); }
  }
}
/** Washing lines from fold to fold: somebody lives here. */
function washing(c: C2, v: View, race: Race, t: number) {
  const z = rush(race).own.find((q) => q.n === ALLEY); if (!z) return; const L = race.level, a = Math.max(lowest(v), z.y0 + 300), b = Math.min(highest(v), z.y1 - 260);
  for (let i = Math.ceil(a / 620); i * 620 < b; i++) { const y = i * 620, x0 = at(L.lo, y) - 20, x1 = at(L.hi, y) + 20, dy = (i & 1 ? 1 : -1) * 34, mid = (x0 + x1) / 2; c.save(); c.lineCap = 'round'; for (const [w, s] of [[7, INK], [3, CREAM]] as const) { c.strokeStyle = s; c.lineWidth = w * v.S; c.beginPath(); c.moveTo(X(v, x0), Y(v, y - dy)); c.quadraticCurveTo(X(v, mid), Y(v, y - 26), X(v, x1), Y(v, y + dy)); c.stroke(); } c.restore();
    for (let k = 0; k < 4; k++) { const f = 0.14 + k * 0.24, x = x0 + (x1 - x0) * f, yy = y + dy * (f * 2 - 1) - 26 * 2 * f * (1 - f) - 24; put(c, v, x, yy, 1.05, Math.sin(t * 5 + k + i) * 0.16, () => { const n = (i + k) % 4; sprite(c, 'l08wash' + n, 60, 70, 0, (p) => { const col = ['#4fc9b0', '#ffd45c', '#5a6be8', '#ff9a4a'][n]; if (n === 0) p.shape([[-6, -26], [8, -26], [8, 4], [20, 14], [14, 24], [-6, 18]], { f: col, lw: 3.4 }); else if (n === 1) { p.shape([[-20, 14], [-16, -12], [0, -26], [16, -12], [20, 14], [0, 8]], { f: col, lw: 3.4 }); p.blob(0, -26, 6, 6, { f: '#fff', lw: 2.6 }); } else if (n === 2) p.poly([[-9, -26], [9, -26], [9, 24], [4, 18], [0, 25], [-4, 18], [-9, 24]], { f: col, lw: 3.4 }); else p.poly([[-20, -24], [-8, -26], [0, -20], [8, -26], [20, -24], [22, -8], [12, -10], [12, 20], [-12, 20], [-12, -10], [-22, -8]], { f: col, lw: 3.4 }); }); }); }
  }
}

// ------------------------------------------------------------------ the Egg: station master, and a master of doors
const squat = (b: { W: number; H: number }) => b.H < b.W * 1.9;
const isDoor = (m: string | null) => m === 'goL' || m === 'goR';
const coy = (race: Race) => { const d = race.duel; return isDoor(d.move) || (isDoor(d.was) && d.since < 0.32); };
/** How far shut the doors are, from 0 to 1, and where the gap is, from -1 to 1. */
function doors(d: Duel): { f: number; g: number } | null {
  const b = d.beat; if (d.on && special(b) && (d.phase === 'warn' || d.phase === 'act')) {
    const act = d.phase === 'act', side = gapSide(d, b!); if (!act) return { f: 0.62 * Math.min(1, d.t * 5), g: side }; if (!d.asks) return { f: Math.max(0, 1 - d.since / 0.25), g: side };
    const q = d.t / d.len, g = b!.n === SHIFT ? -side + 2 * side * Math.min(1, d.t / 0.26) : side; return { f: q < 0.86 ? 0.62 + 0.16 * q : 0.76 + 0.24 * Math.min(1, (q - 0.86) / 0.1), g };
  }
  if (isDoor(d.was) && d.since < 0.28) return { f: 1 - d.since / 0.28, g: d.was === 'goL' ? -1 : 1 }; return null;
}
/** One leaf: portholes with faces pressed against them, and a padded edge with stripes. */
const leaf = (c: C2, boil: number) => sprite(c, 'l08leaf', 460, 620, boil, (p, x) => {
  p.poly([[-222, -300], [206, -300], [206, 300], [-222, 300]], { f: '#ff8fb5', dots: '#f0709c', dr: 2.4, lw: 8 }); for (const y of [-190, 10]) { p.blob(20, y, 84, 74, { f: '#5b2a5e', lw: 7, n: 14, w: 0.01 }); x.save(); x.translate(20, y + 6); x.scale(1.6, 1.25); p.blob(0, 0, 36, 38, { f: y < 0 ? '#ffd98a' : '#ffb7a0', lw: 4 }); for (const s of [-1, 1]) { p.blob(s * 13, -8, 10, 12, { f: '#fff', lw: 3 }); p.dot(s * 13 + 3, -5, 4); } p.blob(0, 17, 12, 7, { f: '#9c2a48', lw: 3 }); x.restore(); p.line([[-34, y - 40], [-46, y]], 9, '#fff'); }
  p.poly([[168, -304], [222, -304], [222, 304], [168, 304]], { f: '#ffe45c', lw: 8 }); x.save(); x.beginPath(); x.rect(174, -298, 44, 596); x.clip(); x.fillStyle = INK; for (let y = -340; y < 320; y += 74) { x.beginPath(); x.moveTo(170, y + 36); x.lineTo(222, y); x.lineTo(222, y + 36); x.lineTo(170, y + 72); x.fill(); } x.restore();
});
function doorway(c: C2, v: View, race: Race) {
  const d = race.duel, q = doors(d); if (!q || race.me.dig <= 0) return; const L = race.level, cx = L.cx(L.len), y = L.len - 40, gap = q.g * 118, wide = 74 + (1 - q.f) * 330, S = v.S, warn = d.phase === 'warn';
  for (const s of [-1, 1]) { c.save(); c.translate(X(v, cx + gap + s * (wide + 222)), Y(v, y)); c.scale(-s * S, S); leaf(c, v.boil); c.restore(); }
  // The way out, in green, where the gap is right now
  if (q.f > 0.3) { const gx = X(v, cx + gap); c.save(); c.globalAlpha = (0.3 + 0.16 * Math.sin(v.t * 20)) * (warn ? 0.7 : 1); c.fillStyle = GREEN; c.fillRect(gx - 74 * S, Y(v, y + 304), 148 * S, 608 * S); c.restore(); }
}
/** Its cap, its whistle: a station master to the tips of its lashes. */
function uniform(c: C2, v: View, race: Race) {
  const L = race.level, y = L.len + 505, d = race.duel; if (y > highest(v) + 420 || race.me.fin !== null) return; const blow = d.on && d.phase === 'warn' && d.at === 0, hop = d.on && d.phase !== 'calm' ? Math.abs(Math.sin(v.t * 13)) * 8 : 0;
  put(c, v, L.cx(L.len), y + hop, 1, Math.sin(v.t * 1.7) * 0.03, () => sprite(c, 'l08cap', 420, 230, v.boil, (p) => { p.shape([[-150, 14], [-176, -46], [-118, -92], [0, -104], [118, -92], [176, -46], [150, 14], [0, -4]], { f: '#5a6be8', lw: 8 }); p.shape([[-146, 38], [-150, 8], [0, -14], [150, 8], [146, 38], [0, 20]], { f: '#3a2350', lw: 7 }); p.line([[-140, 24], [0, 4], [140, 24]], 7, GOLD); p.shape([[-128, 40], [0, 22], [128, 40], [92, 76], [0, 86], [-92, 76]], { f: '#20123f', lw: 6 }); p.line([[-84, 56], [0, 44], [60, 50]], 6, '#6a5a9a'); p.star(0, -48, 30, { f: GOLD, lw: 6, n: 8, in: 0.7 }); p.poly([[-8, -52], [8, -52], [8, -40], [-8, -40]], { f: INK, s: false }); }));
  if (blow) put(c, v, L.cx(L.len) + 10, L.len + 196, 1.5 + Math.sin(v.t * 40) * 0.08, -0.2, () => sprite(c, 'l08whistle', 110, 80, v.boil, (p) => { p.blob(12, 4, 24, 21, { f: '#c9cfe0', lw: 5 }); p.poly([[-40, -14], [8, -16], [8, 2], [-40, 2]], { f: '#c9cfe0', lw: 5 }); p.blob(13, 4, 9, 8, { f: INK, s: false }); for (const [x, y] of [[-20, -26], [4, -32], [28, -28]]) p.line([[x, y], [x + 5, y - 9]], 4.4, '#fff'); }));
}
/** They have all caught up, the Queen as well, and they want to get in. */
function mob(c: C2, v: View, race: Race) {
  const t0 = rush(race).mob; if (t0 < 0 || race.me.dig <= 0) return; const t = race.t, up = Math.min(1, (t - t0) / 0.7), out = race.me.fin === null ? 0 : Math.min(1, (t - race.me.fin) * 1.4), push = Math.pow(Math.max(0, Math.sin(t * 5.2)), 3) * 16, k = v.W / 400; if (up <= 0 || out >= 1) return;
  c.save(); c.translate(0, v.H + (1 - up * (1 - out)) * 130 * k - push * k); const n = 8; for (const row of [0, 1]) for (let i = 0; i < n; i++) { const id = i * 7 + row * 3 + 1; c.save(); c.translate(((i + 0.5 - row * 0.5) / (n - 1)) * v.W, (row ? 4 : -34) * k + Math.sin(t * 9 + i * 2 + row) * 5 * k); c.scale(k * 1.15, k * 1.15); c.rotate(Math.sin(t * 6 + i) * 0.12); someone(c, { k: KINDS[id % 5], id, v: 1, round: false }, v.boil); c.restore(); if (!row && i === 3) { c.save(); c.translate(v.W / 2, -26 * k); c.scale(k * 0.55, k * 0.55); c.rotate(Math.sin(t * 5) * 0.08); sprite(c, 'l08royal', 280, 260, v.boil, (p) => { p.blob(0, 20, 112, 104, { f: '#ffc9a0', dots: '#f5a67c', dr: 2.2, lw: 8, n: 18, w: 0.012 }); for (const s of [-1, 1]) { p.blob(s * 38, 4, 24, 25, { f: '#fff', lw: 6 }); p.dot(s * 34, -4, 10); p.line([[s * 64, -34], [s * 18, -18]], 9); } p.shape([[-26, 48], [0, 42], [26, 48], [18, 72], [-18, 72]], { f: '#9c2a48', lw: 6 }); p.poly([[-58, -64], [-72, -112], [-34, -88], [0, -122], [34, -88], [72, -112], [58, -64]], { f: GOLD, lw: 8 }); }); c.restore(); } } c.restore();
}

// ------------------------------------------------------------------ the fight, on the screen
const DOORS: Bi = ['LES PORTES !', 'THE DOORS!'], OTHER: Bi = ['CHANGEMENT DE QUAI !', 'PLATFORM CHANGE!'];
function badges(b: Board, d: Duel) {
  const n = d.combo.length, { c, k, t } = b, y = stripY(b), gap = Math.min(46, 320 / n) * k, x0 = b.W / 2 - ((n - 1) * gap) / 2; if (n < 2) return; c.fillStyle = INK; c.globalAlpha = 0.6; c.beginPath(); c.roundRect(x0 - 24 * k, y - 20 * k, (n - 1) * gap + 48 * k, 40 * k, 20 * k); c.fill(); c.globalAlpha = 1;
  d.combo.forEach((q, i) => {
    const done = i < d.at || (i === d.at && d.phase === 'act' && !d.asks && d.result === 'won'), now = i === d.at && !done, bad = now && d.result === 'lost' && d.phase === 'act', kind = special(q), z = (now ? 1.3 + Math.sin(t * 16) * 0.05 : 0.92) * k; c.save(); c.translate(x0 + i * gap, y); c.scale(z, z); c.lineCap = c.lineJoin = 'round';
    c.fillStyle = INK; c.beginPath(); c.arc(0, 0, 18, 0, 7); c.fill(); c.fillStyle = bad ? '#ff4f6d' : done ? GREEN : now ? '#ffe45c' : '#cfc6e6'; c.beginPath(); c.arc(0, 0, 15, 0, 7); c.fill(); c.strokeStyle = c.fillStyle = INK; c.lineWidth = 3.4;
    if (done) { c.beginPath(); c.moveTo(-6, 0); c.lineTo(-1.5, 5); c.lineTo(7, -5); c.stroke(); }
    else if (kind === SHIFT) { for (const s of [-1, 1]) { c.beginPath(); c.moveTo(-s * 9, s * 4.5); c.lineTo(s * 9, s * 4.5); c.moveTo(s * 4, s * 4.5 - 4.5); c.lineTo(s * 9, s * 4.5); c.lineTo(s * 4, s * 4.5 + 4.5); c.stroke(); } }
    else if (kind) { const s = q.m === 'goL' ? -1 : 1; c.fillRect(s < 0 ? -1 : -11, -10, 12, 20); c.beginPath(); c.moveTo(s * 11, 0); c.lineTo(s * 3.5, 0); c.moveTo(s * 7.5, -4.4); c.lineTo(s * 11.5, 0); c.lineTo(s * 7.5, 4.4); c.stroke(); } else sign(c, q.m);
    if (now && d.asks) { c.strokeStyle = '#ff4f6d'; c.lineWidth = 3.4; c.beginPath(); c.arc(0, 0, 18.5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0, 1 - d.t / d.len)); c.stroke(); } c.restore();
  });
}
function move(b: Board, race: Race, d: Duel): boolean {
  if (!d.on || !last || !d.combo.length) return false; const n = special(d.beat), me = race.me, m = d.move; if (!d.combo.some((q) => special(q))) return false; const { k, t } = b, [px, py] = project(last, ...(standing(race.level, { ...me, dig: 0.001, slip: 0 }).slice(0, 2) as P));
  if (d.asks && m === 'mash') meter(b, d.count / d.beat!.n, px, py, tr('À fond !', 'Flat out!'), '#ff4fa0'); else if (m === 'charge') { const need = d.beat!.n, full = me.brake >= need; meter(b, me.brake / (need * 2), px, py, full ? tr('Lâche !', 'Let go!') : tr('Recule…', 'Pull back…'), full ? GREEN : '#ffb03c', 0.5); } else if (!n) dial(b, race, px, py);
  pimples(b, d); if (n && (d.phase === 'warn' || d.asks)) {
    const y = stripY(b) + 50 * k, late = n === SHIFT, jump = late && d.asks; b.text(bi(late ? OTHER : DOORS), b.W / 2, y, ((late ? 32 : 44) + Math.sin(t * 22) * 1.6) * k, { f: jump ? '#ff8fb5' : '#ffe45c', w: b.W - 30 * k });
    if (d.asks) { const s = gapSide(d, d.beat!), x = b.W / 2 + s * 118 * last.S, yy = b.H * (squat(b) ? 0.6 : 0.63) + Math.sin(t * 14) * 5 * k; b.c.save(); b.c.translate(x, yy); b.c.scale(s * k * 0.8, k * 0.8); sprite(b.c, 'l08way', 150, 120, b.boil, (p) => p.poly([[-54, -17], [8, -17], [8, -42], [58, 0], [8, 42], [8, 17], [-54, 17]], { f: GREEN, lw: 7 })); b.c.restore(); }
  } else if (!n) shout(b, d, me);
  badges(b, d); streak(b, d); return true;
}

export const art: Art = {
  coy, floor, thing, move,
  under(c, v, race, t) { fresh(race); last = v; squeeze(c, v, race, t); uniform(c, v, race); },
  over(c, v, race, t) {
    const me = race.me, L = race.level, A = rush(race); washing(c, v, race, t);
    // Hats that lost their owner
    hats = hats.filter((h) => t - h.t < 0.9 && t >= h.t); for (const h of hats) { const q = (t - h.t) / 0.9; put(c, v, h.x + h.vx * q, h.y + 520 * q + Math.sin(q * 3.14) * 60, 1.2 + Math.sin(q * 3.14) * 0.8, q * 13 * Math.sign(h.vx), () => sprite(c, 'l08hat' + h.k, 60, 50, 0, (p) => { p.shape([[-20, 14], [-15, -10], [0, -20], [15, -10], [20, 14], [0, 8]], { f: ['#4fc9b0', '#ff9a4a', '#5a6be8', VIOLET][h.k], lw: 3.4 }); p.blob(0, -20, 6, 6, { f: '#fff', lw: 2.6 }); })); }
    // What people think of all this
    for (const s of said) { const age = t - s.t; if (age < 0 || age > 1.1) continue; const w = bi(s.s), z = Math.min(1, age * 9) * Math.min(1, (1.1 - age) * 6) * Math.max(1, v.fat) * s.big; if (z <= 0.02) continue; const lim = v.W / 2 / v.S - 70, x = Math.max(v.camX - lim, Math.min(v.camX + lim, s.x)); put(c, v, x, s.y + 62, z, 0, () => { c.font = `800 18px ${BODY}`; const q = c.measureText(w).width / 2 + 12; new Pen(c, 5, v.boil).shape([[-q, -16], [0, -20], [q, -16], [q, 12], [9, 15], [0, 27], [-7, 15], [-q, 12]], { f: '#fffaf0', lw: 3 }); c.fillStyle = INK; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(w, 0, -2); }); }
    // One more, and one more: right next to the head, never in the way
    const up = !!me.hop && A.backs > 1, tally = up ? A.backs : A.chain; if (tally > 1 && me.dig <= 0) { const n = tally, age = t - count.t, z = (1 + Math.max(0, 0.16 - age) * 4) * (0.9 + Math.min(10, n) * 0.05) * v.fat, col = n > 9 ? '#ff7dab' : n > 4 ? '#ffb03c' : '#ffe45c', side = X(v, me.x) > v.W * 0.72 ? -1 : 1; put(c, v, me.x + side * 78 * v.fat, me.y + 18 + me.z * 0.6, z, Math.sin(t * 20) * 0.03, () => { c.globalAlpha = up ? 1 : Math.min(1, Math.max(0, A.left - t) * 3 + 0.15); c.font = '30px Shrikhand, Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = 8; c.strokeText('×' + n, 0, 0); c.fillStyle = col; c.fillText('×' + n, 0, 0); c.globalAlpha = 1; }); }
    // The Queen has her say. Once.
    const zq = A.own.find((q) => q.n === JAM); if (zq && me.dig <= 0) { const y = zq.y1 - 160; if (y > lowest(v) - 200 && y < highest(v) + 100) { const cross = t - A.ouch < 1.6, s = cross ? tr('OH !!!', 'OOOH!!!') : tr('POUSSEZ PAS !', 'NO PUSHING!'); put(c, v, L.cx(y), y + 208, (cross ? 1.7 : 1.25) + Math.sin(t * 8) * 0.05, 0, () => { c.font = `800 26px ${BODY}`; const q = c.measureText(s).width / 2 + 18; new Pen(c, 6, v.boil).shape([[-q, -24], [0, -29], [q, -24], [q, 18], [12, 22], [0, 40], [-10, 22], [-q, 18]], { f: '#fffaf0', lw: 4 }); c.fillStyle = INK; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, 0, -2); }); } }
    doorway(c, v, race); mob(c, v, race);
    // Somebody met the lens. They slide down it, slowly, with dignity.
    const g = t - lens.t; if (g >= 0 && g < 1.5) { const k = v.W / 400, hit = Math.min(1, g * 9), down = Math.max(0, g - 0.45); c.save(); c.translate(v.W * 0.68, v.H * 0.3 + down * down * 420 * k); c.scale(k * 3.1 * hit * (1 + Math.max(0, 0.2 - g)), k * 2.5 * hit); c.rotate(0.25 + down * 0.2); sprite(c, 'l08lens' + lens.k, 120, 120, 0, (p) => { const f = ['#ffd98a', '#ffb7a0', '#cdea7a'][lens.k]; for (const [x, y] of [[-42, -18], [44, -22], [-38, 30], [40, 28]]) { p.limb([[0, 6], [x, y]], 9, f, 2); p.blob(x, y, 9, 8, { f, lw: 2 }); } p.blob(0, 0, 36, 33, { f, lw: 2.4 }); p.blob(-13, -8, 13, 11, { f: '#fff', lw: 2 }); p.blob(14, -9, 10, 13, { f: '#fff', lw: 2 }); p.dot(-10, -4, 3); p.dot(12, -13, 3); p.shape([[-16, 12], [0, 8], [17, 13], [10, 24], [-12, 23]], { f: '#9c2a48', lw: 2 }); p.blob(4, 18, 9, 5, { f: PINK, lw: 1.6 }); }, 2); c.restore(); }
    // First in: the doors shut behind, and everybody else can wait for the next one.
    const won = me.fin === null ? -1 : t - me.fin - 1; if (won > 0) { const y = standing(L, me)[1], z = Math.min(1, won * 5) * (1 + Math.max(0, 0.3 - won) * 0.8); put(c, v, L.cx(L.len), y - 190, z * 1.25, Math.sin(v.t * 3) * 0.03, () => { new Pen(c, 9, v.boil).poly([[-160, -48], [160, -48], [160, 48], [-160, 48]], { f: '#5a6be8', lw: 7 }); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#ffe45c'; c.font = `800 40px ${BODY}`; c.fillText(tr('COMPLET !', 'FULL!'), 0, -14); c.fillStyle = '#fff'; c.font = `800 19px ${BODY}`; c.fillText(tr('Prenez l’Ovule suivant.', 'Please take the next Egg.'), 0, 24); }); }
  },
  event(e, stage) {
    const f = audio.fx, race = stage.race!, me = race.me, t = race.t, note = (m: number, d = 0.16, g = 0.13) => { const s = audio.studio(); if (s) { s.tone(s.hz(m), d, { type: 'sawtooth', g }); s.tone(s.hz(m - 12), d, { type: 'square', g: g * 0.4 }); } };
    switch (e.k) {
      case 'squeeze': return true;
      case 'mine:graze': { const n = e.a ?? 1; count = { n, t }; f.squeeze(e.s ?? ''); if (n > 1) f.baby(Math.min(10, n)); stage.burst((e.x + me.x) / 2, e.y, 3 + Math.min(6, n), n > 4 ? ['#ffe45c', '#ff7dab', '#fff'] : ['#fff'], 190 + n * 14, 4); if (t - mute > 1.2 && Math.random() < 0.45) { mute = t; say(e.x, e.y, t, pick(OH)); } if (Math.random() < 0.3 && e.s === 'chubby') hats.push({ x: e.x, y: e.y, vx: (e.x - me.x) * 5, t, k: n % 4 }); if (n === 5 || n === 6) stage.pop(tr('ANGUILLE !', 'SLIPPERY!'), '#ffe45c'); else if (n === 10 || n === 11) stage.pop(tr('INSAISISSABLE !', 'UNTOUCHABLE!'), '#ff7dab', true); return true; }
      case 'mine:sandwich': count = { n: e.a ?? 2, t }; f.squeeze('giant'); f.perfect(); f.baby(Math.min(10, e.a ?? 2)); stage.shake = Math.max(stage.shake, 7); stage.burst(me.x, me.y, 18, ['#ffe45c', '#ff7dab', '#fff'], 340, 6, 1); stage.pop(tr('EN SANDWICH !', 'SANDWICHED!'), '#ffb03c', true); return true;
      case 'mine:over': return true;
      case 'ramp': if (e.r !== me) return true; f.boing(1); stage.shake = 6; stage.burst(e.x, e.y, 10, ['#ffe45c', '#fff'], 300, 5); return true;
      case 'mine:back': { const n = e.a ?? 1; f.boing(Math.min(12, n)); if (n > 1) f.baby(Math.min(10, n)); stage.shake = Math.max(stage.shake, 5 + Math.min(6, n)); stage.burst(e.x, e.y, 8 + n, ['#ffe45c', '#ff5d8f', '#fff'], 280 + n * 16, 5, 1); count = { n, t }; if (n === 4) stage.pop(tr('DOS À DOS !', 'BACK TO BACK!'), '#ffe45c', true); else if (n === 9) stage.pop(tr('SANS TOUCHER LE SOL !', 'FEET NEVER TOUCH THE FLOOR!'), '#ffb03c', true); else if (n === 14) stage.pop(tr('ROI DU BOND !', 'KING OF THE BOUNCE!'), '#ff7dab', true); return true; }
      case 'mine:head': f.bump(); f.squeeze('chubby'); stage.shake = 6; say(me.x, me.y - 30, t, pick(HEADS), 1.2); hats.push({ x: me.x, y: me.y, vx: 160, t, k: 1 }, { x: me.x, y: me.y, vx: -190, t, k: 2 }); return true;
      case 'land': if (e.r === me && !e.a) { f.land(0); stage.shake = Math.max(stage.shake, 5); return true; } return false;
      case 'crash': if (e.r === me && t - lens.t > 5) { lens = { t, k: Math.floor(Math.random() * 3) }; f.slap(); } return false;
      case 'mine:enter':
        if (e.a === JAM) { f.whistle(); stage.shake = 10; stage.pop(tr('PAR-DESSUS !', 'OVER THE TOP!'), '#ffe45c', true); } else if (e.a === SWING) { f.door(); stage.pop(tr('ÇA CHANGE DE SENS !', 'THEY KEEP TURNING ROUND!'), '#8fe3ff', true); }
        else if (e.a === HOME) { f.whistle(); stage.pop(tr('TOUT LE MONDE RENTRE !', 'EVERYBODY GOES HOME!'), '#a9b8ff', true); } else if (e.a === SURGE) { f.surf(); stage.shake = 14; stage.pop(tr('LA GRANDE POUSSÉE !', 'THE BIG SQUEEZE!'), '#ff9ab5', true); } return true;
      case 'mine:soon': { for (const [i, m] of [79, 75].entries()) window.setTimeout(() => note(m, 0.22, 0.1), i * 170); return true; }
      case 'mine:turn': turned = t; f.flip(); stage.shake = Math.max(stage.shake, 6); return true;
      case 'mine:queen': f.boing(1); f.burst(); f.leap(); stage.shake = 26; stage.flashIt(GOLD, 0.6); stage.burst(e.x, e.y, 60, [GOLD, '#ff9ec4', '#fff', VIOLET], 760, 10, 1); return true;
      case 'mine:toot': note(FANFARE[(e.a ?? 0) % FANFARE.length], (e.a ?? 0) > 11 ? 0.5 : 0.16); return true;
      case 'mine:surf': f.surf(); stage.shake = Math.max(stage.shake, 9); stage.burst(e.x, e.y - 20, 20, ['#fff', '#ff9ab5', '#ffe45c'], 360, 6); stage.pop(tr('ÇA POUSSE !', 'HERE WE GO!'), '#ffe45c', true); return true;
      case 'mine:mob': f.whistle(); f.laugh(); stage.shake = 16; stage.pop(tr('ILS ARRIVENT TOUS !', 'HERE THEY ALL COME!'), '#ffb03c', true); return true;
      case 'bosslose': if (isDoor(e.s ?? '')) f.clack(); return false;
    }
    return e.k.startsWith('mine:');
  },
};
