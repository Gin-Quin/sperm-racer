// What the winner becomes, what the player already did once, and the egg that starts the game.
import { unpackBody } from '../../shared/beast';
import { n2 } from '../../shared/rng';
import { drawBeast, groundOf, outline } from '../beast/draw';
import { TINTS } from '../beast/kit';
import { tr } from '../i18n';
import { DISPLAY, dots, INK, Pen, sprite, type C2, type P } from '../draw/ink';
import { at, clamp, creature, ease, guy, lerp, local, PINK, pop, shades, shake, span, type Shot } from './cast';
import { EGG, END, LOGO, M } from './marks';
import { veil } from './valley';

const { sin, cos, PI, max, abs } = Math;
const flat = (f: Shot, col: string, dot = '') => { f.c.fillStyle = col; f.c.fillRect(-300, -f.H - 40, 600, f.H * 2 + 80); if (dot) { f.c.fillStyle = dots(dot, 2.2, 10); f.c.fillRect(-300, -f.H - 40, 600, f.H * 2 + 80); } };
const say = (f: Shot, s: string, x: number, y: number, px: number, fill: string, lw = 0) => { const c = f.c; c.font = `${px}px ${DISPLAY}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; if (lw) { c.lineWidth = lw; c.strokeStyle = INK; c.strokeText(s, x, y); } c.fillStyle = fill; c.fillText(s, x, y); };
/** The masterpiece of the picture of shared links. */
export const HEIR = () => local(302, 91);

/** Nothing but its outline, before the light comes on. */
export const silhouette = (c: C2) => sprite(c, '@heirdark', 540, 540, 0, (_p, x) => { drawBeast(x, HEIR(), { t: 1, boil: 0, float: true, calm: true, bare: true }); x.globalCompositeOperation = 'source-atop'; x.fillStyle = '#0c0620'; x.fillRect(-300, -300, 600, 600); }, 0.7);
/** A magnificent species. Well. */
export function heir(f: Shot) {
  const { c, t, H } = f, lit = span(t, M.grand - 0.12, M.grand + 0.1), off = t > M.anyway - 0.42, p = new Pen(c, 33, f.boil), rise = ease(span(t, M.heir - 0.2, M.grand)), z = off ? 1.06 : lerp(0.94, 1.1, ease(span(t, M.heir, M.anyway - 0.4)));
  flat(f, off ? '#ffe3c9' : lit ? '#6a3fc0' : '#1a0f38', off ? '#ffcfa8' : 'rgba(255,255,255,.1)'); c.save(); c.translate(0, -24); c.scale(z, z); if (!off) shake(f, (lit ? Math.exp(-(t - M.grand) * 5) : 0) * 5);
  if (!off) { c.save(); c.globalAlpha = lit ? 0.5 : 0.12 + rise * 0.16; c.fillStyle = lit ? '#ff9fe0' : '#fff0b8'; c.beginPath(); for (let i = 0; i < 16; i++) { const a = t * 0.25 + (i / 16) * PI * 2; c.moveTo(0, -20); c.lineTo(cos(a) * 1000, -20 + sin(a) * 1000); c.lineTo(cos(a + 0.2) * 1000, -20 + sin(a + 0.2) * 1000); } c.fill(); c.restore(); }
  p.shape([[-150, 208], [-140, 190], [0, 182], [140, 190], [150, 208], [120, 240], [-120, 240]], { f: '#ffc93c', dots: '#ffb52e', dr: 2, lw: 4.4 }); p.shape([[-500, 250], [-150, 236], [0, 240], [160, 235], [500, 250], [500, H + 200], [-500, H + 200]], { f: off ? '#ff6f61' : '#41346b', dots: off ? '#f0564a' : '#4d3f7d', dr: 2.4, lw: 4.4 });
  // Once the light goes back to normal, it does what it can.
  const b = HEIR(), g = groundOf(b), s = off ? t - M.anyway + 0.42 : 0, tilt = off ? 0.17 * (1 - Math.exp(-max(0, s - 0.5) * 9) * cos(max(0, s - 0.5) * 22)) * (s > 0.5 ? 1 : 0) : 0, blink = off && s > 0.95 && s < 1.1 ? 0.96 : 1; c.save(); c.translate(0, 200 + (1 - rise) * 60); c.rotate(tilt); c.scale(1.2 / blink, 1.2 * blink); c.translate(0, -g); if (lit) creature(c, 'heir', b, off ? 0 : f.boil, 1); else silhouette(c); c.restore();
  if (lit && !off) for (let i = 0; i < 9; i++) { const u = (t * 0.9 + i / 9) % 1, a = i * 2.4; p.star(cos(a) * (120 + 60 * n2(i, 2)), -40 + sin(a) * 150, 24 * sin(u * PI), { f: '#fffbe0', s: false, n: 4, in: 0.18 }); }
  if (off && s > 0.75) { const u = clamp((s - 0.75) / 0.5), y = lerp(-150, 186, u * u) - (u >= 1 ? abs(sin((s - 1.25) * 9)) * 30 * Math.exp(-(s - 1.25) * 4) : 0); at(c, 132 + u * 14, y, 1, u * 3 + (u >= 1 ? 0.3 : 0), () => { p.shape([[-13, 10], [-15, -6], [0, -16], [15, -6], [13, 10]], { f: '#5a4a8c', lw: 3.4 }); p.limb([[-20, 11], [20, 11]], 5, '#41346b', 2.6); }); }
  c.restore(); if (!f.still) veil(f, '#fff', lit && !off ? 0.8 * (1 - span(t, M.grand - 0.02, M.grand + 0.35)) : 0);
}

/** The end of an old race: a dim cave, a dusty podium, and the first step has a name on it. */
export function you(f: Shot) {
  const { c, t, H, s } = f, p = new Pen(c, 53, f.boil), halt = ease(span(s, 0, 0.75)), turn = span(t, M.you + 0.5, M.you + 0.95), show = ease(span(t, M.won - 0.5, M.won + 0.7)), close = ease(span(t, M.luck - 0.7, M.luck + 0.5)), cool = t > M.luck + 0.55;
  const g = c.createLinearGradient(0, -H, 0, H); g.addColorStop(0, '#2c1a54'); g.addColorStop(1, '#6b3a86'); c.fillStyle = g; c.fillRect(-300, -H - 40, 600, H * 2 + 80); c.fillStyle = dots('rgba(255,200,240,.1)', 2.4, 10); c.fillRect(-300, -H - 40, 600, H * 2 + 80);
  c.save(); const z = lerp(1.28, 1, show) + close * 0.75; c.scale(z, z); c.translate(-close * 44, lerp(-70, -44, show) - close * 74);
  // A ray of light finds the podium.
  c.save(); c.globalAlpha = show * 0.36 * (0.9 + 0.1 * sin(t * 3)); c.fillStyle = '#ffeab0'; c.beginPath(); c.moveTo(-70, -H - 60); c.lineTo(40, -H - 60); c.lineTo(160, 130); c.lineTo(-160, 130); c.fill(); c.restore();
  p.shape([[-600, 128], [-160, 116], [0, 122], [170, 115], [600, 128], [600, H + 300], [-600, H + 300]], { f: '#a0528f', dots: '#8c4480', dr: 2.4, lw: 4.4 });
  c.save(); c.globalAlpha = 0.45 + 0.55 * show; const step = (x: number, h: number, w: number, n: string, f2: string) => { p.poly([[x - w, 124], [x - w, 124 - h], [x + w, 124 - h], [x + w, 124]], { f: f2, dots: 'rgba(90,50,30,.16)', dr: 2.2, lw: 4.4 }); p.shape([[x - w - 3, 124 - h + 3], [x - w * 0.5, 124 - h - 9], [x, 124 - h - 6], [x + w * 0.6, 124 - h - 11], [x + w + 3, 124 - h + 3], [x + w * 0.7, 124 - h + 11], [x + w * 0.2, 124 - h + 5], [x - w * 0.4, 124 - h + 13]], { f: '#e9dfe6', lw: 3 }); say(f, n, x, 124 - h * 0.42 + (n === '1' ? 34 : 4), 44, 'rgba(60,30,40,.5)'); };
  step(-104, 92, 50, '2', '#b9b0bd'); step(104, 66, 50, '3', '#b58a6a'); step(0, 164, 54, '1', '#d9b25a');
  // Cobwebs, and the one who made them.
  for (const [x, y, q] of [[-54, -40, -1], [54, -40, 1], [154, 58, 1]] as const) { for (let i = 0; i < 4; i++) p.line([[x, y], [x + q * cos(i * 0.5) * 44, y + sin(i * 0.5) * 44]], 1.6, '#e9dfff'); for (const r of [16, 28, 40]) p.line([0, 1, 2, 3].map((i) => [x + q * cos(i * 0.5) * r, y + sin(i * 0.5) * r + 1.5] as P), 1.4, '#e9dfff'); } const sy = 86 + sin(t * 1.4) * 10; p.line([[-88, -10], [-88, sy]], 1.4, '#e9dfff'); p.dot(-88, sy, 7); for (const q of [-1, 1]) for (let i = 0; i < 3; i++) p.line([[-88, sy], [-88 + q * 11, sy - 6 + i * 5], [-88 + q * 15, sy + 3 + i * 5]], 1.8); for (const q of [-1, 1]) p.dot(-88 + q * 2.6, sy - 1, 1.9, '#fff');
  at(c, 0, 0, 1, -0.025, () => { p.poly([[-44, -24], [44, -26], [45, 14], [-43, 15]], { f: '#ffd84a', dots: '#f0b93a', dr: 1.3, lw: 4 }); for (const [x, y] of [[-37, -18], [37, -19], [-37, 9], [38, 8]]) p.dot(x, y, 2.4); say(f, tr('TOI', 'YOU'), 0, -4, 31, INK); const u = span(t, M.won + 0.75, M.won + 1.5); if (u > 0 && u < 1) p.star(lerp(-40, 40, u), -20, 30 * sin(u * PI), { f: '#fff', s: false, n: 4, in: 0.14 }); });
  c.restore(); for (let i = 0; i < 24; i++) { const u = (t * 0.06 + n2(i, 141)) % 1; c.globalAlpha = 0.6 * show * sin(u * PI); c.fillStyle = '#ffeec4'; c.beginPath(); c.arc((n2(i, 142) - 0.5) * 300 + sin(t + i) * 9, lerp(120, -260, u), 1.2 + n2(i, 143) * 2, 0, 7); c.fill(); } c.globalAlpha = 1;
  // Ours comes in at full speed, brakes, has a thought, and turns round.
  const x = lerp(-60, 44, halt) + (1 - halt) * -190, y = lerp(-20, 196, halt), sq = turn < 1 ? abs(cos(turn * PI)) : 1, front = turn > 0.5, k = 0.98; shake(f, (1 - halt) * 3); c.fillStyle = 'rgba(32,8,50,.35)'; c.beginPath(); c.ellipse(x, 316, 62 * k, 11, 0, 0, 7); c.fill();
  at(c, x, y + sin(t * 2.6) * 5, k, (1 - halt) * 0.9 + sin(halt * PI) * -0.2, () => { c.scale(0.12 + 0.88 * sq, 1); const drop = span(t, M.luck + 0.28, M.luck + 0.62); guy(p, { col: PINK, face: !front ? 'calm' : cool ? 'sly' : t > M.luck - 0.05 ? 'smile' : 'calm', look: front ? [0, 0] : [3, 0], tail: 'swim', phase: t * lerp(22, 5, halt), drive: lerp(0.8, 0.12, halt), wear: ['band'] }, front ? 1 : t); if (!front) { p.blob(0, -4, 52, 40, { f: TINTS[PINK].a, s: false }); } if (drop > 0) { c.save(); c.translate(0, lerp(-330, -9, drop * drop) - (drop >= 1 ? abs(sin((t - M.luck - 0.62) * 16)) * 7 * Math.exp(-(t - M.luck - 0.62) * 9) : 0)); c.rotate((1 - drop) * 2.4); shades(p, sin(span(t, M.luck + 0.72, M.luck + 1.2) * PI)); c.restore(); } });
  c.restore(); veil(f, '#1a0f38', 1 - span(s, 0, 0.2)); if (t > M.over + 0.1) flat(f, '#05030c');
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
