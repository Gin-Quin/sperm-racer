// Small inked drawings that go on buttons, all in a box of 40 x 40 centred on (0,0).
import { btn, h, live } from '../dom';
import { INK, Pen, type P } from '../draw/ink';
import { helix } from '../draw/world';

const SUN = '#ffc93c', PINK = '#ff7aa8', RED = '#ff5d5d', TEAL = '#3ed6b0', SKY = '#8fe3ff', VIO = '#b78bff', W = '#fff', LW = 2.8;
/** A little swimmer, head at (x, y), tail hanging down. */
const kid = (p: Pen, x: number, y: number, r: number, f: string, s = 1) => { p.limb([[x, y + r * 0.6], [x - 3 * s, y + r * 1.6], [x + 3 * s, y + r * 2.3], [x - 1 * s, y + r * 3]], 2.4, f, 1.8); p.blob(x, y, r, r * 1.1, { f, lw: LW }); p.dot(x - r * 0.36, y - r * 0.1, 1.5); p.dot(x + r * 0.36, y - r * 0.1, 1.5); };
const arrow = (p: Pen, a: P, b: P, s: number, lw = 4, f = INK) => { const t = Math.atan2(b[1] - a[1], b[0] - a[0]); p.line([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], b], lw, f); for (const k of [-1, 1]) p.line([[b[0] - Math.cos(t + k * 0.75) * s, b[1] - Math.sin(t + k * 0.75) * s], b], lw, f); };

const DRAW = {
  stadium: (p) => {
    for (const s of [-1, 1]) p.poly([[s * 17, -17], [s * 7, -17], [-s * 3, 0], [s * 6, 2]], { f: s < 0 ? SKY : '#408ae4', lw: LW });
    p.blob(0, 5, 13, 13, { f: SUN, lw: LW }); p.blob(0, 5, 9.5, 9.5, { f: '#ffe987', s: '#d88a16', lw: 1.6 });
    p.c.rotate(0.42); kid(p, 2, 1, 3.8, W);
  },
  pulse: (p) => {
    p.blob(0, 0, 16, 16, { f: PINK, lw: LW, w: 0.1 }); p.blob(1, 1, 11, 10, { f: '#983885', s: false });
    p.dot(-6, -10, 2, W); p.limb([[-18, 1], [-9, 1], [-5, -12], [1, 13], [7, -5], [10, 1], [18, 1]], 3, '#fcfaad', 2);
  },
  lab: (p) => {
    for (const s of [-1, 1]) {
      const x = s * 10;
      p.shape([[x - 8, -14], [x - 8, 17], [x + 8, 17], [x + 8, -14]], { f: s < 0 ? '#99f7dd' : '#dcc6ff', lw: LW });
      kid(p, x, -4, 4.3, W, s); p.limb([[x - 7, -14], [x + 7, -14]], 5, s < 0 ? TEAL : VIO, 2.4);
    }
  },
  friends: (p) => { kid(p, -10, -6, 7.5, SKY, -1); kid(p, 10, -6, 7.5, VIO); kid(p, 0, -1, 9, SUN); },
  story: (p) => { p.poly([[-17, -11], [-6, -15], [6, -11], [17, -15], [17, 12], [6, 16], [-6, 12], [-17, 16]], { f: '#fff3df', lw: LW }); p.line([[-6, -15], [-6, 12]], 1.8); p.line([[6, -11], [6, 16]], 1.8); p.c.setLineDash([4, 5]); p.line([[-12, 8], [-7, 0], [1, 4], [7, -3]], 2.6, RED); p.c.setLineDash([]); p.line([[8, -9], [13, -4]], 3, RED); p.line([[13, -9], [8, -4]], 3, RED); },
  train: (p) => { p.line([[-12, 0], [12, 0]], 6); for (const s of [-1, 1]) { p.blob(s * 10.5, 0, 4.2, 12, { f: PINK, lw: LW }); p.blob(s * 16, 0, 3.4, 7.5, { f: SUN, lw: LW }); } },
  shelf: (p) => { p.shape([[-13, 11], [-14, -6], [-8, -16], [8, -16], [14, -6], [13, 11]], { f: '#d6f4ff', lw: LW }); kid(p, 0, -5, 5.5, PINK); p.poly([[-17, 10], [17, 10], [17, 17], [-17, 17]], { f: SUN, lw: LW }); },
  gear: (p) => { const q: P[] = []; for (let i = 0; i < 32; i++) { const a = (i / 32) * Math.PI * 2, r = i % 4 < 2 ? 16.5 : 12; q.push([Math.cos(a) * r, Math.sin(a) * r]); } p.poly(q, { f: VIO, lw: LW }); p.blob(0, 0, 5.4, 5.4, { f: W, lw: LW }); },
  run: (p) => { p.line([[-12, 17], [-12, -16]], 4); p.poly([[-11, -15], [15, -13], [15, 4], [-11, 3]], { f: W, lw: LW }); for (let i = 0; i < 6; i++) if ((i + (i >> 1)) % 2 === 0) { p.c.fillStyle = INK; p.c.fillRect(-9 + (i >> 1) * 8, -13 + (i % 2) * 8, 8, 8); } },
  plus: (p) => { p.star(0, 1, 18, { f: SUN, lw: LW, in: 0.56 }); p.line([[-5.5, 1], [5.5, 1]], 3.4); p.line([[0, -4.5], [0, 6.5]], 3.4); },
  gene: (p) => { p.c.scale(1.05, 1.05); helix(p, 0.72); },
  brush: (p) => { p.c.rotate(0.72); p.limb([[0, -17], [0, 2]], 5, '#e8b98f', 2.4); p.poly([[-4.5, 1], [4.5, 1], [4.5, 7], [-4.5, 7]], { f: '#c3cad8', lw: 2.4 }); p.shape([[-5, 7], [5, 7], [4, 14], [0, 20], [-4, 14]], { f: RED, lw: LW }); },
  trail: (p) => { p.ribbon([[-4, 18], [5, 11], [-5, 3], [2, -5]], (f) => 3 + 9 * f, { f: SUN, lw: LW }); p.blob(3, -11, 7.4, 7.8, { f: PINK, lw: LW }); p.dot(0.5, -12, 1.4); p.dot(5.5, -12, 1.4); p.star(-12, 7, 5, { f: SKY, lw: 2 }); p.star(12, 13, 4.4, { f: TEAL, lw: 2 }); },
  scene: (p) => { p.poly([[-17, -13], [17, -13], [17, 14], [-17, 14]], { f: SKY, lw: LW }); p.blob(8, -5, 4.2, 4.2, { f: SUN, lw: 2 }); p.poly([[-15.5, 12.5], [-6, -4], [1, 6], [6, 1], [15.5, 12.5]], { f: TEAL, lw: 2.2 }); },
  film: (p) => { p.shape([[-13, 11], [-15, 5], [-11, -1], [-7, 5], [-9, 11]], { f: W, lw: 2.4 }); p.blob(1, 4, 5.4, 7, { f: SUN, lw: 2.4 }); p.blob(13, -2, 6, 11, { f: PINK, lw: 2.4 }); arrow(p, [-13, -9], [3, -15], 6, 3); },
  share: (p) => { p.line([[-9, 1], [9, -10]], 4); p.line([[-9, 1], [9, 11]], 4); p.blob(-10, 1, 6, 6, { f: SUN, lw: LW }); p.blob(10, -11, 6, 6, { f: PINK, lw: LW }); p.blob(10, 11, 6, 6, { f: SKY, lw: LW }); },
  label: (p) => { p.c.rotate(-0.32); p.poly([[-17, 0], [-9, -10], [17, -10], [17, 10], [-9, 10]], { f: '#ffe7a0', lw: LW }); p.blob(-9, 0, 2.6, 2.6, { f: W, lw: 2 }); p.line([[-2, -3], [12, -3]], 2.6); p.line([[-2, 4], [8, 4]], 2.6); },
  free: (p) => { for (const s of [-1, 1]) p.shape([[s * 4, 0], [s * 9, -11], [s * 19, -13], [s * 17, -5], [s * 13, 2], [s * 6, 6]], { f: W, lw: 2.4 }); kid(p, 0, -1, 6.4, PINK); },
  egg: (p) => { p.shape([[0, -17], [9, -9], [13, 3], [8, 14], [0, 17], [-8, 14], [-13, 3], [-9, -9]], { f: '#fff3df', dots: PINK, dr: 1.6, lw: LW }); },
  capote: (p) => {
    p.shape([[-12, 12], [-12, -5], [-8, -11], [-4, -13], [-3, -18], [3, -18], [4, -13], [8, -11], [12, -5], [12, 12]], { f: '#a9f0dc', lw: LW });
    p.line([[-7, 5], [-7, -4], [-5, -7]], 2.8, W);
    p.limb([[-14, 13], [0, 14], [14, 13]], 7, TEAL, LW);
  },
  lesson: (p) => { p.shape([[-7, 18], [-9, 1], [-7, -11], [0, -17], [7, -11], [9, 1], [7, 18]], { f: '#ffd0b0', lw: LW }); p.shape([[-4, -7], [-3, -12], [0, -14], [3, -12], [4, -7], [0, -5]], { f: '#fff0e4', lw: 1.8 }); arrow(p, [-11, -4], [-18, -4], 4.5, 2.8); arrow(p, [11, -4], [18, -4], 4.5, 2.8); },
  speed: (p) => { p.shape([[-17, 10], [-17, -4], [-9, -14], [0, -17], [9, -14], [17, -4], [17, 10], [0, 12]], { f: W, lw: LW }); for (let i = 0; i < 5; i++) { const a = Math.PI * (1 + i / 4); p.line([[Math.cos(a) * 13, 5 + Math.sin(a) * 16], [Math.cos(a) * 10, 5 + Math.sin(a) * 12.5]], 2.2, i > 2 ? RED : INK); } p.line([[0, 5], [8, -5]], 3.4, RED); p.dot(0, 5, 3.4); },
  creature: (p) => { for (const s of [-1, 1]) { p.limb([[s * 5, 7], [s * 6, 14], [s * 11, 16]], 3, PINK, 2); p.limb([[s * 10, -3], [s * 15, -1], [s * 17, -8]], 2.6, PINK, 1.9); } p.blob(0, -4, 11, 11.5, { f: PINK, lw: LW }); p.dot(-4, -5.5, 1.8); p.dot(4, -5.5, 1.8); p.line([[-3, 0], [0, 2], [3, 0]], 2); },
  sperm: (p) => { p.ribbon([[0, 0], [-4, 6], [3, 11], [-3, 18]], (f) => 7 - 4.5 * f, { f: PINK, lw: 2.4 }); p.blob(0, -7, 10, 10.5, { f: PINK, lw: LW }); p.dot(-3.6, -8.5, 1.8); p.dot(3.6, -8.5, 1.8); p.line([[-3, -3.5], [0, -1.5], [3, -3.5]], 2); },
  // The life of a creature in numbers
  cake: (p) => { p.line([[0, -4], [0, -11]], 4.5, SKY); p.shape([[0, -20], [3.2, -15], [0, -11.5], [-3.2, -15]], { f: SUN, lw: 2 }); p.poly([[-15, 1], [15, 1], [15, 16], [-15, 16]], { f: '#ffe0b8', lw: LW }); p.shape([[-16, -4], [0, -5.5], [16, -4], [16, 4], [11, 8], [7, 4], [2, 9], [-3, 4], [-8, 8], [-12, 5], [-16, 4]], { f: PINK, lw: LW }); },
  way: (p) => { p.c.setLineDash([4.5, 5.5]); p.line([[-13, 14], [-4, 17], [1, 9], [-7, 3], [-11, -5], [-2, -9]], 3); p.c.setLineDash([]); p.dot(-14, 14, 3.6, TEAL); p.shape([[9, 9], [2, -4], [3, -13], [9, -17], [15, -13], [16, -4]], { f: RED, lw: LW }); p.blob(9, -7.5, 2.8, 2.8, { f: W, lw: 2 }); },
  pace: (p) => { p.poly([[-6, -17], [6, -17], [14, 16], [-14, 16]], { f: '#e8b98f', lw: LW }); p.poly([[-7.5, -4], [7.5, -4], [10, 7], [-10, 7]], { f: W, lw: 2 }); p.line([[0, 6], [14, -16]], 3, RED); p.blob(9, -8, 3.6, 3.6, { f: SUN, lw: 2.2 }); p.line([[-14, 16], [14, 16]], 4); },
  butt: (p) => { p.c.scale(0.92, 0.92); p.star(7, -6, 13, { f: SUN, lw: LW, n: 8, in: 0.6 }); p.c.rotate(0.78); kid(p, 0, -1, 8, PINK); },
  pierced: (p) => { p.c.translate(0, -1.5); p.c.scale(0.94, 0.94); p.shape([[0, -17], [9, -9], [13, 3], [8, 14], [0, 17], [-8, 14], [-13, 3], [-9, -9]], { f: '#fff3df', dots: PINK, dr: 1.6, lw: LW }); p.poly([[-7, -1], [-3, -5], [0, -2], [4, -6], [7, 0], [5, 6], [1, 4], [-3, 7], [-6, 4]], { f: INK, lw: 2 }); p.limb([[0, 1], [5, 6], [2, 11], [7, 14], [6, 18]], 3, SKY, 2); },
  back: (p) => arrow(p, [12, 0], [-12, 0], 11, 5),
  next: (p) => arrow(p, [-12, 0], [12, 0], 11, 5),
} satisfies Record<string, (p: Pen) => void>;
export type Icon = keyof typeof DRAW;

export const icon = (id: Icon, size = 30) => live(size, size, (c) => { c.scale(size / 42, size / 42); DRAW[id](new Pen(c, 5, 0, INK, 0.4)); }, true);
type Label = Parameters<typeof btn>[0];
/** A button with a drawing in front of its label. */
export const ibtn = (id: Icon, label: Label, on: () => void, cls = '', props: Parameters<typeof btn>[3] = {}) => btn([icon(id, /\bs\b/.test(cls) ? 26 : 34), h('span', null, label)], on, 'ico ' + cls, props);
