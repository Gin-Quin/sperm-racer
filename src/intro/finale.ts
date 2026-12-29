// What the winner becomes, what the player already did once, and the egg that starts the game.
import { unpackBody } from '../../shared/beast';
import { n2 } from '../../shared/rng';
import { drawBeast, groundOf, outline } from '../beast/draw';
import { TINTS } from '../beast/kit';
import { tr } from '../i18n';
import { DISPLAY, dots, INK, Pen, sprite, type C2, type P } from '../draw/ink';
import { at, backdrop, clamp, creature, ease, guy, layer, lerp, local, PINK, pop, shades, shake, span, type Shot } from './cast';
import { EGG, END, LIGHT, LOGO, M } from './marks';
import { veil } from './valley';

const { sin, cos, PI, max, abs } = Math;
const flat = (f: Shot, col: string, dot = '') => { f.c.fillStyle = col; f.c.fillRect(-300, -f.H - 40, 600, f.H * 2 + 80); if (dot) { f.c.fillStyle = dots(dot, 2.2, 10); f.c.fillRect(-300, -f.H - 40, 600, f.H * 2 + 80); } };
const say = (f: Shot, s: string, x: number, y: number, px: number, fill: string, lw = 0) => { const c = f.c; c.font = `${px}px ${DISPLAY}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; if (lw) { c.lineWidth = lw; c.strokeStyle = INK; c.strokeText(s, x, y); } c.fillStyle = fill; c.fillText(s, x, y); };
/** The masterpiece of the picture of shared links. */
export const HEIR = () => local(302, 91);

/** Nothing but its shape, in one colour. */
const shape = (c: C2, name: string, col: string) => sprite(c, name, 540, 540, 0, (_p, x) => { drawBeast(x, HEIR(), { t: 1, boil: 0, float: true, calm: true, bare: true }); x.globalCompositeOperation = 'source-atop'; x.fillStyle = col; x.fillRect(-300, -300, 600, 600); }, 0.7);
/** Before the light comes on: a shadow, with a thin edge of light on its shoulders. */
export const silhouette = (c: C2) => { for (const [x, y] of [[-3.4, -2.6], [3.4, -2.6], [0, -4]]) { c.save(); c.translate(x, y); shape(c, '@heirrim', '#d9b8ff'); c.restore(); } shape(c, '@heirdark', '#0c0620'); };
/** When its hat hits the floor, after the light: in the silence, once the last word is said. */
export const HAT = 1.8;
/** A magnificent species, to judge by its shadow. Then the light. */
export function heir(f: Shot) {
  const { c, t, H, s } = f, p = new Pen(c, 33, f.boil), lit = ease(span(t, LIGHT - 0.2, LIGHT + 0.3)), e = t - LIGHT, z = lerp(0.96, 1.08, ease(span(t, M.stage, LIGHT))) - 0.03 * lit;
  c.save(); c.translate(0, -24); c.scale(z, z);
  // The same stage twice: in the dark, then in a light that hides nothing, growing from the pedestal.
  const stage = (day: boolean) => {
    flat(f, day ? '#ffe3c9' : '#150b30', day ? '#ffcfa8' : 'rgba(255,255,255,.06)'); if (!day) {
      const g = c.createRadialGradient(0, 30, 20, 0, 30, 330); g.addColorStop(0, '#3d2675'); g.addColorStop(1, 'rgba(21,11,48,0)'); c.fillStyle = g; c.fillRect(-300, -H - 60, 600, H * 2 + 120);
      for (const q of [-1, 1]) { const a = q * (0.3 + 0.1 * sin(t * 1.3 + q)) * (1 - 0.6 * span(s, 0, 1.6)); c.save(); c.globalAlpha = 0.2; c.fillStyle = '#fff0b8'; c.beginPath(); c.moveTo(q * 60 - 14, -H - 60); c.lineTo(q * 60 + 14, -H - 60); c.lineTo(q * 60 - a * 420 + 104, 214); c.lineTo(q * 60 - a * 420 - 104, 214); c.fill(); c.restore(); }
    }
    for (const q of [-1, 1]) for (let i = 0; i < 3; i++) p.shape([[q * 340, -H - 80], [q * (148 + i * 26), -H - 80], [q * (150 + i * 26) + sin(t + i) * 3, 0], [q * (162 + i * 26), 238], [q * 340, 238]], { f: day ? (i % 2 ? '#e8364f' : '#ff5d6c') : i % 2 ? '#3a1440' : '#4a1a4a', lw: 4 });
    p.shape([[-500, 250], [-150, 236], [0, 240], [160, 235], [500, 250], [500, H + 200], [-500, H + 200]], { f: day ? '#ff6f61' : '#2c1c58', dots: day ? '#f0564a' : '#37256a', dr: 2.4, lw: 4.4 });
    p.shape([[-150, 208], [-140, 190], [0, 182], [140, 190], [150, 208], [120, 240], [-120, 240]], { f: day ? '#ffc93c' : '#e0a93a', dots: '#ffb52e', dr: 2, lw: 4.4 });
  };
  // It holds the pose, black against the light, and then does what it can.
  const b = HEIR(), g = groundOf(b), wob = max(0, e - 0.25), tilt = e > 0.25 ? 0.17 * (1 - Math.exp(-wob * 9) * cos(wob * 22)) : 0, blink = e > 0.75 && e < 0.9 ? 0.96 : 1 - 0.012 * sin(s * 3.4) * (1 - lit), pose = (it: () => void) => { c.save(); c.translate(0, 200); c.rotate(tilt); c.scale(1.2 / blink, 1.2 * blink); c.translate(0, -g); it(); c.restore(); };
  if (lit < 1) { stage(false); for (let i = 0; i < 18; i++) { const u = (t * 0.45 + n2(i, 3)) % 1, x = (n2(i, 2) - 0.5) * 330; p.star(x, 176 - u * 330, 9 * sin(u * PI), { f: '#fff3c0', s: false, n: 4, in: 0.2 }); } pose(() => silhouette(c)); }
  if (lit > 0) { c.save(); c.beginPath(); c.arc(0, 60, lit * 900, 0, 7); c.clip(); stage(true); pose(() => creature(c, 'heir', b, 0, 1)); c.restore(); }
  if (e > HAT - 0.45) { const u = clamp((e - HAT) / 0.45 + 1), hy = lerp(-150, 186, u * u) - (u >= 1 ? abs(sin((e - HAT) * 9)) * 30 * Math.exp(-(e - HAT) * 4) : 0); at(c, 132 + u * 14, hy, 1, u * 3 + (u >= 1 ? 0.3 : 0), () => { p.shape([[-13, 10], [-15, -6], [0, -16], [15, -6], [13, 10]], { f: '#5a4a8c', lw: 3.4 }); p.limb([[-20, 11], [20, 11]], 5, '#41346b', 2.6); }); }
  c.restore(); veil(f, '#05030c', 1 - span(s, 0, 0.12));
}

/** A cloud to stand on, or to look through. */
const cloud = (p: Pen, x: number, y: number, k: number, f: string, edge: string) => p.shape([[-120, 26], [-112, -6], [-74, -14], [-52, -46], [-8, -50], [18, -28], [52, -40], [88, -16], [122, -2], [124, 28], [0, 36]].map(([a, b]) => [x + a * k, y + b * k] as P), { f, s: edge, lw: 3 });
/** When the sunglasses fall, and when they are caught: at the very last moment. */
export const FALL = M.luck + 0.52, CATCH = M.luck + 1;
/** The memory of an old race, as sweet as memories are: a podium in the clouds, golden light, and the first step has a name on it. */
export function you(f: Shot) {
  const { c, t, H, s } = f, p = new Pen(c, 53, f.boil), halt = ease(span(s, 0, 0.75)), turn = ease(span(t, CATCH - 0.24, CATCH)), show = ease(span(t, M.won - 0.6, M.won + 0.6)), close = ease(span(t, M.luck - 0.7, M.luck + 0.5)), cool = t > CATCH, past = ease(span(t, M.won + 0.1, M.won + 1)) * (1 - ease(span(t, M.luck - 0.9, M.luck - 0.1)));
  backdrop(f, 'dream', ({ c }) => { const g = c.createLinearGradient(0, -H, 0, H); g.addColorStop(0, '#8c86e4'); g.addColorStop(0.42, '#f0a9d2'); g.addColorStop(0.7, '#ffd9ae'); g.addColorStop(1, '#ffc6b8'); c.fillStyle = g; c.fillRect(-300, -H - 140, 600, H * 2 + 280); c.fillStyle = dots('rgba(255,255,255,.2)', 2.2, 11); c.fillRect(-300, -H - 140, 600, H * 2 + 280); });
  c.save(); const z = lerp(1.28, 1, show) + close * 0.75; c.scale(z, z); c.translate(-close * 44, lerp(-70, -44, show) - close * 74);
  // The light of that day.
  c.save(); c.globalAlpha = 0.8 + 0.2 * show; backdrop(f, 'thatday', ({ c }) => { const sun = c.createRadialGradient(0, -90, 10, 0, -90, 265); sun.addColorStop(0, 'rgba(255,250,214,.95)'); sun.addColorStop(0.5, 'rgba(255,226,170,.42)'); sun.addColorStop(1, 'rgba(255,214,190,0)'); c.fillStyle = sun; c.fillRect(-270, -360, 540, 540); }); c.restore();
  c.save(); c.globalAlpha = 0.16 + 0.2 * show; c.fillStyle = '#fffbe2'; c.beginPath(); for (let i = 0; i < 14; i++) { const a = t * 0.05 + (i / 14) * PI * 2, w = 0.08 + 0.05 * sin(i * 3); c.moveTo(0, -90); c.lineTo(cos(a) * 900, -90 + sin(a) * 900); c.lineTo(cos(a + w * 2) * 900, -90 + sin(a + w * 2) * 900); } c.fill(); c.restore();
  for (const [x, y, k, v] of [[-150, -210, 0.62, 5], [146, -262, 0.5, 7], [-60, -330, 0.42, 4]] as const) cloud(p, ((x + t * v + 330) % 660) - 330, y, k, '#fff4f7', '#e9bfe0');
  cloud(p, -196, 118 + sin(t * 0.8) * 3, 1.15, '#ffeaf0', '#e6b9dc'); cloud(p, 200, 112 + sin(t * 0.8 + 2) * 3, 1.2, '#ffeaf0', '#e6b9dc');
  // The podium, as good as new.
  const step = (x: number, h: number, w: number, n: string, f2: string, f3: string) => { p.poly([[x - w, 134], [x - w, 124 - h], [x + w, 124 - h], [x + w, 134]], { f: f2, dots: 'rgba(255,255,255,.28)', dr: 2.2, lw: 4.4 }); p.shape([[x - w - 5, 124 - h + 7], [x - w - 4, 124 - h - 7], [x, 124 - h - 9], [x + w + 4, 124 - h - 7], [x + w + 5, 124 - h + 7], [x, 124 - h + 9]], { f: f3, lw: 3.8 }); say(f, n, x, 124 - h * 0.42 + (n === '1' ? 34 : 4), 44, '#fff', 8); };
  step(-104, 92, 50, '2', '#c9cdf0', '#e8eaff'); step(104, 66, 50, '3', '#f0ac84', '#ffd0ae'); step(0, 164, 54, '1', '#ffc93c', '#ffe58c'); const gleam = (t * 0.32) % 1; if (gleam < 0.4) p.star(lerp(-48, 48, gleam / 0.4), 128 - 164, 17 * sin((gleam / 0.4) * PI), { f: '#fff', s: false, n: 4, in: 0.16 });
  at(c, 0, 0, 1, -0.025, () => { p.poly([[-44, -24], [44, -26], [45, 14], [-43, 15]], { f: '#fffaf0', lw: 4 }); for (const [x, y] of [[-37, -18], [37, -19], [-37, 9], [38, 8]]) p.dot(x, y, 2.4); say(f, tr('TOI', 'YOU'), 0, -4, 31, INK); const u = span(t, M.won + 0.75, M.won + 1.5); if (u > 0 && u < 1) p.star(lerp(-40, 40, u), -20, 30 * sin(u * PI), { f: '#ffe58c', s: false, n: 4, in: 0.14 }); });
  // What happened up there, one day: it comes back, see-through, in slow motion.
  if (past > 0) layer(f, past * 0.62, (f2) => { const q = new Pen(f2.c, 57, f.boil), hop = abs(sin(t * 2.1)) * 15; at(f2.c, 0, -108 - hop, 0.66, sin(t * 2.1) * 0.05, () => guy(q, { col: PINK, face: 'proud', tail: 'none', wear: ['band', 'medal'], arms: [[[-48, 4], [-80, -22], [-84, -66]], [[48, 4], [80, -22], [84, -66]]], blush: true }, t)); for (let i = 0; i < 26; i++) { const u = (t * 0.1 + n2(i, 145)) % 1; at(f2.c, (n2(i, 146) - 0.5) * 300 + sin(t * 0.9 + i) * 16, lerp(-300, 60, u), 1, t * 0.9 + i, () => { f2.c.globalAlpha = sin(u * PI); f2.c.fillStyle = ['#ff7aa8', '#7f9cff', '#ffc93c', '#6fdc9a', '#fff'][i % 5]; f2.c.fillRect(-6, -3.4 * abs(cos(t * 1.4 + i)) - 1, 12, 6.8 * abs(cos(t * 1.4 + i)) + 2); }); } });
  // The clouds they all stand on.
  c.fillStyle = '#fff1f3'; c.fillRect(-600, 168, 1200, H + 300); for (const [x, y, k] of [[-178, 164, 1.1], [172, 168, 1.15], [0, 160, 1.25]] as const) cloud(p, x, y + sin(t * 0.7 + x) * 2, k, '#fff1f3', '#ebc3df'); c.fillStyle = '#fff1f3'; c.fillRect(-600, 192, 1200, H + 300); c.fillStyle = dots('rgba(240,196,224,.5)', 2.2, 11); c.fillRect(-600, 200, 1200, H + 300);
  // Out of focus: lights that drift by.
  for (let i = 0; i < 15; i++) { const u = (t * (0.035 + n2(i, 143) * 0.03) + n2(i, 141)) % 1, r = 9 + n2(i, 144) * 25, x = (n2(i, 142) - 0.5) * 430 + sin(t * 0.5 + i) * 16, y = lerp(H + 40, -H - 40, u); c.globalAlpha = 0.34 * sin(u * PI); c.fillStyle = i % 3 ? '#fff8df' : '#ffd3ec'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.globalAlpha *= 0.9; c.strokeStyle = '#fff'; c.lineWidth = 1.6; c.stroke(); } c.globalAlpha = 1;
  // Ours comes in at full speed, brakes, and looks up at it, its back to us. It only turns round to catch what falls from the sky.
  const x = lerp(-60, 44, halt) + (1 - halt) * -190, y = lerp(-20, 196, halt), sq = turn > 0 && turn < 1 ? abs(cos(turn * PI)) : 1, front = turn > 0.5, k = 0.98, awe = ease(span(t, M.you + 0.7, M.you + 1.4)) * (1 - turn), joy = past * abs(sin(t * 2.1)) * 7, leap = sin(span(t, CATCH - 0.26, CATCH + 0.16) * PI) * 30, fall = span(t, FALL, CATCH), Y = y + sin(t * 2.6) * 4 - joy - leap; shake(f, (1 - halt) * 3); c.fillStyle = 'rgba(150,80,150,.24)'; c.beginPath(); c.ellipse(x, 316, (62 - leap * 0.5) * k, 11, 0, 0, 7); c.fill();
  at(c, x, Y, k, (1 - halt) * 0.9 + sin(halt * PI) * -0.2 - awe * (0.09 + 0.03 * sin(t * 1.7)), () => {
    c.save(); c.scale(0.12 + 0.88 * sq, 1); guy(p, { col: PINK, back: !front, face: cool ? 'sly' : 'smile', look: [0, cool ? 0 : -0.8], tail: 'swim', phase: t * lerp(22, 5, halt), drive: lerp(0.8, 0.12, halt), wear: ['band'] }, front ? 1 : t); c.restore();
    if (fall > 0) at(c, 0, lerp(-330, -9, fall * fall) - (cool ? abs(sin((t - CATCH) * 16)) * 7 * Math.exp(-(t - CATCH) * 9) : 0), 1, (1 - fall) * 2.4, () => shades(p, sin(span(t, CATCH + 0.12, CATCH + 0.62) * PI)));
  });
  c.restore();
  // Soft white edges, as in any good memory.
  c.save(); c.globalAlpha = 0.92 - close * 0.4; backdrop(f, 'haze', ({ c }) => { c.scale(1, H / 200); const v = c.createRadialGradient(0, 0, 128, 0, 0, 262); v.addColorStop(0, 'rgba(255,246,250,0)'); v.addColorStop(1, 'rgb(255,246,250)'); c.fillStyle = v; c.fillRect(-300, -300, 600, 600); }); c.restore();
  veil(f, '#fff8fb', 1 - span(s, 0, 0.45)); if (t > M.over + 0.8) flat(f, '#05030c');
}

export interface Hatch { /** The creature that waits in the egg. */ pack: string; /** Where the next screen shows it, in units of the film. */ x: number; y: number; s: number }
/** Black, the logo, then an egg falls, cracks, and what comes out is the player's first creature. Without `h`, the egg has already hatched: only the logo. */
export function logo(f: Shot, h: Hatch | null) {
  const { c, t, H } = f, p = new Pen(c, 63, f.boil), on = span(t, LOGO, LOGO + 0.12), e = t - EGG, land = 0.42; flat(f, '#05030c'); if (on <= 0) return;
  flat(f, '#ffe3c9', '#ffcfa8'); const lift = h ? ease(span(e, -0.45, 0.1)) : 0, Y = lerp(-20, -H * 0.62, lift), kick = Math.exp(-(t - LOGO) * 8) * 9 + Math.exp(-max(0, t - LOGO - 0.34) * 8) * (t > LOGO + 0.34 ? 9 : 0) + (e > land ? Math.exp(-(e - land) * 9) * 9 : 0); c.save(); shake(f, kick);
  c.save(); c.globalAlpha = 0.5; c.fillStyle = '#ffd3a8'; c.beginPath(); for (let i = 0; i < 14; i++) { const a = t * 0.12 + (i / 14) * PI * 2; c.moveTo(0, 0); c.lineTo(cos(a) * 1000, sin(a) * 1000); c.lineTo(cos(a + 0.22) * 1000, sin(a + 0.22) * 1000); } c.fill(); c.restore();
  const word = (s: string, x: number, y: number, fill: string, u: number) => { if (u <= 0) return; const k = lerp(2.6, 1, ease(clamp(u))) * (u >= 1 ? 1 + Math.exp(-(u - 1) * 3) * sin((u - 1) * 14) * 0.05 : 1); at(c, x, y, k, -0.087, () => { c.globalAlpha = clamp(u * 2); c.font = `100px ${DISPLAY}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = 24; c.strokeStyle = INK; c.strokeText(s, 3, 6); c.strokeText(s, 0, 0); c.fillStyle = fill; c.fillText(s, 0, 0); c.globalAlpha = 1; }); };
  if (e < 3) at(c, 0, Y - ease(span(e, 2.4, 2.85)) * 220, lerp(0.92, 0.72, lift), 0, () => { word('Sperm', -16, -42, '#ffc93c', (t - LOGO) / 0.16); word('Racer', 20, 46, '#ff7aa8', (t - LOGO - 0.2) / 0.16); });
  if (h && e > 0) hatch(f, p, h, e, land); c.restore();
  veil(f, '#fff', (1 - span(t, LOGO, LOGO + 0.25)) * (f.still ? 0 : 0.7));
}
function hatch(f: Shot, p: Pen, h: Hatch, e: number, land: number) {
  const { c } = f, b = unpackBody(h.pack), g = groundOf(b), q = TINTS[b.col], fall = clamp(e / land), tEnd = END - EGG, open = span(e, 2.05, 2.5), home = ease(span(e, 2.5, tEnd - 0.25)), R = 96, fy = 150;
  const y = lerp(-f.H - 160, fy - R * 1.18, fall * fall) - (e > land ? abs(sin((e - land) * 10)) * 34 * Math.exp(-(e - land) * 5) : 0), rock = e > 0.95 && e < 2.05 ? sin(e * 34) * 0.1 * max(0, sin((e - 0.95) * PI * 1.8)) + sin(e * 60) * 0.02 : 0, flatK = e > land ? 1 - Math.exp(-(e - land) * 10) * cos((e - land) * 26) * 0.2 : 1.06;
  c.fillStyle = 'rgba(32,18,63,.2)'; c.beginPath(); c.ellipse(lerp(0, h.x, home), lerp(fy, h.y + g * h.s, home), lerp(84 * fall, 72 * h.s, home), lerp(14 * fall, 10.5 * h.s, home), 0, 0, 7); c.fill();
  const shell = (k: number) => outline(0, 1, 26).map(([x, z]) => { const a = Math.atan2(z, x), s = sin(a); return [cos(a) * R * (0.98 + s * 0.1) * k, s * R * 1.2 * k] as P; });
  const zig: P[] = []; for (let i = 0; i <= 12; i++) zig.push([-R * 1.12 + (i / 12) * R * 2.24, (i % 2 ? 13 : -13) + n2(i, 7) * 8 - 8]); const cracked = e < 1 ? 0 : e < 1.45 ? 0.36 : e < 1.85 ? 0.7 : 1;
  const crack = (l: P[]) => p.clip(p.curve(shell(1.015), true), () => p.paint(p.edges(l, false), { lw: 4.6 }));
  const half = (top: boolean) => { c.save(); if (open > 0) { c.translate(top ? 40 * open : -8 * open, top ? -190 * open - 40 * sin(open * PI) : 90 * open); c.rotate(top ? open * 1.3 : -open * 0.12); c.globalAlpha = 1 - span(open, 0.55, 1); } const clip = new Path2D(); clip.moveTo(-R * 1.6, top ? -R * 1.7 : R * 1.7); for (const [x, z] of [[-R * 1.6, 0] as P, ...zig, [R * 1.6, 0] as P]) clip.lineTo(x, z); clip.lineTo(R * 1.6, top ? -R * 1.7 : R * 1.7); clip.closePath(); c.save(); c.clip(clip); const s = p.paint(p.curve(shell(1), true), { f: '#fff6e6', lw: 5, off: 0 }); p.clip(s, () => { for (let i = 0; i < 13; i++) p.blob((n2(i, 151) - 0.5) * R * 1.9, (n2(i, 152) - 0.5) * R * 2.3, 9 + n2(i, 153) * 13, 8 + n2(i, 153) * 12, { f: q.a, dots: q.b, dr: 1.2, s: false }); p.blob(-R * 0.42, -R * 0.6, 13, 26, { f: '#fff', s: false, rot: 0.5 }); }); c.restore(); if (open > 0) crack(zig); c.restore(); };
  if (open > 0) { const a = lerp(0, 1, pop(open)), x = lerp(0, h.x, home), s = lerp(0.95, h.s, home) * lerp(0.75, 1, a), by = lerp(fy - g * 0.95 - sin(open * PI) * 40, h.y, home); if (e < 2.9) { c.save(); c.globalAlpha = 0.8 * (1 - span(e, 2.05, 2.9)); c.fillStyle = '#fffbe0'; c.beginPath(); for (let i = 0; i < 12; i++) { const r = (i / 12) * PI * 2 + e; c.moveTo(0, 40); c.lineTo(cos(r) * 420, 40 + sin(r) * 420); c.lineTo(cos(r + 0.26) * 420, 40 + sin(r + 0.26) * 420); } c.fill(); c.restore(); } at(c, x, by, s, 0, () => drawBeast(c, b, { t: f.t, boil: f.boil, float: true, calm: true })); }
  if (open < 1) at(c, 0, y, 1, rock, () => { c.translate(0, R * 1.18); c.scale(2 - flatK, flatK); c.translate(0, -R * 1.18); half(false); half(true); if (!open && cracked) crack(zig.slice(0, Math.ceil(1 + 12 * cracked))); });
}
