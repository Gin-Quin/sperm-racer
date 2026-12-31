// Everybody who plays in the opening film: the youngsters, their instructors, the hero, the crowd and the creatures of the valley.
import { packBody, type Body } from '../../shared/beast';
import { drawCreature, outline } from '../beast/draw';
import { TINTS } from '../beast/kit';
import { partOf } from '../beast/parts';
import { wild } from '../beast/wild';
import { Pen, sprite, type C2, type P } from '../draw/ink';

const { sin, cos, PI, min, max, abs } = Math;
/** One picture of the film. The page is 400 units wide with (0, 0) in the middle; `H` is half its height. `s`: seconds since this shot began, `t`: since the film did, `still`: no shaking, somebody asked for it. */
export interface Shot { c: C2; t: number; s: number; H: number; boil: number; still: boolean }
export const clamp = (v: number, a = 0, b = 1) => min(b, max(a, v)), span = (t: number, a: number, b: number) => clamp((t - a) / (b - a)), ease = (u: number) => u * u * (3 - 2 * u), lerp = (a: number, b: number, u: number) => a + (b - a) * u;
/** Overshoots a little before it settles. */
export const pop = (u: number) => { const v = clamp(u) - 1; return 1 + 2.7 * v * v * v + 1.7 * v * v; };
export const at = (c: C2, x: number, y: number, s: number, rot: number, f: () => void) => { c.save(); c.translate(x, y); if (rot) c.rotate(rot); c.scale(s, s); f(); c.restore(); };
export const shake = (f: Shot, k: number) => { if (!f.still && k > 0) f.c.translate(sin(f.t * 71) * k, cos(f.t * 83) * k); };

const sets = new Map<string, HTMLCanvasElement>();
/** Whatever does not move in a picture is painted once, then only copied: phones stay cool. The last few are kept. */
export function backdrop(f: Shot, key: string, paint: (f: Shot) => void) {
  const w = 270, h = f.H + 110, q = (f.c.canvas.width / 400) * 1.15, k = `${key}|${f.c.canvas.width}|${Math.round(f.H)}`; let cv = sets.get(k);
  if (!cv) { cv = document.createElement('canvas'); cv.width = Math.ceil(w * 2 * q); cv.height = Math.ceil(h * 2 * q); const c = cv.getContext('2d')!; c.scale(q, q); c.translate(w, h); paint({ ...f, c, boil: 0 }); if (sets.size > 5) sets.delete(sets.keys().next().value!); } else sets.delete(k);
  sets.set(k, cv); f.c.drawImage(cv, -w, -h, w * 2, h * 2);
}
let sheet: HTMLCanvasElement | null = null;
/** Several drawings that fade as one: nothing shows through anything. `night`: how black they have turned, before they fade. */
export function layer(f: Shot, a: number, paint: (f: Shot) => void, night = 0) {
  if (a <= 0) return; if (a >= 1 && !night) return paint(f); const { width: w, height: h } = f.c.canvas, m = f.c.getTransform(); sheet ??= document.createElement('canvas'); if (sheet.width !== w || sheet.height !== h) { sheet.width = w; sheet.height = h; }
  const c = sheet.getContext('2d')!; c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, w, h); c.setTransform(m); c.save(); paint({ ...f, c }); c.restore(); if (night) { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-atop'; c.globalAlpha = night; c.fillStyle = '#05030c'; c.fillRect(0, 0, w, h); c.restore(); } f.c.save(); f.c.setTransform(1, 0, 0, 1, 0, 0); f.c.globalAlpha *= a; f.c.drawImage(sheet, 0, 0); f.c.restore();
}
/** Once the film is over. */
export const strike = () => { sets.clear(); sheet = null; };

export type Face = 'calm' | 'smile' | 'effort' | 'sly' | 'stars' | 'shout' | 'stern' | 'worried' | 'asleep' | 'gasp' | 'proud' | 'dizzy' | 'bliss';
export type Wear = 'cap' | 'grad' | 'band' | 'beard' | 'tache' | 'whistle' | 'specs' | 'brows' | 'medal' | 'topknot';
export interface Guy { col?: number; face?: Face; look?: P; /** Keep the face upright even when diving head first. */ tail?: 'stand' | 'swim' | 'dive' | 'none'; phase?: number; drive?: number; wear?: Wear[]; sweat?: boolean; /** Arms, as points from the shoulder. */ arms?: P[][]; blush?: boolean; /** Seen from behind. */ back?: boolean }
export const PINK = 11;

/** A plain one, 62 units of radius like the creatures of the workshop. */
export function guy(p: Pen, o: Guy, t: number) {
  const c = p.c, q = TINTS[o.col ?? PINK], ph = o.phase ?? t * 5, has = (w: Wear) => o.wear?.includes(w), sh = outline(0);
  if (o.tail !== 'none') {
    const pts: P[] = [];
    if (o.tail === 'swim' || o.tail === 'dive') {
      const a = 8 + 26 * (o.drive ?? 0.5), direction = o.tail === 'dive' ? -1 : 1;
      for (let i = 0; i < 12; i++) {
        const f = i / 11;
        pts.push([sin(ph - f * 5.4) * a * f ** 0.7, direction * (44 + f * 225)]);
      }
    }
    else { const w = sin(t * 3) * 4; pts.push([0, 46], [-7 + w * 0.4, 74], [4 + w * 0.5, 98], [24, 112], [52, 114], [78, 104 + w], [94, 88 + w * 1.6]); }
    p.ribbon(pts, (f) => 27 * (1 - f) ** 0.8 + 4, { f: q.a, lw: 4 });
  }
  for (const a of o.arms ?? []) p.limb(a, 11, q.a, 3.4);
  const body = p.curve(sh, true); p.paint(body, { f: q.a, s: false });
  p.clip(body, () => {
    p.blob(0, 30, 40, 38, { f: q.c, s: false, a: 0.55 }); p.shape(sh.map(([x, y]) => [x * 1.02 + 9, y * 1.02 + 9] as P), { dots: q.b, dr: 1.15, s: false, a: 0.8 }); p.shape(sh.map(([x, y]) => [x * 0.93 - 5, y * 0.93 - 6] as P), { f: q.a, s: false, a: 0.86 });
    c.fillStyle = 'rgba(255,255,255,.45)'; c.beginPath(); c.ellipse(-34, -34, 7, 14, 0.75, 0, 7); c.fill();
  });
  p.paint(body, { lw: 4.4 }); if (o.back) { if (has('band')) nape(p, t); return; } face(p, o, t); for (const w of o.wear ?? []) dress(p, w, t, o.face);
  if (o.sweat) for (let i = 0; i < 3; i++) { const u = (t * 1.3 + i / 3) % 1, s = i % 2 ? 1 : -1; p.blob(s * (52 + u * 34), -34 - sin(u * PI) * 22 + u * 26, 5, 8, { f: '#8fe3ff', lw: 2.6, rot: s * -0.5, a: 1 - u * u }); }
  if (has('band')) p.limb([[56, -30], [78, -36 + sin(t * 9) * 5], [98, -26 + sin(t * 9 + 1) * 8]], 6, '#fff', 2.6);
}
/** The headband from behind: a knot, and two ends in the wind. */
function nape(p: Pen, t: number) {
  p.shape([[-61, -23], [-59, -36], [0, -26], [59, -36], [61, -23], [0, -12]], { f: '#fff', lw: 3.6 });
  for (const [s, l] of [[-1, 40], [1, 52]] as const) p.limb([[s * 4, -18], [s * 17 + sin(t * 3.4 + s) * 3, 2], [s * 20 + sin(t * 3.4 + s + 0.9) * 7, l - 14]], 8, '#fff', 2.8);
  p.blob(0, -19, 10, 8.5, { f: '#fff', lw: 3.4 });
}
function face(p: Pen, o: Guy, t: number) {
  const f = o.face ?? 'calm', [lx, ly] = o.look ?? [0, 0], x0 = lx * 7, y0 = ly * 6, ink = p.ink;
  p.c.save(); p.c.translate(x0, y0);
  if (o.blush || f === 'bliss' || f === 'smile') for (const s of [-1, 1]) p.blob(s * 33, 8, 9, 6, { f: '#ff6f95', s: false, a: 0.6 });
  for (const s of [-1, 1]) {
    const x = s * 19, y = -10;
    if (f === 'stars') { p.blob(x, y - 2, 17, 18, { f: '#fff', lw: 3.4 }); p.star(x, y - 2, 13 + sin(t * 11) * 1.6, { f: '#ffc93c', lw: 2.4, rot: sin(t * 3) * 0.3 }); continue; }
    if (f === 'asleep' || f === 'bliss') { p.line(f === 'bliss' ? [[x - 9, y + 2], [x, y - 7], [x + 9, y + 2]] : [[x - 9, y], [x, y + 6], [x + 9, y]], 4.2); continue; }
    if (f === 'dizzy') { p.line([[x - 8, y - 8], [x + 8, y + 8]], 5); p.line([[x + 8, y - 8], [x - 8, y + 8]], 5); continue; }
    if (f === 'effort') { p.line([[x - s * 9, y - 8], [x + s * -1 + s * 5, y], [x - s * 9, y + 8]].map(([a, b]) => [a * 1, b] as P), 4.8); p.line([[x - s * 12, -30], [x + s * 12, -24]], 4.6); continue; }
    if (f === 'gasp' || f === 'shout') { p.blob(x, y - 3, 14, 16, { f: '#fff', lw: 3.4 }); p.dot(x + lx * 5, y - 2 + ly * 4, 5); if (f === 'shout') p.line([[x - s * 14, -20], [x + s * 15, -34]], 7); continue; }
    if (f === 'sly') {
      p.blob(x, y, 15, 15, { f: '#fff', lw: 3.4 }); p.dot(x + lx * 5, y + 2, 7); p.dot(x + lx * 5 - 2.4, y - 0.6, 2.2, '#fff'); p.shape([[x - 19, y - 20], [x + 19, y - 20], [x + 19, y - 3], [x - 19, y - 3]], { f: TINTS[o.col ?? PINK].a, s: false }); p.line([[x - 17, y - 3], [x + 17, y - 3]], 4.4);
      p.line(s > 0 ? [[x - 13, -34], [x, -43], [x + 15, -36]] : [[x - 14, -27], [x, -30], [x + 13, -27]], 6); continue;
    }
    if (sin(t * 1.1 + (o.col ?? 0)) > 0.985) { p.line([[x - 6, y], [x + 6, y]], 3.6); continue; }
    if (f === 'worried') {
      p.line([[x - s * 10, -28], [x, -23], [x + s * 10, -22]], 4);
      p.dot(x, y + 3, 6); p.dot(x - 2, y + 1, 2, '#fff'); continue;
    }
    if (f === 'stern') { p.dot(x + lx * 3, y + 2, 5.6); p.line([[x - s * 13, -15], [x + s * 13, -27]], 7.5); continue; }
    p.dot(x + lx * 2, y, 6.2); p.dot(x + lx * 2 - 2, y - 2.4, 2.1, '#fff'); if (f === 'proud') p.line([[x - 8, -26], [x, -29], [x + 8, -26]], 4);
  }
  if (o.wear?.includes('beard')) { p.c.restore(); return; } // the mouth comes with the beard
  if (f === 'effort') { p.shape([[-13, 13], [0, 10], [13, 13], [12, 25], [0, 27], [-12, 25]], { f: '#fff', lw: 3.4 }); for (const x of [-6, 0, 6]) p.line([[x, 12], [x, 25]], 2.2); }
  else if (f === 'shout') { const w = abs(sin(t * 17)) * 6; p.shape([[-17, 10], [0, 6], [17, 10], [15, 28 + w], [0, 34 + w], [-15, 28 + w]], { f: '#9c2a48', lw: 3.8 }); p.blob(0, 27 + w, 8, 4, { f: '#ff7a94', s: false }); }
  else if (f === 'gasp') p.blob(0, 20, 8, 10, { f: '#9c2a48', lw: 3.4 }); else if (f === 'stern' || f === 'worried') p.line([[-13, 21], [0, 15], [13, 21]], 4.6);
  else if (f === 'sly') p.line([[-12, 15], [2, 21], [15, 16], [24, 5]], 5); else if (f === 'proud' || f === 'stars' || f === 'smile') p.shape([[-15, 8], [0, 12], [15, 8], [10, 23], [0, 26], [-10, 23]], { f: '#9c2a48', lw: 3.4 });
  else if (f === 'dizzy') { p.line([[-14, 16], [-5, 11], [4, 17], [13, 12]], 4); p.shape([[2, 15], [12, 14], [12, 27], [7, 31], [2, 27]], { f: '#ff7a94', lw: 3 }); } else if (f === 'asleep') p.blob(0, 16, 5 + sin(t * 2) * 1.5, 5, { f: '#9c2a48', lw: 3 });
  else p.line([[-9, 7], [0, 13], [9, 7]], 3.8, ink);
  p.c.restore();
}
/** What makes an instructor, a graduate or a samurai. */
function dress(p: Pen, w: Wear, t: number, f: Face = 'calm') {
  switch (w) {
    case 'cap': p.shape([[-52, -34], [-56, -62], [-24, -84], [26, -84], [57, -62], [52, -34]], { f: '#3f6b4a', lw: 4 }); p.shape([[-60, -36], [0, -46], [60, -36], [50, -24], [0, -32], [-50, -24]], { f: '#2a4a34', lw: 4 }); p.star(0, -62, 11, { f: '#ffc93c', lw: 2.6 }); break;
    case 'grad': p.shape([[-40, -36], [-38, -60], [38, -60], [40, -36], [0, -46]], { f: '#2f2458', lw: 4 }); p.poly([[-68, -68], [0, -94], [68, -68], [0, -44]], { f: '#41346b', lw: 4.4 }); p.limb([[0, -69], [36, -62], [52, -52], [54 + sin(t * 4) * 5, -30]], 3, '#ffc93c', 1.8); p.blob(54 + sin(t * 4) * 5, -24, 6, 9, { f: '#ffc93c', lw: 2.8 }); break;
    case 'band': p.shape([[-60, -36], [0, -48], [60, -36], [61, -23], [0, -34], [-61, -23]], { f: '#fff', lw: 3.6 }); p.dot(0, -40, 6, '#e8364f'); break;
    case 'beard': p.shape([[-38, 14], [-14, 8], [0, 14], [14, 8], [38, 14], [34, 54], [12, 96 + sin(t * 2) * 3], [0, 116 + sin(t * 2) * 5], [-14, 94], [-34, 52]], { f: '#fff', lw: 4, dots: '#e4dcf4', dr: 1 }); if (f === 'asleep') p.blob(0, 26, 5, 4.4, { f: '#9c2a48', lw: 3 }); else p.line(f === 'stern' ? [[-10, 28], [0, 23], [10, 28]] : f === 'bliss' || f === 'smile' ? [[-12, 23], [0, 31], [12, 23]] : [[-9, 24], [0, 28], [9, 24]], 3.6); break;
    case 'tache': p.shape([[0, 5], [18, 0], [42, 10], [48, 2], [40, 24], [16, 20], [0, 14], [-16, 20], [-40, 24], [-48, 2], [-42, 10], [-18, 0]], { f: '#4b2f1e', lw: 3 }); break;
    case 'whistle': p.line([[-30, 52], [0, 74], [30, 52]], 3, '#e8364f'); p.blob(0, 78, 11, 9, { f: '#ffc93c', lw: 3 }); p.poly([[6, 70], [24, 70], [24, 77], [8, 78]], { f: '#ffc93c', lw: 3 }); break;
    case 'specs': for (const s of [-1, 1]) p.blob(s * 19, -9, 16, 15, { lw: 3.6 }); p.line([[-4, -10], [4, -10]], 3.6); break;
    case 'brows': for (const s of [-1, 1]) p.shape([[s * 6, -26], [s * 22, -37], [s * 42, -28], [s * 24, -26]], { f: '#fff', lw: 3 }); break;
    case 'medal': p.poly([[-10, 44], [10, 44], [6, 62], [-6, 62]], { f: '#e8364f', lw: 2.8 }); p.dot(0, 70, 11, p.ink); p.dot(0, 70, 8, '#ffc93c'); break;
    case 'topknot': p.blob(0, -66, 12, 10, { f: '#2a2050', lw: 3.4 }); p.blob(0, -82, 9, 11, { f: '#2a2050', lw: 3.4 }); break;
  }
}
/** Sunglasses, drawn apart: they fall from the sky. */
export const shades = (p: Pen, glint = 0) => { for (const s of [-1, 1]) { p.shape([[s * 5, -13], [s * 47, -15], [s * 44, 8], [s * 26, 14], [s * 8, 7]], { f: '#1a1033', lw: 4.4 }); p.line([[s * 17 - 5, -6], [s * 17 + 4, 3]], 3.4, '#8f7fc4'); } p.line([[-7, -10], [7, -10]], 7); if (glint > 0) p.star(36, -14, 30 * glint, { f: '#fff', s: false, n: 4, in: 0.16, rot: glint }); };

const COLS = [11, 0, 7, 3, 9, 1, 5, 12];
/** A tiny one seen from above, nose up: cheap enough to draw a thousand times. `ph` is where its tail is in its stroke. */
export const tad = (c: C2, i: number, ph: number) => { const k = ((i % COLS.length) + COLS.length) % COLS.length, n = ((Math.floor((ph / (PI * 2)) * 8) % 8) + 8) % 8; sprite(c, `@tad${k}|${n}`, 40, 100, 0, (p) => {
  const q = TINTS[COLS[k]], a: P[] = []; p.jit = 0; for (let j = 0; j < 11; j++) { const f = j / 10; a.push([sin((n / 8) * PI * 2 - f * 5.4) * 11 * f ** 0.7, -22 + f * 66]); }
  p.ribbon(a, (f) => 9 * (1 - f) ** 0.8 + 1.8, { f: q.a, lw: 2.6 }); p.blob(0, -30, 13, 15, { f: q.a, lw: 3, w: 0 }); p.blob(-4, -36, 3, 5, { f: '#fff', s: false, a: 0.7, rot: 0.6 }); }, 1.3); };
/** A youngster standing to attention. The same strokes whatever the size of the drawing: forty of them, by colour and by face. */
export const youngster = (c: C2, i: number, boil: number) => { const faces: Face[] = ['calm', 'proud', 'stern', 'calm', 'gasp']; guy(new Pen(c, 500 + (i % 40), boil), { col: COLS[i % COLS.length], face: faces[i % 5], look: [0, -0.2] }, 1); };
/** The sharpness of the ready-made drawings, from the closest to the farthest: only the pixels differ. */
const FINE = [1.1, 0.5, 0.22];
/** The same, ready-made, for the long line. `size`: how big it is on the page. */
export const recruit = (c: C2, i: number, boil: number, size: number) => { const hi = size <= FINE[2] ? FINE[2] : size <= FINE[1] ? FINE[1] : FINE[0]; sprite(c, `@rec${i % 40}|${hi}`, 220, 250, boil, (p, x) => youngster(x, i, p.boil), hi); };

/** Those who live in the valley. Without their own eyes, so that the film can give them the look it wants. */
const cast = new Map<string, Body>();
export function local(seed: number, level: number, blind = false): Body { const k = `${seed}|${level}|${blind}`; let b = cast.get(k); if (!b) { b = wild(seed, level); if (blind) b = { ...b, layers: b.layers.filter((l) => !['eyes', 'mouth', 'aura'].includes(partOf(l.p).cat)) }; cast.set(k, b); } return b; }
/** Drawn once in three poses. `size` is about how big it will get on the page. */
export const creature = (c: C2, key: string, b: Body, boil: number, hi = 1) => sprite(c, '@who' + key, 540, 540, boil, (p, x) => drawCreature(x, b, { t: 1 + p.boil * 0.25, boil: p.boil, calm: true, bare: true }), hi);
export const packed = (seed: number, level: number) => packBody(wild(seed, level));
/** Eyes of the film on a creature that has none. */
export const gazeOn = (p: Pen, f: Face, t: number, look?: P) => face(p, { face: f, look }, t);
