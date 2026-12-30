// The bonus race, out in the open: the flight, from the first cloud to the last blade of grass. Everything is a function of how far along the flight is, so a pause freezes it and nothing drifts.
// The picture is a plain camera that looks up at first, straight on at the top, then down. Whatever is far away is painted once.
import { packBody, type Body } from '../../../shared/beast';
import { n2 } from '../../../shared/rng';
import * as audio from '../../audio';
import { drawCreature } from '../../beast/draw';
import { ofCat } from '../../beast/parts';
import { BODY, DISPLAY, INK, Pen, sprite, type C2, type P } from '../../draw/ink';
import { drawSwimmer } from '../../draw/swimmer';
import type { View } from '../../draw/things';
import { gazeOn, local, tad, type Face } from '../../intro/cast';
import { bi, ordinal, type Bi } from '../../i18n';
import type { Race, Racer } from '../../race';
import { along, type Finale, type Flight } from '../bonus';

const { min, max, abs, sin, cos, tan, atan2, exp, log, PI, floor, hypot } = Math;
export const clamp = (v: number, a = 0, b = 1) => min(b, max(a, v)), lerp = (a: number, b: number, u: number) => a + (b - a) * u, span = (t: number, a: number, b: number) => clamp((t - a) / (b - a)), ease = (u: number) => u * u * (3 - 2 * u);
export const GRASS = '#7fcf7a';

// ------------------------------------------------------------------ painted once
const sheets = new Map<string, HTMLCanvasElement>();
export function sheet(key: string, w: number, h: number, paint: (c: C2) => void) { let s = sheets.get(key); if (!s) { s = document.createElement('canvas'); s.width = w; s.height = h; paint(s.getContext('2d')!); sheets.set(key, s); } return s; }
/** The sky, from the horizon (at the bottom) up to where the air ends. */
const sky = () => sheet('sky', 8, 1024, (c) => { const g = c.createLinearGradient(0, 1024, 0, 0); for (const [o, k] of [[0, '#fff4d2'], [0.045, '#e2f6f4'], [0.14, '#a9e4f8'], [0.32, '#63c5f2'], [0.55, '#3d9fe6'], [0.78, '#3a6fd0'], [1, '#3a3f9e']] as const) g.addColorStop(o, k); c.fillStyle = g; c.fillRect(0, 0, 8, 1024); });
/** The mysterious green, from the horizon (at the top) down. */
const field = () => sheet('field', 8, 512, (c) => { const g = c.createLinearGradient(0, 0, 0, 512); for (const [o, k] of [[0, '#d9f4e0'], [0.07, '#b4e9c0'], [0.25, '#93dc97'], [0.6, GRASS], [1, GRASS]] as const) g.addColorStop(o, k); c.fillStyle = g; c.fillRect(0, 0, 8, 512); });

/** Without a face at all: a creature that has no eyes or mouth of its own is given plain ones, which would show under closed eyelids. */
const blind = (): Body => { const b = local(23, 6, true), none = (cat: 'eyes' | 'mouth') => ({ p: ofCat(cat)[0].id, v: 0, c: 0, x: 0, y: 0, s: 1e-3, r: 0, flip: false, back: false, hide: false, pair: false }); return { ...b, layers: [...b.layers, none('eyes'), none('mouth')] }; };
/** Josiane, the creature on the left in the opening film. Her body is painted once; her eyes are looking at something else every time. */
export function josiane(c: C2, t: number, face: Face, look = 0) {
  sprite(c, 'bonusjosiane', 540, 540, 0, (p, x) => { p.jit = 0; drawCreature(x, blind(), { t: 1, boil: 0, calm: true, bare: true }); }, 1.3);
  c.save(); c.translate(look, 0); gazeOn(new Pen(c, 4, floor(t * 7) % 3), face, t); c.restore();
}
/** How she lies in the grass, seen from here as in the last picture. */
export const LYING = -1.16;
/** The same, so far away and so big that she is hardly more than a colour in the air. */
const pale = (k: number) => sheet('pale' + k, 760, 620, (c) => {
  c.translate(400, 300); c.rotate(LYING); c.scale(1.42, 1.42); josiane(c, 2.2, (['calm', 'asleep', 'smile'] as const)[k], 5); c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalCompositeOperation = 'source-atop'; c.globalAlpha = 0.66; c.fillStyle = '#c4ecf4'; c.fillRect(0, 0, 760, 620);
});
const PUFFS: [number, number, number][][] = [[[-110, 22, 52], [-52, -10, 66], [22, -30, 78], [92, 2, 60], [138, 30, 38], [-10, 26, 74]], [[-92, 18, 48], [-24, -20, 72], [58, 0, 60], [112, 28, 36], [6, 24, 70]], [[-130, 28, 36], [-74, 4, 56], [-6, 12, 62], [60, -16, 66], [122, 20, 46], [20, 30, 60]]];
/** A cloud without a hard edge: ink would weigh too much up here. */
const cloud = (c: C2, i: number, tint = 0) => sprite(c, `bonuscloud${i % 3}.${tint}`, 380, 220, 0, (p, x) => {
  const all = (d: number, f: string, dx = 0, dy = 0) => { x.fillStyle = f; x.beginPath(); for (const [a, b, r] of PUFFS[i % 3]) { x.moveTo(a + dx + r + d, b + dy); x.arc(a + dx, b + dy, max(1, r + d), 0, 7); } x.fill(); }; void p;
  all(4, tint ? '#f7a8cf' : '#a6d8f0'); all(0, tint ? '#ffd3e6' : '#d9f1fb'); all(-7, tint ? '#ffe6f1' : '#ffffff', -5, -7);
}, 0.8);
/** A daisy from right above. */
const daisy = (c: C2) => sprite(c, 'bonustop', 120, 120, 0, (p) => { p.jit = 0; for (let i = 0; i < 12; i++) { const a = (i / 12) * PI * 2; p.blob(cos(a) * 35, sin(a) * 35, 20, 10.5, { f: '#fff', lw: 2.6, rot: a }); } p.blob(0, 0, 18, 18, { f: '#ffc93c', dots: '#f09c22', dr: 1.5, lw: 2.8 }); });
const tuft = (c: C2, i: number) => sprite(c, `bonustuft${i % 3}`, 120, 120, 0, (p) => { p.jit = 0; for (let j = 0; j < 9; j++) { const a = (j / 9) * PI * 2 + i, l = 34 + n2(j, i + 40) * 22, w = 0.16; p.shape([[cos(a - 1.2) * 5, sin(a - 1.2) * 5], [cos(a - w) * l * 0.55, sin(a - w) * l * 0.55], [cos(a) * l, sin(a) * l], [cos(a + w) * l * 0.55, sin(a + w) * l * 0.55], [cos(a + 1.2) * 5, sin(a + 1.2) * 5]], { f: ['#4f9d55', '#5fb560', '#3f9a5c'][(j + i) % 3], lw: 2.4 }); } });

/** Radial strokes of speed from (x, y). `q`: how many and how long. */
export function lines(c: C2, W: number, H: number, x: number, y: number, t: number, q: number, col: string) {
  if (q <= 0.03) return; const R = hypot(W, H), n = floor(10 + 26 * q); c.fillStyle = col; c.globalAlpha = 0.25 + 0.4 * q; c.beginPath();
  for (let i = 0; i < n; i++) { const u = (t * (1.3 + n2(i, 5) * 1.1) + n2(i, 6)) % 1, a = n2(i, 7) * PI * 2 + floor(t * (1.3 + n2(i, 5) * 1.1) + n2(i, 6)) * 2.4, r0 = R * (0.2 + 0.8 * u * u), l = R * (0.05 + 0.24 * q) * (0.3 + u), w = (1 + 4.5 * u) * (W / 400) * (0.6 + 0.6 * q), cx = cos(a), sy = sin(a); c.moveTo(x + cx * r0, y + sy * r0); c.lineTo(x + cx * (r0 + l) - sy * w, y + sy * (r0 + l) + cx * w); c.lineTo(x + cx * (r0 + l) + sy * w, y + sy * (r0 + l) - cx * w); }
  c.fill(); c.globalAlpha = 1;
}

// ------------------------------------------------------------------ the path through the air
/** Time runs fast at both ends and nearly stands still at the top. */
const warp = (u: number) => u + (0.58 * sin(2 * PI * u)) / (2 * PI);
const tall = (f: Flight) => 640 + 1000 * f.p, STRETCH = 2.4;
/** Centimetres above the grass, for creatures that measure a twentieth of a millimetre. */
export const heightOf = (f: Flight, u: number) => { const w = warp(u); return 4 * w * (1 - w) * (9 + 52 * f.p); };
/** Which way the camera looks, in degrees below the horizon. */
const TILT: [number, number][] = [[0, -64], [0.1, -60], [0.22, -38], [0.34, -8], [0.46, 7], [0.58, 12], [0.7, 26], [0.82, 48], [0.92, 58], [1, 59]];
function tilt(u: number) { let i = 0; while (i < TILT.length - 2 && u > TILT[i + 1][0]) i++; const [a, b] = [TILT[i], TILT[i + 1]], m = (j: number) => { const p = TILT[max(0, j - 1)], q = TILT[min(TILT.length - 1, j + 1)]; return (q[1] - p[1]) / (q[0] - p[0]); }, h = b[0] - a[0], s = clamp((u - a[0]) / h), s2 = s * s, s3 = s2 * s; return ((2 * s3 - 3 * s2 + 1) * a[1] + (s3 - 2 * s2 + s) * h * m(i) + (3 * s2 - 2 * s3) * b[1] + (s3 - s2) * h * m(i + 1)) * (PI / 180); }

/** Candy clouds to fly through: when, and how far to the side. */
const CANDY: [number, number][] = [[0.17, -60], [0.24, 70], [0.31, 150], [0.38, 40], [0.45, -90], [0.52, -160], [0.59, -30], [0.66, 90]];
const SAID: [number, number, Bi][] = [
  [0.05, 0, ['AAAAAAAH !', 'AAAAAAAH!']], [0.16, 1, ['On vooole !', 'We’re flyyying!']], [0.28, 2, ['Incroyable !', 'Incredible!']], [0.4, 3, ['Vers l’infini et l’au-delà !', 'To infinity and beyond!']],
  [0.53, 0, ['Attends… c’est un visage ?', 'Wait… is that a face?']], [0.66, 1, ['C’est quoi, ce vert ?', 'What’s all that green?']], [0.775, 2, ['Et on freine comment ?', 'So… how do we brake?']], [0.885, 3, ['ON FREINE PAAAS !', 'WE DOOON’T!']],
];
interface Mate { key: string; x: number; y: number; z: number; r?: Racer; pack: string; roll: number; lean: number }
interface Trip { race: Race | null; said: Map<number, string>; got: Map<number, number>; next: number; candy: number }
const trip: Trip = { race: null, said: new Map(), got: new Map(), next: 0, candy: 0 };
const tripOf = (race: Race) => { if (trip.race !== race) Object.assign(trip, { race, said: new Map(), got: new Map(), next: 0, candy: 0 }); return trip; };
const EXTRA = [7, 3, 9, 1, 5].map((col, i) => packBody({ shape: 0, col, seed: 11 + i, home: 0, layers: [] }));
const SEAT: P[] = [[-118, -26], [122, 10], [-64, 92], [72, -84], [-150, 60]];

/** Who flies along: the rivals who took off at about the same time, then the nameless, so that nobody ever flies alone. `z`: how far ahead. */
function mates(race: Race, a: Finale, f: Flight, t: number): Mate[] {
  const u = along(f, race.t), out: Mate[] = []; for (const [r, g] of a.flights) { if (r === race.me || r.fin !== null) continue; const d = along(g, race.t) - u; if (d > 0.5 || d < -0.16) continue; out.push({ key: r.id, r, pack: r.skin.pack, x: g.x * 0.95 + (abs(g.x - f.x) < 60 ? (g.seed % 2 < 1 ? -140 : 140) : 0), y: sin(t * 1.3 + g.seed) * 14, z: d * 2600, roll: 0, lean: g.lean }); }
  const near = out.filter((m) => m.z < 520).length; for (let i = near; i < 5; i++) { const [x, y] = SEAT[i]; out.push({ key: 'x' + i, pack: EXTRA[i], x: x + sin(t * 0.8 + i * 2) * 20, y: y + sin(t * 1.1 + i) * 16, z: 60 + i * 74 + sin(t * 0.6 + i) * 30, roll: i === 2 ? clamp((u - 0.4) / 0.09) : i === 4 ? clamp((u - 0.55) / 0.09) : 0, lean: sin(t * 0.8 + i * 2 + 1.5) * 0.4 }); }
  return out.sort((p, q) => q.z - p.z);
}

export function flight(c: C2, v: View, race: Race, a: Finale) {
  const me = race.me, f = a.flights.get(me)!, { W, H } = v, k = W / 400, t = race.t, u = along(f, t), w = warp(u), S = tripOf(race), A = tall(f), L = A * STRETCH, up = max(13, 4 * A * w * (1 - w)), at = L * w, th = tilt(u), st = sin(th), ct = cos(th), F = H * 0.62, cx = W / 2, cy = H * 0.46, camX = f.x * 1.1, age = u * f.T, roll = f.roll > 0 ? (1 - ease(f.roll)) * PI * 2 * (f.lean < 0 ? -1 : 1) : 0;
  c.save(); c.translate(cx, cy); c.rotate(-f.lean * 0.07); c.translate(-cx, -cy); const big = 1.06; c.translate(cx, cy); c.scale(big, big); c.translate(-cx, -cy);
  /** Screen position and pixels per unit of a point of the world: x to the side, y above the grass, z ahead. */
  const see = (x: number, y: number, z: number): [number, number, number] | null => { const dy = y - up, dz = z - at, d = -dy * st + dz * ct; if (d < 4) return null; const s = F / d; return [cx + (x - camX) * s, cy - (dy * ct + dz * st) * s, s]; };
  const hy = th < 1.35 ? cy - F * tan(th) : -9e3, high = clamp(up / 1640);
  // ---- the sky
  const L0 = H * 2.7; c.drawImage(sky(), -40, hy - L0, W + 80, L0 + 2); if (hy - L0 > 0) { c.fillStyle = '#3a3f9e'; c.fillRect(-40, -40, W + 80, hy - L0 + 42); }
  const dark = clamp((high - 0.45) * 1.7) * clamp((hy - H * 0.2) / (H * 0.9)); if (dark > 0.02 && hy > 0) { c.globalAlpha = dark * 0.75; c.fillStyle = '#231c62'; c.fillRect(-40, -40, W + 80, hy - H * 0.5 + 40 > 0 ? min(hy, H * 1.1) : 0); c.fillStyle = '#fff'; for (let i = 0; i < 46; i++) { const y = hy - H * (0.55 + n2(i, 71) * 1.6), x = ((n2(i, 72) * W * 1.3 - camX * 0.06) % (W * 1.2)) - W * 0.1; if (y < -10 || y > H) continue; c.globalAlpha = dark * (0.5 + 0.5 * sin(v.t * 4 + i)); c.beginPath(); c.arc(x, y, (1 + n2(i, 73) * 1.7) * k, 0, 7); c.fill(); } c.globalAlpha = 1; }
  const sx = cx + W * 0.27 - camX * 0.1, sy = hy - H * 0.47; if (sy > -H * 0.5 && sy < H * 1.4) { c.save(); c.translate(sx, sy); c.scale(k * 1.05, k * 1.05); c.globalAlpha = 0.28; c.fillStyle = '#fff6c0'; c.beginPath(); for (let i = 0; i < 12; i++) { const g = v.t * 0.07 + (i / 12) * PI * 2; c.moveTo(0, 0); c.lineTo(cos(g) * 760, sin(g) * 760); c.lineTo(cos(g + 0.2) * 760, sin(g + 0.2) * 760); } c.fill(); c.globalAlpha = 1; sprite(c, 'bonussun', 130, 130, 0, (p) => p.blob(0, 0, 47, 47, { f: '#ffd84a', dots: '#ffb93a', dr: 1.8, lw: 3.6, w: 0.015 })); c.translate(0, 4); c.scale(0.62, 0.62); gazeOn(new Pen(c, 9, v.boil), 'bliss', v.t); c.restore(); }
  // ---- somebody, on the horizon: too big and too far to be sure
  if (hy > -H * 0.6 && hy < H * 1.5) {
    const z = k * 1.06 * (1 + 0.3 * u), shy = u > 0.555 && u < 0.6 ? 1 : u > 0.6 ? 2 : (v.t % 3.4) < 0.16 ? 1 : 0; c.save(); c.translate(cx - W * 0.05 - camX * 0.16, hy - 92 * z); c.scale(z, z); c.globalAlpha = 0.6 * clamp((u - 0.2) / 0.16); c.drawImage(pale(shy), -400, -300); c.restore();
    // The butterfly that goes round her: no bigger than a plane.
    const bx = cx - camX * 0.18 + (90 * sin(v.t * 0.5) + 60) * k, by = hy - (250 + 34 * sin(v.t * 0.9)) * k; c.save(); c.translate(bx, by); c.scale(0.62 * k, 0.62 * k); c.globalAlpha = 0.6 * clamp((u - 0.3) / 0.12); butterfly(c, v.t, '#ffc9de', '#a5cfe0'); c.restore();
    for (let i = 0; i < 7; i++) { const x = ((i * 97 - camX * 0.25 - v.t * 3) % 620 + 620) % 620 - 110; c.save(); c.translate(x * k, hy - 6 * k); c.scale(k * (0.5 + 0.18 * (i % 3)), k * 0.42); c.globalAlpha = 0.8; cloud(c, i); c.restore(); }
  }
  c.globalAlpha = 1;
  // ---- the green
  if (hy < H * 1.1) {
    const y0 = max(hy, -60), deep = H * 0.9; c.drawImage(field(), -40, hy, W + 80, deep); if (hy + deep < H + 60) { c.fillStyle = GRASS; c.fillRect(-40, max(-60, hy + deep - 1), W + 80, H + 120); } if (y0 > hy && hy + deep < -40) { c.fillStyle = GRASS; c.fillRect(-40, -60, W + 80, H + 120); }
    // As much to see at any distance: it never stops opening up, all the way down.
    const n = 170; for (let i = 0; i < n; i++) {
      const r = exp(lerp(log(9000), log(5), (i + 0.5) / n)), g = i * 2.39996 + n2(i, 81), x = cos(g) * r, z = L + sin(g) * r, q = see(x, 0, z); if (!q) continue; const [px, py, s] = q, kind = r > 420 ? 0 : i % 4 === 0 ? 2 : 1, size = kind === 0 ? r * 0.17 : kind === 1 ? clamp(r * 0.24, 2.4, 26) : clamp(r * 0.2, 4, 19), R = size * s; if (R < (kind ? 2.6 * k : 0.8) || px < -R || px > W + R || py < -R || py > H + R) continue;
      const flat = clamp(up / hypot(up, z - at, x - camX), 0.08, 1), fog = clamp(1.25 - 1 / (s * 7)); if (fog <= 0.02) continue; c.save(); c.globalAlpha = fog * clamp((900 - R) / 300 / k); c.translate(px, py); if (kind === 0) { c.fillStyle = i % 2 ? '#6dbf6c' : '#a3e08f'; c.globalAlpha *= 0.55; c.beginPath(); c.ellipse(0, 0, R * 1.5, R * flat, 0, 0, 7); c.fill(); if (i % 3 === 0) { c.globalAlpha = fog; c.fillStyle = ['#ffffff', '#ffd6e6', '#ffe98a'][i % 9 / 3 | 0]; c.beginPath(); for (let j = 0; j < 14; j++) { const a = j * 2.4, o = R * 0.32 * Math.sqrt(j), z = max(0.9 * k, R * 0.045); c.moveTo(cos(a) * o * 1.3 + z, sin(a) * o * flat); c.arc(cos(a) * o * 1.3, sin(a) * o * flat, z, 0, 7); } c.fill(); } } else { c.scale(R / 55, (R / 55) * max(flat, 0.35)); if (kind === 1) tuft(c, i); else daisy(c); } c.restore();
    }
    // Something down there is winking at us.
    const wink = span(u, 0.36, 0.46) * (1 - span(u, 0.8, 0.88)); if (wink > 0) for (let i = 0; i < 12; i++) { const o = (v.t * 0.55 + n2(i, 87)) % 1, q = see((n2(i, 88) - 0.5) * 2600, 0, L + (n2(i, 89) - 0.35) * 2600); if (!q || q[1] < hy + 6) continue; const z = sin(o * PI) * (5 + 7 * n2(i, 90)) * k; c.save(); c.globalAlpha = wink * 0.95; c.translate(q[0], q[1]); c.rotate(o); c.fillStyle = '#fffde0'; c.beginPath(); for (let j = 0; j < 8; j++) { const a = (j / 8) * PI * 2, d = j % 2 ? z * 0.22 : z; c.lineTo(cos(a) * d, sin(a) * d); } c.fill(); c.restore(); }
    // The one that waits for us, and our own shadow getting closer.
    const q = see(21, 0, L + 9); if (q) { c.save(); c.translate(q[0], q[1]); const s = (17 * q[2]) / 55; c.scale(s, s * max(0.4, clamp(up / hypot(up, L - at)))); c.rotate(0.3); daisy(c); c.restore(); }
    if (u > 0.72) { const q2 = see(0, 0, L); if (q2) { c.globalAlpha = 0.3 * span(u, 0.72, 0.85); c.fillStyle = INK; const s = max(5 * k, min(60 * k, 1.6 * q2[2])); c.beginPath(); c.ellipse(q2[0], q2[1], s, s * 0.6, 0, 0, 7); c.fill(); c.globalAlpha = 1; } }
  }
  // ---- clouds: some far away, some right in the face
  for (let i = 0; i < 26; i++) {
    const wi = i < 15 ? 0.05 + (i / 15) * 0.8 : n2(i, 91), side = i % 2 ? 1 : -1, x = i < 15 ? side * (60 + n2(i, 92) * 330) : (n2(i, 93) - 0.5) * 3600, y = 4 * A * wi * (1 - wi) + (i < 15 ? (n2(i, 94) - 0.62) * 300 : -A * (0.15 + 0.3 * n2(i, 95))), z = L * wi + (i < 15 ? 0 : 900 + n2(i, 96) * 1800), q = see(x, max(90, y), z); if (!q) continue; const d = F / q[2], s = q[2] * (i < 15 ? 0.95 : 1.7), al = clamp((d - 30) / 190) * clamp((5200 - d) / 1500); if (al <= 0.02 || q[0] < -250 * s || q[0] > W + 250 * s || q[1] < -150 * s || q[1] > H + 150 * s) continue;
    c.save(); c.globalAlpha = al * 0.94; c.translate(q[0], q[1]); c.scale(s, s); cloud(c, i); c.restore();
  }
  c.globalAlpha = 1;
  const end = span(u, 0.72, 1), fast = max(1 - u / 0.17, (u - 0.8) / 0.2, 0); lines(c, W, H, cx, cy, t, fast, '#fff');
  // ---- everybody. One vanishing point for all: ahead is smaller, and closer to it.
  const y0 = H * (0.645 - 0.03 * sin(PI * u)), seat = (x: number, y: number, z: number): [number, number, number] => { const s = 1 / (1 + max(-260, z) / 520); return [cx + (x - f.x * 0.42) * k * s * 1.05, lerp(cy, y0 + y * k, s), s]; };
  for (let i = 0; i < 30; i++) { const lag = n2(i, 61), z = 330 + n2(i, 62) * 1500 - 120 * sin(t * 0.7 + i), [x, y, s] = seat((n2(i, 63) - 0.5) * 1500 + sin(t * 0.9 + i) * 30, (n2(i, 64) - 0.5) * 520 * (1 - 0.5 * end) + sin(t * 1.4 + i * 2) * 20, z); const come = span(u, 0.03 + lag * 0.1, 0.12 + lag * 0.12); if (come <= 0 || x < -30 || x > W + 30) continue; c.save(); c.globalAlpha = clamp(1.5 - z / 1500) * clamp((1.02 - u) * 14 - lag * 3); c.translate(x, lerp(H * 1.15, y, ease(come))); c.scale(k * s * 1.15, k * s * 1.15); c.rotate(sin(t * 1.1 + i) * 0.25); tad(c, i % 5, t * (15 - 7 * sin(PI * u)) + i); c.restore(); }
  c.globalAlpha = 1;
  CANDY.forEach(([ui, x], i) => { const z = (ui - u) * f.T * 820, hit = S.got.get(i); if (z > 1900 || z < -500) return; if (z < 0) { if (hit === undefined) { const [px, py, s] = seat(x, 0, z); if (py > H * 1.2) return; c.save(); c.translate(px, py); c.scale(0.5 * k * s, 0.5 * k * s); c.globalAlpha = clamp(1 + z / 300); cloud(c, i, 1); c.restore(); } else { const o = (t - hit) / 0.6; if (o > 1) return; const [px, py] = seat(x, 0, 0); c.globalAlpha = (1 - o) * 0.95; for (let j = 0; j < 11; j++) { const g = (j / 11) * PI * 2 + i, r = (24 + 120 * (1 - (1 - o) ** 2)) * k; c.fillStyle = j % 2 ? '#fff' : '#ffc4de'; c.beginPath(); c.arc(px + cos(g) * r, py + sin(g) * r + 50 * o * o * k, (19 * (1 - o) + 3) * k, 0, 7); c.fill(); } c.globalAlpha = 1; } return; }
    const [px, py, s] = seat(x, 0, z); c.save(); c.globalAlpha = clamp((1900 - z) / 500); c.translate(px, py + sin(v.t * 2 + i) * 5 * k); c.scale(0.5 * k * s, 0.5 * k * s); cloud(c, i, 1); c.restore(); });
  c.globalAlpha = 1;
  const list = mates(race, a, f, t), where = new Map<string, [number, number, number]>(), beat = t * (17 - 9 * sin(PI * u));
  const swim = (m: { pack: string; r?: Racer; lean: number }, x: number, y: number, s: number, rot: number, i: number) => { c.save(); c.translate(x, y); c.scale(s, s); if (rot) c.rotate(rot); drawSwimmer(c, { skin: { pack: m.pack, trail: 0 }, genome: m.r?.genome ?? {}, phase: beat + i * 1.7, drive: 0.75, lean: m.lean * 0.8, rush: 1.2 * fast, mood: 'happy', t: v.t, boil: v.boil, star: m.r === me }); c.restore(); };
  const drawn = (m: Mate, i: number) => { const come = m.r ? 1 : ease(span(u, 0.02 + i * 0.012, 0.13 + i * 0.012)), dive = ease(span(u, 0.93, 1)), [x, y, s] = seat(m.x, m.y, m.z); const Yy = lerp(H * 1.2, lerp(y, cy, dive * 0.5), come); where.set(m.key, [x, Yy, s]); if (x < -80 || x > W + 80) return; swim(m, x, Yy, k * s * 1.5 * (1 - 0.45 * dive), m.roll * PI * 2, i); };
  list.forEach((m, i) => { if (m.z >= 0) drawn(m, i); });
  // ---- and the hero
  const [mx, my0] = seat(f.x, 0, 0), hop = f.hop > 0 ? sin(f.hop * PI) * 15 * k : 0, dive = span(u, 0.93, 1) ** 2, my = lerp(my0 + sin(t * 1.9) * 7 * k * sin(PI * u) - hop, cy, dive), ms = k * lerp(2.15, 1.75, sin(PI * u)) * (1 - 0.6 * dive);
  if (f.hop > 0) for (let i = 0; i < 6; i++) { const o = 1 - f.hop, g = PI / 2 + (i - 2.5) * 0.3; c.globalAlpha = f.hop; c.fillStyle = i % 2 ? '#fff' : '#bff0ff'; c.beginPath(); c.arc(mx + cos(g) * (30 + 90 * o) * k, my + (40 + 110 * o) * k * sin(g), (6 - 4 * o) * k, 0, 7); c.fill(); } c.globalAlpha = 1;
  if (roll) { c.globalAlpha = 0.55 * f.roll; c.strokeStyle = '#fff'; c.lineWidth = 9 * k; c.lineCap = 'round'; c.beginPath(); c.arc(mx, my, 62 * k, roll - 2.2, roll); c.stroke(); c.globalAlpha = 1; }
  c.globalAlpha = 0.32; c.fillStyle = '#fff'; c.beginPath(); c.arc(mx, my, 35 * ms, 0, 7); c.fill(); c.globalAlpha = 1; swim({ pack: me.skin.pack, r: me, lean: f.lean }, mx, my, ms * 1.12, roll, 9);
  list.forEach((m, i) => { if (m.z < 0) drawn(m, i); });
  c.restore();
  // ---- what they say
  SAID.forEach(([u0, who, s], i) => {
    const o = (u - u0) * f.T; if (o < 0 || o > 1.3) return; const later = SAID[i + 1] ? clamp((u - SAID[i + 1][0]) * f.T * 6) : 0; let key = S.said.get(i); if (key === undefined || !where.has(key)) { const l = list.filter((m) => m.z < 560).sort((p, q) => (p.key < q.key ? -1 : 1)); if (!l.length) return; S.said.set(i, (key = l[who % l.length].key)); }
    const [x, y, z] = where.get(key)!, loud = i === 0 || i === SAID.length - 1; talk(c, W, H, k, x, y - (58 * z + 46 * later) * k, bi(s), min(1, o * 8) * clamp((1.3 - o) * 7), v.boil, loud);
  });
  // How high, and which place: nothing else.
  c.textBaseline = 'middle'; c.lineJoin = 'round'; const text = (s: string, x: number, y: number, z: number, al: CanvasTextAlign, col: string) => { c.font = `${z}px ${DISPLAY}`; c.textAlign = al; c.lineWidth = z * 0.22; c.strokeStyle = INK; c.strokeText(s, x, y); c.fillStyle = col; c.fillText(s, x, y); };
  c.globalAlpha = clamp((age - 0.5) * 2) * clamp((1 - u) * 14); text(ordinal(me.rank), 16 * k, 44 * k, 34 * k, 'left', me.rank <= 3 ? '#ffe45c' : '#fff'); text(`${heightOf(f, u).toFixed(0)} cm`, W / 2, 104 * k, (30 + 16 * sin(PI * u)) * k, 'center', '#fff'); c.globalAlpha = 1;
}

function talk(c: C2, W: number, H: number, k: number, x: number, y: number, s: string, a: number, boil: number, loud: boolean) {
  if (a <= 0) return; const z = (loud ? 21 : 18) * k; c.save(); c.font = `800 ${z}px ${BODY}`; const w = c.measureText(s).width / 2 + 13 * k, X = clamp(x, w + 8 * k, W - w - 8 * k), Y0 = clamp(y, 120 * k, H - 120 * k) - 16 * k, tip = clamp(x - X, -w + 16 * k, w - 16 * k), h = 17 * k; c.translate(X, Y0); c.scale(a, a);
  new Pen(c, s.length, boil).shape([[-w, -h], [0, -h - 4 * k], [w, -h], [w + 2 * k, h * 0.7], [tip + 9 * k, h], [tip, h + 17 * k], [tip - 8 * k, h], [-w - 2 * k, h * 0.7]], { f: loud ? '#ffe45c' : '#fff6e6', lw: 3 * k }); c.fillStyle = INK; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, 0, 0); c.restore();
}
/** Two wings, 60 units wide. */
export function butterfly(c: C2, t: number, f = '#ff9ad0', line = INK, lw = 3) { const w = 0.35 + 0.65 * abs(sin(t * 9)), p = new Pen(c, 21, 0, line, 0.2); for (const s of [-1, 1]) { p.shape([[s * 2, 0], [s * 12 * w, -26], [s * 32 * w, -24], [s * 30 * w, -4]], { f, lw }); p.shape([[s * 2, 2], [s * 26 * w, 4], [s * 22 * w, 22], [s * 8 * w, 18]], { f: line === INK ? '#ffc93c' : f, lw }); } p.line([[0, -12], [0, 14]], lw * 1.7, line); if (line === INK) for (const s of [-1, 1]) p.line([[0, -12], [s * 7, -24]], lw * 0.7, line); }

// ------------------------------------------------------------------ the music of the air
/** A warm chord that opens slowly, on instruments of our own: no recording knows how long this flight will last. */
export function pad(notes: number[], dur: number, g = 0.05, open = 1600) {
  const S = audio.studio(); if (!S) return; const { ac } = S, t = ac.currentTime, lp = ac.createBiquadFilter(), out = ac.createGain(); lp.type = 'lowpass'; lp.Q.value = 0.6; lp.frequency.setValueAtTime(320, t); lp.frequency.linearRampToValueAtTime(open, t + dur * 0.45); lp.frequency.linearRampToValueAtTime(420, t + dur); out.gain.setValueAtTime(0.0001, t); out.gain.linearRampToValueAtTime(g, t + dur * 0.28); out.gain.setValueAtTime(g, t + dur * 0.62); out.gain.linearRampToValueAtTime(0.0001, t + dur); lp.connect(out); out.connect(S.music);
  for (const m of notes) for (const d of [-7, 6]) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = S.hz(m); o.detune.value = d; o.connect(lp); o.start(t); o.stop(t + dur + 0.05); }
}
/** A plucked note with two echoes. */
export function bell(m: number, g = 0.2, late = 0, long = 1.5) { const S = audio.studio(); if (!S) return; const t = S.ac.currentTime + late; for (const [d, q] of [[0, 1], [0.21, 0.36], [0.42, 0.15]] as const) { S.tone(S.hz(m), long, { g: g * q, at: t + d, out: S.music }); S.tone(S.hz(m + 12), long * 0.5, { g: g * 0.35 * q, at: t + d, out: S.music }); S.tone(S.hz(m + 19), long * 0.22, { type: 'triangle', g: g * 0.12 * q, at: t + d, out: S.music }); } }
/** A long singing note. */
const sing = (m: number, dur: number, g = 0.16) => { const S = audio.studio(); if (!S) return; for (const [d, q] of [[0, 1], [12, 0.3], [0.07, 0.6]] as const) S.tone(S.hz(m + d), dur, { type: d === 12 ? 'sine' : 'triangle', g: g * q, a: 0.07, out: S.music }); };
const buzz = (p: number | number[]) => { if (audio.prefs.haptics) try { navigator.vibrate?.(p); } catch { /* not supported */ } };
export function launchSound(p: number) {
  const S = audio.studio(); buzz([90, 30, 60, 30, 30]); if (!S) return; audio.fade(0.2); S.tone(120, 1.1, { to: 26, g: 1 }); S.noise(0.9, 700, { to: 200, g: 0.8, q: 0.5 }); S.noise(1.7, 420, { to: 7200, g: 0.55, q: 0.6 }); S.tone(220, 1.2, { type: 'sawtooth', to: 1500 + 900 * p, g: 0.1 }); [62, 69, 74, 78, 81, 86, 90].forEach((m, i) => S.tone(S.hz(m), 0.5, { type: 'triangle', g: 0.13, at: S.ac.currentTime + 0.02 + i * 0.055 }));
}
/** What is heard, and when, as shares of the flight. Nothing at all between the take-off and the first bell. */
const TUNE: [number, (T: number) => void][] = [
  [0.2, () => bell(81, 0.3, 0, 2.4)], [0.27, (T) => { pad([50, 57, 64, 69, 74], 0.2 * T, 0.05); [74, 76, 81, 86, 88, 93].forEach((m, i) => bell(m, 0.1, i * 0.085, 1)); sing(74, 0.1 * T); }],
  [0.33, (T) => sing(81, 0.12 * T)], [0.4, (T) => { pad([43, 50, 57, 62, 66, 73, 78], 0.2 * T, 0.062, 3400); sing(85, 0.09 * T, 0.2); [78, 81, 85, 90, 93, 97].forEach((m, i) => bell(m, 0.1, i * 0.075, 1.2)); buzz(30); const S = audio.studio(); S?.tone(55, 1.4, { to: 48, g: 0.5, out: S.music }); }],
  [0.465, (T) => sing(83, 0.05 * T, 0.18)], [0.5, (T) => sing(86, 0.13 * T, 0.22)], [0.535, (T) => { pad([47, 54, 59, 62, 69, 74], 0.17 * T, 0.056, 2600); [86, 83, 81, 78].forEach((m, i) => bell(m, 0.09, i * 0.16, 1)); }],
  [0.6, (T) => sing(81, 0.1 * T, 0.18)], [0.66, (T) => { pad([45, 52, 57, 62, 64], 0.16 * T, 0.056, 1500); sing(76, 0.1 * T, 0.15); }],
  [0.77, (T) => { const S = audio.studio(); if (!S) return; const d = 0.225 * T; S.tone(2300, d, { to: 260, g: 0.15, a: 0.2 }); S.tone(2330, d, { type: 'triangle', to: 262, g: 0.05, a: 0.2 }); S.noise(d, 500, { to: 5200, g: 0.04, q: 0.7 }); for (let i = 0; i < 14; i++) { const x = 1 - (1 - i / 14) ** 1.5; S.tone(74, 0.1, { to: 44, g: 0.12 + 0.02 * i, at: S.ac.currentTime + x * d * 0.97, out: S.music }); } }],
];
export function flightSound(race: Race, a: Finale) {
  const f = a.flights.get(race.me)!, u = along(f, race.t), S = tripOf(race); while (S.next < TUNE.length && u >= TUNE[S.next][0]) TUNE[S.next++][1](f.T);
  // Straight through a candy cloud: always the right note, one step higher every time.
  CANDY.forEach(([ui, x], i) => { if (i !== S.candy || u < ui) return; S.candy++; if (abs(f.x - x) > 88) return; S.got.set(i, race.t); bell([86, 88, 90, 93, 95, 98, 100, 102][min(7, S.got.size - 1)], 0.24, 0, 0.9); const q = audio.studio(); q?.noise(0.35, 1500, { to: 5200, g: 0.16, q: 0.5 }); buzz(12); });
}
/** Painted before the race begins: nothing has to be drawn for the first time in mid-air. */
export function prepare() { sky(); field(); for (const k of [0, 1, 2]) pale(k); }
