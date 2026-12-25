// Everything a racer can meet on the track: prizes, toys, traps and long bands.
import type { Clade } from '../../shared/genes';
import { bandX, entX, entY, gateX, geyserState, WORM, wormAt, type Band, type Ent } from '../level';
import type { Race } from '../race';
import type { Look } from '../world';
import { CLADE_COLOR, emblem } from './clades';
import { BODY, DISPLAY, INK, Pen, sprite, type C2, type P } from './ink';
import { eyesOn, SCENERY } from './themes';

export interface View { W: number; H: number; S: number; camX: number; camY: number; boil: number; t: number; anchor: number; /** Racers are drawn a little bigger when the camera pulls back. */ fat: number; /** Something is being announced: nobody else talks. */ hush?: boolean }
export const NUC = ['#ff5d6c', '#4aa8ff', '#ffc93c', '#4fd08a'];
const LETTER = ['A', 'T', 'G', 'C'];

export const X = (v: View, x: number) => v.W / 2 + (x - v.camX) * v.S;
export const Y = (v: View, y: number) => v.H * v.anchor - (y - v.camY) * v.S;
export const project = (v: View, x: number, y: number): P => [X(v, x), Y(v, y)];
export const lowest = (v: View) => v.camY - (v.H * (1 - v.anchor)) / v.S;
export const highest = (v: View) => v.camY + (v.H * v.anchor) / v.S;
export function put(c: C2, v: View, x: number, y: number, s: number, rot: number, f: () => void) {
  c.save(); c.translate(X(v, x), Y(v, y)); if (rot) c.rotate(rot); c.scale(v.S * s, v.S * s); f(); c.restore();
}

export function nucSprite(c: C2, i: number, boil: number) {
  sprite(c, 'nuc' + i, 28, 28, boil, (p) => {
    if (i === 0) p.poly([[0, -11], [11, 8], [-11, 8]], { f: NUC[0], lw: 2.4 }); else if (i === 1) p.blob(0, 0, 9.5, 9.5, { f: NUC[1], lw: 2.4 });
    else if (i === 2) p.poly([[-9, -9], [9, -9], [9, 9], [-9, 9]], { f: NUC[2], lw: 2.4 }); else p.poly([[0, -11], [11, 0], [0, 11], [-11, 0]], { f: NUC[3], lw: 2.4 });
    p.c.fillStyle = '#fff'; p.c.font = `800 11px ${BODY}`; p.c.textAlign = 'center'; p.c.textBaseline = 'middle'; p.c.fillText(LETTER[i], 0, i === 0 ? 3 : 1);
  });
}
export function helix(p: Pen, s = 1) {
  const A: P[] = [], B: P[] = [];
  for (let i = 0; i <= 10; i++) { const f = i / 10, y = (-20 + f * 40) * s, x = Math.sin(f * 7.5) * 10 * s; A.push([x, y]); B.push([-x, y]); }
  for (let i = 1; i < 10; i++) p.line([A[i], B[i]], 2.2 * s, NUC[i % 4]);
  p.limb(A, 3.4 * s, '#ffc93c', 1.6 * s); p.limb(B, 3.4 * s, '#ff7aa8', 1.6 * s);
}
export function heartShape(p: Pen, r: number, f: string, lw = 2.6) {
  p.shape([[0, r], [-r * 0.9, r * 0.15], [-r * 1.05, -r * 0.55], [-r * 0.5, -r * 1.02], [0, -r * 0.42], [r * 0.5, -r * 1.02], [r * 1.05, -r * 0.55], [r * 0.9, r * 0.15]], { f, lw });
}
export function shieldIcon(p: Pen, s = 1) { p.shape([[0, -17 * s], [15 * s, -11 * s], [14 * s, 5 * s], [0, 18 * s], [-14 * s, 5 * s], [-15 * s, -11 * s]], { f: '#5fd3f3', lw: 2.8 * s }); p.line([[-6 * s, -1 * s], [-1 * s, 5 * s], [8 * s, -6 * s]], 3.4 * s, '#fff'); }

// ------------------------------------------------------------------ single things
export function thing(c: C2, v: View, b: Look, race: Race, e: Ent, t: number) {
  const x = entX(e, t), y = entY(e, t), bo = v.boil + e.id, bob = Math.sin(v.t * 3 + e.ph) * 3, me = race.me, near = Math.max(0, 1 - Math.hypot(me.x - x, me.y - y) / 190);
  switch (e.k) {
    case 'nuc': case 'gene': case 'shield': {
      const g = 1 + Math.sin(v.t * 4 + e.ph) * 0.07 + near * 0.22, col = e.k === 'nuc' ? NUC[e.a % 4] : e.k === 'gene' ? '#ffe45c' : '#8fe3ff';
      c.save(); c.globalAlpha = 0.5 + near * 0.3; put(c, v, x, y, 1.3 + Math.sin(v.t * 3) * 0.1 + near * 0.3, v.t * 0.9 + e.id, () => sprite(c, 'rays' + col, 120, 120, bo, (p) => p.star(0, 0, 48, { f: col, n: 10, in: 0.5, s: false }))); c.restore();
      if (e.k === 'nuc') put(c, v, x, y + bob, 2.7 * g, Math.sin(v.t * 2 + e.ph) * 0.16, () => nucSprite(c, e.a % 4, bo));
      else if (e.k === 'shield') put(c, v, x, y + bob, g * 1.1, 0, () => sprite(c, 'bshield', 76, 76, bo, (p) => { p.blob(0, 0, 31, 31, { f: '#dff8ff', lw: 3, a: 0.92 }); p.blob(-14, -15, 5, 8, { f: '#fff', s: false, rot: 0.6 }); shieldIcon(p, 0.95); }));
      else put(c, v, x, y, g * 1.15, Math.sin(v.t * 2) * 0.3, () => sprite(c, 'gene', 60, 66, bo, (p) => { p.blob(0, 0, 18, 27, { f: '#fff6e6', lw: 2.8 }); helix(p, 0.9); })); break;
    }
    case 'ring': put(c, v, x, y, 1 + near * 0.12, 0, () => {
      const p = new Pen(c, e.id, v.boil), z = (v.t * 2.4) % 1;
      c.globalAlpha = e.tt ? 0.35 : 1;
      p.blob(0, 0, e.r + 6, 13, { s: INK, lw: 10 }); p.blob(0, 0, e.r + 6, 13, { s: b.accent, lw: 5 });
      for (let i = 0; i < 2; i++) { const yy = 20 - ((z + i * 0.5) % 1) * 44; p.line([[-11, yy + 7], [0, yy - 4], [11, yy + 7]], 5, b.accent); }
    }); break;
    case 'dna': dna(c, v, race, e); break;
    case 'baby': put(c, v, x, y, 1 + Math.sin(v.t * 5 + e.id) * 0.06 + near * 0.15, Math.sin(v.t * 6 + e.id) * 0.25, () => baby(c, bo)); break;
    case 'crate': put(c, v, x, y, 1, Math.sin(e.id * 7) * 0.09, () => sprite(c, `@cra.${e.id % 3}`, 58, 58, bo, (p) => {
      p.shape([[-22, -20], [0, -23], [22, -20], [23, 0], [21, 21], [0, 23], [-22, 20], [-24, 0]], { f: b.soft, dots: b.deco2, dr: 1.3, lw: 3.2 }); p.blob(-11, -13, 5, 3, { f: '#fff', s: false, a: 0.8 });
      if (e.id % 3 === 0) { p.dot(-6, -1, 2.2); p.dot(6, -1, 2.2); p.blob(0, 8, 3.4, 4, { f: '#fff', lw: 1.8 }); } else if (e.id % 3 === 1) { p.line([[-9, 0], [-6, 2], [-3, 0]], 2.2); p.line([[3, 0], [6, 2], [9, 0]], 2.2); } else { p.line([[-14, 6], [-4, -2], [2, 8], [14, -4]], 2.2, b.line); }
    })); break;
    case 'bumper': {
      const q = e.tt ? Math.max(0, 1 - (t - e.tt) / 0.4) : 0, s = Math.sin(q * 15) * q * 0.3; put(c, v, x, y, (e.r / 35) * (1 + near * 0.05), 0, () => { c.scale(1 + s, 1 - s); sprite(c, q > 0 ? '@bumhit' : '@bum', 104, 104, bo, (p) => {
        p.blob(0, 5, 41, 41, { f: b.wall2, lw: 3.6 }); p.blob(0, 0, 38, 38, { f: b.accent, lw: 3.6 }); p.blob(0, 0, 27, 27, { f: '#fff', lw: 3 }); p.blob(-24, -22, 5, 8, { f: '#fff', s: false, rot: 0.8 });
        if (q > 0) { for (const k of [-1, 1]) p.line([[k * 14, -10], [k * 6, -4], [k * 14, 2]], 3.2); p.blob(0, 12, 8, 8, { f: '#c8325a', lw: 2.4 }); } else { eyesOn(p, 0, -4, 9, 5); p.shape([[-10, 7], [0, 10], [10, 7], [6, 15], [0, 17], [-6, 15]], { f: '#c8325a', lw: 2.2 }); }
      }); }); break;
    }
    case 'whirl': whirl(c, v, b, e); break;
    case 'worm': worm(c, v, b, e, t); break;
    case 'boulder': put(c, v, x, y, e.r / 34, Math.sin(v.t * 9 + e.ph) * 0.05, () => boulder(c, b, bo)); break;
    case 'bubble': { const w = Math.sin(v.t * 9 + e.ph) * near * 0.09; put(c, v, x, y + bob, e.r / 32, 0, () => { c.scale(1 + w, 1 - w); sprite(c, `@bub.${e.id % 3}`, 84, 84, bo, (p) => {
      p.blob(0, 0, 32, 32, { f: b.soft, lw: 3.2, a: 0.92 }); p.blob(-12, -13, 6, 9, { f: '#fff', s: false, rot: 0.6 });
      if (e.id % 3) { p.line([[-13, -1], [-8, 2], [-3, -1]], 2.4); p.line([[4, -1], [9, 2], [14, -1]], 2.4); p.blob(1, 11, 4, 3, { f: '#fff', lw: 2 }); } else { eyesOn(p, 1, 0, 8, 4.6); p.line([[-4, 12], [1, 14], [6, 12]], 2.3); }
    }); }); break; }
    case 'pillar': { const q = near > 0.02 ? (me.x > x + 20 ? 1 : me.x < x - 20 ? -1 : 0) : 0; put(c, v, x, y, e.r / 36, 0, () => sprite(c, `@pil.${q}.${e.id % 2}`, 100, 100, bo, (p) => {
      p.blob(0, 0, 38, 38, { f: b.wall, dots: b.wall2, dr: 1.9, lw: 4, n: 9, w: 0.09 });
      if (e.id % 2) { p.blob(0, 0, 24, 24, { s: b.wall2, lw: 3 }); p.blob(0, 0, 13, 13, { f: '#fff', lw: 3 }); p.dot(q * 5, 0, 6); } else { eyesOn(p, 0, -5, 11, 7, q); p.line([[-9, 13], [0, 10], [9, 13]], 3); }
    })); break; }
    case 'spike': put(c, v, x, y, (e.r / 16) * (1 + near * 0.1), Math.sin(v.t * 2 + e.ph) * 0.2, () => sprite(c, '@spk', 66, 66, bo, (p) => {
      p.star(0, 0, 27, { f: b.danger, n: 11, in: 0.56, lw: 2.8 }); p.blob(0, 0, 13, 13, { f: b.danger2, lw: 2.2 }); eyesOn(p, 0, 0, 5, 3.3); p.line([[-9, -7], [-2, -4]], 2.3); p.line([[9, -7], [2, -4]], 2.3); p.line([[-4, 7], [0, 5.5], [4, 7]], 2);
    })); break;
    case 'bact': { const dir = Math.cos(t * e.b + e.ph) > 0 ? 1 : -1; put(c, v, x, y, e.r / 21, 0, () => { c.scale(dir, 1); sprite(c, '@bac', 90, 70, bo, (p) => {
      for (const i of [-1, 0, 1]) p.line([[-26, i * 6], [-34, i * 9 - 3], [-41, i * 11 + 3]], 2.4);
      p.blob(0, 2, 28, 17, { f: b.danger, dots: b.danger2, dr: 1.6, lw: 3 }); eyesOn(p, 12, -1, 5.5, 4); p.line([[8, 9], [14, 12], [20, 8]], 2.4);
      p.shape([[-4, -12], [0, -24], [16, -25], [24, -13], [10, -15]], { f: '#fff6e6', lw: 2.4 }); p.dot(6, -19, 2.4, b.accent); p.dot(14, -20, 2.4, b.accent);
    }); }); break; }
    case 'geyser': geyser(c, v, b, e, t); break;
    case 'curtain': curtain(c, v, b, e, near); break;
    case 'gate': gate(c, v, b, e, t); break;
    case 'rotor': put(c, v, x, y, 1, -(t * e.b + e.ph), () => sprite(c, '@rot', 230, 230, bo, (p) => {
      for (const r of [0, 1, 2, 3]) { const a = (r * Math.PI) / 2, dx = Math.cos(a), dy = Math.sin(a); p.limb([[dx * 14, dy * 14], [dx * 50 - dy * 5, dy * 50 + dx * 5], [dx * 84, dy * 84]], 14, b.danger); p.star(dx * 86, dy * 86, 15, { f: b.danger2, n: 7, in: 0.6, lw: 2.6 }); }
      p.blob(0, 0, 25, 25, { f: b.accent, lw: 3.4 }); eyesOn(p, 0, -2, 8, 5); p.line([[-6, 11], [0, 8], [6, 11]], 2.6);
    })); break;
    case 'acid': put(c, v, x, y, 1, 0, () => {
      const p = new Pen(c, e.id, v.boil, INK, 1.4), w = 1 + Math.sin(v.t * 2 + e.ph) * 0.03;
      p.blob(0, 0, e.r * w, e.a * w, { f: '#46c93a', dots: '#2a9a2a', dr: 2.2, lw: 3.4, w: 0.08, n: 12 }); p.blob(-6, -5, e.r * 0.66, e.a * 0.58, { f: '#8bf04f', s: false, w: 0.1 });
      for (let i = 0; i < 4; i++) { const f = (v.t * 0.7 + i * 0.27 + e.ph) % 1, a = i * 1.9 + e.ph; p.blob(Math.cos(a) * e.r * 0.55, Math.sin(a) * e.a * 0.5 - f * 12, 3 + f * 6, 3 + f * 6, { f: '#d8ff9a', lw: 2, a: 1 - f * 0.7 }); }
    }); break;
    case 'light': break; // drawn in a pass of its own
    case 'macro': put(c, v, x, y, 1 + Math.sin(v.t * 1.6 + e.ph) * 0.04, 0, () => { macro(c, bo, 'sleep'); const f = (v.t * 0.6 + e.ph) % 1; c.globalAlpha = 1 - f; c.fillStyle = '#fff'; c.font = `${12 + f * 12}px ${DISPLAY}`; c.fillText('z', 22 + f * 12, -26 - f * 22); }); break;
  }
}

/** One of the little ones that tag along. */
export const baby = (c: C2, boil: number) => sprite(c, 'baby', 34, 50, boil, (p) => { p.line([[0, 4], [3, 11], [-2, 17], [2, 22]], 3); p.blob(0, -5, 10, 11, { f: '#fff6e6', lw: 2.6 }); p.dot(-3.6, -6, 1.8); p.dot(3.6, -6, 1.8); p.dot(-6, -1.6, 1.8, '#ff9eb5'); p.dot(6, -1.6, 1.8, '#ff9eb5'); p.line([[-2, -1], [0, 0.6], [2, -1]], 1.5); });

export function macro(c: C2, boil: number, mode: 'sleep' | 'chase' | 'lost') {
  sprite(c, 'mac' + mode, 110, 110, boil, (p) => {
    p.blob(0, 2, 34, 33, { f: '#ffffff', lw: 3.4, n: 9, w: 0.1 }); p.blob(8, 12, 15, 11, { f: '#cdd9ff', s: false });
    if (mode === 'sleep') { p.line([[-17, 0], [-11, 3], [-5, 0]], 3); p.line([[5, 0], [11, 3], [17, 0]], 3); p.line([[-4, 14], [4, 14]], 2.8); }
    else if (mode === 'chase') { eyesOn(p, 0, -3, 11, 7); p.line([[-20, -15], [-6, -9]], 3.4); p.line([[20, -15], [6, -9]], 3.4); p.shape([[-17, 9], [17, 9], [12, 25], [0, 28], [-12, 25]], { f: '#7a1f3d', lw: 3 }); p.poly([[-12, 10], [-8, 17], [-4, 10], [0, 17], [4, 10], [8, 17], [12, 10]], { f: '#fff', lw: 1.8 }); }
    else { eyesOn(p, 0, -2, 11, 6); p.line([[-6, 14], [0, 11], [7, 15]], 2.8); }
    p.shape([[-25, -18], [-22, -38], [0, -43], [22, -38], [25, -18], [0, -22]], { f: '#3b57c9', lw: 3 }); p.star(0, -31, 7, { f: '#ffe45c', lw: 1.8 }); p.limb([[-27, -17], [0, -21], [27, -17]], 3, '#20306f', 1.8);
  });
}
export function boulder(c: C2, b: Look, boil: number) {
  sprite(c, '@bou', 100, 100, boil, (p) => {
    const q = p.blob(0, 0, 40, 40, { f: b.danger, lw: 4, n: 9, w: 0.07 }); p.clip(q, () => { p.blob(9, 13, 34, 31, { f: b.danger2, s: false, a: 0.4 }); for (const [x, y, r] of [[-22, -20, 7], [20, -24, 5], [26, 10, 6], [-26, 14, 5], [2, 28, 7]]) p.blob(x, y, r, r * 0.8, { f: b.danger2, lw: 2.2 }); });
    eyesOn(p, 0, -4, 11, 7); p.line([[-21, -16], [-6, -11]], 3.6); p.line([[21, -16], [6, -11]], 3.6); p.line([[-10, 14], [-4, 10], [4, 13], [10, 10]], 3.2);
  });
}

/** A hoop across the path, with the mutation it grows floating above. */
function dna(c: C2, v: View, race: Race, e: Ent) {
  const o = race.level.forks[e.a]?.offers?.[e.b]; if (!o) return;
  const q = CLADE_COLOR[o.c as Clade], w = e.r - 10, past = race.me.gate >= e.a, pulse = 1 + Math.sin(v.t * 5) * 0.04;
  put(c, v, e.x, e.y, 1, 0, () => {
    const p = new Pen(c, e.id, v.boil); c.globalAlpha = past ? 0.3 : 1;
    c.save(); c.globalAlpha *= 0.28; c.fillStyle = q.a; c.beginPath(); c.ellipse(0, 0, w, 25, 0, 0, 7); c.fill(); c.restore();
    p.blob(0, 0, w, 24, { s: INK, lw: 14, n: 16, w: 0.01 }); p.blob(0, 0, w, 24, { s: q.a, lw: 8, n: 16, w: 0.01 });
    c.strokeStyle = q.c; c.lineWidth = 4; c.setLineDash([12, 18]); c.lineDashOffset = -v.t * 60; c.beginPath(); c.ellipse(0, 0, w, 24, 0, 0, 7); c.stroke(); c.setLineDash([]);
    for (let i = 0; i < 2; i++) { const yy = 26 - ((v.t * 1.6 + i * 0.5) % 1) * 60; p.line([[-16, yy + 10], [0, yy - 5], [16, yy + 10]], 6, q.c); }
    if (past) return; c.translate(0, -104 + Math.sin(v.t * 3) * 4); c.scale(pulse, pulse); p.star(0, 0, 60, { f: q.a, n: 12, in: 0.78, lw: 3.6, rot: v.t * 0.5 }); p.blob(0, 0, 41, 41, { f: q.c, lw: 3.4 }); emblem(p, o.c as Clade, 1.55);
    for (let i = 0; i < o.lv && o.lv > 1; i++) p.star((i - (o.lv - 1) / 2) * 20, 50, 10, { f: '#ffe45c', lw: 2.2 });
  });
}

function whirl(c: C2, v: View, b: Look, e: Ent) {
  put(c, v, e.x, e.y, 1, 0, () => {
    c.fillStyle = b.dark ? 'rgba(255,255,255,.12)' : 'rgba(255,255,255,.4)'; c.beginPath(); c.arc(0, 0, e.r, 0, 7); c.fill(); c.lineCap = 'round';
    const rot = -v.t * 3.4 * e.a;
    for (let k = 0; k < 3; k++) { c.beginPath(); for (let i = 0; i <= 18; i++) { const f = i / 18, a = rot + k * 2.094 + f * 3.6 * e.a, r = 24 + (e.r - 26) * f; if (i) c.lineTo(Math.cos(a) * r, Math.sin(a) * r); else c.moveTo(Math.cos(a) * r, Math.sin(a) * r); } c.strokeStyle = INK; c.globalAlpha = 0.55; c.lineWidth = 9; c.stroke(); c.globalAlpha = 1; c.strokeStyle = k ? b.soft : b.accent; c.lineWidth = 5; c.stroke(); }
    c.rotate(rot); sprite(c, '@eye', 70, 70, v.boil + e.id, (p) => { p.star(0, 0, 29, { f: b.danger, n: 8, in: 0.7, lw: 3 }); p.blob(0, 0, 17, 17, { f: INK, lw: 2 }); p.blob(-5, -5, 4, 4, { f: '#fff', s: false }); });
  });
}

function worm(c: C2, v: View, b: Look, e: Ent, t: number) {
  const dir = Math.cos(t * e.b + e.ph) * e.b > 0 ? 1 : -1;
  for (let i = WORM - 1; i >= 0; i--) {
    const [x, y] = wormAt(e, t, i), s = (e.r / 27) * (i ? 1 - i * 0.045 : 1.12);
    put(c, v, x, y, s, 0, () => {
      if (i) { sprite(c, `@wrm${i % 2}`, 76, 80, v.boil + i, (p) => { for (const q of [-1, 1]) p.limb([[q * 9, 20], [q * 12, 33]], 5, b.danger, 2.2); p.blob(0, 0, 27, 26, { f: i % 2 ? b.danger2 : b.danger, lw: 3.4 }); p.blob(-9, -10, 5, 7, { f: '#fff', s: false, a: 0.6, rot: 0.6 }); }); return; }
      c.scale(dir, 1); sprite(c, '@wrmh', 96, 100, v.boil, (p) => { for (const q of [-1, 1]) { p.line([[4 + q * 9, -22], [8 + q * 15, -40]], 3); p.dot(8 + q * 15, -41, 5, b.accent); } p.blob(0, 0, 30, 29, { f: b.danger, lw: 3.8 }); eyesOn(p, 7, -5, 10, 7, 1); p.line([[-13, -18], [0, -13]], 3.4); p.line([[27, -18], [14, -13]], 3.4); p.shape([[-8, 8], [24, 7], [18, 20], [6, 22], [-4, 19]], { f: '#7a1f3d', lw: 3 }); p.poly([[-2, 9], [2, 15], [6, 9]], { f: '#fff', lw: 1.8 }); p.poly([[12, 8], [16, 14], [20, 8]], { f: '#fff', lw: 1.8 }); });
    });
  }
}

function geyser(c: C2, v: View, b: Look, e: Ent, t: number) {
  const s = e.a, st = geyserState(e, t), len = st === 2 ? e.r : st * 26, p = new Pen(c, e.id, v.boil, INK, 1.6);
  put(c, v, e.x, e.y, 1, 0, () => {
    if (st > 0) {
      const pts: P[] = []; for (let i = 0; i <= 7; i++) pts.push([-s * (i / 7) * len, Math.sin(i * 1.4 + v.t * 22) * (st === 2 ? 5 : 2)]);
      p.ribbon(pts, (f) => (st === 2 ? 30 - 6 * f : 12), { f: b.danger, lw: 3 });
      if (st === 2) { p.ribbon(pts, () => 11, { f: b.danger2, s: false }); for (let i = 0; i < 4; i++) p.blob(-s * len + Math.sin(v.t * 20 + i) * 9, (i - 1.5) * 13, 9, 9, { f: b.danger, lw: 2.4 }); }
      else { c.globalAlpha = 0.5 + 0.5 * Math.sin(v.t * 26); c.strokeStyle = b.danger; c.lineWidth = 3; c.setLineDash([9, 9]); c.beginPath(); c.moveTo(-s * 30, 0); c.lineTo(-s * e.r, 0); c.stroke(); c.setLineDash([]); c.globalAlpha = 1; }
    }
    p.shape([[s * 24, -27], [-s * 2, -20], [-s * 9, -13], [-s * 9, 13], [-s * 2, 20], [s * 24, 27]], { f: b.accent, lw: 3.2 }); p.blob(-s * 6, 0, 5, 11, { f: '#5a1f2e', lw: 2.4 });
  });
}

function curtain(c: C2, v: View, b: Look, e: Ent, near: number) {
  const p = new Pen(c, e.id, v.boil, b.line, 0.8), n = Math.max(3, Math.round(e.r / 13)), torn = e.tt ? 0.5 : 1, sway = 3 + near * 6;
  put(c, v, e.x, e.y, 1, 0, () => {
    const T: P[] = [], B: P[] = [];
    for (let i = 0; i <= n; i++) { const x = -e.r + (2 * e.r * i) / n; T.push([x, -e.a + Math.sin(v.t * 2 + i) * 3]); B.push([x, e.a + (i % 2 ? 13 : 1) + Math.sin(v.t * (2.4 + near * 6) + i * 1.7) * sway]); }
    p.shape([...T, ...B.reverse()], { f: b.soft, lw: 3, a: 0.78 * torn });
    for (let i = 0; i < n; i++) { const x = -e.r + (2 * e.r * (i + 0.5)) / n; c.globalAlpha = 0.6 * torn; p.line([[x, -e.a + 6], [x + 2, e.a - 6]], 2.4, b.wall2); }
    c.globalAlpha = 1;
  });
}

/** Two sleepy jaws sliding together: the opening moves but never closes. */
function gate(c: C2, v: View, b: Look, e: Ent, t: number) {
  const g = gateX(e, t), p = new Pen(c, e.id, v.boil, b.line, 0.8), S = v.S, y = Y(v, e.y);
  for (const s of [-1, 1]) {
    const tip = X(v, g + s * e.r), base = X(v, (s > 0 ? e.hi : e.lo) + s * 18), pts: P[] = [[base, y - 25 * S], [tip + s * 10 * S, y - 22 * S], [tip, y], [tip + s * 10 * S, y + 22 * S], [base, y + 25 * S]];
    if ((base - tip) * s < 4) continue;
    p.shape(pts, { f: b.accent, lw: 3.6 * S });
    const ex = tip + s * 26 * S; if ((base - ex) * s > 0) { p.blob(ex, y - 2 * S, 7 * S, 8 * S, { f: '#fff', lw: 2.2 * S }); p.dot(ex - s * 2 * S, y - 2 * S, 3 * S); }
  }
  // Chevrons in the opening say "through here".
  c.save(); c.strokeStyle = '#fff'; c.lineWidth = 6 * S; c.lineCap = c.lineJoin = 'round'; c.globalAlpha = 0.75; const x = X(v, g), q = ((v.t * 1.8) % 1) * 16 * S;
  c.beginPath(); c.moveTo(x - 15 * S, y + 14 * S - q); c.lineTo(x, y - q); c.lineTo(x + 15 * S, y + 14 * S - q); c.stroke(); c.restore();
}

/** Searchlight held by a guard on the bank. */
export function spot(c: C2, v: View, e: Ent, t: number, alarm: boolean) {
  const x = entX(e, t), y = entY(e, t), px = X(v, x), py = Y(v, y), side = e.id % 2 ? 1 : -1, bx = X(v, (side > 0 ? e.hi : e.lo) + side * 12), by = Y(v, e.y + 20), r = e.r * v.S, col = alarm ? '#ff5d5d' : '#ffe45c';
  c.save(); c.globalAlpha = 0.2; c.fillStyle = col; const a = Math.atan2(py - by, px - bx) + Math.PI / 2;
  c.beginPath(); c.moveTo(bx, by); c.lineTo(px + Math.cos(a) * r, py + Math.sin(a) * r); c.lineTo(px - Math.cos(a) * r, py - Math.sin(a) * r); c.closePath(); c.fill();
  c.globalAlpha = 0.45; c.beginPath(); c.arc(px, py, r, 0, 7); c.fill(); c.globalAlpha = 0.95; c.strokeStyle = col; c.lineWidth = 3 * v.S; c.setLineDash([12 * v.S, 8 * v.S]); c.lineDashOffset = -v.t * 40; c.stroke(); c.restore();
  c.save(); c.translate(bx, by); c.scale(v.S * 1.1, v.S * 1.1); sprite(c, 'guard', 70, 70, v.boil, SCENERY[3].locals[2]); c.restore();
}

// ------------------------------------------------------------------ long bands
/** Currents painted on the floor. */
export function current(c: C2, v: View, b: Look, q: Band) {
  const up = q.k === 'flow', y0 = Math.max(q.y0, lowest(v) - 40), y1 = Math.min(q.y1, highest(v) + 40); if (y1 <= y0) return;
  const col = up ? b.accent : b.danger, st = 40, L: P[] = [], R: P[] = []; for (let y = y0; ; y += st) { const k = Math.min(y, y1), end = Math.min(1, (k - q.y0) / 90, (q.y1 - k) / 90) ** 0.5, x = bandX(q, k); L.push([X(v, x - q.r * end), Y(v, k)]); R.push([X(v, x + q.r * end), Y(v, k)]); if (k >= y1) break; }
  c.save(); c.beginPath(); for (const p of L) c.lineTo(p[0], p[1]); for (const p of R.reverse()) c.lineTo(p[0], p[1]); c.closePath(); c.globalAlpha = 0.24; c.fillStyle = col; c.fill(); c.globalAlpha = 0.6; c.strokeStyle = col; c.lineWidth = 3 * v.S; c.setLineDash([16 * v.S, 12 * v.S]); c.lineDashOffset = v.t * (up ? 260 : -140) * v.S; c.stroke(); c.setLineDash([]);
  c.globalAlpha = 0.9; c.lineCap = c.lineJoin = 'round'; c.lineWidth = 6.4 * v.S; const step = 58, off = (v.t * (up ? 300 : -130)) % step, cols = q.r > 80 ? 3 : 2, d = (up ? 1 : -1) * 9 * v.S;
  for (let y = Math.floor(y0 / step) * step + off; y < y1; y += step) for (let k = 0; k < cols; k++) {
    const yy = y + (k % 2) * step * 0.5; if (yy < q.y0 + 30 || yy > q.y1 - 30) continue; const x = X(v, bandX(q, yy) + (k - (cols - 1) / 2) * q.r * (cols > 2 ? 0.6 : 0.85)), Yy = Y(v, yy), w = 12 * v.S;
    c.beginPath(); c.moveTo(x - w, Yy + d); c.lineTo(x, Yy - d); c.lineTo(x + w, Yy + d); c.stroke();
  }
  c.restore();
}

/** A strand of DNA to ride: it lights up under the racer. */
export function rail(c: C2, v: View, b: Look, q: Band, riding: boolean, meY: number) {
  const y0 = Math.max(q.y0, lowest(v) - 40), y1 = Math.min(q.y1, highest(v) + 40); if (y1 <= y0) return; const st = 13, S = v.S, A: P[] = [], B: P[] = [], n0 = Math.floor((y0 - q.y0) / st), n1 = Math.ceil((y1 - q.y0) / st), wob = (k: number) => Math.sin(k * 0.62) * 13;
  let lit = 0; for (let k = n0; k <= n1; k++) { const y = Math.min(q.y1, q.y0 + k * st), x = bandX(q, y), w = wob(k), f = Math.min(1, (y - q.y0) / 60, (q.y1 - y) / 60); A.push([X(v, x + w * f), Y(v, y)]); B.push([X(v, x - w * f), Y(v, y)]); if (y < meY) lit = k - n0; }
  const run = (p: P[], a: number, z: number, w: number, col: string) => { if (z <= a) return; c.strokeStyle = col; c.lineWidth = w * S; c.beginPath(); for (let i = a; i <= z; i++) if (i > a) c.lineTo(p[i][0], p[i][1]); else c.moveTo(p[i][0], p[i][1]); c.stroke(); };
  c.save(); c.lineCap = c.lineJoin = 'round'; const last = A.length - 1, done = q.used || q.got > 0.7;
  if (riding && lit > 0) { c.globalAlpha = 0.35; run(A, 0, lit, 26, '#ffe45c'); c.globalAlpha = 1; }
  for (let i = 1; i < last; i += 2) { c.strokeStyle = riding && i < lit ? '#fff' : NUC[(i + n0 + 400) % 4]; c.lineWidth = 3.6 * S; c.beginPath(); c.moveTo(A[i][0], A[i][1]); c.lineTo(B[i][0], B[i][1]); c.stroke(); }
  run(A, 0, last, 8.4, INK); run(B, 0, last, 8.4, INK); run(A, 0, last, 4.4, b.accent); run(B, 0, last, 4.4, b.soft); if (riding || done) { run(A, 0, lit, 4.8, '#fff'); run(B, 0, lit, 4.8, '#ffe45c'); }
  c.restore();
  if (q.y0 > lowest(v)) put(c, v, bandX(q, q.y0), q.y0, 1, 0, () => sprite(c, '@railin', 60, 60, v.boil, (p) => { p.star(0, 0, 21, { f: b.accent, n: 8, in: 0.72, lw: 3 }); p.poly([[-8, 6], [0, -9], [8, 6]], { f: '#fff', lw: 2.2 }); }));
}

/** A transparent tube running over the walls. */
export function pipe(c: C2, v: View, b: Look, q: Band, top: boolean) {
  const y0 = Math.max(q.y0, lowest(v) - 80), y1 = Math.min(q.y1, highest(v) + 80); if (y1 <= y0) return; const S = v.S, pts: P[] = []; for (let y = y0; ; y += 26) { const k = Math.min(y, y1); pts.push([X(v, bandX(q, k)), Y(v, k)]); if (k >= y1) break; }
  const run = (dx: number, w: number, col: string) => { c.strokeStyle = col; c.lineWidth = w * S; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x + dx * S, y) : c.moveTo(x + dx * S, y))); c.stroke(); };
  c.save(); c.lineCap = 'butt'; c.lineJoin = 'round';
  if (!top) { run(0, 76, b.line); run(0, 68, b.soft); c.globalAlpha = 0.55; run(0, 40, b.dark ? b.bg : b.wall2); c.globalAlpha = 1; for (let y = Math.ceil(y0 / 130) * 130; y < y1; y += 130) { const x = X(v, bandX(q, y)), w = 41 * S; c.fillStyle = b.line; c.beginPath(); c.roundRect(x - w, Y(v, y) - 11 * S, 2 * w, 22 * S, 7 * S); c.fill(); c.fillStyle = b.accent; c.beginPath(); c.roundRect(x - w + 4 * S, Y(v, y) - 7 * S, 2 * w - 8 * S, 14 * S, 5 * S); c.fill(); } }
  else { c.globalAlpha = 0.5; run(-22, 8, '#fff'); c.globalAlpha = 0.25; run(20, 5, '#fff'); }
  c.restore();
  for (const [y, inn] of [[q.y0, 1], [q.y1, 0]] as const) if (!top && y > lowest(v) - 60 && y < highest(v) + 60) put(c, v, bandX(q, y), y, inn ? 1 + Math.sin(v.t * 6) * 0.03 : 1, 0, () => sprite(c, '@pip' + inn, 130, 90, v.boil, (p) => { p.blob(0, 0, 54, 25, { f: b.accent, lw: 4 }); p.blob(0, 0, 38, 14, { f: INK, lw: 2 }); if (inn) p.poly([[-10, 4], [0, -10], [10, 4]], { f: '#fff', lw: 2 }); }));
}

/** Crest of a wave sweeping the track. */
export function crest(c: C2, v: View, y: number, b: Look) {
  const S = v.S, yy = Y(v, y), st = 20; c.save();
  const edge = (dy: number, amp: number, k: number) => { for (let x = -20; x <= v.W + 20; x += st) c.lineTo(x, yy + (dy + Math.sin(x / (34 * S) + k + v.t * 7) * amp + Math.abs(Math.sin(x / (21 * S) + k)) * amp * 0.7) * S); };
  c.globalAlpha = 0.24; c.fillStyle = '#fff'; c.beginPath(); edge(-14, 8, 0); c.lineTo(v.W + 20, yy + 190 * S); c.lineTo(-20, yy + 190 * S); c.fill();
  c.globalAlpha = 1; c.lineWidth = 5 * S; c.strokeStyle = b.line; c.fillStyle = '#fff'; c.beginPath(); edge(-24, 9, 0); for (let x = v.W + 20; x >= -20; x -= st) c.lineTo(x, yy + (20 + Math.sin(x / (26 * S) + v.t * 5) * 9) * S); c.closePath(); c.stroke(); c.fill();
  c.strokeStyle = b.accent; c.lineWidth = 6 * S; c.beginPath(); edge(2, 7, 0.6); c.stroke(); c.restore();
}
