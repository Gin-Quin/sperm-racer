// The valley where the bizarre creatures live, its lake, and what the lake is made of.
import { n2 } from '../../shared/rng';
import { drawCreature, groundOf } from '../beast/draw';
import { dots, Pen, sprite, type C2, type P } from '../draw/ink';
import { heartShape } from '../draw/things';
import { at, backdrop, clamp, creature, ease, gazeOn, guy, layer, lerp, local, pop, span, type Face, type Shot } from './cast';
import { M } from './marks';

const { sin, cos, PI, max, abs } = Math;
export const CREAM = '#fff6e6', PEARL = '#f1e6fb', INKY = '#20123f';
/** Middle of the lake, in the picture. */
const LX = -6, LY = 128, RX = 128, RY = 43;

const box = (f: Shot, fill: string | CanvasGradient | CanvasPattern) => { f.c.fillStyle = fill; f.c.fillRect(-1000, -f.H - 40, 2000, f.H * 2 + 80); };
export const veil = (f: Shot, colour: string, a: number) => { if (a <= 0) return; f.c.save(); f.c.globalAlpha = clamp(a); box(f, colour); f.c.restore(); };

// ------------------------------------------------------------------ scenery
function trunk(p: Pen, pts: P[], w: number, f: string) { p.ribbon(pts, (u) => w * (1 - u * 0.45), { f, lw: 3 }); }
/** Leaves like feathers on top of a bent trunk. */
function palm(p: Pen, h: number, lean: number, t: number, leaf = '#4fb56a', leaf2 = '#3a9a5a') {
  trunk(p, [[0, 0], [lean * 0.2, -h * 0.35], [lean * 0.6, -h * 0.7], [lean, -h]], 17, '#c98a5a'); for (let i = 1; i < 6; i++) { const u = i / 6; p.line([[lean * u * u - 7, -h * u], [lean * u * u + 7, -h * u - 2]], 2.4); }
  for (let i = 0; i < 8; i++) { const a = -PI * 0.5 + (i - 3.5) * 0.52, w = sin(t * 1.3 + i) * 4, l = 58 + (i % 3) * 9, ex = lean + cos(a) * l + w, ey = -h + sin(a) * l * 0.62 + 26 + abs(i - 3.5) * 5; p.shape([[lean, -h - 3], [(lean + ex) / 2 + 4, (-h + ey) / 2 - 24], [ex, ey], [(lean + ex) / 2 - 2, (-h + ey) / 2 - 4]], { f: i % 2 ? leaf : leaf2, lw: 3 }); }
  for (const s of [-1, 1]) p.blob(lean + s * 8, -h + 8, 7, 7, { f: '#ff8f5a', lw: 2.6 });
}
/** Round candyfloss trees. */
function puff(p: Pen, h: number, r: number, f: string, d: string) { trunk(p, [[0, 0], [3, -h * 0.5], [0, -h]], 15, '#b98ad0'); p.blob(0, -h - r * 0.5, r, r * 0.88, { f, dots: d, dr: 2, lw: 3.4, n: 12, w: 0.07 }); p.blob(-r * 0.4, -h - r * 0.85, r * 0.2, r * 0.13, { f: '#fff', s: false, a: 0.7, rot: -0.5 }); }
function shroom(p: Pen, h: number, r: number, f: string) { p.shape([[-r * 0.3, 0], [-r * 0.22, -h], [r * 0.22, -h], [r * 0.3, 0]], { f: '#fff3df', lw: 3 }); p.shape([[-r, -h + 5], [-r * 0.8, -h - r * 0.55], [0, -h - r * 0.9], [r * 0.8, -h - r * 0.55], [r, -h + 5], [0, -h + 11]], { f, lw: 3.4 }); for (const [x, y, q] of [[-0.45, -0.35, 0.15], [0.12, -0.6, 0.19], [0.55, -0.22, 0.12]]) p.blob(x * r, -h + y * r, q * r, q * r * 0.8, { f: '#fff', s: false }); }
function fern(p: Pen, l: number, f: string) { for (let i = 0; i < 7; i++) { const a = -PI / 2 + (i - 3) * 0.36; p.shape([[-5, 4], [cos(a) * l * 0.5 - 9, sin(a) * l * 0.6], [cos(a) * l, sin(a) * l * 0.86], [cos(a) * l * 0.5 + 9, sin(a) * l * 0.5]], { f, lw: 3 }); } }
const plant = (f: Shot, k: string, x: number, y: number, s: number, w: number, h: number, draw: (p: Pen) => void) => at(f.c, x, y, s, 0, () => sprite(f.c, '@v' + k, w, h, f.boil, (p) => { p.c.translate(0, h / 2 - 12); draw(p); }, 1.2));

/** The longest neck of the valley, with something of a dinosaur and something of us. */
function longneck(p: Pen, t: number, f: string, d: string, munch: number, face: Face = 'smile') {
  const sway = sin(t * 0.9) * 7, hx = 84 + sway, hy = -176 + munch;
  p.ribbon([[-52, -42], [-92, -38], [-122, -18], [-150, -26 + sin(t * 1.7) * 7]], (u) => 30 * (1 - u) + 4, { f, lw: 3.4 });
  for (const x of [-34, 40]) p.shape([[x - 13, -34], [x - 12, 0], [x + 13, 0], [x + 13, -34]], { f: d, lw: 3.2 });
  p.ribbon([[36, -56], [70, -92], [66 + sway * 0.5, (hy - 60) / 2 - 30], [hx - 5, hy + 8]], (u) => 33 - u * 13, { f, lw: 3.4 });
  p.blob(0, -52, 66, 40, { f, dots: d, dr: 2, lw: 3.6 }); for (const x of [-20, 24]) p.shape([[x - 14, -30], [x - 12, 2], [x + 14, 2], [x + 14, -30]], { f, lw: 3.4 });
  for (let i = 0; i < 6; i++) p.blob(-40 + i * 15, -86 + abs(i - 2.5) * 3.4, 6, 7, { f: '#ffc93c', lw: 2.6 });
  at(p.c, hx, hy, 0.42, 0.08, () => guy(p, { col: f === '#8fd6c2' ? 5 : 2, face, tail: 'none', blush: true }, t));
}
/** Something that flies, more or less. */
function flyer(p: Pen, t: number, col: number) { const w = sin(t * 5) * 34; for (const s of [-1, 1]) p.shape([[s * 30, -8], [s * 82, -34 - w], [s * 134, -6 - w * 1.3], [s * 92, 2 - w * 0.5], [s * 70, 16 - w * 0.4], [s * 34, 24]], { f: '#ffb38a', lw: 4 }); guy(p, { col, face: 'smile', tail: 'none' }, t); p.poly([[-9, 8], [9, 8], [0, 30]], { f: '#ffc93c', lw: 3.4 }); }

/** A creature with its feet on the ground at (x, y). */
function stand(f: Shot, seed: number, level: number, x: number, y: number, s: number, bob = 0, turn = 1) {
  const b = local(seed, level), g = groundOf(b); f.c.fillStyle = 'rgba(32,18,63,.2)'; f.c.beginPath(); f.c.ellipse(x, y, 78 * s, 13 * s, 0, 0, 7); f.c.fill();
  f.c.save(); f.c.translate(x, y - abs(sin(f.t * 3 + bob)) * 5 * s * bob); f.c.scale(s * turn, s); f.c.translate(0, -g); creature(f.c, `${seed}.${level}`, b, f.boil + (seed % 3), s > 0.4 ? 1 : 0.55); f.c.restore();
}

const HOR = -48;
/** Everything, seen from the hill. `dusk`: how low the sun is. `milk`: what the lake is made of. `dark`: how much of the light is left to the lake alone. `off`: the one that drinks has heard something, and leaves, from 0 to 2. */
export function valley(f: Shot, dusk = 0, folk = true, { milk = 0, dark = 0, off = 0 } = {}) {
  const { c, t, H } = f, p = new Pen(c, 12, f.boil), late = dusk > 0.5 ? 1 : 0;
  backdrop(f, 'sky' + late, (b) => { const c = b.c, g = c.createLinearGradient(0, -H, 0, HOR); g.addColorStop(0, dusk > 0.5 ? '#7a6fd6' : '#63c5f2'); g.addColorStop(0.6, dusk > 0.5 ? '#ff9fb0' : '#a9e4f5'); g.addColorStop(1, dusk > 0.5 ? '#ffd9a0' : '#fff0c4'); box({ ...b, H: H + 100 }, g); c.fillStyle = dots('rgba(255,255,255,.35)', 1.8, 9); c.fillRect(-300, -H - 140, 600, H + HOR + 140); });
  // Sun, with rays that take their time.
  const sx = 96, sy = lerp(-H * 0.64, -120, dusk); c.save(); c.translate(sx, sy); c.globalAlpha = 0.3; c.fillStyle = '#fff6c0'; c.beginPath(); for (let i = 0; i < 12; i++) { const a = t * 0.06 + (i / 12) * PI * 2; c.moveTo(0, 0); c.lineTo(cos(a) * 520, sin(a) * 520); c.lineTo(cos(a + 0.22) * 520, sin(a + 0.22) * 520); c.closePath(); } c.fill(); c.globalAlpha = 1; p.blob(0, 0, 47, 47, { f: '#ffd84a', dots: '#ffb93a', dr: 1.8, lw: 3.6, w: 0.015 }); at(c, 0, 4, 0.62, 0, () => gazeOn(p, 'bliss', t)); c.restore();
  for (const [i, [x, y, s]] of ([[-130, -0.8, 1], [40, -0.9, 0.7], [-20, -0.52, 0.8], [190, -0.4, 0.9]] as const).entries()) { const X = ((x + t * (3 + i) + 320) % 640) - 320; at(c, X, y * H, s, 0, () => p.shape([[-52, 12], [-46, -10], [-22, -12], [-8, -30], [18, -24], [28, -10], [52, -8], [54, 12], [0, 16]], { f: '#fff', lw: 3 })); }
  if (folk) for (const [x, y, s, col, w] of [[-96, -0.6, 0.26, 9, 0], [-20, -0.7, 0.17, 0, 2]] as const) at(c, x + sin(t * 0.5 + w) * 46, y * H + sin(t * 1.1 + w) * 12, s, sin(t * 0.5 + w) * 0.12, () => flyer(p, t + w, col));
  // A volcano that only blows bubbles, and hills behind hills.
  backdrop(f, 'hills', (b) => { const p = new Pen(b.c, 12, 0); p.shape([[-230, HOR + 20], [-168, -120], [-140, -196], [-122, -204], [-100, -196], [-70, -118], [-6, HOR + 20]], { f: '#b79ae0', dots: '#a184d2', dr: 2, lw: 3.4 }); p.shape([[-146, -186], [-122, -206], [-96, -188], [-104, -168], [-116, -178], [-126, -160], [-136, -176]], { f: '#ff9ec4', lw: 3 });
  p.shape([[-1000, 40], [-260, HOR - 26], [-150, HOR - 34], [-30, HOR - 6], [70, HOR - 48], [180, HOR - 30], [1000, 30], [1000, 200], [-1000, 200]], { f: '#a6dba0', dots: '#8fcf8c', dr: 2, lw: 3.4 }); });
  for (let i = 0; i < 4; i++) { const u = (t * 0.22 + i / 4) % 1; p.blob(-122 + sin(u * 5 + i) * 14, -206 - u * 130, 6 + u * 13, 6 + u * 13, { f: '#ffd0e2', lw: 2.6, a: 1 - u }); }
  plant(f, 'puff1', 118, HOR + 4, 0.7, 150, 210, (q) => puff(q, 70, 54, '#ff9ec4', '#ff7fb0')); plant(f, 'puff2', 168, HOR + 10, 0.86, 150, 210, (q) => puff(q, 80, 58, '#ffc06a', '#ffa648')); plant(f, 'palm1', -178, HOR + 16, 0.78, 240, 260, (q) => palm(q, 150, 26, q.boil, '#5fc48a', '#46ab76'));
  if (folk) at(c, 18, HOR + 26, 0.56, 0, () => longneck(p, t + 2, '#ffd27a', '#f0b34e', sin(t * 0.7) * 6));
  // The meadow and its lake.
  backdrop(f, 'meadow', (b) => { const c = b.c, p = new Pen(c, 12, 0); p.shape([[-1000, 30], [-220, -2], [-90, 14], [60, 2], [220, 16], [1000, 30], [1000, H + 200], [-1000, H + 200]], { f: '#7fcf7a', lw: 3.6 }); c.fillStyle = dots('#6dbf6c', 2, 9); c.fillRect(-1000, 34, 2000, H + 60);
  for (let i = 0; i < 26; i++) { const x = (n2(i, 5) - 0.5) * 420, y = 40 + n2(i, 6) * (H - 40), s = 0.5 + y / 420; if (((x - LX) / (RX + 24)) ** 2 + ((y - LY) / (RY + 20)) ** 2 < 1) continue; at(c, x, y, s, 0, () => { if (i % 3) p.line([[-6, 0], [-4, -9], [0, 0], [2, -12], [6, 0]], 2.4, '#4f9d55'); else { const q = ['#fff', '#ffc93c', '#ff9ec4'][i % 9 / 3 | 0]; for (let k = 0; k < 5; k++) p.dot(cos(k * 1.257) * 4.6, -8 + sin(k * 1.257) * 4.6, 3.3, q); p.dot(0, -8, 2.6, '#ff8f3a'); } }); } });
  if (folk) { stand(f, 41, 7, -146, 92, 0.32, 0.6); stand(f, 77, 9, 152, 86, 0.36, 0, -1); }
  if (dark > 0) { veil({ ...f, H: 2400 }, '#05030c', dark); glow(f, dark); }
  lake(f, milk); if (folk) layer(f, 1 - span(dark, 0.7, 1), (g) => near(g, off), dark);
}
/** Whoever stands between us and the lake: always painted after it. */
function near(f: Shot, off: number) {
  const { c, t, H } = f, p = new Pen(c, 12, f.boil);
  const gone = ease(clamp(off - 1)); at(c, 118 + gone * 190, 206 - abs(sin(gone * 12)) * 7, 0.82, 0, () => { c.scale(-1, 1); longneck(p, t, '#8fd6c2', '#6dbfa8', lerp(96 + sin(t * 1.4) * 9, -8, ease(clamp(off)))); }); // drinks from the lake
  stand(f, 23, 6, -138, 232, 0.5, 0.8); stand(f, 58, 12, -20, 262, 0.42, 1); stand(f, 90, 4, -84, 300, 0.36, 1.6);
  plant(f, 'shroom', 172, 300, 1, 150, 170, (q) => shroom(q, 74, 58, '#ff6f6f')); plant(f, 'shroom2', 140, 322, 0.6, 150, 170, (q) => shroom(q, 60, 50, '#a06cf0'));
  plant(f, 'palm2', -190, 330, 1.7, 240, 260, (q) => palm(q, 150, 40, q.boil)); stand(f, 12, 15, 74, 352, 0.62, 0.5);
  for (const [x, y, s, k] of [[-150, H + 6, 1.5, '#3f9a5c'], [-60, H + 26, 1.2, '#4fb56a'], [150, H + 8, 1.6, '#3f9a5c'], [60, H + 30, 1.1, '#57bf72']] as const) at(c, x, y, s, sin(t * 0.8 + x) * 0.03, () => fern(p, 62, k));
}

/** The lake alone. `milk` 0 is water, 1 is something else entirely. */
export function lake(f: Shot, milk: number) {
  const { c, t } = f, p = new Pen(c, 31, f.boil), pts = (k: number): P[] => Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * PI * 2, w = 1 + (n2(i, 44) - 0.5) * 0.12; return [LX + cos(a) * RX * w * k, LY + sin(a) * RY * w * k] as P; });
  c.save(); c.globalAlpha *= 1 - milk; p.shape(pts(1.09), { f: '#f0d9a0', lw: 3 }); c.restore();
  const rim = p.curve(pts(1), true); p.paint(rim, { f: '#5fc3f0', lw: 3.4, off: 0 });
  p.clip(rim, () => {
    c.fillStyle = dots('#4bb0e4', 1.8, 9); c.fillRect(LX - 160, LY - 70, 320, 140); p.blob(66, LY - 30, 40, 13, { f: '#fff0b8', s: false, a: 0.7 });
    if (milk > 0) { c.save(); c.globalAlpha *= ease(milk); const g = c.createRadialGradient(LX - 20, LY - 14, 4, LX, LY, RX); g.addColorStop(0, '#fffdf6'); g.addColorStop(0.55, '#fbf1e6'); g.addColorStop(1, '#e2d3ee'); c.fillStyle = g; c.fillRect(LX - 170, LY - 80, 340, 160); c.restore(); }
    // Thick, slow ripples.
    for (let i = 0; i < 7; i++) { const y = LY - 32 + i * 11, w = 26 + n2(i, 9) * 40, x = LX + sin(t * 0.5 + i * 1.9) * 46 + (n2(i, 3) - 0.5) * 90; c.globalAlpha = milk ? 0.5 + 0.4 * (1 - milk) : 0.8; p.line([[x - w, y], [x - w * 0.4, y - 2.6], [x + w * 0.3, y + 2], [x + w, y - 1]], lerp(2.6, 3.4, milk), milk > 0.5 ? '#d9c9ea' : '#dff6ff'); c.globalAlpha = 1; }
    if (milk > 0.3) for (let i = 0; i < 6; i++) { const u = (t * 0.35 + n2(i, 21)) % 1, r = 5 * sin(u * PI); p.blob(LX + (n2(i, 22) - 0.5) * 190, LY + (n2(i, 23) - 0.5) * 54, r, r * 0.8, { f: '#fffdf8', s: '#cdbbe4', lw: 1.6 }); }
    if (milk > 0.55) for (let i = 0; i < 16; i++) { const x = ((n2(i, 26) * 260 + t * (9 + n2(i, 27) * 9)) % 260) - 130, y = (n2(i, 28) - 0.5) * 60; c.save(); c.globalAlpha *= (milk - 0.55) * 0.9; at(c, LX + x, LY + y + sin(t * 2 + i) * 1.4, 0.1 + n2(i, 29) * 0.05, PI / 2, () => shadow(c, t * 14 + i)); c.restore(); }
  });
}

// ------------------------------------------------------------------ shots
/** Black. One white drop gathers, hangs by a thread, lets go when the first words are said, and lands when they are over. */
export const PLOP = M.hush, SNAP = M.title - 0.55;
export function drop(f: Shot) {
  const { c, t, H } = f, y0 = 60, top = -H - 14, p = new Pen(c, 5, f.boil); box(f, '#05030c'); const milk = { f: '#fffaf0', s: '#d9c9ea', lw: 2.2 };
  if (t < PLOP) {
    // It swells at the top of the picture, heavier and heavier.
    const grow = ease(span(t, 0.35, 1.5)), sag = ease(span(t, 0.9, SNAP)), fall = span(t, SNAP, PLOP), hang = lerp(top - 40, -H * 0.42, sag * 0.55 + grow * 0.45), y = lerp(hang, y0 - 16, fall ** 2), wob = sin(t * 5) * 1.6 * (1 - fall), k = lerp(0.4, 1.12, grow), back = span(t, SNAP, SNAP + 0.35);
    c.save(); c.shadowColor = 'rgba(255,240,255,.5)'; c.shadowBlur = 24;
    const thin = lerp(17, 1.6, sag) * (1 - back), low = lerp(y - 22 * k, top + 8, ease(back)); if (back < 1) p.shape([[-46 * grow, top - 16], [-30 * grow, top + 12 * grow], [-thin - 3 * (1 - sag), lerp(top, low, 0.42)], [wob - thin, low], [wob + thin, low], [thin + 3 * (1 - sag), lerp(top, low, 0.42)], [30 * grow, top + 12 * grow], [46 * grow, top - 16]], milk);
    const long = 1 + fall * 0.55 - back * 0.12 * sin(back * PI * 3) * (1 - back), w = k * (1 - fall * 0.12); p.shape(([[0, -34 * long], [9, -12], [14, 4], [9, 17], [0, 21], [-9, 17], [-14, 4], [-9, -12]] as P[]).map(([a, b]) => [wob + a * w * 1.25, y + b * k * 1.25] as P), milk); c.restore(); p.blob(wob - 5 * k, y + 4 * k, 3 * k, 6 * k, { f: '#fff', s: false }); return;
  }
  // The plop: it flattens, sends up a gluey column that sinks back, then a last little one, and rings that take their time.
  const s = t - PLOP, glow = c.createRadialGradient(0, y0 + 14, 4, 0, y0 + 14, 190); c.save(); c.translate(0, (y0 + 14) * 0.7); c.scale(1, 0.3); glow.addColorStop(0, `rgba(243,232,255,${0.34 * Math.exp(-s * 0.9)})`); glow.addColorStop(1, 'rgba(243,232,255,0)'); c.fillStyle = glow; c.fillRect(-300, -700, 600, 1500); c.restore();
  const ring = (from: number, size: number) => { const u = clamp((s - from) / 2.1); if (u <= 0 || u >= 1) return; const v = 1 - (1 - u) ** 2; c.globalAlpha = (1 - u) ** 1.3; c.strokeStyle = '#f3e8ff'; c.lineWidth = 5 * (1 - u) + 1; c.beginPath(); c.ellipse(0, y0 + 14, 22 + 220 * v * size, 7 + 66 * v * size, 0, 0, 7); c.stroke(); }; for (const [a, z] of [[0, 1], [0.16, 0.86], [0.36, 0.7], [0.62, 0.5], [0.94, 0.62], [1.12, 0.42]] as const) ring(a, z); c.globalAlpha = 1;
  const puddle = 1 - span(s, 1.35, 1.95), up = max(0, sin(clamp(s / 0.62) * PI)) * 66 + max(0, sin(span(s, 0.68, 1.02) * PI)) * 20, w = (44 - 14 * clamp(s / 0.4) + 10 * sin(s * 13) * Math.exp(-s * 3.4)) * (0.4 + 0.6 * puddle); c.save(); c.globalAlpha = puddle;
  p.shape([[-w, y0 + 16], [-w * 0.5, y0 + 9], [-7, y0 - up * 0.45], [-8, y0 - up], [0, y0 - up - 9], [8, y0 - up], [7, y0 - up * 0.45], [w * 0.5, y0 + 9], [w, y0 + 16], [0, y0 + 24]], milk);
  const bead = span(s, 0.34, 0.94); if (bead > 0 && bead < 1) p.blob(0, y0 - 74 - sin(bead * PI) * 26 + bead * bead * 88, 7, 8, milk);
  for (let i = 0; i < 5; i++) { const u = clamp(s / (0.5 + i * 0.05)), a = (i - 2) * 0.5; if (u < 1) p.blob(sin(a) * 90 * u, y0 - (95 * u - 105 * u * u) * cos(a), 5 - u * 2, 6 - u * 2, { ...milk, lw: 1.6 }); } c.restore();
}

/** Light around the lake, once the rest is black. */
function glow(f: Shot, a: number) { const { c } = f; c.save(); c.globalAlpha = a; c.translate(LX, LY); c.scale(1, RY / RX); const g = c.createRadialGradient(0, 0, RX * 0.9, 0, 0, RX * 1.32); g.addColorStop(0, 'rgba(250,238,255,.75)'); g.addColorStop(1, 'rgba(250,238,255,0)'); c.fillStyle = g; c.fillRect(-RX * 1.4, -RX * 1.4, RX * 2.8, RX * 2.8); c.restore(); }
/** From the hill down to the lake, then into it: the rest of the world goes dark, and the water is not water any more. */
export function intoLake(f: Shot) {
  const { c, t } = f, near = ease(span(t, M.all, M.pearl + 0.6)), dive = span(t, M.pearl, M.pool - 1.3), z = lerp(1, 1.55, near) * Math.exp(ease(dive) * 0.85 + dive ** 3 * 2.3), milk = ease(span(t, M.pearl - 0.3, M.pearl + 2)), dark = ease(span(t, M.pearl + 0.3, M.pearl + 2.6));
  const k = clamp((z - 1) / 1.5); c.save(); c.scale(z, z); c.translate(-LX * k, -lerp(0, LY, k)); if (dark < 1) valley(f, 0, true, { milk, dark, off: span(t, M.all + 0.7, M.pearl - 0.5) + span(t, M.pearl - 0.4, M.pearl + 1.3) }); else { box({ ...f, H: 2400 }, '#05030c'); glow(f, 1); lake(f, milk); }
  c.restore(); veil(f, CREAM, span(t, M.pool - 1.75, M.pool - 1.3)); veil(f, '#05030c', 1 - span(t, M.all - 0.45, M.all + 0.6));
}

/** Somebody seen through the milk. */
const shadow = (c: C2, ph: number) => { c.fillStyle = c.strokeStyle = '#b294dc'; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.ellipse(0, -30, 13, 16, 0, 0, 7); c.fill(); c.lineWidth = 5.5; c.beginPath(); c.moveTo(0, -20); for (let j = 1; j < 11; j++) c.lineTo(sin(ph - j * 0.54) * 11 * (j / 10) ** 0.7, -20 + j * 6.6); c.stroke(); };
/** The substance itself, from inside: creamy, sticky, see-through. Shapes begin to move behind it. */
export function goo(f: Shot, sink: number) {
  const { c, t, H } = f, p = new Pen(c, 17, f.boil); backdrop(f, 'goo', (b) => { const c = b.c, g = c.createLinearGradient(0, -H, 0, H); g.addColorStop(0, '#fffdf6'); g.addColorStop(0.6, '#fbeee4'); g.addColorStop(1, '#e8d9f4'); box(b, g); c.fillStyle = dots('rgba(214,196,236,.4)', 2.2, 11); c.fillRect(-300, -H, 600, H * 2); });
  for (let i = 0; i < 9; i++) { const u = (sink * 0.9 + n2(i, 61) + i * 0.111) % 1, a = n2(i, 62) * 6.283, r = 30 + u * u * 420; c.save(); c.globalAlpha = sin(u * PI) * 0.75; c.translate(cos(a) * r, sin(a) * r); c.rotate(a + PI / 2); const s = 0.4 + u * 2.6; c.scale(s, s); p.shape([[-34, 0], [-20, -20], [4, -15], [24, -24], [38, -2], [18, 16], [-8, 12], [-26, 20]], { f: i % 2 ? '#fffaf2' : '#f3e7fa', s: '#dccbec', lw: 2.4 }); p.blob(-12, -8, 5, 3, { f: '#fff', s: false, rot: -0.4 }); c.restore(); }
  // Somebody lives in there: first shadows, then swimmers.
  for (let i = 0; i < 9; i++) { const u = (sink * 0.7 + n2(i, 66)) % 1, a = n2(i, 67) * 6.283, r = 40 + u * 260; c.save(); c.globalAlpha = sin(u * PI) * 0.34; at(c, cos(a) * r + sin(t * 2 + i) * 10, sin(a) * r * 1.3, 0.5 + u * 1.5, 0.9 + a + sin(t * 6 + i) * 0.16, () => shadow(c, t * 15 + i)); c.restore(); }
  // Strings that stretch and give way.
  for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 118, q = sin(t * 0.9 + i * 2) * 26, w = 13 + sin(t * 1.4 + i) * 4; c.save(); c.globalAlpha = 0.6; p.ribbon([[x, -H - 20], [x + q * 0.6, -H * 0.4], [x - q, 0], [x + q * 0.5, H * 0.45], [x + 14, H + 20]], (u) => 6 + w * abs(cos(u * PI)) * 2.4, { f: '#fffdf8', s: '#e0d0ee', lw: 2.4 }); c.restore(); }
}

// ------------------------------------------------------------------ a love story, told decently
export const partner = (who: 0 | 1) => local(who ? 77 : 23, who ? 8 : 6, true);
/** At close range draw the actual paths, with a steady hand until the face fits on screen. */
export function lover(f: Shot, who: 0 | 1, x: number, y: number, s: number, turn: number, face: Face, rot = 0, zoom = 0) {
  const b = partner(who), g = groundOf(b), { c } = f, boil = zoom > 4 ? 0 : f.boil;
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s); c.translate(0, -g);
  c.scale(turn, 1);
  if (zoom) drawCreature(c, b, {
    t: 1 + boil * 0.25, boil, calm: true, bare: true, skinInk: Math.min(1, 4 / zoom),
    face: (p) => gazeOn(p, face, f.t + who),
  });
  else {
    creature(c, `love${who}`, b, f.boil + who, 1.1);
    c.scale(turn, 1); gazeOn(new Pen(c, 4 + who, boil), face, f.t + who);
  }
  c.restore();
}
export const hearts = (f: Shot, n: number, a: number, y0: number) => { const p = new Pen(f.c, 9, f.boil); for (let i = 0; i < n; i++) { const u = (f.t * 0.55 + i / n) % 1; f.c.save(); f.c.globalAlpha = a * sin(u * PI); f.c.translate(sin(i * 2.4 + u * 3) * (30 + u * 74), y0 - u * 170); f.c.rotate(sin(i + u * 4) * 0.3); heartShape(p, 9 + (i % 3) * 5, i % 2 ? '#ff5d8f' : '#ff8fb5', 3); f.c.restore(); } };
/** A heart that closes on the picture. `r` 1 is wide open. */
export function iris(f: Shot, r: number, colour: string) {
  if (r >= 1) return; const { c, H } = f, k = max(0, r) * H * 0.075; c.save(); c.fillStyle = colour; c.beginPath(); c.rect(-1000, -H - 40, 2000, H * 2 + 80);
  c.moveTo(0, 14 * k + 70); c.bezierCurveTo(-26 * k, -4 * k + 70, -15 * k, -20 * k + 70, 0, -8 * k + 70); c.bezierCurveTo(15 * k, -20 * k + 70, 26 * k, -4 * k + 70, 0, 14 * k + 70); c.fill('evenodd'); c.restore();
}
/** The same clearing at dusk for the meeting and in daylight for the ending. */
export function lakeside(f: Shot, dusk: number, milk = 0) {
  const { c, H } = f;
  c.save(); c.scale(1.25, 1.25); c.translate(-20, -62);
  valley({ ...f, H: H + 60 }, dusk, false, { milk }); c.restore();
}
/** The couple stands at y=236. Paint the nearer trees from back to front,
 * anchoring the trunk, its shadow and the undergrowth at the same point. */
export function lakesideForeground(f: Shot) {
  const { c, H, t, boil } = f, p = new Pen(c, 9, boil);
  const tree = (x: number, y: number, paint: () => void) => at(c, x, y, 1, 0, () => {
    c.fillStyle = 'rgba(32,18,63,.18)'; c.beginPath(); c.ellipse(0, 0, 46, 9, 0, 0, 7); c.fill();
    paint();
    at(c, 0, 2, 1, sin(t + x) * 0.04, () => fern(p, 46, '#4fb56a'));
  });
  tree(183, 334, () => at(c, 0, 0, 1.55, 0.15, () => puff(p, 80, 41, '#ff9ec4', '#ff7fb0')));
  tree(-172, 438, () => at(c, 0, 0, 1.52, 0, () => palm(p, 149, -10, boil)));
  for (const x of [-158, 177]) at(c, x, max(480, H + 135), 1.7, sin(t + x) * 0.03, () => fern(p, 72, '#3f9a5c'));
}
/** Out of the pool in one single movement: the lake, the valley around it, and the two who have just seen each other. The picture closes on a heart. */
export function love(f: Shot) {
  const { c, t } = f, out = span(t, M.love - 0.76, M.love + 1.05), z = Math.exp(lerp(Math.log(8.4), 0, 1 - (1 - out) ** 2.4)), k = clamp((z - 1) / 1.6), p = new Pen(c, 6, f.boil);
  // The lake sits here in this picture: the camera leaves from it.
  const X = 1.25 * (LX - 20), Y = 1.25 * (LY - 62); c.save(); c.scale(z, z); c.translate(-X * k, -Y * k);
  lakeside(f, 0.8, clamp((z - 1.5) / 3));
  const HIT = M.love + 1.1, u = ease(span(t, M.love + 0.25, HIT)), lean = ease(span(t, M.love + 1.7, M.go - 0.3)), hop = (i: number) => -abs(sin(t * 10 + i)) * 18 * sin(u * PI), gap = lerp(146, 92 - lean * 12, u), y = 236, met = t > HIT, face: Face = met ? 'stars' : 'gasp';
  for (const q of [-1, 1]) { c.fillStyle = 'rgba(32,18,63,.2)'; c.beginPath(); c.ellipse(q * gap, y, 66, 10, 0, 0, 7); c.fill(); }
  const jump = met ? sin(clamp((t - HIT) / 0.35) * PI) * 26 : 0; lover(f, 0, -gap, y + hop(0) - jump, 1.04, 1, face, lean * 0.09); lover(f, 1, gap, y + hop(1) - jump, 1.04, -1, face, -lean * 0.09);
  if (met) { hearts(f, 9, span(t, HIT, HIT + 0.55), 90); at(c, 0, -26, pop(span(t, HIT + 0.4, HIT + 0.8)) * (1 + sin(t * 9) * 0.07), 0, () => { if (t > HIT + 0.4) heartShape(p, 30, '#ff4f7f', 4); }); }
  lakesideForeground(f);
  c.restore(); veil(f, CREAM, 1 - span(t, M.love - 0.76, M.love - 0.36)); iris(f, 1 - ease(span(t, M.go - 0.75, M.go - 0.28)), '#ff5d8f');
}
/** Both flat on their backs in the grass, seeing stars. */
export function spent(f: Shot) {
  const { c, t, s, H } = f, p = new Pen(c, 6, f.boil), z = lerp(1.12, 1, ease(span(s, 0, 2.4))); c.save(); c.scale(z, z); c.save(); c.scale(1.25, 1.25); c.translate(20, -74); valley({ ...f, H: H + 60 }, 1, false); c.restore(); plant(f, 'puffL', -186, 120, 1.9, 150, 210, (q) => puff(q, 80, 58, '#ff9ec4', '#ff7fb0'));
  for (let i = 0; i < 16; i++) at(c, -190 + i * 26, 226 + (i % 3) * 8, 1.5, 0, () => p.line([[-6, 0], [-4, -10], [0, 0], [2, -14], [6, 0]], 2.4, '#4f9d55'));
  const thud = Math.exp(-s * 7) * sin(s * 40) * 6, breath = sin(t * 2.6) * 0.03; for (const [who, x, r] of [[0, -92, -1.36], [1, 92, 1.36]] as const) { c.fillStyle = 'rgba(32,18,63,.2)'; c.beginPath(); c.ellipse(x, 190, 92, 14, 0, 0, 7); c.fill(); c.save(); c.translate(x, 134 + thud); c.scale(1 + breath, 1 - breath); const b = local(who ? 77 : 23, who ? 8 : 6, true); c.rotate(r); c.scale(0.84, 0.84); creature(c, `love${who}`, b, f.boil + who, 1.1); gazeOn(new Pen(c, 4 + who, f.boil), who ? 'dizzy' : 'dizzy', t); c.restore();
    for (let i = 0; i < 4; i++) { const a = t * 3 + (i / 4) * PI * 2; p.star(x + cos(a) * 62, 46 + sin(a) * 15, 9 + sin(a) * 2.6, { f: '#ffc93c', lw: 2.6, rot: a }); } }
  at(c, 0, 20 - (s * 20) % 40, 0.9, 0, () => { c.globalAlpha = clamp(sin(((s * 20) % 40) / 40 * PI)); heartShape(p, 15, '#ff5d8f', 3.4); c.globalAlpha = 1; });
  c.restore();
}


