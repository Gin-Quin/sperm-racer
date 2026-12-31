// Scenery of the twelve places and of the five circuits: far silhouettes, locals living in the walls, litter on the floor, shape of the banks.
import { n2 } from '../../shared/rng';
import { tr, type Bi } from '../i18n';
import { DISPLAY, INK, type Pen, type P } from './ink';

const TAU = Math.PI * 2;
const flat = (f: string) => ({ f, s: false as const });
type Flat = (p: Pen, a: string, d: string) => void;
type Local = (p: Pen) => void;
export interface Scenery { /** Far silhouettes, no ink, so that they stay behind the action. */ deco: Flat[]; /** Small things scattered on the floor. */ litter: Flat[]; locals: Local[]; /** Relief of the banks, in units. */ wave: (q: number) => number; /** What the locals shout, instead of the usual cheers. */ cheers?: Bi[]; /** The locals watch without a word. */ hush?: boolean }

export function eyesOn(p: Pen, x: number, y: number, d: number, r = 4, look = 0) { for (const s of [-1, 1]) { p.blob(x + s * d, y, r, r * 1.1, { f: '#fff', lw: Math.max(1.2, r * 0.45) }); p.dot(x + s * d + look * r * 0.4, y, r * 0.45); } }
const smile = (p: Pen, x: number, y: number, w: number, lw = 2.2) => p.line([[x - w, y], [x, y + w * 0.55], [x + w, y]], lw);
const frac = (v: number) => v - Math.floor(v);

export const SCENERY: Scenery[] = [
  { // 0 — crowd
    wave: (q) => 13 * Math.abs(Math.sin(q / 34)),
    deco: [
      (p, a) => { for (const [x, y, r] of [[-34, 6, 26], [0, -12, 36], [36, 6, 26], [0, 18, 34]]) p.blob(x, y, r, r * 0.8, flat(a)); },
      (p, a, d) => { p.shape([[-60, 0], [-40, -44], [0, -60], [40, -44], [60, 0], [30, -8], [0, 0], [-30, -8]], flat(a)); p.line([[0, -4], [0, 70]], 6, a); p.shape([[-20, -4], [-14, -46], [0, -58], [14, -46], [20, -4], [0, 0]], flat(d)); },
      (p, a, d) => { for (let i = 0; i < 5; i++) { p.line([[-64 + i * 32, -30 + Math.abs(i - 2) * -6], [-40 + i * 32, -28]], 3, a); p.poly([[-60 + i * 30, -30], [-40 + i * 30, -30], [-50 + i * 30, 0]], flat(i % 2 ? d : a)); } },
      (p, a, d) => { for (let i = 0; i < 6; i++) { const x = -60 + i * 24, y = 20 - (i % 2) * 18; p.blob(x, y, 14, 18, flat(i % 2 ? d : a)); p.line([[x, y + 14], [x + 4, y + 40], [x - 3, y + 62]], 5, i % 2 ? d : a); } },
    ],
    litter: [
      (p, a) => { for (const [x, y] of [[-10, 22], [10, 2], [-8, -20]]) { p.blob(x, y, 6, 9, flat(a)); p.blob(x, y - 12, 3.4, 3, flat(a)); } },
      (p, a, d) => { for (let i = 0; i < 7; i++) p.poly([[-30 + n2(i, 1) * 60, -28 + n2(i, 2) * 56], [-24 + n2(i, 1) * 60, -26 + n2(i, 2) * 56], [-27 + n2(i, 1) * 60, -18 + n2(i, 2) * 56]], flat(i % 2 ? a : d)); },
    ],
    locals: [
      (p) => { p.blob(0, 6, 16, 18, { f: '#ffc93c', lw: 2.6 }); eyesOn(p, 0, 2, 6); p.blob(0, 13, 5, 4, { f: '#7a2140', lw: 2 }); p.line([[-14, 2], [-24, -14]], 2.6); p.line([[14, 2], [24, -14]], 2.6); },
      (p) => { p.line([[0, 30], [0, -8]], 3); p.poly([[-24, -24], [24, -26], [24, -6], [-24, -4]], { f: '#fff6e6', lw: 2.6 }); p.c.fillStyle = INK; p.c.font = `15px ${DISPLAY}`; p.c.textAlign = 'center'; p.c.fillText('GO!', 0, -9); },
      (p) => { p.blob(-9, 8, 12, 15, { f: '#7fd8d4', lw: 2.6 }); p.blob(12, 12, 11, 12, { f: '#ff9ec4', lw: 2.6 }); eyesOn(p, -9, 4, 4.5, 3.2); eyesOn(p, 12, 9, 4.5, 3.2); smile(p, -9, 13, 4, 2); smile(p, 12, 17, 4, 2); },
    ],
  },
  { // 1 — acid marsh
    wave: (q) => 6 + 6 * Math.sin(q / 23) + 5 * Math.sin(q / 61),
    deco: [
      (p, a, d) => { for (const [x, y, r] of [[-30, 20, 30], [22, -10, 40], [-20, -50, 18], [50, 50, 14]]) { p.blob(x, y, r, r, flat(a)); p.blob(x - r * 0.3, y - r * 0.3, r * 0.3, r * 0.3, flat(d)); } },
      (p, a, d) => { for (let i = -3; i <= 3; i++) p.blob(i * 13, -Math.abs(i) * -7, 11, 40, { ...flat(i % 2 ? a : d), rot: i * 0.32 }); p.blob(0, 40, 62, 12, flat(a)); },
      (p, a, d) => { p.poly([[-26, 80], [-18, -30], [18, -30], [26, 80]], flat(a)); for (const [x, y, r] of [[0, -50, 18], [16, -72, 13], [-4, -88, 9]]) p.blob(x, y, r, r, flat(d)); },
      (p, a, d) => { for (let i = 0; i < 6; i++) { const x = -50 + i * 20; p.line([[x, 80], [x + 6, 10], [x - 4 + i * 3, -30 - (i % 3) * 18]], 7, i % 2 ? d : a); p.blob(x - 4 + i * 3, -36 - (i % 3) * 18, 7, 15, flat(i % 2 ? a : d)); } },
    ],
    litter: [
      (p, a, d) => { p.blob(0, 0, 24, 17, flat(a)); p.poly([[0, 0], [28, -9], [28, 6]], flat(d)); },
      (p, a, d) => { for (const [x, y, r] of [[-14, 10, 9], [6, -12, 12], [18, 14, 6], [-18, -16, 5]]) { p.blob(x, y, r, r, { s: a, lw: 3 }); p.dot(x - r * 0.3, y - r * 0.3, r * 0.25, d); } },
    ],
    locals: [
      (p) => { p.blob(0, 2, 20, 16, { f: '#b9e24a', lw: 2.6 }); p.line([[-10, 0], [-6, 2], [-2, 0]], 2.2); p.line([[2, 0], [6, 2], [10, 0]], 2.2); p.blob(0, 9, 4, 3, { f: '#5c7a1a', lw: 2 }); },
      (p) => { p.limb([[0, 30], [2, 10], [-2, -4]], 7, '#ffd9a0', 2.4); p.shape([[-24, -2], [-16, -22], [0, -28], [16, -22], [24, -2], [0, 2]], { f: '#ff8a3c', lw: 2.6 }); for (const [x, y] of [[-10, -12], [4, -18], [12, -8]]) p.dot(x, y, 3, '#fff0d0'); },
      (p) => { for (const [x, y, r] of [[-10, 10, 11], [9, 2, 14], [-6, -14, 7]]) { p.blob(x, y, r, r, { f: '#e6f27c', lw: 2.4 }); p.dot(x - r * 0.3, y - r * 0.3, r * 0.22, '#fff'); } },
    ],
  },
  { // 2 — slime forest
    wave: (q) => 16 * Math.pow(frac(q / 74), 2),
    deco: [
      (p, a, d) => { p.line([[0, 90], [-5, 30], [0, -20]], 15, a); for (const [x, y, r] of [[-34, -24, 28], [32, -30, 30], [0, -54, 36]]) p.blob(x, y, r, r * 0.85, flat(a)); for (const [x, y] of [[-30, -10], [26, -20], [2, -48]]) p.blob(x, y, 7, 9, flat(d)); },
      (p, a, d) => { for (let i = -2; i <= 2; i++) p.shape([[i * 28 - 9, -90], [i * 28 + 9, -90], [i * 28 + 7, 10 + ((i * 37) % 40)], [i * 28, 44 + ((i * 37) % 40)], [i * 28 - 7, 10 + ((i * 37) % 40)]], flat(i % 2 ? a : d)); },
      (p, a, d) => { p.blob(0, 0, 44, 58, flat(a)); p.blob(0, 6, 26, 36, flat(d)); p.line([[0, -58], [0, -90]], 4, a); },
      (p, a, d) => { for (const [x, y, s] of [[-30, 20, 1], [20, -20, 1.5], [44, 50, 0.8]]) p.shape([[x, y - 34 * s], [x + 16 * s, y], [x, y + 18 * s], [x - 16 * s, y]], flat(s > 1 ? d : a)); },
    ],
    litter: [
      (p, a, d) => { for (const s of [-1, 0, 1]) p.shape([[0, 20], [s * 20 - 5, -4], [s * 26, -22 - (s ? 0 : 8)], [s * 20 + 5, -2]], flat(s ? a : d)); },
      (p, a, d) => { p.shape([[-20, 2], [-12, -14], [0, -19], [12, -14], [20, 2], [0, 6]], flat(d)); p.line([[0, 4], [0, 22]], 7, a); },
    ],
    locals: [
      (p) => { p.line([[0, -32], [0, -16]], 2.6); p.shape([[-13, -14], [13, -14], [16, 12], [0, 20], [-16, 12]], { f: '#ffd166', lw: 2.6 }); eyesOn(p, 0, -1, 5.5, 3.4); },
      (p) => { p.shape([[-20, 24], [-18, -10], [0, -26], [18, -10], [20, 24]], { f: '#c9fff0', lw: 2.6 }); eyesOn(p, 0, -4, 7); smile(p, 0, 10, 5); },
      (p) => { for (const s of [-1, 0, 1]) { p.limb([[s * 6, 28], [s * 12, 4], [s * 15, -10]], 5, '#2bb59a', 2); p.blob(s * 15, -16, 7, 9, { f: s ? '#ff8fa8' : '#ffd166', lw: 2.2 }); } },
    ],
  },
  { // 3 — night patrol
    wave: (q) => 12 * Math.abs(Math.sin(q / 52)),
    deco: [
      (p, a, d) => { p.poly([[-70, 95], [-70, -20], [-30, -20], [-30, -60], [14, -60], [14, 0], [62, 0], [62, 95]], flat(a)); for (let i = 0; i < 12; i++) { const x = -60 + (i % 3) * 44, y = -40 + Math.floor(i / 3) * 32; p.poly([[x, y], [x + 12, y], [x + 12, y + 16], [x, y + 16]], n2(i, 4) > 0.45 ? flat(d) : { ...flat('#ffe45c'), a: 0.35 }); } },
      (p, a, d) => { p.blob(0, 0, 52, 52, flat(d)); p.blob(18, -10, 46, 48, flat(a)); },
      (p, a, d) => { p.line([[0, 92], [0, -40]], 7, a); p.shape([[-20, -40], [-14, -66], [14, -66], [20, -40]], flat(d)); p.poly([[-20, -38], [20, -38], [56, 80], [-56, 80]], { ...flat('#ffe45c'), a: 0.07 }); },
      (p, _a, d) => { for (let i = 0; i < 7; i++) p.star(-60 + n2(i, 1) * 120, -70 + n2(i, 2) * 140, 5 + n2(i, 3) * 8, { ...flat(d), n: 4, in: 0.3 }); },
    ],
    litter: [
      (p, a, d) => { p.poly([[-16, 20], [16, 20], [5, -20], [-5, -20]], flat(a)); p.poly([[-10, 6], [10, 6], [8, -4], [-8, -4]], flat(d)); },
      (p, a, d) => { p.blob(0, 0, 26, 13, flat(a)); p.blob(-7, -2, 10, 4, flat(d)); },
    ],
    locals: [
      (p) => { p.poly([[-18, 26], [-18, -18], [18, -18], [18, 26]], { f: '#ffe45c', lw: 2.8 }); p.line([[0, -18], [0, 26]], 2.4); p.line([[-18, 4], [18, 4]], 2.4); p.blob(-8, 14, 6, 7, { f: '#231b52', lw: 1.6 }); },
      (p) => { p.poly([[-17, -24], [17, -22], [16, 24], [-18, 22]], { f: '#fff6e6', lw: 2.6 }); p.blob(0, -4, 7, 9, { f: '#ff7aa8', lw: 2 }); p.line([[0, 5], [3, 12], [-2, 16]], 2); p.line([[-11, 19], [10, 19]], 2.6, '#ff5d5d'); },
      (p) => { p.blob(0, 0, 15, 15, { f: '#fff', lw: 2.6 }); eyesOn(p, 0, 2, 5.5, 3.2); p.shape([[-13, -6], [-10, -17], [10, -17], [13, -6]], { f: '#3b57c9', lw: 2.4 }); p.dot(0, -11, 2.4, '#ffe45c'); },
    ],
  },
  { // 4 — cosmos
    wave: (q) => 9 * Math.abs(Math.sin(q / 19)) * (0.5 + 0.5 * Math.sin(q / 140)),
    deco: [
      (p, a, d) => { const c = p.c; p.blob(0, 0, 42, 42, flat(a)); c.save(); c.rotate(-0.3); c.strokeStyle = d; c.lineWidth = 8; c.beginPath(); c.ellipse(0, 0, 74, 18, 0, 0, 7); c.stroke(); c.restore(); c.save(); c.beginPath(); c.rect(-60, -60, 120, 56); c.clip(); p.blob(0, 0, 42, 42, flat(a)); c.restore(); },
      (p, _a, d) => { const q: P[] = [[-60, 40], [-30, 0], [-34, -50], [10, -66], [30, -20], [62, 10], [30, 50]]; p.line(q, 2, d); for (const [x, y] of q) p.star(x, y, 8, { ...flat(d), n: 4, in: 0.35 }); },
      (p, a, d) => { p.shape([[-70, 70], [-10, 6], [10, -14], [28, -4], [22, 14], [0, 26]], flat(a)); p.blob(18, -4, 20, 20, flat(d)); },
      (p, a, d) => { for (const [x, y, r] of [[-30, -30, 24], [34, 10, 32], [-24, 50, 15]]) { p.blob(x, y, r, r, flat(a)); p.blob(x - r * 0.35, y - r * 0.3, r * 0.22, r * 0.22, flat(d)); p.blob(x + r * 0.3, y + r * 0.25, r * 0.3, r * 0.3, flat(d)); } },
    ],
    litter: [
      (p, _a, d) => { for (const [x, y, r] of [[-14, 10, 7], [12, -10, 10], [16, 18, 5]]) p.star(x, y, r, { ...flat(d), n: 4, in: 0.3 }); },
      (p, a, d) => { p.blob(0, 0, 18, 18, flat(a)); for (const [x, y, r] of [[-6, -5, 4], [6, 3, 5], [-3, 9, 3]]) p.dot(x, y, r, d); },
    ],
    locals: [
      (p) => { p.blob(0, 4, 16, 14, { f: '#3fe0d0', lw: 2.6 }); p.blob(0, 1, 7, 7, { f: '#fff', lw: 2 }); p.dot(0, 1, 3); for (const s of [-1, 1]) { p.line([[s * 6, -10], [s * 11, -22]], 2.4); p.dot(s * 11, -23, 3.2, '#ffce3a'); } },
      (p) => { p.star(0, 0, 22, { f: '#ffce3a', lw: 2.6 }); eyesOn(p, 0, -1, 5, 3); },
      (p) => { p.limb([[-16, 20], [0, 4], [14, -14]], 10, '#ffb3d9', 2.6); p.blob(18, -18, 9, 9, { f: '#c9fff6', lw: 2.4 }); p.line([[0, 6], [-4, 28]], 2.6); p.line([[0, 6], [10, 28]], 2.6); },
    ],
  },
  { // 5 — cold room
    wave: (q) => 15 * Math.abs(2 * frac(q / 46) - 1) * (0.7 + 0.3 * Math.sin(q / 97)),
    deco: [
      (p, a, d) => { p.poly([[-74, 22], [-48, -26], [-22, -12], [2, -74], [28, -28], [48, -40], [74, 22]], flat(a)); p.poly([[2, -74], [28, -28], [16, 22], [-4, 22]], flat(d)); p.poly([[-62, 32], [64, 32], [32, 80], [-4, 66], [-34, 88]], { ...flat(a), a: 0.6 }); },
      (p, a, d) => { for (let i = 0; i < 6; i++) { const t = (i / 6) * TAU, x = Math.cos(t), y = Math.sin(t); p.line([[0, 0], [x * 62, y * 62]], 8, i % 2 ? d : a); for (const k of [26, 44]) for (const s of [-0.7, 0.7]) p.line([[x * k, y * k], [x * k + Math.cos(t + s) * 18, y * k + Math.sin(t + s) * 18]], 6, i % 2 ? d : a); } },
      (p, a, d) => { for (const [x, y, s] of [[-44, 12, 0.8], [0, 0, 1.1], [44, 16, 0.75]]) { p.blob(x, y, 22 * s, 40 * s, flat(a)); p.blob(x, y + 10 * s, 13 * s, 26 * s, flat(d)); p.poly([[x - 5 * s, y - 24 * s], [x + 5 * s, y - 24 * s], [x, y - 14 * s]], flat(d)); } },
      (p, a, d) => { p.shape([[-66, 40], [-62, -6], [-34, -44], [0, -54], [34, -44], [62, -6], [66, 40], [0, 44]], flat(a)); for (const y of [-22, 6, 30]) p.line([[-60 + Math.abs(y) * 0.2, y], [60 - Math.abs(y) * 0.2, y]], 4, d); p.shape([[-18, 44], [-18, 10], [0, -4], [18, 10], [18, 44]], flat(d)); },
    ],
    litter: [
      (p, a) => { p.line([[-26, 6], [-8, -4], [2, 8], [24, -6]], 4, a); p.line([[-8, -4], [-4, -22]], 3.4, a); p.line([[2, 8], [8, 24]], 3.4, a); },
      (p, a, d) => { for (const [x, y, r] of [[-12, 8, 12], [8, 2, 15], [20, 12, 8]]) p.blob(x, y, r, r * 0.7, flat(x > 0 ? d : a)); },
    ],
    locals: [
      (p) => { p.blob(0, 4, 17, 22, { f: '#2b3a67', lw: 2.6 }); p.blob(0, 9, 11, 15, { f: '#fff', lw: 1.8 }); eyesOn(p, 0, -7, 5.5, 3.6); p.poly([[-5, -3], [5, -3], [0, 4]], { f: '#ff9a3c', lw: 1.8 }); p.limb([[-13, 4], [0, 8], [13, 4]], 4.5, '#ff5d6c', 1.8); p.limb([[8, 6], [11, 18]], 4.5, '#ff5d6c', 1.8); },
      (p) => { p.blob(0, 14, 18, 15, { f: '#fff', lw: 2.6 }); p.blob(0, -8, 13, 12, { f: '#fff', lw: 2.6 }); p.dot(-4, -11, 2.2); p.dot(5, -11, 2.2); p.poly([[0, -7], [16, -4], [0, -3]], { f: '#ff9a3c', lw: 1.8 }); p.line([[-17, 8], [-29, -4]], 2.6); p.line([[17, 8], [29, -6]], 2.6); for (const y of [9, 17]) p.dot(0, y, 1.9); },
      (p) => { p.shape([[-25, 6], [-14, -9], [6, -12], [25, -2], [12, 12], [-10, 14]], { f: '#7ed957', lw: 2.6 }); for (const [x, y] of [[-10, 2], [2, 0], [14, -1]]) p.blob(x, y, 6.4, 6.4, { f: '#c8f58a', lw: 2 }); for (const x of [-10, 2, 14]) { p.dot(x - 2, 0, 1); p.dot(x + 2, 0, 1); } p.line([[-29, -8], [-25, -14], [-21, -8], [-17, -14]], 2, '#8fe3ff'); },
    ],
  },
  { // 6 — bakery
    wave: (q) => 14 * (1 - Math.abs(Math.sin(q / 31))),
    deco: [
      (p, a, d) => { for (const [y, w] of [[50, 64], [10, 46], [-26, 28]]) { p.shape([[-w, y + 22], [-w, y - 16], [0, y - 20], [w, y - 16], [w, y + 22], [0, y + 26]], flat(a)); p.shape([[-w, y - 4], [-w, y - 17], [0, y - 21], [w, y - 17], [w, y - 4], [w * 0.5, y + 4], [0, y - 5], [-w * 0.5, y + 4]], flat(d)); } p.blob(0, -56, 11, 11, flat(d)); },
      (p, a, d) => { p.limb([[-54, 40], [54, -40]], 34, a, 0); p.c.strokeStyle = a; p.line([[-54, 40], [54, -40]], 34, a); p.line([[-72, 53], [-54, 40]], 13, d); p.line([[54, -40], [72, -53]], 13, d); p.line([[-30, 34], [44, -20]], 5, d); },
      (p, a, d) => { p.line([[-8, 52], [-48, 10], [-34, -38], [4, -10], [38, -40], [50, 8], [10, 52], [-22, -8]], 17, a); p.line([[-8, 52], [-30, 28]], 5, d); p.line([[38, -40], [50, -6]], 5, d); },
      (p, a, d) => { p.line([[0, 90], [0, 20]], 9, d); p.blob(0, -20, 46, 46, flat(a)); const q: P[] = []; for (let i = 0; i < 22; i++) q.push([Math.cos(i * 0.62) * i * 1.8, -20 + Math.sin(i * 0.62) * i * 1.8]); p.line(q, 7, d); },
    ],
    litter: [
      (p, a, d) => { for (let i = 0; i < 9; i++) { const x = -28 + n2(i, 5) * 56, y = -26 + n2(i, 6) * 52, t = n2(i, 7) * 6; p.line([[x, y], [x + Math.cos(t) * 9, y + Math.sin(t) * 9]], 5, i % 2 ? a : d); } },
      (p, a, d) => { p.blob(0, 0, 20, 19, flat(a)); for (const [x, y] of [[-8, -6], [5, -9], [9, 5], [-3, 7], [-11, 6]]) p.dot(x, y, 3, d); },
    ],
    locals: [
      (p) => { p.poly([[-14, 26], [-18, 4], [18, 4], [14, 26]], { f: '#ff9ec4', lw: 2.6 }); for (const x of [-7, 0, 7]) p.line([[x, 7], [x * 0.8, 24]], 1.8); p.shape([[-21, 6], [-19, -8], [-6, -14], [0, -26], [8, -14], [20, -8], [21, 6], [0, 9]], { f: '#fff3d6', lw: 2.6 }); p.blob(0, -26, 5.5, 5.5, { f: '#ff4f5f', lw: 2 }); eyesOn(p, 0, -3, 6, 3.6); },
      (p) => { p.limb([[-18, -2], [18, -2]], 9, '#c98444', 2.6); p.limb([[-8, 26], [0, 8], [8, 26]], 9, '#c98444', 2.6); p.blob(0, -14, 12, 12, { f: '#c98444', lw: 2.6 }); p.dot(-4, -16, 1.9); p.dot(4, -16, 1.9); smile(p, 0, -11, 4, 1.8); for (const y of [-1, 7]) p.dot(0, y, 2.2, '#ff5d6c'); },
      (p) => { p.shape([[-11, 28], [-13, -6], [0, -16], [13, -6], [11, 28], [0, 31]], { f: '#e8b05a', lw: 2.6 }); for (const y of [12, 20]) p.line([[-7, y + 3], [7, y - 3]], 2.2, '#b8702a'); eyesOn(p, 0, 0, 5, 3.2); p.shape([[-18, -12], [-8, -21], [10, -22], [17, -12], [0, -8]], { f: '#e0413a', lw: 2.4 }); p.line([[2, -21], [4, -28]], 2.4); },
    ],
  },
  { // 7 — abyss
    wave: (q) => 7 + 5 * Math.sin(q / 13) * Math.sin(q / 37) + 4 * Math.sin(q / 71),
    deco: [
      (p, a, d) => { p.shape([[-74, 0], [-50, -34], [0, -42], [44, -20], [62, -40], [76, -30], [60, 0], [50, 14], [10, 34], [-48, 28]], flat(a)); p.shape([[-66, 14], [-30, 20], [10, 22], [-20, 32], [-52, 28]], flat(d)); p.dot(-46, -4, 5, d); p.line([[-24, -44], [-30, -72], [-44, -78]], 6, d); p.line([[-24, -44], [-18, -72], [-4, -76]], 6, d); },
      (p, a, d) => { for (const [x0, k, c] of [[-20, -1, a], [16, 1, d]] as const) { p.line([[x0, 90], [x0 + k * 6, 30], [x0 - k * 4, -20], [x0 + k * 8, -66]], 14, c); p.line([[x0 + k * 5, 34], [x0 + k * 34, 4], [x0 + k * 36, -34]], 11, c); p.line([[x0 - k * 3, -8], [x0 - k * 24, -34], [x0 - k * 24, -58]], 10, c); } },
      (p, a, d) => { for (let i = -2; i <= 2; i++) p.line([[i * 14, -6], [i * 18 + 6, 24], [i * 15 - 6, 54], [i * 18 + 4, 84]], 5, i % 2 ? d : a); p.shape([[-46, 4], [-42, -38], [0, -62], [42, -38], [46, 4], [24, -4], [0, 6], [-24, -4]], flat(a)); p.blob(-14, -32, 10, 14, { ...flat(d), rot: 0.5 }); },
      (p, a, d) => { p.blob(0, 8, 66, 30, flat(a)); p.shape([[-16, -16], [-14, -42], [18, -42], [20, -16]], flat(a)); p.line([[4, -42], [4, -66], [22, -66]], 7, a); for (const x of [-34, 0, 34]) p.dot(x, 6, 10, d); p.poly([[62, 8], [82, -12], [82, 28]], flat(d)); },
    ],
    litter: [
      (p, a, d) => { p.star(0, 0, 22, { ...flat(a), n: 5, in: 0.5 }); p.dot(0, 0, 4, d); },
      (p, a, d) => { p.shape([[-20, 12], [-18, -8], [0, -18], [18, -8], [20, 12], [0, 18]], flat(a)); for (const x of [-9, 0, 9]) p.line([[x, 14], [x * 1.4, -9]], 3, d); },
    ],
    locals: [
      (p) => { p.line([[-4, -14], [2, -28], [14, -26]], 2.6); p.dot(16, -25, 5, '#ffe45c'); p.shape([[-22, 4], [-12, -14], [10, -14], [22, 0], [14, 18], [-12, 18]], { f: '#3f6fb8', lw: 2.6 }); p.blob(4, -3, 6.5, 7, { f: '#fff', lw: 2 }); p.dot(6, -2, 2.8); p.poly([[-2, 10], [2, 4], [6, 10], [10, 4], [14, 10], [18, 4], [19, 12], [2, 15]], { f: '#fff', lw: 1.8 }); p.poly([[-20, 4], [-31, -5], [-30, 13]], { f: '#ff8f6b', lw: 2.2 }); },
      (p) => { for (const s of [-1, 1]) { p.line([[s * 14, 8], [s * 24, 14]], 2.8); p.line([[s * 13, 12], [s * 21, 22]], 2.8); p.limb([[s * 15, 0], [s * 23, -10]], 4, '#ff6a5a', 1.8); p.shape([[s * 19, -12], [s * 21, -24], [s * 26, -17], [s * 31, -23], [s * 30, -11]], { f: '#ff6a5a', lw: 2.2 }); } p.blob(0, 6, 18, 12, { f: '#ff6a5a', lw: 2.6 }); for (const s of [-1, 1]) { p.line([[s * 5, -4], [s * 6, -12]], 2.4); p.blob(s * 6, -14, 4.2, 4.6, { f: '#fff', lw: 1.8 }); p.dot(s * 6, -14, 1.9); } smile(p, 0, 8, 6); },
      (p) => { p.blob(0, 0, 19, 19, { f: '#ffb13c', lw: 2.8 }); p.blob(0, 0, 11.5, 11.5, { f: '#bdf3ff', lw: 2.4 }); p.dot(-4, -1, 2); p.dot(4, -1, 2); p.line([[-3, 5], [3, 5]], 2); for (let i = 0; i < 4; i++) { const t = i * TAU / 4 + 0.78; p.dot(Math.cos(t) * 15.5, Math.sin(t) * 15.5, 2); } p.poly([[-17, 18], [17, 18], [21, 28], [-21, 28]], { f: '#e08a28', lw: 2.4 }); },
    ],
  },
  { // 8 — fever
    wave: (q) => { const i = Math.floor(q / 38), f = q / 38 - i; return 16 * (n2(i, 61) * (1 - f) + n2(i + 1, 61) * f); },
    deco: [
      (p, a, d) => { p.poly([[-76, 80], [-24, -24], [22, -24], [76, 80]], flat(a)); p.shape([[-24, -24], [22, -24], [16, 10], [6, 0], [2, 34], [-8, 4], [-16, 14]], flat(d)); for (const [x, y, r] of [[-2, -46, 15], [14, -66, 20], [-8, -88, 14]]) p.blob(x, y, r, r, { ...flat(a), a: 0.7 }); },
      (p, a, d) => { for (const [x, s, c] of [[-34, 0.8, a], [30, 0.9, a], [0, 1.25, d]] as const) p.shape([[x, 60], [x - 26 * s, 34], [x - 20 * s, -4], [x - 4 * s, -14 * s], [x + 2 * s, -58 * s], [x + 22 * s, -6], [x + 26 * s, 34]], flat(c)); },
      (p, a, d) => { p.c.save(); p.c.rotate(0.35); p.line([[0, 40], [0, -72]], 30, a); p.blob(0, 56, 27, 27, flat(a)); p.blob(0, 56, 17, 17, flat(d)); p.line([[0, 50], [0, -30]], 11, d); for (const y of [-54, -34, -14, 6]) p.line([[20, y], [32, y]], 5, a); p.c.restore(); },
      (p, a, d) => { for (let i = 0; i < 10; i++) { const t = (i / 10) * TAU; p.poly([[Math.cos(t - 0.16) * 40, Math.sin(t - 0.16) * 40], [Math.cos(t) * 74, Math.sin(t) * 74], [Math.cos(t + 0.16) * 40, Math.sin(t + 0.16) * 40]], flat(a)); } p.blob(0, 0, 36, 36, flat(d)); },
    ],
    litter: [
      (p, a, d) => { for (const [x, y, r] of [[-14, 8, 5], [4, -10, 7], [16, 12, 4], [-6, 22, 3.6]]) p.poly([[x, y - r * 1.6], [x + r, y], [x, y + r], [x - r, y]], flat(r > 6 ? d : a)); },
      (p, a) => { p.line([[-28, -8], [-10, 2], [-2, -12], [14, 4], [28, -4]], 5, a); p.line([[-10, 2], [-14, 20]], 4, a); },
    ],
    locals: [
      (p) => { p.shape([[0, 26], [-17, 14], [-14, -4], [-5, -8], [-2, -30], [11, -10], [17, 2], [15, 18]], { f: '#ff8a2c', lw: 2.6 }); p.shape([[0, 23], [-8, 14], [-4, 0], [3, -10], [9, 4], [8, 16]], { f: '#ffe45c', s: false }); eyesOn(p, 0, 7, 5, 3.4); smile(p, 0, 15, 4, 2); },
      (p) => { p.shape([[-8, -14], [10, -16], [16, 0], [8, 20], [-14, 30], [-4, 12], [-12, 0]], { f: '#e8312f', lw: 2.6 }); p.line([[2, -15], [6, -27]], 4, '#3f9e3a'); p.shape([[-9, -6], [-1, -6], [-2, 1], [-8, 1]], { f: INK, lw: 1.6 }); p.shape([[4, -6], [13, -6], [12, 1], [5, 1]], { f: INK, lw: 1.6 }); p.line([[-1, -5], [4, -5]], 2.2); smile(p, 1, 7, 4, 2); },
      (p) => { p.shape([[-15, 24], [-16, -12], [0, -17], [16, -12], [15, 24], [0, 28]], { f: '#fff6f0', lw: 2.6 }); p.shape([[-18, -9], [-14, -22], [14, -22], [18, -9], [0, -5]], { f: '#8fe3ff', lw: 2.4 }); p.line([[-9, 1], [-3, 1]], 2.4); p.line([[3, 1], [9, 1]], 2.4); smile(p, 0, 8, 4, 2); for (const [x, y] of [[-20, 4], [21, -2], [19, 12]]) p.blob(x, y, 2.4, 3.6, { f: '#8fe3ff', lw: 1.4 }); },
    ],
  },
  { // 9 — nerves
    wave: (q) => 13 * (1 - Math.abs(Math.sin(q / 24))) * (0.65 + 0.35 * Math.sin(q / 90)),
    deco: [
      (p, a, d) => { for (let i = 0; i < 7; i++) { const t = (i / 7) * TAU + 0.3, r = 58 + (i % 3) * 14, x = Math.cos(t), y = Math.sin(t); p.line([[x * 16, y * 16], [x * 40 - y * 9, y * 40 + x * 9], [x * r, y * r]], 7, a); p.dot(x * r, y * r, 7, d); } p.blob(0, 0, 25, 25, flat(a)); p.blob(0, 0, 11, 11, flat(d)); },
      (p, a, d) => { p.shape([[-20, 34], [-42, 2], [-36, -40], [0, -60], [36, -40], [42, 2], [20, 34]], flat(a)); p.line([[-12, 20], [-12, -8], [0, 4], [12, -8], [12, 20]], 5, d); for (const y of [44, 56, 68]) p.line([[-17, y], [17, y]], 9, d); },
      (p, a, d) => { p.shape([[-60, 14], [-56, -24], [-26, -48], [6, -44], [40, -46], [62, -14], [58, 22], [26, 42], [-10, 36], [-40, 44]], flat(a)); for (const q of [[[-42, -10], [-24, -24], [-14, -8], [-30, 6]], [[-4, -34], [2, -14], [20, -18], [18, 4]], [[-34, 24], [-14, 16], [2, 26]], [[34, -26], [44, -6], [30, 6], [40, 22]], [[-6, 4], [8, 10], [20, 24]]] as P[][]) p.line(q, 5, d); },
      (p, a, d) => { p.line([[-70, 70], [-30, 60], [-40, 20], [0, 20], [10, -10]], 9, a); p.c.save(); p.c.translate(16, -28); p.c.rotate(0.5); p.shape([[-24, 18], [-26, -14], [26, -14], [24, 18], [0, 26]], flat(a)); for (const x of [-11, 11]) p.line([[x, -16], [x, -40]], 9, d); p.c.restore(); },
    ],
    litter: [
      (p, a, d) => { p.poly([[4, -24], [-12, 3], [-1, 3], [-5, 24], [13, -5], [2, -5]], flat(d)); p.dot(-18, -14, 3, a); p.dot(18, 14, 3, a); },
      (p, a) => { p.blob(0, 0, 9, 9, { s: a, lw: 4 }); p.blob(0, 0, 20, 20, { s: a, lw: 3 }); },
    ],
    locals: [
      (p) => { p.blob(0, 6, 17, 17, { f: '#ffb0c8', lw: 2.6 }); p.c.strokeStyle = INK; p.c.lineWidth = 3.4; p.c.beginPath(); p.c.arc(0, 2, 19, Math.PI * 1.08, Math.PI * 1.92); p.c.stroke(); for (const s of [-1, 1]) p.blob(s * 18, 5, 5, 7, { f: '#5b47c9', lw: 2.2 }); p.line([[-17, 11], [-10, 17], [-5, 15]], 2.4); eyesOn(p, 0, 4, 5.5, 3.6); p.blob(1, 13, 4, 3.4, { f: '#7a2140', lw: 1.8 }); },
      (p) => { p.shape([[-8, 12], [-18, -4], [-14, -20], [0, -27], [14, -20], [18, -4], [8, 12]], { f: '#fff3a0', lw: 2.6 }); eyesOn(p, 0, -8, 6, 3.6); smile(p, 0, 0, 4, 2); p.poly([[-8, 12], [8, 12], [7, 25], [-7, 25]], { f: '#c8ccd8', lw: 2.4 }); p.line([[-8, 18], [8, 17]], 2); for (const [x, y] of [[-25, -20], [26, -18], [0, -33]]) p.star(x, y, 4, { f: '#ffe45c', n: 4, in: 0.35, lw: 1.4 }); },
      (p) => { p.star(0, 0, 25, { f: '#ffe45c', n: 9, in: 0.6, lw: 2.6 }); eyesOn(p, 0, -2, 6, 4.4); p.line([[-13, -11], [-4, -8]], 2.4); p.line([[13, -11], [4, -8]], 2.4); p.line([[-6, 8], [-3, 5], [0, 8], [3, 5], [6, 8]], 2); },
    ],
  },
  { // 10 — garden of bacteria
    wave: (q) => { const f = frac(q / 58); return 14 * (f < 0.78 ? 1 - f / 0.78 : (f - 0.78) / 0.22); },
    deco: [
      (p, a, d) => { p.line([[0, 90], [6, 40], [0, -10]], 9, a); p.shape([[2, 56], [26, 30], [48, 34], [28, 54]], flat(a)); for (let i = 0; i < 7; i++) { const t = (i / 7) * TAU; p.blob(Math.cos(t) * 30, -28 + Math.sin(t) * 30, 19, 13, { ...flat(a), rot: t }); } p.blob(0, -28, 17, 17, flat(d)); },
      (p, a, d) => { p.line([[-10, 90], [-4, 20], [14, -60]], 6, a); for (let i = 0; i < 8; i++) { const y = 66 - i * 17, x = -8 + i * 2.6, l = 44 - i * 3.6; for (const s of [-1, 1]) p.shape([[x, y], [x + s * l * 0.5, y - 17], [x + s * l, y - 14], [x + s * l * 0.5, y - 2]], flat(i % 2 ? a : d)); } },
      (p, a, d) => { for (const [x, y, s] of [[-32, 26, 0.8], [18, 0, 1.3]]) { p.line([[x, y + 62 * s], [x, y]], 18 * s, d); p.shape([[x - 40 * s, y + 4], [x - 28 * s, y - 28 * s], [x, y - 40 * s], [x + 28 * s, y - 28 * s], [x + 40 * s, y + 4], [x, y + 10]], flat(a)); for (const [dx, dy] of [[-16, -14], [4, -26], [18, -10]]) p.dot(x + dx * s, y + dy * s, 6 * s, d); } },
      (p, a, d) => { p.shape([[-34, 40], [-38, -14], [0, -20], [34, -14], [30, 40], [0, 44]], flat(a)); p.line([[30, 16], [62, -22]], 12, a); p.line([[52, -32], [74, -14]], 11, a); p.line([[-34, -4], [-62, 4], [-34, 28]], 8, a); for (const [x, y] of [[72, 4], [60, 16], [80, 22], [68, 34]]) p.blob(x, y, 4, 7, flat(d)); },
    ],
    litter: [
      (p, a, d) => { for (let i = 0; i < 4; i++) { const t = i * TAU / 4 + 0.4; p.blob(Math.cos(t) * 11, Math.sin(t) * 11, 10, 8, { ...flat(a), rot: t }); } p.line([[0, 4], [5, 26]], 3.4, a); p.dot(0, 0, 3, d); },
      (p, a, d) => { for (const [x, y] of [[-16, 8], [14, -10]]) { for (let i = 0; i < 5; i++) { const t = (i / 5) * TAU; p.dot(x + Math.cos(t) * 7, y + Math.sin(t) * 7, 5, d); } p.dot(x, y, 4, a); } },
    ],
    locals: [
      (p) => { p.shape([[-15, 28], [-16, 6], [0, 0], [16, 6], [15, 28]], { f: '#4a8fe0', lw: 2.6 }); p.blob(0, -2, 11, 11, { f: '#ffd9b8', lw: 2.4 }); p.shape([[-12, 0], [-9, 16], [0, 24], [9, 16], [12, 0], [0, 5]], { f: '#fff', lw: 2.4 }); p.dot(-4, -4, 1.7); p.dot(4, -4, 1.7); p.blob(0, 0, 3.4, 2.8, { f: '#ff9e8a', lw: 1.6 }); p.poly([[-13, -8], [2, -33], [13, -8]], { f: '#e8312f', lw: 2.6 }); },
      (p) => { p.blob(0, 6, 20, 16, { f: '#e8312f', lw: 2.6 }); p.line([[0, -10], [0, 22]], 2.4); for (const [x, y] of [[-10, 2], [10, 2], [-8, 13], [9, 13]]) p.dot(x, y, 3.4); p.blob(0, -12, 11, 8, { f: INK, lw: 2 }); eyesOn(p, 0, -13, 4.6, 3.2); for (const s of [-1, 1]) p.line([[s * 4, -19], [s * 9, -28]], 2.2); },
      (p) => { for (const s of [-1, 0, 1]) p.limb([[s * 2, -12], [s * 9, -29]], 4.5, '#5fc04a', 1.8); p.shape([[-13, -11], [13, -11], [9, 12], [0, 32], [-9, 12]], { f: '#ff9a3c', lw: 2.6 }); eyesOn(p, 0, -2, 5, 3.4); smile(p, 0, 6, 4, 2); p.line([[-8, 13], [-2, 14]], 1.8, '#d86f1a'); p.line([[2, 19], [6, 17]], 1.8, '#d86f1a'); },
    ],
  },
  { // 11 — funfair
    wave: (q) => 12 * (1 - Math.abs(Math.sin(q / 27))),
    deco: [
      (p, a, d) => { const c = p.c; p.poly([[-40, 92], [-6, -6], [6, -6], [40, 92], [28, 92], [0, 14], [-28, 92]], flat(a)); c.strokeStyle = a; c.lineWidth = 7; c.beginPath(); c.arc(0, -8, 60, 0, 7); c.stroke(); for (let i = 0; i < 8; i++) { const t = (i / 8) * TAU; p.line([[0, -8], [Math.cos(t) * 60, -8 + Math.sin(t) * 60]], 4, a); p.blob(Math.cos(t) * 62, -4 + Math.sin(t) * 62, 11, 10, flat(d)); } },
      (p, a, d) => { p.poly([[-58, 80], [-58, 6], [58, 6], [58, 80]], flat(a)); for (const x of [-40, 0, 40]) p.poly([[x - 9, 80], [x - 9, 8], [x + 9, 8], [x + 9, 80]], flat(d)); p.poly([[-72, 10], [0, -60], [72, 10]], flat(a)); p.poly([[-24, 10], [0, -60], [24, 10]], flat(d)); p.line([[0, -58], [0, -84]], 5, a); p.poly([[0, -86], [28, -77], [0, -68]], flat(d)); },
      (p, a, d) => { for (const [x, y, c] of [[-34, -30, a], [30, -40, a], [0, -62, d], [-8, -14, d]] as const) { p.line([[x, y + 26], [x * 0.3, y + 70], [0, 88]], 2.6, a); p.blob(x, y, 24, 29, flat(c)); } },
      (p, a, d) => { p.line([[0, 92], [0, -6]], 9, d); for (const [x, y, r] of [[-22, -18, 27], [22, -20, 28], [0, -44, 32], [0, -8, 28]]) p.blob(x, y, r, r * 0.9, flat(a)); p.line([[-24, -34], [-6, -46], [10, -40]], 5, d); },
    ],
    litter: [
      (p, a, d) => { for (let i = 0; i < 8; i++) { const x = -28 + n2(i, 15) * 56, y = -28 + n2(i, 16) * 56; if (i % 2) p.dot(x, y, 4.4, d); else p.poly([[x, y], [x + 11, y + 3], [x + 9, y + 9], [x - 2, y + 6]], flat(a)); } },
      (p, a, d) => { p.poly([[-24, -11], [24, -14], [24, 10], [-24, 13]], flat(a)); p.line([[8, -12], [8, 11]], 3, d); p.star(-8, 0, 7, flat(d)); },
    ],
    locals: [
      (p) => { for (const [x, y] of [[-10, -12], [0, -18], [10, -12], [-4, -8], [6, -7]]) p.blob(x, y, 8, 7.4, { f: '#fff6d8', lw: 2.2 }); p.poly([[-16, -7], [16, -7], [12, 27], [-12, 27]], { f: '#ff5f5f', lw: 2.6 }); for (const x of [-6, 6]) p.line([[x, -5], [x * 0.8, 25]], 4.4, '#fff'); eyesOn(p, 0, 6, 5.5, 3.8); smile(p, 0, 14, 5, 2); },
      (p) => { p.shape([[-24, 12], [-18, -2], [-2, 0], [4, -4], [20, 0], [25, -6], [22, 14], [0, 23]], { f: '#ffd93c', lw: 2.6 }); p.blob(-8, -12, 11.5, 11, { f: '#ffd93c', lw: 2.6 }); p.poly([[-18, -12], [-30, -8], [-18, -5]], { f: '#ff8a3c', lw: 2 }); p.dot(-10, -15, 2.4); p.line([[-4, -23], [-2, -31]], 2.4); p.c.fillStyle = INK; p.c.font = `15px ${DISPLAY}`; p.c.textAlign = 'center'; p.c.fillText('7', 4, 15); },
      (p) => { p.poly([[-5, 6], [5, 6], [0, 32]], { f: '#fff6e6', lw: 2.4 }); p.shape([[-20, 2], [-20, -14], [-8, -26], [8, -26], [20, -14], [20, 2], [0, 12]], { f: '#ffb0dc', lw: 2.6 }); p.line([[-13, -12], [-2, -18], [8, -14]], 2, '#ff7ab8'); p.dot(-6, -6, 2.2); p.dot(6, -6, 2.2); smile(p, 0, -1, 4, 2); },
    ],
  },
  // ------------------------------------------------------------ the circuits
  { // 12 — Flagellum Games
    wave: (q) => 15 * Math.abs(Math.sin(q / 30)),
    deco: [
      // Diving tower, with a swimmer already in the air.
      (p, a, d) => {
        p.poly([[-64, 46], [-57, -61], [-36, -61], [-32, 46]], flat(a));
        p.line([[-68, -62], [1, -62]], 11, a); p.line([[-64, -12], [-11, -12]], 9, a);
        p.line([[6, -80], [25, -58], [50, -72], [52, -32]], 7, a);
        p.blob(54, -24, 13, 18, { ...flat(a), rot: -0.3 });
        for (const y of [42, 64]) p.line([[-72, y], [-48, y - 15], [-25, y + 15], [0, y - 15], [24, y + 15], [48, y - 15], [72, y]], 9, d);
      },
      // The cup.
      (p, a, d) => {
        for (const s of [-1, 1]) p.line([[s * 34, -42], [s * 79, -47], [s * 64, -4], [s * 26, 4]], 10, a);
        p.line([[0, -6], [0, 49]], 15, a); p.poly([[-40, 65], [-28, 42], [28, 42], [40, 65]], flat(a));
        p.shape([[-50, -62], [50, -62], [44, -15], [23, 16], [0, 24], [-23, 16], [-44, -15]], flat(a));
        p.star(0, -24, 24, { ...flat(d), in: 0.53 });
      },
      // A flagellum curling into the medal.
      (p, a, d) => {
        for (const s of [-1, 1]) p.poly([[s * 14, -78], [s * 57, -78], [s * 20, -8], [-s * 12, -8]], flat(a));
        p.blob(0, 24, 50, 50, flat(a)); p.blob(0, 24, 38, 38, flat(d));
        p.line([[10, 15], [5, 37], [-11, 26], [-17, 44]], 6, a);
        p.blob(10, 12, 10, 14, { ...flat(a), rot: 0.72 });
      },
      // Oval grandstand and pennants.
      (p, a, d) => {
        for (const x of [-56, 0, 56]) { const y = x ? -58 : -76; p.line([[x, -12], [x, y]], 4, a); p.poly([[x, y], [x + 25, y + 9], [x, y + 18]], flat(a)); }
        p.shape([[-84, -8], [0, 0], [84, -8], [64, 48], [0, 66], [-64, 48]], flat(a));
        p.blob(0, -6, 82, 27, flat(a)); p.blob(0, -6, 64, 16, flat(d));
        for (let i = -2; i <= 2; i++) p.line([[i * 25, 30 - i * i * 2], [i * 23, 45 - i * i * 2]], 7, d);
      },
    ],
    litter: [
      (p, a, d) => { for (const [x, y, r] of [[-12, 12, 11], [10, -5, 8], [-5, -20, 4]]) { p.blob(x, y, r, r, { s: a, lw: 3 }); p.dot(x - r * 0.35, y - r * 0.3, r * 0.32, d); } },
      (p, _a, d) => { for (const y of [-7, 7]) p.line([[-25, y], [-14, y - 9], [0, y + 9], [14, y - 9], [25, y]], 4, d); },
    ],
    locals: ['#ffce37', '#60ebbd', '#ff96b9'].map((cap, i) => (p: Pen) => {
      p.limb([[0, 8], [5, 23], [-12, 20], [-8, 33]], 3.5, '#fff', 1.8);
      p.blob(0, -3, 16, 18, { f: '#fffaf0', lw: 2.8 });
      p.shape([[-17, -8], [-13, -22], [2, -25], [14, -20], [17, -8], [0, -10]], { f: cap, lw: 2.6 });
      if (i === 0) { p.line([[-19, 13], [-30, -30]], 3); p.poly([[-30, -29], [-4, -26], [-25, -15]], { f: cap, lw: 2.2 }); }
      if (i === 1) { p.limb([[-16, -3], [16, -3]], 3, cap, 1.7); for (const s of [-1, 1]) p.blob(s * 6, -3, 6, 6, { f: '#60dfff', lw: 2.2 }); }
      eyesOn(p, 0, -3, 6, 4);
      if (i === 2) p.blob(0, 7, 4, 4, { f: '#f47082', lw: 2 }); else smile(p, 0, 6, 5);
    }),
  },
  { // 13 — the tubes
    wave: (q) => 11 * Math.abs(Math.sin(q / 40)) + 3 * Math.sin(q / 97),
    deco: [
      // The far end of a tube, all fringes
      (p, a, d) => { p.line([[0, 98], [-8, 50], [4, 8]], 34, a); for (let i = -3; i <= 3; i++) { p.line([[4 + i * 4, 6], [i * 17, -30], [i * 25 + (i % 2) * 6, -66 - (3 - Math.abs(i)) * 7]], 12, i % 2 ? d : a); p.blob(i * 25 + (i % 2) * 6, -68 - (3 - Math.abs(i)) * 7, 9, 9, flat(i % 2 ? d : a)); } },
      // Folds, one behind the other
      (p, a, d) => { for (let i = 0; i < 4; i++) p.shape([[-72 + i * 8, 92 - i * 34], [-58, 34 - i * 34], [-22, 58 - i * 34], [6, 20 - i * 34], [34, 52 - i * 34], [62, 24 - i * 34], [74 - i * 8, 92 - i * 34]], flat(i % 2 ? d : a)); },
      // A cluster of future Eggs, waiting for their turn
      (p, a, d) => { p.blob(0, 0, 62, 50, flat(a)); for (const [x, y, r] of [[-26, -8, 16], [10, -20, 12], [26, 12, 17], [-8, 22, 11]]) { p.blob(x, y, r, r, flat(d)); p.blob(x, y, r * 0.45, r * 0.45, flat(a)); } p.line([[58, 14], [80, 40], [84, 78]], 9, a); },
      // Bubbles going up
      (p, a, d) => { for (const [x, y, r] of [[-30, 60, 22], [18, 20, 30], [-22, -26, 17], [26, -56, 13], [-4, -84, 8]]) { p.blob(x, y, r, r, flat(a)); p.blob(x - r * 0.3, y - r * 0.32, r * 0.26, r * 0.32, flat(d)); } },
    ],
    litter: [
      (p, a) => { for (let i = -2; i <= 2; i++) p.line([[i * 7, 16], [i * 8, 2], [i * 11 + 5, -14 + Math.abs(i) * 3]], 4.4, a); },
      (p, a, d) => { for (const [x, y, r] of [[-12, 8, 10], [10, -8, 13], [14, 17, 5]]) { p.blob(x, y, r, r, flat(a)); p.blob(x - r * 0.3, y - r * 0.3, r * 0.28, r * 0.28, flat(d)); } },
    ],
    locals: [
      // A cell with a brush cut, waving all day long: that is the job
      (p) => { for (let i = -2; i <= 2; i++) p.line([[i * 6, -12], [i * 7, -22], [i * 9 + 4, -31 + Math.abs(i) * 2]], 3, i % 2 ? '#ffc93c' : '#fff'); p.shape([[-17, 28], [-18, -8], [0, -16], [18, -8], [17, 28]], { f: '#ff9ec4', lw: 2.6 }); eyesOn(p, 0, 0, 7, 4.4); smile(p, 0, 10, 6); },
      // A hormone with a letter to deliver
      (p) => { p.blob(0, 0, 18, 19, { f: '#4fc9b0', lw: 2.6 }); p.shape([[-17, -8], [-13, -21], [13, -21], [17, -8], [0, -12]], { f: '#ffc93c', lw: 2.4 }); eyesOn(p, 0, -2, 6.4, 4); p.poly([[-15, 8], [15, 8], [15, 27], [-15, 27]], { f: '#fff6e6', lw: 2.4 }); p.line([[-14, 9], [0, 19], [14, 9]], 2.2); p.dot(0, 20, 3.4, '#ff5d6c'); },
      // Somebody who gave up swimming, and now hitches
      (p) => { p.line([[4, 16], [14, 24], [6, 32]], 3); p.blob(4, 4, 14, 16, { f: '#fff6e6', lw: 2.6 }); eyesOn(p, 4, 0, 5.4, 3.6); p.line([[0, 9], [8, 9]], 2.2); p.line([[-14, 28], [-16, -4]], 3); p.poly([[-34, -28], [4, -31], [4, -13], [-34, -10]], { f: '#ffe45c', lw: 2.4 }); p.c.fillStyle = INK; p.c.font = `11px ${DISPLAY}`; p.c.textAlign = 'center'; p.c.fillText(tr('OVULE', 'EGG'), -15, -16); },
    ],
  },
  { // 14 — Josiane’s place: a blood vessel at night
    wave: (q) => 9 + 7 * Math.sin(q / 31) + 4 * Math.sin(q / 12),
    deco: [
      (p, a, d) => { p.blob(0, 0, 58, 50, { ...flat(a), n: 12, w: 0.03 }); p.blob(3, 3, 30, 24, flat(d)); p.blob(6, 6, 20, 15, flat(a)); },
      (p, a, d) => { p.line([[0, 76], [0, 2]], 14, a); for (const s of [-1, 1]) { p.line([[0, 4], [s * 26, -28], [s * 48, -62]], 14, a); p.line([[s * 26, -4], [s * 52, -34]], 9, d); p.dot(s * 50, -66, 11, d); } },
      (p, a, d) => { p.shape([[-62, 10], [-70, -26], [-34, -58], [6, -48], [44, -62], [70, -22], [56, 18], [66, 50], [20, 60], [-14, 48], [-46, 56]], flat(a)); p.line([[-24, 12], [0, -14], [26, 8]], 16, d); for (const [x, y, r] of [[-26, 12, 19], [0, -16, 18], [28, 8, 20]]) p.blob(x, y, r, r * 0.9, flat(d)); for (const [x, y] of [[-48, -14], [44, -30], [-10, 40], [44, 38]]) p.dot(x, y, 5, d); },
      (p, a, d) => { p.line([[-72, 60], [-30, 24], [-6, -20], [40, -64]], 9, a); p.line([[-60, -56], [-14, -24], [22, 16], [74, 40]], 9, d); p.line([[-78, 4], [-20, 2], [30, 14], [60, 66]], 7, a); for (const [x, y] of [[-14, -14], [12, 8], [-34, 26]]) p.dot(x, y, 9, d); },
    ],
    litter: [
      (p, a, d) => { p.line([[0, 20], [0, 2], [-13, -16]], 5, a); p.line([[0, 2], [13, -16]], 5, a); p.dot(-14, -18, 4.6, d); p.dot(14, -18, 4.6, d); },
      (p, a, d) => { for (const [x, y, r] of [[-12, 10, 9], [9, -4, 11], [-5, -19, 6]]) { p.blob(x, y, r, r * 0.86, flat(a)); p.blob(x, y, r * 0.45, r * 0.36, flat(d)); } },
    ],
    locals: [
      (p) => { p.blob(0, 0, 25, 21, { f: '#f0566a', lw: 2.8 }); p.blob(0, 1, 16, 12, { f: '#d23a55', s: false }); eyesOn(p, 0, -2, 7.5, 4.8); smile(p, 0, 8, 6); for (const s of [-1, 1]) p.blob(s * 16, 5, 3.6, 2.6, { f: '#ffb0b8', s: false }); },
      (p) => { for (const s of [-1, 1]) for (const y of [-6, 2, 10]) p.line([[s * 15, y], [s * 25, y + 3]], 2.4); p.blob(0, 2, 17, 21, { f: '#7fd06a', lw: 2.6 }); eyesOn(p, 0, -3, 6, 4.4); p.blob(0, 10, 4, 5, { f: '#2c1763', lw: 1.8 }); p.line([[-14, -22], [-17, -31]], 2, '#8fe3ff'); p.line([[14, -22], [17, -31]], 2, '#8fe3ff'); },
      (p) => { p.poly([[-23, -27], [23, -29], [23, 3], [-23, 5]], { f: '#ffe45c', lw: 2.6 }); p.line([[0, 5], [0, 32]], 3.4); p.blob(0, -12, 13, 11, { f: '#e9e2ff', lw: 2 }); p.poly([[-10, -15], [10, -15], [7, -5], [-7, -5]], { f: '#2c1763', lw: 1.6 }); for (const x of [-6, 0, 6]) p.poly([[x - 3, -15], [x + 3, -15], [x, -10]], { f: '#fff', lw: 1 }); },
    ],
  },
  { // 15 — a microscopic dance floor
    wave: (q) => 4 + 8 * Math.abs(Math.sin(q / 28)) + 2 * Math.sin(q / 12),
    deco: [
      // A chemical signal at the fork of a receptor.
      (p, a, d) => {
        p.blob(0, 40, 62, 47, flat(a)); p.blob(7, 45, 28, 22, flat(d)); p.dot(15, 41, 9, a);
        for (const s of [-1, 1]) {
          p.line([[s * 34, 3], [s * 44, -13]], 10, a);
          p.line([[0, 5], [0, -21], [s * 20, -35], [s * 20, -48]], 11, a);
          p.line([[0, -49], [s * 21, -71]], 6, d); p.dot(s * 21, -71, 9, d);
        }
        p.dot(0, -49, 13, d); p.dot(-31, 32, 7, d); p.dot(-21, 21, 4, d);
      },
      // A disco ball for a nucleus.
      (p, a, d) => {
        p.blob(0, 0, 70, 65, { s: a, lw: 7, w: 0.1 }); p.blob(0, 0, 47, 47, flat(a));
        for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) if (i * i + j * j <= 5 && (i + j) % 2) {
          p.c.fillStyle = d; p.c.fillRect(i * 16 - 6, j * 16 - 6, 12, 12);
        }
        for (const [x, y, r] of [[-43, -45, 19], [52, 29, 13], [22, -58, 9]]) p.star(x, y, r, { ...flat(d), n: 4, in: 0.32 });
      },
      (p, a, d) => {
        p.line([[-56, -42], [-14, 0]], 11, a); p.line([[-14, 0], [45, -24]], 11, a); p.line([[-14, 0], [-4, 58]], 11, a);
        for (const [x, y, r] of [[-56, -42, 18], [-14, 0, 29], [45, -24, 21], [-4, 58, 16]]) {
          p.blob(x, y, r, r, flat(a)); p.dot(x - r * 0.3, y - r * 0.3, r * 0.34, d);
        }
      },
      (p, a, d) => {
        p.blob(0, 0, 60, 53, flat(a));
        p.paint(p.edges([[-74, 0], [-34, 0], [-24, -13], [-15, 9], [-3, -33], [8, 29], [18, -9], [25, 0], [74, 0]], false), { s: d, lw: 6 });
        p.dot(-74, 0, 7, d); p.dot(74, 0, 7, d);
      },
    ],
    litter: [
      (p, a, d) => { p.line([[-20, -12], [0, 8]], 5, a); p.line([[0, 8], [19, -12]], 5, a); p.dot(-20, -12, 6, a); p.dot(19, -12, 6, a); p.dot(0, 8, 10, d); },
      (p, a, d) => { p.star(0, 0, 17, { ...flat(a), n: 4, in: 0.32 }); p.star(18, -16, 8, { ...flat(d), n: 4, in: 0.32 }); },
    ],
    locals: ['#57f6da', '#ffdb62', '#ff90e5'].map((f, k) => (p: Pen) => {
      for (const s of [-1, 1]) {
        const up = k === 0 || (k === 1 ? s < 0 : s > 0);
        p.limb([[s * 14, 8], [s * 26, up ? 3 : 15], [s * 27, up ? -10 : 10]], 5, f, 2);
      }
      p.blob(0, 6, 19, 20, { f, lw: 2.8, w: 0.12 }); p.blob(0, 7, 13, 12, flat('#ffffff60'));
      p.dot(-11, 18, 2.3, '#fff'); p.dot(-6, 21, 1.5, '#fff');
      if (k === 0) {
        p.line([[-20, 2], [-18, -17], [0, -23], [18, -17], [20, 2]], 4);
        for (const s of [-1, 1]) { p.blob(s * 18, 4, 5, 8, { f: '#ff72cd', lw: 2.2 }); p.line([[s * 3, 4], [s * 7, -1], [s * 10, 4]], 2.4); }
        p.blob(0, 11, 4, 4, { f: '#8a306e', lw: 2 });
      } else if (k === 1) {
        p.limb([[-10, -23], [0, -10], [10, -23]], 5, f, 2); p.blob(0, -25, 5, 5, { f: '#ff72cd', lw: 2 });
        eyesOn(p, 0, 3, 6, 4.5); smile(p, 0, 12, 6);
      } else {
        p.poly([[-16, 0], [16, -2], [13, 8], [4, 9], [0, 4], [-4, 9], [-13, 9]], { f: INK, lw: 2 });
        p.line([[-11, 2], [-7, 6]], 2, '#fff'); smile(p, 0, 13, 5);
        p.star(12, -14, 10, { f: '#ffeb78', n: 4, lw: 2 });
      }
    }),
  },
  { // 16 — the incubator
    wave: (q) => 4 + 8 * Math.pow(Math.cos(q / 40), 6),
    deco: [
      (p, a, d) => { // Two incubation tanks on the same feed
        p.line([[-36, -44], [-36, -82], [36, -82], [36, -44]], 10, a);
        for (const x of [-36, 36]) {
          p.line([[x, -32], [x, 38]], 60, a);
          p.line([[x, -32], [x, 38]], 45, d);
          for (const y of [-51, 56]) p.line([[x - 26, y], [x + 26, y]], 15, a);
          p.blob(x, -10, 12, 15, flat(a)); p.line([[x, 2], [x + 11, 12], [x - 9, 24], [x, 37]], 5, a);
          p.dot(x - 9, -31, 4, a); p.dot(x + 13, 14, 3, a);
        }
      },
      (p, a, d) => { // DNA
        const strand: P[] = [];
        for (let i = -10; i <= 10; i++) {
          const y = i * 8, x = 33 * Math.sin(i * Math.PI / 5);
          strand.push([x, y]); if (i % 5) p.line([[-x, y], [x, y]], 4, a);
        }
        p.line(strand, 11, a); p.line(strand.map(([x, y]) => [-x, y]), 9, d);
      },
      (p, a, d) => {
        p.shape([[-20, -48], [-20, -8], [-72, 66], [-42, 72], [42, 72], [72, 66], [20, -8], [20, -48]], flat(a));
        p.line([[-23, -45], [23, -45]], 13, a);
        p.poly([[-23, 16], [25, 16], [50, 58], [-50, 58]], flat(d));
        for (const [x, y, r] of [[-5, -12, 7], [9, 1, 5], [2, -62, 8], [-12, -84, 6]]) p.dot(x, y, r, d);
      },
      (p, a, d) => { // One membrane, two nuclei
        p.shape([[-76, 15], [-66, -32], [-31, -42], [-3, -23], [32, -53], [70, -44], [76, 3], [53, 26], [13, 17], [-19, 52], [-58, 52]], flat(a));
        for (const [x, y] of [[-36, 8], [39, -15]]) {
          p.blob(x, y, 19, 20, flat(d)); p.dot(x - 5, y + 4, 7, a); p.dot(x + 14, y - 20, 4, d);
        }
      },
    ],
    litter: [
      (p, a, d) => { for (const x of [-12, 12]) { p.blob(x, 0, 12, 15, { s: a, lw: 4 }); p.dot(x, -2, 6, d); } },
      (p, a, d) => { for (const x of [-11, 11]) for (const s of [-1, 1]) p.line([[x - s * 7, -13], [x, -6], [x, 6], [x + s * 7, 13]], 7, x < 0 ? a : d); },
    ],
    locals: [
      (p) => { // A cell behind safety goggles
        p.blob(-4, 4, 21, 21, { f: '#ffcb57', lw: 3 }); p.line([[-24, -2], [16, -2]], 6);
        for (const x of [-13, 4]) { p.blob(x, -2, 9, 10, { f: '#cbfff4', lw: 2.8 }); p.dot(x + 2, -1, 3); }
        p.blob(-4, 13, 4, 3, { f: INK, lw: 1.6 });
        p.limb([[16, 15], [25, -9]], 10, '#fff', 2.6); p.line([[16, 15], [20, 5]], 9, '#9d69f9');
        p.limb([[19, -13], [31, -9]], 3, '#fff', 2); p.dot(22, -21, 3.5, '#be95ff'); p.dot(29, -29, 2.6, '#be95ff');
      },
      (p) => {
        p.limb([[0, -12], [0, 12]], 39, '#79efd5', 3);
        for (const y of [-24, 24]) p.limb([[-18, y], [18, y]], 10, '#536696', 2.5);
        for (const x of [-8, 8]) {
          p.line([[x, 2], [x + 5, 6], [x - 4, 11], [x, 15]], 2.2); p.blob(x, -4, 7, 8, { f: '#fff9df', lw: 2 });
          p.dot(x - 2, -4, 1.3); p.dot(x + 2, -4, 1.3);
        }
        p.line([[-15, -16], [-15, -10]], 3, '#fff'); p.dot(-14, 24, 2.5, '#7dffe0');
      },
      (p) => {
        p.shape([[-30, 2], [-26, -18], [-12, -23], [0, -11], [12, -23], [26, -18], [30, 2], [24, 18], [11, 22], [0, 14], [-11, 22], [-24, 18]], { f: '#e0abff', lw: 2.8 });
        for (const x of [-14, 14]) { eyesOn(p, x, -4, 4.5, 3.6); smile(p, x, 6, 4); p.dot(x - 6, 10, 2.2, '#ac6dd4'); }
      },
    ],
  },
  { // 17 — Josiane’s lymph node, level 9 of the story: rows of round chambers, and the cells that work there
    wave: (q) => 6 + 13 * Math.abs(Math.sin(q / 58)) + 3 * Math.sin(q / 14),
    deco: [
      (p, a, d) => { p.blob(0, 0, 58, 50, { ...flat(a), n: 12, w: 0.03 }); p.blob(3, 3, 30, 24, flat(d)); p.blob(6, 6, 20, 15, flat(a)); },
      (p, a, d) => { p.line([[0, 76], [0, 2]], 14, a); for (const s of [-1, 1]) { p.line([[0, 4], [s * 26, -28], [s * 48, -62]], 14, a); p.line([[s * 26, -4], [s * 52, -34]], 9, d); p.dot(s * 50, -66, 11, d); } },
      (p, a, d) => { p.shape([[-62, 10], [-70, -26], [-34, -58], [6, -48], [44, -62], [70, -22], [56, 18], [66, 50], [20, 60], [-14, 48], [-46, 56]], flat(a)); p.line([[-24, 12], [0, -14], [26, 8]], 16, d); for (const [x, y, r] of [[-26, 12, 19], [0, -16, 18], [28, 8, 20]]) p.blob(x, y, r, r * 0.9, flat(d)); for (const [x, y] of [[-48, -14], [44, -30], [-10, 40], [44, 38]]) p.dot(x, y, 5, d); },
      (p, a, d) => { for (const [x, y, r] of [[0, 0, 24], [-44, -12, 19], [40, -22, 21], [-20, 40, 20], [28, 36, 18], [-12, -46, 18]]) { p.blob(x, y, r, r, flat(a)); p.blob(x + 2, y + 2, r * 0.62, r * 0.58, flat(d)); } },
      (p, a, d) => { p.line([[-72, 60], [-30, 24], [-6, -20], [40, -64]], 9, a); p.line([[-60, -56], [-14, -24], [22, 16], [74, 40]], 9, d); p.line([[-78, 4], [-20, 2], [30, 14], [60, 66]], 7, a); for (const [x, y] of [[-14, -14], [12, 8], [-34, 26]]) p.dot(x, y, 9, d); },
    ],
    litter: [
      (p, a, d) => { p.line([[0, 20], [0, 2], [-13, -16]], 5, a); p.line([[0, 2], [13, -16]], 5, a); p.dot(-14, -18, 4.6, d); p.dot(14, -18, 4.6, d); },
      (p, a, d) => { for (const [x, y, r] of [[-12, 10, 9], [9, -4, 11], [-5, -19, 6]]) { p.blob(x, y, r, r * 0.86, flat(a)); p.blob(x, y, r * 0.45, r * 0.36, flat(d)); } },
    ],
    locals: [
      (p) => { p.shape([[-18, -6], [-26, -18], [-9, -16], [2, -26], [9, -15], [25, -16], [18, -1], [26, 12], [10, 13], [0, 24], [-9, 14], [-25, 15]], { f: '#ffd98a', lw: 2.6 }); eyesOn(p, 0, -2, 6.5, 4.2); smile(p, 0, 6, 5); p.shape([[3, -22], [15, -16], [12, -10], [0, -16]], { f: '#fff6e6', lw: 1.8 }); p.dot(7, -16, 1.5, '#e8877a'); },
      (p) => { for (const s of [-1, 1]) for (const y of [-6, 2, 10]) p.line([[s * 15, y], [s * 25, y + 3]], 2.4); p.blob(0, 2, 17, 21, { f: '#7fd06a', lw: 2.6 }); eyesOn(p, 0, -3, 6, 4.4); p.blob(0, 10, 4, 5, { f: '#2c1763', lw: 1.8 }); p.line([[-14, -22], [-17, -31]], 2, '#8fe3ff'); p.line([[14, -22], [17, -31]], 2, '#8fe3ff'); },
      (p) => { p.poly([[-23, -27], [23, -29], [23, 3], [-23, 5]], { f: '#ffe45c', lw: 2.6 }); p.line([[0, 5], [0, 32]], 3.4); p.blob(0, -12, 13, 11, { f: '#e9e2ff', lw: 2 }); p.poly([[-10, -15], [10, -15], [7, -5], [-7, -5]], { f: '#2c1763', lw: 1.6 }); for (const x of [-6, 0, 6]) p.poly([[x - 3, -15], [x + 3, -15], [x, -10]], { f: '#fff', lw: 1 }); },
    ],
  },
  { // 18 — the way out, last level of the story: a shaft of light with a door policy
    wave: (q) => 5 + 7 * Math.abs(Math.sin(q / 90)),
    deco: [
      (p, a, d) => { p.poly([[0, -78], [58, -18], [26, -18], [26, 70], [-26, 70], [-26, -18], [-58, -18]], flat(a)); p.poly([[0, -46], [24, -20], [-24, -20]], flat(d)); },
      (p, a, d) => { p.poly([[-34, -80], [34, -80], [70, 84], [-70, 84]], flat(a)); p.poly([[-12, -80], [12, -80], [26, 84], [-26, 84]], flat(d)); },
      (p, a, d) => { for (const [x, y, r] of [[-30, 26, 34], [30, -8, 26], [-14, -46, 16], [38, 48, 14]]) { p.blob(x, y, r, r, flat(a)); p.blob(x - r * 0.3, y - r * 0.32, r * 0.26, r * 0.2, flat(d)); } },
      (p, a, d) => { for (const y of [-52, 0, 52]) p.line([[-52, y + 26], [0, y - 22], [52, y + 26]], 20, y ? a : d); },
    ],
    litter: [
      (p, a, d) => { p.line([[-13, 6], [0, -8], [13, 6]], 7, a); p.line([[-13, 20], [0, 6], [13, 20]], 7, d); },
      (p, a, d) => { p.star(0, 0, 17, { ...flat(a), n: 4, in: 0.3 }); p.dot(17, -17, 4, d); },
    ],
    locals: [
      (p) => { p.blob(0, 4, 19, 20, { f: '#8fd6ff', lw: 2.6 }); for (const s of [-1, 1]) p.shape([[s * 2, -6], [s * 15, -7], [s * 14, 4], [s * 6, 5]], { f: INK, lw: 2.2 }); p.line([[-3, -5], [3, -5]], 3); smile(p, 0, 11, 6); }, // dazzled, and proud of the glasses
      (p) => { p.line([[13, 26], [13, -14]], 3.4); p.shape([[-13, -12], [-4, -28], [13, -34], [30, -28], [39, -12], [26, -15], [13, -11], [0, -15]], { f: '#ff9ad0', lw: 2.6 }); p.blob(-5, 9, 16, 17, { f: '#ffe08a', lw: 2.6 }); eyesOn(p, -5, 5, 6, 4.2); smile(p, -5, 13, 4); },
      (p) => { p.blob(0, 6, 17, 19, { f: '#a8e6a1', lw: 2.6 }); p.line([[-9, 4], [-4, 1], [1, 4]], 2.6); p.line([[3, 4], [8, 1], [12, 4]], 2.6); p.blob(0, 14, 4, 4, { f: '#9c2a48', lw: 2 }); p.limb([[17, 10], [24, -4], [6, -13], [-12, -10]], 6, '#a8e6a1', 2.2); },
    ],
  },
  { // 19 — the night garden, level 12 of the story: giant flowers, and those who wait for somebody
    wave: (q) => 7 + 9 * Math.abs(Math.sin(q / 46)) + 5 * Math.sin(q / 130),
    deco: [
      (p, a, d) => { p.line([[0, 96], [-8, 40], [2, 4]], 11, a); p.shape([[-8, 60], [-52, 46], [-62, 18], [-26, 30]], flat(d)); for (let i = 0; i < 7; i++) { const q = (i / 7) * Math.PI * 2; p.blob(Math.cos(q) * 32, -24 + Math.sin(q) * 32, 27, 19, { ...flat(a), rot: q }); } p.blob(0, -24, 21, 21, flat(d)); },
      (p, a, d) => { p.line([[8, 96], [0, 20], [-4, -30]], 9, a); p.shape([[-4, -88], [30, -56], [28, -14], [0, 4], [-32, -14], [-34, -54]], flat(a)); p.shape([[-2, -70], [14, -46], [8, -12], [-14, -14], [-18, -44]], flat(d)); },
      (p, a, d) => { for (const s of [-1, 1]) for (let i = 0; i < 5; i++) p.shape([[s * 3, 70 - i * 32], [s * (50 - i * 7), 40 - i * 34], [s * (58 - i * 8), 24 - i * 33], [s * 6, 52 - i * 31]], flat(i % 2 ? d : a)); p.line([[0, 90], [2, 0], [-2, -92]], 7, a); },
      (p, a, d) => { for (const [x, y, r] of [[-34, 26, 30], [30, 34, 24], [4, -30, 36]]) { for (let i = 0; i < 5; i++) { const q = (i / 5) * 6.283 + r; p.blob(x + Math.cos(q) * r * 0.55, y + Math.sin(q) * r * 0.55, r * 0.5, r * 0.42, { ...flat(a), rot: q }); } p.blob(x, y, r * 0.32, r * 0.32, flat(d)); } },
    ],
    litter: [
      (p, a, d) => { p.shape([[0, 16], [-13, 0], [-6, -14], [8, -13], [13, 2]], flat(a)); p.line([[0, 13], [1, -8]], 2.6, d); },
      (p, a, d) => { for (const s of [-1, 1]) { p.dot(s * 11, s * 5, 5, d); p.blob(s * 11, s * 5, 11, 11, { ...flat(a), a: 0.4 }); } },
    ],
    locals: [
      (p) => { for (const s of [-1, 1]) p.shape([[s * 4, -10], [s * 5, -36], [s * 13, -37], [s * 14, -9]], { f: '#e9e2ff', lw: 2.6 }); p.blob(0, 6, 18, 20, { f: '#e9e2ff', lw: 2.6 }); p.line([[-11, -1], [-5, 0]], 2.6); p.line([[4, 0], [10, -1]], 2.6); p.line([[-5, 9], [0, 7], [5, 9]], 2.4); p.limb([[16, 12], [25, 8], [27, -2]], 6, '#e9e2ff', 2.2); p.blob(28, -7, 9, 9, { f: '#ffe45c', lw: 2.4 }); p.line([[28, -12], [28, -7], [32, -6]], 2); }, // the rabbit somebody was meant to meet, and a watch
      (p) => { p.blob(0, 4, 17, 25, { f: '#7fd06a', lw: 2.6 }); for (const s of [-1, 1]) p.limb([[s * 15, 8], [s * 27, 4], [s * 28, -10]], 9, '#7fd06a', 2.4); for (const [x, y] of [[-10, -12], [9, -14], [-11, 17], [11, 18], [0, -19]]) p.line([[x - 3, y - 3], [x + 3, y + 3]], 2); eyesOn(p, 0, -3, 6.5, 4.6); smile(p, 0, 8, 6); p.blob(0, -25, 7, 5, { f: '#ffb52e', lw: 2 }); }, // free hugs, no takers
      (p) => { p.blob(-4, 8, 17, 18, { f: '#8fd6ff', lw: 2.6 }); eyesOn(p, -3, 2, 6, 4.2); p.blob(-3, 13, 3.4, 4, { f: '#2c1763', lw: 1.6 }); p.line([[19, 30], [20, -4]], 3); for (const [i, on] of [1, 1, 0, 1, 0, 1].entries()) if (on) { const q = (i / 6) * 6.283; p.blob(20 + Math.cos(q) * 9, -10 + Math.sin(q) * 9, 6, 4, { f: '#fff', lw: 1.8, rot: q }); } p.blob(20, -10, 5, 5, { f: '#ffc93c', lw: 1.8 }); p.blob(6, 32, 6, 3.6, { f: '#fff', lw: 1.6 }); }, // a little, a lot, madly…
    ],
  },
  { // 20 — the nursery, level 1 of the story: rows of cradle cells, thin vessels, and those who look after the newborns
    wave: (q) => 25 * Math.pow(1 - Math.abs(Math.sin(q / 68)), 1.5),
    cheers: [['Bonne route !', 'Safe trip!'], ['Allez !', 'Go go go!'], ['Bravo !', 'Bravo!'], ['Plus vite !', 'Faster!'], ['Courage !', 'You can do it!'], ['On est avec toi !', 'We are with you!']],
    deco: [
      (p, a, d) => { p.blob(0, 0, 58, 53, { ...flat(a), n: 14, w: 0.02 }); p.blob(6, 9, 27, 23, flat(d)); p.blob(-26, -23, 12, 8, { ...flat(d), rot: -0.6 }); }, // a cradle cell
      (p, a, d) => { for (const [x, y, r] of [[-30, 26, 32], [31, 20, 28], [0, -28, 34]]) { p.blob(x, y, r, r * 0.95, flat(a)); p.blob(x + 3, y + 4, r * 0.42, r * 0.38, flat(d)); } },
      (p, a, d) => { p.line([[-30, 98], [22, 62], [26, 24], [-22, -8], [-24, -46], [24, -96]], 11, a); for (const [x, y, r] of [[-12, 42, 23], [14, -28, 25], [-26, 78, 9], [34, -66, 10]]) { p.blob(x, y, r, r * 0.95, flat(d)); p.blob(x + 1, y + 2, r * 0.45, r * 0.4, flat(a)); } }, // a thin vessel, and cells asleep in its bends
      (p, a, d) => { p.line([[-84, -58], [-36, -74], [28, -56], [84, -72]], 7, a); for (const [x, y, r] of [[-48, 4, 21], [2, 34, 25], [50, -6, 19]]) { p.line([[x, -64], [x + 2, y - r]], 4, a); p.blob(x, y, r, r, flat(d)); p.blob(x, y, r * 0.5, r * 0.46, flat(a)); } }, // hung in a row, rocking
    ],
    litter: [
      (p, a, d) => { for (const [x, y, r] of [[-12, 10, 9], [10, -6, 12], [14, 18, 5]]) { p.blob(x, y, r, r, flat(a)); p.blob(x - r * 0.3, y - r * 0.3, r * 0.34, r * 0.28, flat(d)); } },
      (p, a, d) => { p.line([[-20, 4], [0, -9], [20, 4]], 6, a); p.line([[-13, 17], [0, 8], [13, 17]], 5, d); },
    ],
    locals: [
      (p) => { for (const s of [-1, 1]) p.limb([[s * 14, 8], [s * 23, 2], [s * 25, -11]], 5, '#ffe3ee', 2.2); p.blob(0, 6, 19, 19, { f: '#ffe3ee', lw: 2.6, n: 14, w: 0.02 }); p.shape([[-16, -4], [-14, -17], [0, -23], [14, -17], [16, -4], [0, -9]], { f: '#fffaf0', lw: 2.4 }); eyesOn(p, 0, 4, 6, 3.8); smile(p, 0, 12, 5); }, // one of the nurses
      (p) => { p.blob(0, 6, 21, 19, { f: '#fff0c4', lw: 2.6, n: 14, w: 0.02 }); p.blob(2, 4, 11, 10, { f: '#fff9ef', lw: 2.2 }); p.line([[-4, 3], [-1, 5], [2, 3]], 1.9); p.line([[5, 3], [8, 5], [10, 3]], 1.9); p.line([[-7, 11], [-3, 18], [6, 18], [13, 13]], 2.4); }, // asleep in a cradle
      (p) => { p.blob(-9, 9, 13, 14, { f: '#dcc8ff', lw: 2.6 }); p.blob(12, 12, 11, 12, { f: '#ffc79a', lw: 2.6 }); eyesOn(p, -9, 6, 4.6, 3.2); eyesOn(p, 12, 9, 4.4, 3.1); smile(p, -9, 13, 4, 2); smile(p, 12, 16, 3.6, 2); },
    ],
  },
];
