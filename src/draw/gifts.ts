// Surprises on the track, and what they look like once unwrapped.
import { GIFT_TIME, type Gift } from '../../shared/gifts';
import type { Racer } from '../race';
import { DISPLAY, INK, Pen, sprite, type C2, type P } from './ink';
import { eyesOn } from './themes';

const WRAP: [string, string][] = [['#ff7aa8', '#ffe45c'], ['#5fd3f3', '#ff5d6c'], ['#ffc93c', '#8b5cf0'], ['#8ee06a', '#ff7aa8'], ['#b78bff', '#ffe45c']];
const BOX: P[] = [[-23, -17], [0, -20], [23, -17], [24, 3], [22, 22], [0, 25], [-22, 22], [-24, 3]], bow = (s: number): P[] => [[0, -19], [s * 7, -32], [s * 18, -30], [s * 15, -19]];
/** A little parcel, its ribbon, and a big question. The white edge of a sticker sets it apart from the scenery. */
export const parcel = (c: C2, i: number, boil: number) => { const k = ((i % WRAP.length) + WRAP.length) % WRAP.length; sprite(c, 'parcel' + k, 84, 92, boil, (p) => {
  const [a, b] = WRAP[k]; for (const q of [BOX, bow(-1), bow(1)]) p.shape(q, { f: '#fff', s: '#fff', lw: 13 }); p.shape(BOX, { f: a, lw: 3.4 }); p.limb([[-22, 13], [0, 16], [22, 13]], 3.4, b, 1.8);
  for (const s of [-1, 1]) p.shape(bow(s), { f: b, lw: 2.8 }); p.blob(0, -20, 5, 4.5, { f: b, lw: 2.4 }); p.blob(-14, -10, 4, 3, { f: '#fff', s: false, a: 0.75 });
  p.c.font = `27px ${DISPLAY}`; p.c.textAlign = 'center'; p.c.textBaseline = 'middle'; p.c.lineJoin = 'round'; p.c.lineWidth = 6; p.c.strokeStyle = INK; p.c.strokeText('?', 0, 1); p.c.fillStyle = '#fff'; p.c.fillText('?', 0, 1);
}); };

/** Turning beams, for whatever is worth grabbing. */
const fan = (x: C2, col: string, n: number, w0: number, a0: number, R: number) => { const g = x.createRadialGradient(0, 0, 12, 0, 0, R); g.addColorStop(0, col); g.addColorStop(1, col + '00'); x.fillStyle = g; for (let i = 0; i < n; i++) { const a = a0 + (i / n) * 6.283, w = i % 2 ? w0 * 0.65 : w0; x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(a - w) * R, Math.sin(a - w) * R); x.lineTo(Math.cos(a + w) * R, Math.sin(a + w) * R); x.fill(); } };
export const beams = (c: C2, col: string) => sprite(c, 'beams' + col, 170, 170, 0, (_, x) => fan(x, col, 9, 0.2, 0, 84), 0.5);
/** The light around a parcel: a glow and two sets of beams, painted once and for all, since it covers a lot of the screen. */
const halo = (c: C2) => sprite(c, 'halo', 144, 144, 0, (_, x) => { const g = x.createRadialGradient(0, 0, 8, 0, 0, 70); g.addColorStop(0, '#fff3a0'); g.addColorStop(0.45, '#fff3a099'); g.addColorStop(1, '#fff3a000'); x.fillStyle = g; x.fillRect(-72, -72, 144, 144); fan(x, '#ffffff', 9, 0.2, 0, 72); fan(x, '#ffc93c', 9, 0.15, 0.35, 66); }, 0.6);
const twinkle = (c: C2, s: number) => { c.scale(s, s); sprite(c, 'twinkle', 30, 30, 0, (_, x) => { x.fillStyle = '#fff'; x.beginPath(); for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4, r = i % 2 ? 3 : 14; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.fill(); }); };
/** A parcel up for grabs. It hovers well above the track, turns like a coin with a new wrapping on each side, and shines. `off`: this player already carries a power, so it is only a ghost. */
export function prize(c: C2, id: number, ph: number, t: number, boil: number, size: number, near: number, off: boolean) {
  const lift = 20 + Math.sin(t * 3.4 + ph) * 7, a = t * 2.5 + ph * 0.7, side = Math.floor(a / Math.PI + 0.5), face = Math.cos(a), wide = Math.max(0.36, Math.abs(face));
  c.save(); c.fillStyle = `rgba(32,18,63,${off ? 0.1 : 0.3})`; c.beginPath(); c.ellipse(0, 24, 21 - lift * 0.22, 7 - lift * 0.08, 0, 0, 7); c.fill(); c.restore();
  c.save(); c.translate(0, -lift); c.scale(size, size);
  if (off) { c.globalAlpha *= 0.3; c.scale(0.82, 0.82); parcel(c, id, boil); c.restore(); return; }
  const beat = 1 + Math.sin(t * 6 + ph) * 0.07 + near * 0.2; c.save(); c.scale(beat, beat); c.rotate(t * 1.3 + id); halo(c); c.restore();
  c.save(); c.rotate(Math.sin(t * 2.1 + ph) * 0.12); c.scale(wide * (1 + near * 0.12), 1 + near * 0.12); parcel(c, id + side, boil); if (wide < 0.75) { c.globalAlpha *= (0.75 - wide) * 0.9; c.fillStyle = '#fff'; c.beginPath(); c.roundRect(-24, -20, 48, 44, 5); c.fill(); } c.restore();
  for (let i = 0; i < 3; i++) { const f = (t * 1.3 + i / 3 + ph) % 1, n = Math.floor(t * 1.3 + i / 3 + ph) * 2.4 + i * 2.1; c.save(); c.translate(Math.cos(n) * 33, Math.sin(n) * 31); c.rotate(f * 1.5); twinkle(c, Math.sin(f * Math.PI) * 0.85); c.restore(); }
  c.restore();
}

const curl = (p: Pen, s: number, k: number) => p.shape(([[0, -2], [s * 9, -7], [s * 19, -4], [s * 27, -11], [s * 26, 0], [s * 15, 6], [s * 4, 4]] as P[]).map(([x, y]): P => [x * k, y * k]), { f: '#5a3320', lw: 2.2 });
/** Each power as a sticker, about 44 pixels wide. */
export function giftIcon(p: Pen, g: Gift) {
  switch (g) {
    case 'beans': p.shape([[-13, -12], [0, -15], [13, -12], [13, 15], [0, 18], [-13, 15]], { f: '#ff8a3c', lw: 2.8 }); p.blob(0, -13, 13, 4.5, { f: '#7a1f3d', lw: 2.4 }); p.blob(-4, 2, 4, 6, { f: '#c8325a', lw: 2, rot: 0.5 }); p.blob(5, 5, 4, 6, { f: '#c8325a', lw: 2, rot: -0.4 }); break;
    case 'duck': p.shape([[-17, 6], [-6, 0], [2, 4], [13, 0], [18, -6], [18, 9], [8, 17], [-9, 17]], { f: '#ffd23c', lw: 2.8 }); p.blob(-6, -7, 10, 10, { f: '#ffd23c', lw: 2.8 }); p.shape([[-14, -7], [-24, -5], [-14, -1]], { f: '#ff8a3c', lw: 2.2 }); p.dot(-8, -10, 2.3); break;
    case 'rocket': rocketBody(p, 0.62); break;
    case 'disco': p.line([[0, -22], [0, -13]], 2.6); p.blob(0, 3, 16, 16, { f: '#d8d0ff', lw: 2.8 }); for (const [x, y, f] of [[-6, -4, '#ff7aa8'], [5, -2, '#5fd3f3'], [-2, 6, '#ffe45c'], [8, 9, '#8ee06a'], [-9, 8, '#b78bff']] as const) p.poly([[x - 3, y - 3], [x + 3, y - 3], [x + 3, y + 3], [x - 3, y + 3]], { f, lw: 1.4 }); break;
    case 'coffee': p.line([[13, -2], [21, 0], [19, 9], [11, 10]], 3.4); p.shape([[-14, -7], [14, -7], [11, 14], [0, 17], [-11, 14]], { f: '#fff', lw: 2.8 }); p.blob(0, -7, 14, 4.5, { f: '#6b3f22', lw: 2.4 }); for (const x of [-5, 5]) p.line([[x, -14], [x + 3, -18], [x, -23]], 2.2); break;
    case 'hop': coil(p, 0, -14, 30, 10); p.limb([[-13, -17], [13, -17]], 4, '#ff5d6c', 2.4); p.limb([[-13, 17], [13, 17]], 4, '#8a7aa8', 2.4); break;
    case 'mini': p.shape([[-17, -17], [17, -17], [18, 18], [-18, 18]], { f: '#dff0ff', lw: 2.8 }); p.blob(0, 3, 11, 11, { f: '#5fb4f3', lw: 2.8 }); p.blob(-3, 0, 3, 3, { f: '#fff', s: false }); p.dot(-11, -12, 2, '#ff5d6c'); p.dot(-5, -12, 2, '#ffc93c'); break;
    case 'nursery': for (const [x, y] of [[-9, 4], [10, 3], [0, -8]]) { p.blob(x, y, 8, 9, { f: '#fff6e6', lw: 2.4 }); p.dot(x - 2.6, y - 1, 1.5); p.dot(x + 2.6, y - 1, 1.5); p.line([[x, y + 8], [x + 2, y + 13], [x - 1, y + 17]], 2.4); } break;
    case 'horn': p.shape([[-17, -4], [-4, -4], [15, -15], [15, 15], [-4, 5], [-17, 5]], { f: '#ffc93c', lw: 2.8 }); p.blob(15, 0, 4, 15, { f: '#e8963c', lw: 2.4 }); p.blob(-17, 0, 5, 7, { f: '#ff5d6c', lw: 2.4 }); break;
    case 'magnet': curl(p, 1, 0.86); curl(p, -1, 0.86); break;
  }
}
/** Nose cone, glossy body, rounded base: recognisable at a glance, sadly. */
function rocketBody(p: Pen, k: number) {
  const q = (l: number[][]) => l.map(([x, y]) => [x * k, y * k] as P);
  for (const s of [-1, 1]) p.shape(q([[s * 17, 14], [s * 31, 34], [s * 15, 33]]), { f: '#ff5d6c', lw: 2.8 });
  p.shape(q([[0, -46], [13, -30], [20, -6], [20, 28], [11, 37], [-11, 37], [-20, 28], [-20, -6], [-13, -30]]), { f: '#fff6f8', lw: 3.2 }); p.shape(q([[-19, 15], [19, 15], [19, 24], [-19, 24]]), { f: '#ffb3d0', lw: 2 }); p.blob(-9 * k, -20 * k, 3.4 * k, 9 * k, { f: '#ffd6e4', s: false, rot: 0.25 });
}
function coil(p: Pen, x: number, y: number, len: number, w: number) { const q: P[] = []; for (let i = 0; i <= 7; i++) q.push([x + (i % 2 ? w : -w), y + (i / 7) * len]); p.line(q, 6.4); p.line(q, 3, '#dfe6f5'); }

/** How strong a power still looks: it fades in, and blinks before it goes. */
const fading = (r: Racer, t: number) => (r.giftT < 1 && r.gift !== 'rocket' && Math.floor(t * 9) % 2 ? 0.45 : 1);
/** Behind the creature. The canvas is already on the racer, about 30 units around its body. */
export function wearUnder(c: C2, r: Racer, t: number, boil: number) {
  const g = r.gift; if (!g) return; const p = new Pen(c, 11, boil); c.save(); c.globalAlpha *= fading(r, t);
  if (g === 'disco') { for (let i = 0; i < 6; i++) { const a = t * 1.7 + (i * Math.PI) / 3; c.save(); c.globalAlpha *= 0.38; c.fillStyle = ['#ff7aa8', '#5fd3f3', '#ffe45c', '#8ee06a', '#b78bff', '#ff8a3c'][i]; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 74, a, a + 0.42); c.closePath(); c.fill(); c.restore(); } }
  if (g === 'duck') { p.blob(0, 6, 31, 25, { f: '#ffd23c', lw: 3.2 }); p.shape([[-9, 27], [0, 40], [9, 27]], { f: '#ffd23c', lw: 2.8 }); }
  if (g === 'hop') { const s = r.fly > 0 ? 34 : 18; for (const x of [-11, 11]) { coil(p, x, 14, s, 6); p.limb([[x - 8, 15 + s], [x + 8, 15 + s]], 3, '#ff5d6c', 2); } }
  if (g === 'magnet') { c.strokeStyle = '#ffe45c'; c.lineWidth = 3; for (let i = 0; i < 3; i++) { const f = 1 - ((t * 0.9 + i / 3) % 1); c.globalAlpha = 0.5 * Math.min(1, (1 - f) * 3) * fading(r, t); c.setLineDash([10, 9]); c.beginPath(); c.arc(0, 0, 30 + f * 60, 0, 7); c.stroke(); } c.setLineDash([]); }
  if (g === 'beans') for (let i = 0; i < 4; i++) { const f = (t * 2.2 + i / 4) % 1; c.globalAlpha = 0.75 * (1 - f); p.blob(Math.sin(i * 2.3 + t * 3) * 13, 34 + f * 46, 7 + f * 13, 6 + f * 11, { f: '#b9d94a', lw: 2 }); }
  c.restore();
}
/** On top of the creature. */
export function wearOver(c: C2, r: Racer, t: number, boil: number) {
  const g = r.gift; if (!g) return; const p = new Pen(c, 13, boil); c.save(); c.globalAlpha *= fading(r, t);
  switch (g) {
    case 'duck': p.limb([[-24, 13], [0, 23], [24, 13]], 8, '#ffd23c', 2.8); p.blob(23, -7, 10, 10, { f: '#ffd23c', lw: 2.8 }); p.shape([[30, -8], [41, -5], [30, -1]], { f: '#ff8a3c', lw: 2.2 }); p.dot(26, -10, 2.2); break;
    case 'disco': p.line([[0, -62], [0, -52]], 2.4); c.translate(0, -42); c.scale(0.72, 0.72); c.rotate(Math.sin(t * 3) * 0.2); giftIcon(p, 'disco'); break;
    case 'coffee': c.translate(23, -20 + Math.sin(t * 34) * 1.6); c.scale(0.62, 0.62); giftIcon(p, 'coffee'); break;
    case 'horn': { c.save(); c.translate(0, -34); c.rotate(-Math.PI / 2); c.scale(0.72, 0.72); giftIcon(p, 'horn'); c.restore(); const f = ((GIFT_TIME.horn - r.giftT) % 0.9) / 0.55; if (f < 1) { c.strokeStyle = '#fff'; c.lineCap = 'round'; for (let i = 0; i < 3; i++) { c.globalAlpha = 1 - f; c.lineWidth = 5; c.beginPath(); c.arc(0, -40, 18 + i * 14 + f * 42, -Math.PI * 0.78, -Math.PI * 0.22); c.stroke(); } } break; }
    case 'magnet': c.translate(0, 5); c.rotate(Math.sin(t * 7) * 0.07); for (const s of [-1, 1]) curl(p, s, 0.9); break;
    case 'nursery': c.translate(20, -26 + Math.sin(t * 9) * 2); p.line([[0, 20], [0, -10]], 2.6); p.shape([[0, -10], [22, -5], [0, 2]], { f: '#ff9eb5', lw: 2.4 }); break;
    default: break;
  }
  c.restore();
}
/** The rocket swallows its rider: only the eyes are left, very wide. */
export function ride(c: C2, t: number, boil: number) {
  const p = new Pen(c, 17, boil); for (const s of [-1, 0, 1]) p.poly([[s * 9 - 7, 34], [s * 10 + Math.sin(t * 43 + s) * 4, 78 + Math.sin(t * 31 + s * 2) * 9], [s * 9 + 7, 34]], { f: s ? '#ff8a3c' : '#ffe45c', lw: 2.6 });
  sprite(c, 'suppo', 80, 110, boil, (q) => { rocketBody(q, 1); q.blob(0, -3, 12.5, 11, { f: '#5fb4f3', lw: 2.8 }); eyesOn(q, 0, -3, 5.4, 4.6); });
}
