// Level 12, the sky: a long glide seen from the side, astride one of the pink arrows. The rules are in `l12-sky.ts`; here are the camera, the light, everybody's jokes, and the music.
// Everything hangs on the race's own clock, so a pause freezes it. Lengths are in metres, as in the rules; `k` is a 400th of the screen's width.
import { packBody, type Body } from '../../../shared/beast';
import { n2 } from '../../../shared/rng';
import * as audio from '../../audio';
import { drawCreature } from '../../beast/draw';
import { ofCat } from '../../beast/parts';
import { BODY, DISPLAY, INK, Pen, sprite, type C2 } from '../../draw/ink';
import { drawSwimmer } from '../../draw/swimmer';
import type { View } from '../../draw/things';
import { bi, ordinal, tr, type Bi } from '../../i18n';
import { gazeOn, local, tad } from '../../intro/cast';
import type { Race, Racer } from '../../race';
import type { Stage } from '../../stage';
import type { Finale } from '../l12';
import { TALL, WALL, type Glide, type Puff } from '../l12-sky';
import { cushion, dart, thumb } from './l12';

const { min, max, abs, sin, cos, exp, PI, floor, hypot, round } = Math;
export const clamp = (v: number, a = 0, b = 1) => min(b, max(a, v)), lerp = (a: number, b: number, u: number) => a + (b - a) * u, span = (t: number, a: number, b: number) => clamp((t - a) / (b - a)), ease = (u: number) => u * u * (3 - 2 * u);
export const GRASS = '#7fcf7a';

// ------------------------------------------------------------------ painted once
const sheets = new Map<string, HTMLCanvasElement>();
const sheet = (key: string, w: number, h: number, paint: (c: C2) => void) => { let s = sheets.get(key); if (!s) { s = document.createElement('canvas'); s.width = w; s.height = h; paint(s.getContext('2d')!); sheets.set(key, s); } return s; };
/** A morning sky, from the horizon (at the bottom) up: honey, rose, then the open blue. */
const sky = () => sheet('sky', 8, 1024, (c) => { const g = c.createLinearGradient(0, 1024, 0, 0); for (const [o, k] of [[0, '#fff3cf'], [0.07, '#ffe0dc'], [0.17, '#d8e2fb'], [0.32, '#95d3f7'], [0.55, '#55aeea'], [0.8, '#3f7fd6'], [1, '#40459f']] as const) g.addColorStop(o, k); c.fillStyle = g; c.fillRect(0, 0, 8, 1024); });
const field = () => sheet('field', 8, 256, (c) => { const g = c.createLinearGradient(0, 0, 0, 256); for (const [o, k] of [[0, '#c9eecb'], [0.18, '#a2dfa2'], [0.5, GRASS], [1, '#63b866']] as const) g.addColorStop(o, k); c.fillStyle = g; c.fillRect(0, 0, 8, 256); });
/** Somebody lying in the grass, fast asleep, so far away and so big that there is hardly more than a colour in the air. */
const sleeper = () => sheet('sleeper', 760, 620, (c) => {
  const b = local(23, 6, true), none = (cat: 'eyes' | 'mouth') => ({ p: ofCat(cat)[0].id, v: 0, c: 0, x: 0, y: 0, s: 1e-3, r: 0, flip: false, back: false, hide: false, pair: false }), body: Body = { ...b, layers: [...b.layers, none('eyes'), none('mouth')] };
  c.translate(400, 300); c.rotate(-1.16); c.scale(1.42, 1.42); drawCreature(c, body, { t: 1, boil: 0, calm: true, bare: true }); c.translate(5, 0); gazeOn(new Pen(c, 4, 0), 'asleep', 2.2); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-atop'; c.globalAlpha = 0.62; c.fillStyle = '#d9dcf6'; c.fillRect(0, 0, 760, 620);
});
const PUFFS: [number, number, number][][] = [[[-110, 22, 52], [-52, -10, 66], [22, -30, 78], [92, 2, 60], [138, 30, 38], [-10, 26, 74]], [[-92, 18, 48], [-24, -20, 72], [58, 0, 60], [112, 28, 36], [6, 24, 70]], [[-130, 28, 36], [-74, 4, 56], [-6, 12, 62], [60, -16, 66], [122, 20, 46], [20, 30, 60]]];
/** A cloud without a hard edge. `tint`: 0 white, 1 the ones to bounce on, 2 mist. */
const cloud = (c: C2, i: number, tint = 0) => sprite(c, `l12cloud${i % 3}.${tint}`, 380, 220, 0, (_, x) => {
  const all = (d: number, f: string, dx = 0, dy = 0) => { x.fillStyle = f; x.beginPath(); for (const [a, b, r] of PUFFS[i % 3]) { x.moveTo(a + dx + r + d, b + dy); x.arc(a + dx, b + dy, max(1, r + d), 0, 7); } x.fill(); };
  all(tint === 1 ? 7 : 4, ['#b9d8f4', INK, '#eef8ee'][tint]); all(0, ['#e2f1fc', '#ffd9b0', '#f3fbf2'][tint]); all(-7, ['#ffffff', '#fff3df', '#fbfffa'][tint], -5, -7);
}, 0.8);
/** A tuft of grass seen from the side, its foot at (0, 0), 100 tall. */
export const tuft = (c: C2, i: number) => sprite(c, `l12tuft${i % 4}`, 170, 230, 0, (p) => { p.jit = 0; for (let j = 0; j < 7; j++) { const s = (j - 3) / 3, l = 62 + n2(j, i + 40) * 44, b = s * 46 + (n2(j, i + 41) - 0.5) * 20; p.ribbon([[s * 16, 6], [s * 20 + b * 0.1, -l * 0.35], [s * 18 + b * 0.5, -l * 0.7], [s * 14 + b, -l]], (u) => 9 * (1 - u) ** 0.7 + 0.4, { f: ['#4f9d55', '#5fb560', '#3f9a5c', '#57bf72'][(j + i) % 4], s: '#2b6b48', lw: 2.6 }); } }, 1.5);
export const bloom = (c: C2, i: number) => sprite(c, `l12bloom${i % 3}`, 120, 260, 0, (p) => { p.jit = 0; p.ribbon([[0, 6], [-3, -34], [4, -70], [2, -92]], () => 5, { f: '#57bf72', s: '#2b6b48', lw: 2.6 }); for (let j = 0; j < 11; j++) { const a = (j / 11) * PI * 2; p.blob(2 + cos(a) * 21, -94 + sin(a) * 18, 12, 7, { f: ['#fff', '#ffd9ec', '#fff0b0'][i % 3], lw: 2.4, rot: a }); } p.blob(2, -94, 11, 10, { f: '#ffc93c', lw: 2.6 }); }, 1.5);

/** Radial strokes of speed from (x, y). `q`: how many and how long. */
export function lines(c: C2, W: number, H: number, x: number, y: number, t: number, q: number, col: string) {
  if (q <= 0.03) return; const R = hypot(W, H), n = floor(8 + 24 * q); c.fillStyle = col; c.globalAlpha = 0.2 + 0.4 * q; c.beginPath();
  for (let i = 0; i < n; i++) { const s = t * (1.3 + n2(i, 5) * 1.1) + n2(i, 6), u = s % 1, a = n2(i, 7) * PI * 2 + floor(s) * 2.4, r0 = R * (0.26 + 0.75 * u * u), l = R * (0.05 + 0.22 * q) * (0.3 + u), w = (1 + 4.2 * u) * (W / 400) * (0.6 + 0.6 * q), p = cos(a), m = sin(a); c.moveTo(x + p * r0, y + m * r0); c.lineTo(x + p * (r0 + l) - m * w, y + m * (r0 + l) + p * w); c.lineTo(x + p * (r0 + l) + m * w, y + m * (r0 + l) - p * w); }
  c.fill(); c.globalAlpha = 1;
}

// ------------------------------------------------------------------ what has happened so far during this flight
interface Bit { x: number; h: number; vx: number; vh: number; t: number; life: number; r: number; col: string }
interface Say { who: string; s: Bi; t: number; loud: boolean }
interface Trip { race: Race | null; t: number; x: number; h: number; z: number; taken: Map<number, number>; hit: Map<number, number>; bits: Bit[]; pops: { s: string; t: number; col: string; z: number }[]; say: Say | null; told: Set<string>; mile: number; rank: number; ranked: number; wing: number; record: boolean; bar: number; next: number; wind: number; down: Set<string>; dives: number; dived: boolean }
const blank = (race: Race | null): Trip => ({ race, t: race?.t ?? 0, x: 40, h: 0, z: 0, taken: new Map(), hit: new Map(), bits: [], pops: [], say: null, told: new Set(), mile: 0, rank: 0, ranked: -9, wing: 0, record: false, bar: 0, next: -1, wind: 0, down: new Set(), dives: 0, dived: false });
let trip = blank(null);
const tripOf = (race: Race) => trip.race === race ? trip : (trip = blank(race));
const spray = (S: Trip, x: number, h: number, n: number, col: string[], v: number, r: number, t: number) => { if (S.bits.length > 130) S.bits.splice(0, n); for (let i = 0; i < n; i++) { const a = Math.random() * PI * 2, q = v * (0.35 + 0.65 * Math.random()); S.bits.push({ x, h, vx: cos(a) * q, vh: sin(a) * q, t, life: 0.45 + Math.random() * 0.5, r: r * (0.6 + 0.7 * Math.random()), col: col[i % col.length] }); } };
const pop = (S: Trip, s: string, t: number, col: string, z = 46) => { S.pops = [{ s, t, col, z }]; };
/** Who said that? Each line is only used once in a flight. */
const say = (S: Trip, id: string, who: string, s: Bi, t: number, loud = false) => { if (S.told.has(id) || (S.say && t - S.say.t < 1.5)) return; S.told.add(id); S.say = { who, s, t, loud }; };

// ------------------------------------------------------------------ the picture
const EXTRA = [7, 3, 9, 1].map((col, i) => packBody({ shape: 0, col, seed: 11 + i, home: 0, layers: [] }));
/** The nameless who come along for the ride: where they fly from the hero, in units of the screen, and when they have had enough. */
const PALS: [number, number, number][] = [[-86, -96, 8.5], [96, -128, 13], [30, 112, 6], [178, 40, 10.5]];
/** Somebody on an arrow. `w`: wings, from folded (0) to wide open (1). */
function rider(c: C2, o: { pack: string; r?: Racer; me: boolean; w: number; t: number; boil: number; rush: number; i: number; tint: string; edge: string }) {
  const p = new Pen(c, 31 + o.i, o.boil, INK, 0.3), w = o.w, flutter = sin(o.t * 21 + o.i) * 3 * w;
  // Two halves of a heart: wide open they carry, folded they whistle.
  for (const s of [-1, 1]) { const a = lerp(0.16, 1.18, w); c.save(); c.translate(s * 5, 16); c.rotate(s * a); p.shape([[s * -4, 4], [s * -13, -26], [s * -10, -52 + flutter], [s * 6, -62 + flutter], [s * 19, -46], [s * 17, -20]], { f: o.tint, lw: 3.2 }); p.line([[s * 1, -6], [s * 1, -34], [s * 4, -48 + flutter]], 2.6, o.edge); c.restore(); }
  p.poly([[-4.5, 44], [-4.5, -44], [-15, -42], [0, -66], [15, -42], [4.5, -44], [4.5, 44]], { f: o.tint, lw: 3 });
  c.translate(0, 2); drawSwimmer(c, { skin: { pack: o.pack, trail: 0 }, genome: o.r?.genome ?? {}, phase: o.t * (7 + 9 * o.rush) + o.i * 1.7, drive: 0.5 + 0.4 * o.rush, lean: 0, rush: o.rush, mood: 'happy', t: o.t, boil: o.boil, star: o.me });
}
const RIDES: [string, string][] = [['#ff9ad0', '#fff'], ['#ffb67a', '#fff'], ['#c9a4f4', '#fff'], ['#8ed8f4', '#fff'], ['#ffe07a', '#fff']];

export function flight(c: C2, v: View, race: Race, a: Finale) {
  const me = race.me, g = a.flights.get(me)!, { W, H, boil } = v, k = W / 400, t = race.t, S = tripOf(race), dt = clamp(t - S.t, 0, 0.1); S.t = t; const free = g.free, climb = free ? 0 : 1 - ease(clamp((g.a + 0.1) < 0 ? 1 : 1 - (g.s * sin(g.a)) / (g.s0 * 0.96)));
  // ---- the camera: close and straight up at first, then wide open, and close again to the grass at the very end
  const end = free ? clamp((g.t - 14) / 8) * clamp((90 - g.h) / 90) : 0, first = !S.z, want = (free ? lerp(1.62, 1.22, clamp((g.s - 70) / 90)) + 0.5 * end : lerp(1.36, 3.1, climb ** 1.5)) * k, ox = lerp(W * 0.27, W * 0.5, climb), K = (r: number) => (first ? 1 : 1 - exp(-r * dt));
  S.z += (want - S.z) * K(1.8); const Z = S.z, ground = H * 0.83; S.x += (ox - S.x) * K(first ? 9 : 2.6);
  // The grass stays in sight for as long as it can: it is what one is flying over.
  const top = H * 0.36, need = max(0, g.h - (ground - top) / Z), lead = free ? 0 : g.s * 0.12 * climb; S.h += (max(0, need + lead * 0.4) - S.h) * K(free ? 5 : 9);
  const X = (x: number) => S.x + (x - g.x) * Z, Y = (h: number) => ground - (h - S.h) * Z, x0 = g.x - S.x / Z - 30, x1 = g.x + (W - S.x) / Z + 30, gy = Y(0), hx = X(g.x), hy = Y(g.h), age = g.t;
  c.save(); if (climb > 0.01) { c.translate(hx, hy); c.rotate(-(PI / 2 - 1.3) * climb * 0.9); c.scale(1 + 0.12 * climb, 1 + 0.12 * climb); c.translate(-hx, -hy); }
  const wide = 90 * k;
  // ---- the sky, higher and deeper
  const hz = gy - 34 * k, tallSky = H * 2.1; c.drawImage(sky(), -wide, hz - tallSky, W + wide * 2, tallSky + 2); if (hz - tallSky > -wide) { c.fillStyle = '#40459f'; c.fillRect(-wide, -wide, W + wide * 2, hz - tallSky + wide + 2); }
  { const sx = W * 0.77 - g.x * 0.012 * k, sy = hz - (300 + 0) * k; c.save(); c.translate(sx, sy); c.scale(k, k); c.globalAlpha = 0.24; c.fillStyle = '#fff6c0'; c.beginPath(); for (let i = 0; i < 11; i++) { const q = v.t * 0.06 + (i / 11) * PI * 2; c.moveTo(0, 0); c.lineTo(cos(q) * 620, sin(q) * 620); c.lineTo(cos(q + 0.22) * 620, sin(q + 0.22) * 620); } c.fill(); c.globalAlpha = 1; sprite(c, 'l12sun', 130, 130, 0, (p) => p.blob(0, 0, 44, 44, { f: '#ffe07a', dots: '#ffc24a', dr: 1.8, lw: 3.4, w: 0.015 })); c.scale(0.58, 0.58); gazeOn(new Pen(c, 9, boil), g.dive ? 'gasp' : 'bliss', v.t); c.restore(); }
  c.save(); c.globalAlpha = 0.5 * (free ? clamp((age - 1) / 3) : 0.2); c.translate(W * 0.6 - g.x * 0.035 * k, hz + 10 * k - 130 * k); c.scale(0.92 * k, 0.92 * k); c.drawImage(sleeper(), -400, -300); c.restore();
  // Clouds in two layers behind, none of them anywhere near the things that matter.
  for (let i = 0; i < 14; i++) { const near = i % 2, q = near ? 0.24 : 0.1, gap = W * 1.9, x = (((n2(i, 21) * gap - g.x * q * Z) % gap) + gap) % gap - W * 0.4, y = hz - (70 + n2(i, 22) * 900) * k + S.h * Z * (q * 0.6 - 0.0) * 0.4; if (y < -120 * k || y > hz + 20 * k) continue; c.save(); c.globalAlpha = near ? 0.72 : 0.5; c.translate(x, y); c.scale((near ? 0.5 : 0.32) * k, (near ? 0.42 : 0.26) * k); cloud(c, i); c.restore(); }
  c.globalAlpha = 1;
  // ---- the green: hazy hills, then the meadow itself
  for (const [q, up, col, amp] of [[0.12, 40, '#cfe9e4', 15], [0.3, 22, '#aedfb6', 11]] as const) { c.fillStyle = col; c.beginPath(); c.moveTo(-wide, H + wide); for (let i = 0; i <= 26; i++) { const x = -wide + ((W + wide * 2) * i) / 26, w = (x / k + g.x * q * Z / k) * 0.011; c.lineTo(x, gy - (up + amp * (sin(w) + 0.5 * sin(w * 2.3 + 1))) * k); } c.lineTo(W + wide, H + wide); c.fill(); }
  c.drawImage(field(), -wide, gy - 6 * k, W + wide * 2, max(10, H + wide - gy + 6 * k));
  if (gy < H + 60 * k) {
    for (let i = floor(x0 / 26); i <= x1 / 26; i++) { const x = i * 26 + n2(i, 31) * 18, kind = n2(i, 32), s = (0.17 + 0.16 * n2(i, 33)) * Z * 0.62; c.save(); c.translate(X(x), gy + (kind < 0.5 ? -3 : 5) * k); c.rotate(sin(v.t * 1.4 + i) * 0.05); c.scale(s, s); if (kind > 0.74) bloom(c, abs(i)); else tuft(c, abs(i)); c.restore(); }
    c.globalAlpha = 0.5; c.fillStyle = '#5fb560'; c.beginPath(); for (let i = floor(x0 / 40); i <= x1 / 40; i++) { const x = X(i * 40 + n2(i, 34) * 30), y = gy + (20 + n2(i, 35) * 90) * k, r = (12 + 16 * n2(i, 36)) * k; c.moveTo(x + r, y); c.ellipse(x, y, r, r * 0.34, 0, 0, 7); } c.fill(); c.globalAlpha = 1;
  }
  // Milestones, planted in the grass. Whoever has already landed sits next to their own.
  for (let m = max(500, floor(x0 / 500) * 500); m < x1; m += 500) post(c, X(m), gy, k, `${m} m`, '#fff6e6', v.t, 1);
  if (race.farthest > 60 && race.farthest > x0 && race.farthest < x1) { c.strokeStyle = '#ffe45c'; c.globalAlpha = 0.75; c.lineWidth = 3 * k; c.setLineDash([9 * k, 9 * k]); c.lineDashOffset = -v.t * 30 * k; c.beginPath(); c.moveTo(X(race.farthest), gy - 60 * k); c.lineTo(X(race.farthest), -wide); c.stroke(); c.setLineDash([]); c.globalAlpha = 1; post(c, X(race.farthest), gy, k, tr('TON RECORD', 'YOUR BEST'), '#ffe45c', v.t, 1.12); }
  // ---- what floats: columns of warm air, clouds, second thoughts, flowers
  for (const p of a.sky.puffs) if (p.x > x0 - 60 && p.x < x1 + 60) thingUp(c, S, p, X(p.x), Y, Z, k, v, t, g);
  ribbons(c, S, a, X, Y, Z, x0, x1, t, g);
  // ---- everybody
  const where = new Map<string, [number, number]>(), signs: number[] = []; let i = 0;
  for (const [r, q] of a.flights) {
    i++; if (r === me) continue; const x = X(q.x), y = Y(q.h); if (q.down) { if (x > -60 && x < W + 60) { c.save(); c.translate(x, gy + 4 * k); c.scale(k * 0.62, k * 0.62); const p = new Pen(c, i, boil); p.blob(0, 2, 42, 11, { f: '#fffaf0', s: '#cdbbe4', lw: 3.4 }); c.beginPath(); c.rect(-60, -110, 120, 113); c.clip(); c.translate(0, -14); c.rotate(sin(t * 3 + i) * 0.1); drawSwimmer(c, { skin: r.skin, genome: r.genome, phase: t * 4, drive: 0.2, mood: 'happy', t, boil }); c.restore(); if (!signs.some((o) => abs(o - x) < 62 * k) && abs(((q.x + 250) % 500) - 250) * Z > 70 * k) { signs.push(x); post(c, x + 34 * k, gy, k * 0.72, `${round(q.x)} m`, '#e6dcff', v.t, 1); } where.set(r.id, [x, gy - 30 * k]); } continue; }
    if (x < -70 || x > W + 70 || y < -70 || y > H + 70) continue; c.save(); c.globalAlpha = 0.94; c.translate(x, y); c.rotate(PI / 2 - q.a); c.scale(0.6 * k, 0.6 * k); rider(c, { pack: r.skin.pack, r, me: false, w: q.dive ? 0 : 1, t: t + i, boil, rush: clamp((q.s - 60) / 90), i, tint: RIDES[i % 5][0], edge: RIDES[i % 5][1] }); c.restore(); where.set(r.id, [x, y]);
  }
  PALS.forEach(([dx, dy, off], j) => { const come = ease(span(age, 0.5 + j * 0.25, 2.2 + j * 0.3)), quit = max(0, age - off), x = hx + (dx + sin(t * 0.8 + j * 2) * 14 - quit * quit * 26) * k * lerp(0.4, 1, come), y = hy + (dy + sin(t * 1.2 + j) * 12) * k + (1 - come) * 260 * k + quit * quit * 70 * k; if (y > gy + 20 * k || x < -60 || come <= 0 || y < -40) return; c.save(); c.globalAlpha = come; c.translate(x, y); c.rotate(PI / 2 - g.a * 0.5 + quit * 5); c.scale(0.78 * k, 0.78 * k); tad(c, j, t * (12 + quit * 14) + j); c.restore(); if (quit < 0.5) where.set('x' + j, [x, y]); });
  // Its own shadow says how far down the grass is.
  if (gy < H + 20 && g.h < 190) { const q = 1 - g.h / 190; c.globalAlpha = 0.1 + 0.22 * q; c.fillStyle = INK; c.beginPath(); c.ellipse(hx, gy + 5 * k, (46 - 20 * q) * k, 6 * k, 0, 0, 7); c.fill(); c.globalAlpha = 1; }
  // ---- and the hero, with a trail that says how fast
  S.wing += ((g.dive ? 0 : free ? 1 : 0.12) - S.wing) * (1 - exp(-13 * dt)); const fast = clamp((g.s - 78) / 85), hot = t - g.last * 0 < 0 ? 0 : clamp(g.run / 8) * clamp(1.5 - (g.t - g.last)), rot = PI / 2 - g.a;
  if (fast > 0.05 || !free) { const n = 5, l = (60 + 130 * max(fast, climb)) * k; c.lineCap = 'round'; for (let j = 0; j < n; j++) { const o = (j - 2) * 9 * k, d = 0.7 + 0.3 * n2(j, floor(t * 14)); c.globalAlpha = 0.5 * max(fast, climb); c.strokeStyle = hot > 0.2 ? ['#ffb3dc', '#fff', '#ff8fd0'][j % 3] : '#fff'; c.lineWidth = (5 - abs(j - 2)) * k; const bx = hx - cos(g.a) * 34 * k + sin(g.a) * o, by = hy + sin(g.a) * 34 * k + cos(g.a) * o; c.beginPath(); c.moveTo(bx, by); c.lineTo(bx - cos(g.a) * l * d, by + sin(g.a) * l * d); c.stroke(); } c.globalAlpha = 1; }
  if (hot > 0.05) { c.globalAlpha = 0.34 * hot; c.fillStyle = '#ff9ad6'; c.beginPath(); c.arc(hx, hy, (54 + 5 * sin(t * 26)) * k, 0, 7); c.fill(); c.globalAlpha = 1; }
  c.save(); c.translate(hx, hy); c.rotate(rot + (g.flap > 0 ? sin(g.flap * 50) * 0.16 : 0)); const hs = k * (free ? 1.12 : lerp(1.12, 1.5, climb)); c.scale(hs * (1 - 0.06 * fast), hs * (1 + 0.1 * fast)); rider(c, { pack: me.skin.pack, r: me, me: true, w: clamp(S.wing), t, boil, rush: fast, i: 0, tint: '#ff4fae', edge: '#ffd0ec' }); c.restore();
  // Bits and pieces, in the air's own coordinates.
  S.bits = S.bits.filter((b) => t - b.t < b.life && t >= b.t); for (const b of S.bits) { const q = t - b.t, u = q / b.life, x = X(b.x + b.vx * q), y = Y(b.h + b.vh * q - 30 * q * q); c.globalAlpha = 1 - u * u; c.fillStyle = b.col; c.beginPath(); c.arc(x, y, b.r * k * (1 - 0.6 * u), 0, 7); c.fill(); } c.globalAlpha = 1;
  // ---- in front of it all: mist to break through on the way up, blades that whip past down below
  if (!free) for (let j = 0; j < 10; j++) { const h = 14 + j * 21 + n2(j, 51) * 14, y = hy - (h - g.h) * Z * 1.5, s = (0.75 + n2(j, 52) * 0.5) * k; if (y < -130 * s || y > H + 130 * s) continue; c.save(); const wisp = j % 4 === 3; c.globalAlpha = wisp ? 0.42 : 0.94; c.translate(W * (wisp ? 0.5 + (n2(j, 53) - 0.5) * 0.6 : j % 2 ? 1.0 + n2(j, 53) * 0.14 : -n2(j, 53) * 0.14), y); c.scale(s, s); cloud(c, j); c.restore(); }
  if (gy < H + 40 * k && g.h < 120) for (let j = floor(x0 / 60); j <= x1 / 60 + 1; j++) { const x = X(g.x) + (j * 60 + n2(j, 61) * 40 - g.x * 1.0) * Z * 1.5, s = (0.75 + 0.35 * n2(j, 62)) * k; if (x < -80 * k || x > W + 80 * k) continue; c.save(); c.globalAlpha = 0.95; c.translate(x, H + 22 * k); c.scale(s, s); tuft(c, abs(j)); c.restore(); }
  c.restore(); c.globalAlpha = 1;
  if (age < 0.7) { c.globalAlpha = (1 - age / 0.7) ** 1.4; c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
  lines(c, W, H, hx, hy, t, max(climb * 0.8, fast * 0.62 * (g.dive ? 1 : 0.5)), '#fff');
  // ---- what they say
  const list = [...where.keys()], one = (n: number) => list.length ? list[n % list.length] : ''; if (age > 0.35) say(S, 'aah', one(1), ['AAAAAAAH !', 'AAAAAAAH!'], t, true); if (free) { say(S, 'fly', one(0), ['On vooole !', 'We’re flyyying!'], t); if (age > 6.4) say(S, 'wow', one(2), ['Incroyable !', 'Incredible!'], t); if (age > 9.4) say(S, 'far', one(1), ['Vers l’infini et l’au-delà !', 'To infinity and beyond!'], t); if (age > 12.4) say(S, 'green', one(3), ['C’est quoi, ce vert ?', 'What’s all that green?'], t); if (age > 11 && g.h < 48 && g.a < -0.12 && !g.ring) say(S, 'stop', one(0), ['ÇA FREINE COMMENT ?', 'HOW DO WE BRAKE?'], t, true); }
  if (S.say) { const o = t - S.say.t, at = where.get(S.say.who); if (at && o < 1.4) talk(c, W, H, k, at[0], at[1] - 44 * k, bi(S.say.s), min(1, o * 8) * clamp((1.4 - o) * 7), boil, S.say.loud); }
  // ---- how far, which place, and who is next
  if (S.rank && me.rank < S.rank && free) { S.ranked = t; bell(86 + 2 * max(0, 5 - me.rank), 0.16, 0, 0.7); } S.rank = me.rank;
  const show = clamp((age - 1.4) * 1.6), gold = S.record, up = exp(-(t - S.ranked) * 4); c.globalAlpha = show; const size = 66 * k * (1 + 0.16 * exp(-(t - (S.pops[0]?.t ?? -9)) * 6)); text(c, `${round(g.x)}`, W / 2, 96 * k, size, 'center', gold ? '#ffe45c' : '#fff'); c.font = `${size}px ${DISPLAY}`; const wd = c.measureText(`${round(g.x)}`).width / 2; text(c, 'm', W / 2 + wd + 7 * k, 108 * k, 30 * k, 'left', gold ? '#ffe45c' : '#ffd0ec');
  text(c, ordinal(me.rank), 16 * k, 40 * k, 38 * k * (1 + 0.45 * up), 'left', me.rank <= 3 ? '#ffe45c' : '#fff'); text(c, `${round(me.v / 4)} km/h`, W / 2, 146 * k, 19 * k, 'center', fast > 0.6 ? '#ff9ad6' : '#eaf6ff');
  // The one ahead: only a head and a number at the edge of the screen, never more.
  { let ahead: [Racer, Glide] | null = null; for (const [r, q] of a.flights) if (r !== me && q.x > g.x && (!ahead || q.x < ahead[1].x)) ahead = [r, q]; if (ahead && X(ahead[1].x) > W - 10 * k && free) { const y = clamp(Y(ahead[1].h), 190 * k, H * 0.7), d = round(ahead[1].x - g.x); c.save(); c.translate(W - 26 * k, y); c.scale(0.5 * k, 0.5 * k); c.rotate(PI / 2); drawSwimmer(c, { skin: ahead[0].skin, genome: ahead[0].genome, phase: t * 14, drive: 0.7, mood: 'go', t, boil }); c.restore(); text(c, `+${d} m`, W - 9 * k, y + 30 * k, 16 * k, 'right', '#fff'); } }
  c.globalAlpha = 1;
  S.pops = S.pops.filter((p) => t - p.t < 1.25); for (const p of S.pops) { const o = t - p.t; c.globalAlpha = clamp((1.25 - o) * 4); c.font = `100px ${DISPLAY}`; text(c, p.s, W / 2, 206 * k - 14 * o * k, min(p.z * k, (W * 88) / (c.measureText(p.s).width + 20)) * (1 + 0.5 * exp(-o * 11)), 'center', p.col); c.globalAlpha = 1; }
  // ---- the thumb: does what the next arrow asks for, until that has been understood
  if (g.dive !== S.dived) { S.dived = g.dive; if (!g.dive) S.dives++; } if (free && (S.dives < 2 || g.got.size < 5) && age < 13) { const next = a.sky.darts.find((d) => d.x > g.x + 25), press = g.h > 45 && (!next || next.a < 0), q = press ? 1 : 0, y = H * 0.9 + (q ? 0 : -20 + 6 * sin(t * 6)) * k; c.save(); c.translate(W * 0.5, y); c.scale(k * (q ? 0.94 : 1.04), k * (q ? 0.94 : 1.04)); if (q) for (const o of [0, 0.5]) { const u = (t * 1.6 + o) % 1; c.globalAlpha = 1 - u; c.strokeStyle = '#fff'; c.lineWidth = 5; c.beginPath(); c.arc(0, -20, 22 + 44 * u, 0, 7); c.stroke(); } c.globalAlpha = 0.95; sprite(c, 'thumb', 90, 130, floor(t * 7) % 3, thumb); c.translate(78, -10); c.rotate(q ? 2.6 : 0.55); dart(c, 1); c.restore(); }
}

/** A signpost, its foot at (x, y). */
function post(c: C2, x: number, y: number, k: number, s: string, f: string, t: number, z: number) {
  c.save(); c.translate(x, y + 4 * k); c.scale(k * z, k * z); c.rotate(sin(t * 1.6 + x * 0.01) * 0.03); c.font = `16px ${DISPLAY}`; const w = c.measureText(s).width / 2 + 11, p = new Pen(c, 3, 0); p.jit = 0; p.poly([[-3, 0], [-3, -46], [3, -46], [3, 0]], { f: '#c79a6a', lw: 2.4 }); p.shape([[-w, -72], [0, -74], [w, -72], [w + 9, -59], [w, -46], [0, -45], [-w, -46]], { f, lw: 2.8 }); c.fillStyle = INK; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, 0, -59); c.restore();
}
function ribbons(c: C2, S: Trip, a: Finale, X: (x: number) => number, Y: (h: number) => number, Z: number, x0: number, x1: number, t: number, g: Glide) {
  const all = a.sky.darts, lines = new Map<number, typeof all>(); for (const d of all) if (d.x > x0 - 60 && d.x < x1 + 60) { const l = lines.get(d.line); if (l) l.push(d); else lines.set(d.line, [d]); }
  c.lineCap = c.lineJoin = 'round'; for (const l of lines.values()) { c.beginPath(); l.forEach((d, i) => { if (i) c.lineTo(X(d.x), Y(d.h)); else c.moveTo(X(d.x), Y(d.h)); }); c.strokeStyle = '#ff5fb8'; c.globalAlpha = 0.22; c.lineWidth = 30 * Z; c.stroke(); c.strokeStyle = '#ffd6ee'; c.globalAlpha = 0.34; c.lineWidth = 13 * Z; c.stroke(); } c.globalAlpha = 1;
  for (const l of lines.values()) l.forEach((d, i) => { const hit = S.taken.get(d.id), o = hit === undefined ? -1 : (t - hit) / 0.32; if (o > 1 || (hit === undefined && g.got.has(d.id))) return; const beat = 1 + 0.16 * max(0, sin(t * 9 - i * 0.9)); c.save(); c.translate(X(d.x), Y(d.h)); c.rotate(PI / 2 - d.a); const s = 0.36 * Z * beat * (o < 0 ? 1 : 1 + 1.3 * o); c.scale(s, s); if (o >= 0) c.globalAlpha = 1 - o; dart(c, o >= 0 ? 1 : 0); c.restore(); }); c.globalAlpha = 1;
}
function thingUp(c: C2, S: Trip, p: Puff, x: number, Y: (h: number) => number, Z: number, k: number, v: View, t: number, g: Glide) {
  const hit = S.hit.get(p.id), o = hit === undefined ? -1 : t - hit; c.save();
  if (p.k === 'warm') { // honey-coloured air, and everything light goes up with it
    const w = p.w * Z, y0 = Y(0), y1 = Y(p.h), gr = c.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, 'rgba(255,196,90,.62)'); gr.addColorStop(0.7, 'rgba(255,214,130,.4)'); gr.addColorStop(1, 'rgba(255,240,200,0)'); c.fillStyle = gr; c.beginPath(); c.moveTo(x - w * 0.7, y0); c.quadraticCurveTo(x - w * 0.8, (y0 + y1) / 2, x - w * 1.15, y1); c.lineTo(x + w * 1.15, y1); c.quadraticCurveTo(x + w * 0.8, (y0 + y1) / 2, x + w * 0.7, y0); c.fill();
    c.strokeStyle = '#fff6dc'; c.lineCap = 'round'; for (let i = 0; i < 7; i++) { const u = (t * 0.55 + i / 7) % 1, y = lerp(y0, y1, u), q = w * (0.35 + 0.12 * sin(i * 2)); c.globalAlpha = sin(u * PI) * 0.95; c.lineWidth = 5 * k; c.beginPath(); c.moveTo(x - q, y + q * 0.55); c.lineTo(x, y); c.lineTo(x + q, y + q * 0.55); c.stroke(); }
    for (let i = 0; i < 6; i++) { const u = (t * 0.35 + n2(i, 41)) % 1; c.save(); c.globalAlpha = sin(u * PI); c.translate(x + sin(t * 2 + i * 2) * w * 0.6, lerp(y0, y1, u)); c.rotate(sin(t * 2 + i) * 0.5); c.scale(0.5 * k, 0.5 * k); sprite(c, 'l12seed', 60, 80, 0, (q) => { q.line([[0, 30], [0, -6]], 3); for (let j = 0; j < 7; j++) { const e = -PI / 2 + (j - 3) * 0.36; q.line([[0, -4], [cos(e) * 24, -4 + sin(e) * 24]], 2.4, '#fff'); } q.blob(0, 30, 4, 7, { f: '#b9834e', lw: 2 }); }); c.restore(); }
  } else if (p.k === 'cloud') {
    const q = o >= 0 ? exp(-o * 4) * cos(o * 19) : 0, s = (p.w / 150) * Z; c.translate(x, Y(p.h) + 40 * s); c.scale(s * (1 + 0.28 * q), s * (1 - 0.42 * q) * 1.06); cloud(c, 1, 1); sprite(c, 'l12doze' + (o >= 0 && o < 1.4 ? 1 : 0), 150, 90, 0, (e) => { e.jit = 0; for (const m of [-1, 1]) { if (o >= 0 && o < 1.4) { e.blob(m * 26, -10, 9, 11, { f: '#fff', lw: 3 }); e.dot(m * 26, -12, 4); } else e.line([[m * 36, -10], [m * 26, -3], [m * 16, -10]], 4.4); e.blob(m * 46, 8, 11, 7, { f: '#ffb0a0', s: false }); } e.line([[-12, 12], [0, 19], [12, 12]], 4.4); });
  } else if (p.k === 'doubt') { // the same fretful cushions as on the track, one on top of the other
    const n = 6, step = (TALL * 2) / n, opened = o >= 0 && !g.hit.has(-p.id - 1); for (let i = 0; i < n; i++) { const h = p.h - TALL + step * (i + 0.5), fly = opened && S.told.has('burst' + p.id) ? o : 0; if (fly > 1.1) continue; const a = n2(i, 71) * PI * 2, near = clamp(1 - abs(p.x - g.x) / 220); c.save(); c.globalAlpha = clamp((1.1 - fly) * 3); c.translate(x + (cos(a) * 190 + 160) * fly * k + (g.dive && near > 0.3 ? sin(t * 40 + i) * 2.4 * k : 0), Y(h) + (sin(a) * 160 * fly + 260 * fly * fly) * k); c.rotate(fly * (3 + i)); c.scale(((WALL * 2 + 6) / 74) * Z, (step / 100) * Z); cushion(c, i + p.id, fly ? 2 : g.dive && near > 0.2 ? 1 : 0, v.boil + i); c.restore(); }
  } else { // the flower that is in no hurry to keep anybody: once round, and off you go
    const r = p.w * Z; c.translate(x, Y(p.h)); c.strokeStyle = '#ff8fce'; c.globalAlpha = 0.45; c.lineWidth = 15 * Z; c.beginPath(); c.arc(0, 0, r, 0, 7); c.stroke(); c.globalAlpha = 1; c.save(); c.rotate(-t * 0.6); c.scale(r / 200, r / 200); sprite(c, 'l12rose0', 330, 330, v.boil, rose(0), 0.8); c.restore();
    for (let i = 0; i < 10; i++) { const a = (i / 10) * PI * 2 - t * 1.7; c.save(); c.translate(cos(a) * r, sin(a) * r); c.rotate(a); const s = 0.33 * Z * (g.ring?.p === p ? 1.3 : 1); c.scale(s, s); dart(c, g.ring?.p === p ? 1 : 0); c.restore(); }
    c.scale(r / 150, r / 150); sprite(c, 'l12wink', 130, 110, v.boil, (e) => { e.blob(0, 0, 50, 46, { f: '#fff3c8', lw: 4 }); e.line([[-30, -8], [-20, -17], [-10, -8]], 4.6); e.blob(20, -10, 5, 8, { f: INK, s: false }); e.shape([[-16, 12], [0, 17], [16, 12], [8, 30], [-8, 30]], { f: '#b0405c', lw: 3.4 }); });
  }
  c.restore(); c.globalAlpha = 1;
}
/** The big flower: 0 well, 1 out of sorts. */
export const rose = (ill: number) => (p: Pen) => { const a = ill ? '#c98ad0' : '#ff9a5c', b = ill ? '#a45fb4' : '#ff7f3f'; for (let i = 0; i < 11; i++) { const q = (i / 11) * PI * 2; p.blob(cos(q) * 118, sin(q) * 118, 42, 34, { f: i % 2 ? a : b, lw: 4, rot: q }); } p.blob(0, 0, 104, 104, { f: '#ffe9a8', dots: '#ffd070', dr: 1.6, lw: 4 }); };
function text(c: C2, s: string, x: number, y: number, z: number, al: CanvasTextAlign, col: string) { c.font = `${z}px ${DISPLAY}`; c.textAlign = al; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = z * 0.2; c.strokeStyle = INK; c.strokeText(s, x, y); c.fillStyle = col; c.fillText(s, x, y); }
function talk(c: C2, W: number, H: number, k: number, x: number, y: number, s: string, a: number, boil: number, loud: boolean) {
  if (a <= 0) return; const z = (loud ? 20 : 17) * k; c.save(); c.font = `800 ${z}px ${BODY}`; const w = c.measureText(s).width / 2 + 13 * k, q = clamp(x, w + 8 * k, W - w - 8 * k), y0 = clamp(y, 250 * k, H - 130 * k) - 14 * k, tip = clamp(x - q, -w + 16 * k, w - 16 * k), h = 16 * k; c.translate(q, y0); c.scale(a, a);
  new Pen(c, s.length, boil).shape([[-w, -h], [0, -h - 4 * k], [w, -h], [w + 2 * k, h * 0.7], [tip + 9 * k, h], [tip, h + 17 * k], [tip - 8 * k, h], [-w - 2 * k, h * 0.7]], { f: loud ? '#ffe45c' : '#fff6e6', lw: 3 * k }); c.fillStyle = INK; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, 0, 0); c.restore();
}

// ------------------------------------------------------------------ sounds
const buzz = (p: number | number[]) => { if (audio.prefs.haptics) try { navigator.vibrate?.(p); } catch { /* not supported */ } };
/** A plucked note with an echo. */
export function bell(m: number, g = 0.2, late = 0, long = 1.5) { const S = audio.studio(); if (!S) return; const t = S.ac.currentTime + late; for (const [d, q] of [[0, 1], [0.21, 0.34]] as const) { S.tone(S.hz(m), long, { g: g * q, at: t + d, out: S.music }); S.tone(S.hz(m + 12), long * 0.5, { g: g * 0.35 * q, at: t + d, out: S.music }); S.tone(S.hz(m + 19), long * 0.22, { type: 'triangle', g: g * 0.12 * q, at: t + d, out: S.music }); } }
/** A warm chord that opens slowly. */
export function pad(notes: number[], dur: number, g = 0.05, open = 1600) {
  const S = audio.studio(); if (!S) return; const { ac } = S, t = ac.currentTime, lp = ac.createBiquadFilter(), out = ac.createGain(); lp.type = 'lowpass'; lp.Q.value = 0.6; lp.frequency.setValueAtTime(340, t); lp.frequency.linearRampToValueAtTime(open, t + dur * 0.4); lp.frequency.linearRampToValueAtTime(420, t + dur); out.gain.setValueAtTime(0.0001, t); out.gain.linearRampToValueAtTime(g, t + dur * 0.24); out.gain.setValueAtTime(g, t + dur * 0.66); out.gain.linearRampToValueAtTime(0.0001, t + dur); lp.connect(out); out.connect(S.music);
  for (const m of notes) for (const d of [-7, 6]) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = S.hz(m); o.detune.value = d; o.connect(lp); o.start(t); o.stop(t + dur + 0.05); }
}
const sing = (m: number, dur: number, g = 0.14, late = 0) => { const S = audio.studio(); if (!S) return; for (const [d, q] of [[0, 1], [12, 0.3]] as const) S.tone(S.hz(m + d), dur, { type: d ? 'sine' : 'triangle', g: g * q, a: 0.06, at: S.ac.currentTime + late, out: S.music }); };
/** Everything goes quiet but the wind. `n`: arrows that were left on the ramp. */
export function launchSound(n: number) { const S = audio.studio(); buzz([90, 30, 60, 30, 30]); if (!S) return; audio.fade(0.2); S.tone(120, 1.1, { to: 26, g: 1 }); S.noise(0.8, 700, { to: 200, g: 0.8, q: 0.5 }); S.noise(1.9, 420, { to: 6800, g: 0.5, q: 0.6 }); S.tone(200, 1, { type: 'sawtooth', to: 1200 + 90 * n, g: 0.09 }); }
/** Four bars that go round for as long as anybody is up there: a chord, and a tune over it. */
const BARS: [number[], [number, number, number][]][] = [
  [[50, 57, 62, 66, 69], [[0, 78, 0.9], [0.5, 81, 0.5], [0.75, 86, 0.9]]], [[47, 54, 59, 62, 66], [[0, 85, 0.6], [0.34, 83, 0.5], [0.62, 78, 1]]],
  [[43, 50, 55, 59, 66], [[0, 79, 0.6], [0.34, 83, 0.6], [0.67, 86, 0.7]]], [[45, 52, 57, 61, 64], [[0, 88, 0.9], [0.5, 85, 0.5], [0.75, 81, 0.7]]],
];
const BAR = 2.15;
export function flightSound(race: Race, a: Finale) {
  const g = a.flights.get(race.me)!, S = tripOf(race), q = audio.studio(), t = race.t; if (!q || g.down) return;
  if (t > S.wind) { S.wind = t + 0.24; const f = clamp((g.s - 40) / 120); q.noise(0.42, 260 + 2300 * f, { g: 0.03 + 0.16 * f * f + (g.dive ? 0.04 : 0), q: 0.6, to: 260 + 2300 * f * (g.dive ? 1.5 : 0.8) }); }
  if (S.next < 0 || t < S.next) return; const [chord, tune] = BARS[S.bar % 4], late = S.bar; S.next += BAR; S.bar++; pad(chord, BAR * 1.35, 0.045, 1500 + min(4, late) * 550); for (const [u, m, l] of tune) sing(m - (late < 2 ? 12 : 0), l * 1.1, late < 2 ? 0.1 : 0.14, u * BAR); if (late > 0) for (let i = 0; i < 8; i++) bell(chord[[1, 2, 4, 3, 2, 4, 1, 3][i]] + 24, 0.045, (i / 8) * BAR, 0.6); if (late > 1) for (let i = 0; i < 4; i++) { q.tone(82, 0.14, { to: 46, g: 0.2, at: q.ac.currentTime + (i / 4) * BAR, out: q.music }); q.noise(0.05, 5200, { g: 0.04, at: q.ac.currentTime + ((i + 0.5) / 4) * BAR, out: q.music }); }
}
const CLIMB = [74, 76, 78, 81, 83, 86, 88, 90, 93, 95, 98, 100];
/** What the rules have to tell. Positions are in metres. */
export function flightEvent(e: { a?: number; s?: string; x: number; y: number }, stage: Stage, race: Race) {
  const S = tripOf(race), g = (race.act as Finale).flights.get(race.me); if (!g) return; const t = race.t, n = e.a ?? 0, q = audio.studio();
  const near = (k: Puff['k']) => { let best: Puff | null = null; for (const p of (race.act as Finale).sky.puffs) if (p.k === k && abs(p.x - e.x) < 130 && (!best || abs(p.x - e.x) < abs(best.x - e.x))) best = p; if (best) S.hit.set(best.id, t); return best; };
  switch (e.s) {
    case 'free': S.next = t; S.bar = 0; bell(86, 0.26, 0, 2.2); stage.flashIt('#fff', 0.25); break;
    case 'dart': { for (const id of g.got) if (!S.taken.has(id)) S.taken.set(id, t); spray(S, e.x, e.y, 3, ['#ff9ad6', '#fff'], 30, 5, t); bell(CLIMB[min(CLIMB.length - 1, max(0, n - 1))], 0.15, 0, 0.5); if (n % 3 === 0) buzz(8); if (n === 10) pop(S, tr('QUEL ÉLAN !', 'WHAT A RUN!'), t, '#ff9ad6'); break; }
    case 'cloud': near('cloud'); spray(S, e.x, e.y, 18, ['#fff', '#ffe9cc'], 60, 9, t); q?.tone(170, 0.42, { to: 520, g: 0.5 }); q?.noise(0.3, 900, { to: 300, g: 0.3 }); buzz(25); stage.shake = 6; pop(S, n > 0.7 ? tr('BOING !', 'BOING!') : tr('Boing.', 'Boing.'), t, '#ffe45c', 38 + 20 * n); break;
    case 'soft': spray(S, e.x, 2, 22, ['#8fd98a', '#4f9d55', '#fff', '#ffd9ec'], 80, 8, t); q?.tone(130, 0.4, { to: 420, g: 0.5 }); audio.fx.thud(); buzz(40); stage.shake = 11; pop(S, tr('MÊME PAS MAL !', 'DIDN’T HURT!'), t, '#c6f06a', 44); break;
    case 'warm': near('warm'); q?.noise(1.1, 500, { to: 2600, g: 0.2, q: 0.6 }); [74, 78, 81, 86].forEach((m, i) => bell(m, 0.1, i * 0.12, 0.8)); break;
    case 'burst': { const p = near('doubt'); if (p) S.told.add('burst' + p.id); spray(S, e.x, e.y, 26, ['#c9c0ee', '#ff8fd0', '#fff'], 95, 9, t); audio.fx.burst(); [78, 81, 86, 90].forEach((m, i) => bell(m, 0.16, i * 0.05, 0.6)); stage.shake = 13; stage.flashIt('#ffd6f0', 0.45); buzz([30, 20, 30]); pop(S, tr('SANS HÉSITER !', 'NO DOUBT!'), t, '#ffe45c'); break; }
    case 'bonk': near('doubt'); spray(S, e.x, e.y, 12, ['#c9c0ee', '#fff'], 50, 8, t); audio.fx.thud(); stage.shake = 8; pop(S, tr('Il fallait piquer !', 'You had to dive!'), t, '#d8d0ff', 34); break;
    case 'ring': near('loop'); q?.tone(300, 0.7, { type: 'triangle', to: 900, g: 0.2 }); audio.fx.whirl(); break;
    case 'ringed': spray(S, e.x, e.y, 22, ['#ffb07a', '#ffe45c', '#fff'], 80, 8, t); audio.fx.shoot(); bell(93, 0.2, 0, 0.9); stage.shake = 7; pop(S, tr('LOOPING !', 'LOOP!'), t, '#ffb07a'); break;
    case 'skim': if (floor(n * 14) !== floor((n - 0.02) * 14)) { spray(S, e.x, 2, 2, ['#8fd98a', '#4f9d55', '#fff'], 46, 6, t); q?.noise(0.07, 3400, { g: 0.09 }); } if (n > 0.55) { if (!S.told.has('skim')) { S.told.add('skim'); pop(S, tr('AU RAS DU GAZON !', 'GRASS LEVEL!'), t, '#c6f06a', 40); } } break;
  }
}
/** Milestones, records, and whoever has just come down. */
export function flightTick(race: Race, a: Finale, stage: Stage) {
  const g = a.flights.get(race.me); if (!g || g.down) return; const S = tripOf(race), t = race.t, m = floor(g.x / 500);
  if (race.farthest > 60 && !S.record && g.x > race.farthest) { S.record = true; pop(S, tr('NOUVEAU RECORD !', 'NEW RECORD!'), t, '#ffe45c', 52); [81, 86, 90, 93, 98].forEach((n, i) => bell(n, 0.2, i * 0.09, 1)); spray(S, g.x, g.h, 40, ['#ffe45c', '#ff8fd0', '#fff', '#8ed8f4'], 110, 8, t); stage.flashIt('#fff6c0', 0.4); buzz([20, 20, 60]); }
  if (m > S.mile) { S.mile = m; if (!S.pops.length || t - S.pops[0].t > 0.5) pop(S, `${m * 500} m !`, t, '#fff', 50); [86, 90, 93].forEach((n, i) => bell(n + (m > 2 ? 2 : 0), 0.17, i * 0.08, 0.9)); spray(S, g.x, g.h, 22, ['#ffe45c', '#ff8fd0', '#fff'], 90, 7, t); }
  for (const [r, q] of a.flights) if (r !== race.me && q.down && !S.down.has(r.id)) { S.down.add(r.id); if (abs(q.x - g.x) < 260) { const s = audio.studio(); s?.tone(300, 0.14, { to: 90, g: 0.3 }); s?.noise(0.13, 1300, { to: 300, g: 0.25 }); spray(S, q.x, 3, 12, ['#fffaf0', '#fff'], 50, 7, t); } }
}
/** Painted before the race begins: nothing has to be drawn for the first time in mid-air. */
export function prepare() { sky(); field(); sleeper(); }
