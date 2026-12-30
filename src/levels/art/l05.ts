// What level 5 draws, plays and says by itself (see `Art` in draw/acts.ts): a moon with a temper, sunken mudbanks, the wake of the germs, the great wave, and the face of the Egg.
import * as audio from '../../audio';
import type { Art } from '../../draw/acts';
import { DISPLAY, INK, Pen, sprite, type C2, type P } from '../../draw/ink';
import type { Board } from '../../draw/siege';
import { heartShape, highest, lowest, put, X, Y, type View } from '../../draw/things';
import { tr } from '../../i18n';
import { at, bandX, entX, type Band, type Ent } from '../../level';
import { EGG_OUT, type Race } from '../../race';
import { BALL, BEAM, eggMood, MOODY, SLOPE, SNORE, STRAW, type Basin, type Marsh, type Mood } from '../l05';

const GOLD = '#ffe45c', FOAM = '#f2fdff', { sin, cos, min, max, abs, PI } = Math, clamp = (v: number, a = 0, b = 1) => min(b, max(a, v)), mix = (a: number, b: number, f: number) => a + (b - a) * f, ease = (f: number) => { const q = clamp(f); return q * q * (3 - 2 * q); };
const marsh = (race: Race) => race.act as Marsh;
/** What has been said, and when: the moon comes to the middle of the screen for the big moments only. */
let owner: Race | null = null, said = { t: -9, s: '', col: GOLD }, fickle = false, broke = -9, rumble = 0, mudT = -9, wide = 0;
const fresh = (race: Race) => { if (owner === race) return; owner = race; said = { t: -9, s: '', col: GOLD }; fickle = false; broke = mudT = -9; wide = rumble = 0; };

// ------------------------------------------------------------------ the moon
const SKIN: Record<Mood, [string, string, string]> = { grump: ['#b9c6f2', '#94a5e0', '#dfe6ff'], sleep: ['#dcdcf6', '#bdbce4', '#f6f5ff'], joy: ['#ffe773', '#ffcb45', '#fff8cf'], mad: ['#ff9272', '#ef6a50', '#ffd0bd'], sad: ['#a5dcf6', '#7cc0e6', '#ddf4ff'], oops: ['#fff0b4', '#f5d780', '#fffbe6'], love: ['#ffc6dc', '#ff9cc2', '#ffe9f2'] };
/** Her features, in a circle of 100. */
function features(p: Pen, m: Mood) {
  const brow = (s: number, a: P, b: P, w = 8) => p.line([[s * a[0], a[1]], [s * (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 3], [s * b[0], b[1]]], w), eye = (s: number, r: number, dx = 0, dy = 4, q = 8) => { p.blob(s * 32, -8, r, r * 1.12, { f: '#fff', lw: 4 }); p.dot(s * 32 + dx, -8 + dy, q); p.dot(s * 32 + dx - 3, -11 + dy, 2.6, '#fff'); }, cheek = (f: string) => { for (const s of [-1, 1]) p.blob(s * 58, 18, 13, 8, { f, s: false }); };
  switch (m) {
    case 'grump': cheek('#8f9fdc'); for (const s of [-1, 1]) { eye(s, 18, -s * 5, 6); p.shape([[s * 10, -30], [s * 54, -30], [s * 54, -13], [s * 10, -9]], { f: SKIN.grump[0], lw: 4 }); brow(s, [10, -24], [52, -34], 9); } p.shape([[-22, 40], [0, 27], [22, 40], [12, 45], [0, 37], [-12, 45]], { f: '#5b4a9e', lw: 4 }); break;
    case 'sleep': cheek('#c9b8ec'); for (const s of [-1, 1]) p.line([[s * 48, -8], [s * 32, 3], [s * 15, -8]], 6); p.blob(4, 34, 11, 13, { f: '#7a5aa8', lw: 4 }); p.shape([[16, 38], [22, 40], [21, 56], [16, 58], [13, 50]], { f: '#8fe3ff', lw: 3 }); break;
    case 'joy': cheek('#ff9f7a'); for (const s of [-1, 1]) { p.line([[s * 50, -3], [s * 32, -24], [s * 14, -3]], 7); } p.shape([[-40, 14], [0, 20], [40, 14], [30, 48], [0, 60], [-30, 48]], { f: '#9c2a48', lw: 5 }); p.blob(0, 48, 17, 9, { f: '#ff7a94', s: false }); p.shape([[-33, 17], [0, 22], [33, 17], [29, 27], [0, 31], [-29, 27]], { f: '#fff', lw: 3 }); break;
    case 'mad': cheek('#ff5f45'); for (const s of [-1, 1]) { eye(s, 18, -s * 4, 4, 6); p.poly([[s * 6, -14], [s * 58, -44], [s * 56, -26], [s * 8, -4]], { f: INK, lw: 2 }); } p.shape([[-30, 30], [0, 24], [30, 30], [27, 50], [0, 54], [-27, 50]], { f: '#fff', lw: 5 }); for (const x of [-14, 0, 14]) p.line([[x, 27], [x, 52]], 3.4); p.line([[-28, 40], [28, 40]], 3.4); break;
    case 'sad': cheek('#7fb8ea'); for (const s of [-1, 1]) { p.blob(s * 32, -6, 21, 23, { f: '#fff', lw: 4 }); p.dot(s * 32, 2, 11); p.dot(s * 32 - 4, -3, 4, '#fff'); p.dot(s * 32 + 4, 6, 2.4, '#fff'); brow(s, [14, -46], [52, -30], 7); } p.shape([[-24, 48], [-10, 33], [10, 33], [24, 48], [10, 44], [-10, 44]], { f: '#4a3a8e', lw: 4 }); break;
    case 'oops': cheek('#ffb59c'); for (const s of [-1, 1]) { eye(s, 24, 0, 2, 6); brow(s, [16, -46], [48, -48], 6); } p.blob(0, 40, 12, 16, { f: '#9c3a4a', lw: 4.4 }); break;
    case 'love': cheek('#ff7aa8'); for (const s of [-1, 1]) { p.c.save(); p.c.translate(s * 32, -8); heartShape(p, 20, '#ff4f6d', 4); p.c.restore(); } p.shape([[-28, 20], [0, 27], [28, 20], [18, 44], [0, 50], [-18, 44]], { f: '#c8325a', lw: 4.4 }); break;
  }
}
const disc = (p: Pen, m: Mood) => { const [a, b, d] = SKIN[m]; p.blob(0, 0, 100, 100, { f: a, dots: b, dr: 1.8, lw: 7, w: 0.008, n: 20 }); for (const [x, y, r] of [[-62, -46, 15], [54, -58, 11], [70, 34, 9], [-50, 60, 13], [6, -78, 8]] as const) { p.blob(x, y, r, r * 0.86, { f: b, lw: 3 }); } p.blob(-40, -70, 20, 8, { f: d, s: false, rot: -0.6 }); };
/** The whole of her, 100 units in radius. From one mood to another she turns over like a coin. */
function moon(c: C2, m: Mood, was: Mood, age: number, boil: number) {
  const q = clamp(age / 0.32), one = q < 0.5 ? was : m; c.save(); c.scale(max(0.06, abs(cos(PI * q))), 1); sprite(c, 'l05moon' + one, 236, 236, boil, (p) => { disc(p, one); features(p, one); }, 1.5); c.restore();
}
/** What is left of her in the shade: `full` from 0 to 1. The face always shows. */
function shade(c: C2, full: number) {
  if (full > 0.97) return; const q = cos(PI * full), n = 24; c.save(); c.globalAlpha *= 0.42; c.fillStyle = '#1b1445'; c.beginPath(); for (let i = 0; i <= n; i++) { const a = -PI / 2 - (i / n) * PI; c.lineTo(cos(a) * 101, sin(a) * 101); } for (let i = 0; i <= n; i++) { const a = PI / 2 - (i / n) * PI; c.lineTo(cos(a) * 101 * q, sin(a) * 101); } c.fill(); c.restore();
}
const glow = (c: C2, m: Mood, R: number, a: number) => { c.save(); c.globalAlpha *= a; c.scale(R / 100, R / 100); sprite(c, 'l05glow' + m, 200, 200, 0, (_p, x) => { const g = x.createRadialGradient(0, 0, 20, 0, 0, 100); g.addColorStop(0, SKIN[m][2]); g.addColorStop(0.45, SKIN[m][0] + '88'); g.addColorStop(1, SKIN[m][0] + '00'); x.fillStyle = g; x.fillRect(-100, -100, 200, 200); }); c.restore(); };

/** Where she hangs: under the letters, in the middle of the screen when she has something to say, and right ahead on the last straight. */
function sky(b: Board, race: Race) {
  fresh(race); const m = marsh(race), me = race.me, L = race.level, { c, k, W, H, t } = b; if (me.dig > 0 || race.woke !== null || race.t < -0.4) return;
  if (L.forks.some((f) => me.y > f.y - 1300 && me.y < f.gate + 250)) return; const age = race.t - said.t, big = ease(age / 0.22) * ease((1.75 - age) / 0.3), near = ease((me.y - (L.len - 4300)) / 2600), gone = clamp((L.len - me.y - 520) / 420), riding = m.wave && !m.wave.broke; if (gone <= 0) return;
  const beat = 1 + 0.05 * sin(t * (m.mood === 'joy' ? 9 : m.mood === 'mad' ? 15 : 2)) + 0.25 * max(0, 0.3 - (race.t - m.moodT)) / 0.3, x = mix(mix(W - 42 * k, W / 2, near), W / 2, big), y = mix(mix(b.top + 162 * k, b.top + 168 * k, near), H * (riding ? 0.225 : 0.27), big), R = mix(mix(riding ? 32 : 27, 62, near), riding ? 50 : 66, big) * k * beat;
  c.save(); c.globalAlpha = gone; c.translate(x, y); glow(c, m.mood, R * 2.1, 0.55 + 0.3 * big); c.rotate(m.mood === 'joy' ? sin(t * 7) * 0.13 : m.mood === 'mad' ? sin(t * 40) * 0.03 : sin(t * 1.2) * 0.06); c.scale(R / 100, R / 100); moon(c, m.mood, m.past, race.t - m.moodT, b.boil); shade(c, m.full); c.restore();
  if (m.mood === 'sleep' && gone > 0.5) for (let i = 0; i < 3; i++) { const q = (t * 0.45 + i / 3) % 1; c.globalAlpha = (1 - q) * gone; b.text('z', x - R * (0.7 + q * 0.7), y - R * (0.5 + q * 0.9), (13 + i * 4) * k * (R / (27 * k)) ** 0.5, { f: '#fff' }); c.globalAlpha = 1; }
  if (big > 0.02 && said.s) { c.globalAlpha = big; b.text(said.s, W / 2, y + R + 34 * k, (40 + 18 * max(0, 0.25 - age)) * k, { f: said.col, w: W - 34 * k }); c.globalAlpha = 1; }
}
const say = (race: Race, s: string, col = GOLD) => { said = { t: race.t, s, col }; };

// ------------------------------------------------------------------ on the water
/** Her reflection: huge, right at the bottom of the marsh, and never quite still. */
function mirrored(c: C2, v: View, race: Race) {
  const m = marsh(race), b = m.basin(race.me.y), a = b ? 0.09 + 0.2 * b.w : m.mood === 'joy' ? 0.24 : m.mood === 'sleep' ? 0.16 : 0.09; if (race.me.dig > 0) return; const R = v.W * 0.36, x = v.W / 2, y = v.H * 0.36;
  c.save(); c.globalAlpha = a * 0.6; c.translate(x, y); glow(c, m.mood, R * 1.7, 1); c.globalAlpha = a; c.scale(R / 100, R / 100); for (let i = 0; i < 8; i++) { const y0 = -100 + i * 25; c.save(); c.beginPath(); c.rect(-130, y0, 260, 23); c.clip(); c.translate(sin(v.t * 2.1 + i * 1.1) * 5, 0); moon(c, m.mood, m.past, race.t - m.moodT, 0); c.restore(); } c.restore();
}
/** The mud under the water, before it comes up and after it has gone down. At high tide it is the fastest way there is. */
function mud(c: C2, v: View, race: Race, b: Basin) {
  const S = v.S, up = 1 - b.w, high = b.w > 0.62, y0 = lowest(v) - 40, y1 = highest(v) + 40, k = race.level.world.look; if (b.w < 0.04) return;
  for (const q of b.banks) {
    const a = max(q.h.y0, y0), z = min(q.y1, y1); if (z <= a) continue; const L: P[] = [], R: P[] = [], wob = (y: number, s: number) => sin(y / 46 + v.t * 2 + s) * 3; for (let y = a; ; y = min(z, y + 26)) { L.push([X(v, at(q.lo, y - q.h.y0) - wob(y, 0)), Y(v, y)]); R.push([X(v, at(q.hi, y - q.h.y0) + wob(y, 2)), Y(v, y)]); if (y >= z) break; }
    c.save(); c.beginPath(); for (const p of L) c.lineTo(p[0], p[1]); for (const p of R.reverse()) c.lineTo(p[0], p[1]); c.closePath(); c.globalAlpha = 0.5; c.fillStyle = k.wall2; c.fill(); c.globalAlpha = 0.35 + 0.5 * b.w; c.strokeStyle = FOAM; c.lineWidth = (4 + 7 * (up * b.w * 4)) * S; c.setLineDash([22 * S, 13 * S]); c.lineDashOffset = v.t * 60 * S; c.stroke(); c.setLineDash([]);
    if (high) { c.clip(); c.globalAlpha = 0.95; c.strokeStyle = GOLD; c.lineWidth = 7 * S; c.lineCap = c.lineJoin = 'round'; const step = 76, off = (v.t * 330) % step; for (let y = Math.floor(a / step) * step + off; y < z; y += step) { if (y < q.h.y0 + 40 || y > q.y1 - 40) continue; const x = X(v, (at(q.lo, y - q.h.y0) + at(q.hi, y - q.h.y0)) / 2), Yy = Y(v, y), w = 15 * S; c.beginPath(); c.moveTo(x - w, Yy + 9 * S); c.lineTo(x, Yy - 9 * S); c.lineTo(x + w, Yy + 9 * S); c.stroke(); } }
    c.restore();
  }
}
/** The wake of a germ: right behind its tail is the place to be. */
function wake(c: C2, v: View, e: Ent, t: number) {
  const s = cos(t * e.b + e.ph), dir = Math.sign(e.a * e.b * s) || 1, f = clamp((abs(e.a * e.b * s) - 20) / 60); if (f <= 0) return; const x = X(v, entX(e, t)), y = Y(v, e.y), S = v.S; c.save(); c.lineCap = c.lineJoin = 'round'; c.translate(x, y); c.scale(-dir * S, S);
  c.globalAlpha = 0.3 * f; c.fillStyle = FOAM; c.beginPath(); c.moveTo(20, 0); c.lineTo(126, -34); c.lineTo(112, 0); c.lineTo(126, 34); c.closePath(); c.fill();
  c.strokeStyle = FOAM; c.lineWidth = 4; for (let i = 0; i < 3; i++) { const q = (i + ((t * 2.4) % 1)) / 3, d = 28 + q * 96; c.globalAlpha = f * 0.8 * (1 - q); c.beginPath(); c.moveTo(d + 7, -30 * q - 6); c.quadraticCurveTo(d - 5, 0, d + 7, 30 * q + 6); c.stroke(); }
  c.globalAlpha = f * (0.75 + 0.25 * sin(t * 12)); for (const [w, col] of [[12, INK], [6.4, GOLD]] as const) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(56, 9); c.lineTo(70, -8); c.lineTo(84, 9); c.stroke(); } c.restore();
}
function floor(c: C2, v: View, race: Race, t: number) {
  fresh(race); const m = marsh(race), a = lowest(v) - 60, b = highest(v) + 60; mirrored(c, v, race);
  if (m.ball && m.ball.y1 > a && m.ball.y0 < b) { // spotlights, one for each place on the floor, blinking in step
    const z = m.ball, L = race.level, step = 330, on = Math.floor(t * 2 * 1.5 / PI * 2); for (let y = z.y0 + 200 + Math.ceil(max(0, a - z.y0 - 200) / step) * step; y < min(b, z.y1); y += step) for (const u of [-0.66, 0, 0.66]) { const i = Math.round((y - z.y0) / step) + Math.round(u * 2) + 9, hot = (i + on) % 3 === 0; put(c, v, L.cx(y) + u * L.hw(y), y, hot ? 1.12 : 1, 0, () => { c.globalAlpha = hot ? 0.55 : 0.16; sprite(c, 'l05spot' + (i % 4), 270, 190, 0, (p) => p.blob(0, 0, 122, 80, { f: ['#ff7ac8', '#5fd3f3', '#ffe45c', '#8ee06a'][i % 4], s: false, w: 0.01, n: 16 })); c.globalAlpha = 1; }); }
  }
  for (const q of m.basins) if (q.z.y1 > a && q.z.y0 < b) mud(c, v, race, q);
  race.level.near(a, b, (e) => { if (e.k === 'bact' && e.a) wake(c, v, e, t); });
}

// ------------------------------------------------------------------ the straw
/** Somebody left it there. Drawn over the banks; its shine goes over whoever is inside. */
function straw(c: C2, v: View, q: Band, top: boolean) {
  const y0 = max(q.y0, lowest(v) - 80), y1 = min(q.y1, highest(v) + 80), S = v.S; if (y1 <= y0) return; const pts: P[] = []; for (let y = y0; ; y = min(y1, y + 24)) { pts.push([X(v, bandX(q, y)), Y(v, y)]); if (y >= y1) break; }
  const run = (dx: number, w: number, col: string) => { c.strokeStyle = col; c.lineWidth = w * S; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x + dx * S, y) : c.moveTo(x + dx * S, y))); c.stroke(); }; c.save(); c.lineCap = 'butt'; c.lineJoin = 'round';
  if (!top) { run(0, 88, INK); run(0, 78, '#fffaf0'); c.setLineDash([34 * S, 34 * S]); c.lineDashOffset = (Y(v, q.y0) % (68 * S)) || 0; run(0, 78, '#ff6f91'); c.setLineDash([]); } else { c.globalAlpha = 0.55; run(-24, 9, '#fff'); c.globalAlpha = 0.28; run(22, 6, '#fff'); }
  c.restore(); if (top) return; for (const [y, inn] of [[q.y0, 1], [q.y1, 0]] as const) if (y > lowest(v) - 60 && y < highest(v) + 60) put(c, v, bandX(q, y), y, inn ? 1.12 + sin(v.t * 6) * 0.04 : 1.1, 0, () => sprite(c, 'l05lip' + inn, 140, 90, v.boil, (p) => { p.blob(0, 0, 56, 25, { f: '#fffaf0', lw: 5 }); p.blob(0, 0, 40, 15, { f: INK, lw: 2 }); if (inn) p.poly([[-10, 5], [0, -10], [10, 5]], { f: GOLD, lw: 2.4 }); }));
}

// ------------------------------------------------------------------ the great wave
const duck = (c: C2, boil: number) => sprite(c, 'l05duck', 130, 130, boil, (p) => { p.blob(0, 14, 48, 34, { f: '#ffd23e', lw: 5 }); p.blob(0, 14, 26, 15, { f: '#0f7391', lw: 4 }); p.blob(0, -28, 24, 23, { f: '#ffd23e', lw: 5 }); p.shape([[-14, -24], [0, -30], [14, -24], [10, -12], [0, -9], [-10, -12]], { f: '#ff8a3c', lw: 3.6 }); p.dot(-9, -36, 4); p.dot(9, -36, 4); });
const flamingo = (c: C2, boil: number) => sprite(c, 'l05flam', 130, 150, boil, (p) => { p.blob(0, 26, 48, 34, { f: '#ff8ab8', lw: 5 }); p.blob(0, 26, 26, 15, { f: '#0f7391', lw: 4 }); p.limb([[-8, 4], [-20, -22], [2, -36], [14, -52]], 12, '#ff8ab8', 4); p.blob(14, -52, 14, 12, { f: '#ff8ab8', lw: 4 }); p.shape([[24, -54], [40, -46], [34, -36], [24, -44]], { f: '#fff', lw: 3.4 }); p.dot(14, -55, 3); });
/** Rolls of foam along a line across the screen. `k`: which row, `amp`: how big. */
function lobes(c: C2, v: View, y: number, r: number, k: number, f: string, line: boolean) {
  const S = v.S, st = r * 1.25, n = Math.ceil(v.W / S / st) + 3, off = ((v.t * (k % 2 ? 46 : -38) + v.camX * -1 + k * 61) % st + st) % st; c.beginPath(); for (let i = -1; i < n; i++) { const x = (i * st + off - st) * S, h = r * (0.8 + 0.3 * sin(i * 2.4 + k + v.t * 5)) * S; c.moveTo(x + h, y); c.arc(x, y + sin(v.t * 6 + i * 1.7 + k) * 9 * S, h, 0, 7); } if (line) { c.strokeStyle = INK; c.lineWidth = 11 * S; c.stroke(); } c.fillStyle = f; c.fill();
}
function wave(c: C2, v: View, race: Race) {
  const m = marsh(race), w = m.wave; if (!w) return; const S = v.S, age = w.broke ? race.t - w.broke : 0; if (age > 1.3) return; const out = w.broke ? 1 - ease(age / 1.2) : 1, y = w.y + age * 620, top = Y(v, y + SLOPE + 90), base = Y(v, y), me = race.me, on = m.rides.get(me); if (top > v.H + 60) return;
  c.save(); c.globalAlpha = out; const g = c.createLinearGradient(0, top, 0, base); g.addColorStop(0, '#7ff0ee'); g.addColorStop(0.35, '#2fb6cf'); g.addColorStop(1, '#0d6f9c'); c.fillStyle = g;
  const front = (dy: number) => { for (let x = -20; x <= v.W + 24; x += 22) c.lineTo(x, top + (sin(x / (41 * S) + v.t * 6) * 9 + abs(sin(x / (23 * S) + 1)) * 10 + dy) * S); }; c.beginPath(); front(0); c.lineTo(v.W + 24, base + 30 * S); c.lineTo(-20, base + 30 * S); c.closePath(); c.fill();
  c.strokeStyle = FOAM; c.lineWidth = 15 * S; c.lineJoin = 'round'; c.beginPath(); front(6); c.stroke(); c.strokeStyle = INK; c.lineWidth = 5 * S; c.beginPath(); front(-4); c.stroke();
  c.save(); c.beginPath(); c.rect(0, top + 24 * S, v.W, base - top); c.clip(); c.strokeStyle = '#c9f7ff'; c.lineCap = 'round'; for (let i = 0; i < 26; i++) { const q = (i * 0.618 + v.t * (0.8 + (i % 4) * 0.12)) % 1, x = ((i * 0.381) % 1) * v.W, l = (50 + 90 * (i % 3)) * S, yy = mix(top - l, base + l, q); c.globalAlpha = out * 0.42 * sin(PI * q); c.lineWidth = (4 + (i % 3) * 2) * S; c.beginPath(); c.moveTo(x, yy); c.quadraticCurveTo(x + sin(i) * 16 * S, yy + l / 2, x + sin(i * 2) * 10 * S, yy + l); c.stroke(); } c.restore();
  // The moonbeam: where the wave carries.
  if (!w.broke) { const L: P[] = [], R: P[] = [], lit = !!on && on.inside > 0, y1 = min(w.z.y1, y + 2100); for (let q = y - 20; q <= y1; q += 40) { const x = m.beam(q), f = 1 - 0.35 * clamp((q - y - SLOPE) / 1600); L.push([X(v, x - BEAM * f), Y(v, q)]); R.push([X(v, x + BEAM * f), Y(v, q)]); } R.reverse(); c.beginPath(); for (const p of L) c.lineTo(p[0], p[1]); for (const p of R) c.lineTo(p[0], p[1]); c.closePath(); c.globalAlpha = lit ? 0.78 : 0.55; c.fillStyle = '#fff3a6'; c.fill(); c.globalAlpha = 0.95; c.strokeStyle = GOLD; c.lineWidth = 7 * S; c.setLineDash([30 * S, 20 * S]); c.lineDashOffset = v.t * 240 * S; for (const l of [L, R]) { c.beginPath(); for (const p of l) c.lineTo(p[0], p[1]); c.stroke(); } c.setLineDash([]);
    for (let i = 0; i < 9; i++) { const q = y + ((i * 237 + v.t * 90) % 2000), z = 0.6 + 0.5 * sin(v.t * 8 + i * 2); put(c, v, m.beam(q) + sin(i * 2.4) * 70, q, max(0.1, z), i, () => sprite(c, 'l05spark', 50, 50, 0, (p) => p.star(0, 0, 20, { f: '#fff', n: 4, in: 0.3, lw: 2.4 }))); } }
  c.globalAlpha = out; const L = race.level, cx = L.cx(y + 260), hw = L.hw(y + 260); for (const [i, f] of [duck, flamingo].entries()) put(c, v, cx + (i ? 1 : -1) * hw * (0.84 + 0.1 * sin(v.t * 1.3 + i)), y + 210 + 190 * i + 50 * sin(v.t * 1.7 + i * 2), 1.25, sin(v.t * 3 + i) * 0.22, () => f(c, v.boil));
  // The crest, curling over whoever lets go, and nothing but sea behind it.
  c.globalAlpha = out; c.fillStyle = '#0b5480'; c.fillRect(-10, base + 40 * S, v.W + 20, max(0, v.H - base) + 60); lobes(c, v, base + 150 * S, 74, 3, '#7fd0e8', false); lobes(c, v, base + 96 * S, 80, 2, '#b8ecf8', false); lobes(c, v, base + 24 * S, 78, 0, FOAM, true); lobes(c, v, base + 62 * S, 62, 1, FOAM, false); c.restore();
}

// ------------------------------------------------------------------ the Egg
const FACE = 118;
/** It was her all along. */
function egg(c: C2, v: View, race: Race) {
  const L = race.level, y = Y(v, L.len); if (y < -320 || y > v.H + 1400 * v.S) return; const m = marsh(race), me = race.me, d = race.duel, mood = race.woke === null ? 'sleep' : eggMood(race), S = v.S, jolt = me.dig > 0 && me.fin === null ? min(3, me.rate * 0.28) * sin(v.t * 61) : 0, age = race.t - m.moodT, puff = d.on && d.move === 'blow' ? d.wind * 0.05 : d.on && d.move === 'beat' && d.phase === 'act' ? 0.03 * abs(sin(v.t * 9)) : 0, z = 1 + 0.01 * sin(v.t * 3) + puff, was = race.woke === null ? 'sleep' : m.past, q = clamp(age / 0.32), one = q < 0.5 ? was : mood;
  c.save(); c.translate(X(v, L.cx(L.len)) + jolt * S, y - EGG_OUT * S); c.scale(S * z, S * z); sprite(c, 'l05egg' + one, 640, 640, v.boil, (p) => { const [a, b, h] = SKIN[one]; p.blob(0, 0, 292, 292, { f: a, dots: b, dr: 2.2, lw: 9, w: 0.006, n: 24 }); for (const [x, yy, r] of [[-196, -20, 34], [206, 20, 28], [-150, 190, 24], [160, 196, 30], [-70, -190, 40], [120, -170, 28]] as const) p.blob(x, yy, r, r * 0.86, { f: b, lw: 5 }); p.blob(-190, 120, 26, 12, { f: h, s: false, rot: 0.9 }); }, 0.75);
  c.save(); c.translate(0, FACE); c.scale(1.72 * max(0.05, abs(cos(PI * q))), 1.72); sprite(c, 'l05face' + one, 180, 150, v.boil, (p) => features(p, one), 1.5); c.restore(); // the face turns over, the moon stays round
  if (me.dig > 0.67 && me.fin === null) { // she cracks up, in every sense
    const g = (me.dig - 0.667) * 3; c.strokeStyle = INK; c.lineWidth = 7; c.lineCap = c.lineJoin = 'round'; c.beginPath(); for (let i = 0; i < 5; i++) { let a = PI / 2 + (i - 2) * 0.62, x = 0, yy = 288; const sa = -PI / 2 + (i - 2) * 0.5; a = sa; x = sin(me.turn) * 284 + i * 0; yy = cos(me.turn) * 284; c.moveTo(x, yy); for (let j = 0; j < 4; j++) { x += cos(a + sin(i * 7 + j * 3) * 0.6) * 62 * g; yy += sin(a + sin(i * 7 + j * 3) * 0.6) * 62 * g; c.lineTo(x, yy); } } c.stroke();
  }
  if (mood === 'sad' && d.on) { const f = d.phase === 'warn' ? 0.25 : 1; for (const s of [-1, 1]) { const x0 = s * 55, w = 17 + 9 * f + 4 * sin(v.t * 20 + s); c.globalAlpha = 0.92; const p = new Pen(c, 7 + s, v.boil); p.shape([[x0 - 9, FACE + 8], [x0 + 9, FACE + 8], [x0 + s * 26 + w, FACE + 90], [x0 + s * 60 + w * 1.4, FACE + 90 + 520 * f], [x0 + s * 60 - w * 1.4, FACE + 90 + 520 * f], [x0 + s * 26 - w, FACE + 90]], { f: '#8fe3ff', lw: 5 }); } c.globalAlpha = 1; }
  c.restore();
}
/** A slap of water from one side. The other half is safe. */
function lash(c: C2, v: View, race: Race): boolean {
  const d = race.duel, live = d.move === 'goL' || d.move === 'goR', back = !live && (d.was === 'goL' || d.was === 'goR') && d.since < 0.3; if (!live && !back) return true;
  const s = (live ? d.move : d.was) === 'goL' ? 1 : -1, L = race.level, cx = L.cx(L.len), S = v.S, warn = live && d.phase === 'warn', f = back ? 1 - d.since / 0.3 : warn ? 0.2 + 0.07 * sin(v.t * 24) : 0.3 + 0.7 * ease(1 - (d.len - d.t) / 0.4), x0 = X(v, cx - s * 26), x1 = s > 0 ? v.W + 20 : -20, y0 = Y(v, L.len + 40);
  if (live) { c.save(); c.globalAlpha = (0.22 + 0.14 * sin(v.t * 26)) * (warn ? 0.6 : 1); c.fillStyle = '#ff2f55'; c.fillRect(min(x0, x1), y0, abs(x1 - x0), v.H - y0); c.restore(); }
  const w = abs(x1 - x0), yb = v.H + 30, H = (yb - y0) * f, p = new Pen(c, 41, v.boil), j = (i: number) => sin(v.t * 11 + i * 2) * 9 * S, at2 = (u: number, h: number): P => [x1 + (x0 - x1) * u, yb - H * h]; // rears up along the side, and curls inwards
  p.shape([at2(-0.1, -0.05), at2(-0.1, 0.9), [at2(0.1, 1.05)[0], at2(0.1, 1.05)[1] + j(1)], [at2(0.55, 1.06)[0], at2(0.55, 1.06)[1] + j(2)], at2(0.95, 0.8), at2(0.98, 0.56), at2(0.74, 0.7), at2(0.56, 0.58), at2(0.6, 0.32), at2(0.95, -0.05)], { f: '#2fa9d6', lw: 8 * S }); p.shape([at2(-0.1, -0.05), at2(-0.1, 0.66), at2(0.2, 0.86), at2(0.4, 0.78), at2(0.34, 0.4), at2(0.6, -0.05)], { f: '#7fdcf0', s: false });
  c.save(); for (let i = 0; i < 7; i++) { const [x, y] = at2(0.12 + i * 0.13, i < 5 ? 1.03 : 1.03 - (i - 4) * 0.13), r = (17 + 9 * sin(i * 2.1 + v.t * 8)) * S * (w / (230 * S)) ** 0.3; c.fillStyle = FOAM; c.strokeStyle = INK; c.lineWidth = 4 * S; c.beginPath(); c.arc(x, y + j(i), max(4, r), 0, 7); c.stroke(); c.fill(); } c.restore(); return true;
}
/** Her tears fill the whole cave. */
let level = 0;
function flood(c: C2, v: View, race: Race) {
  const d = race.duel, on = d.on && d.move === 'mash', to = on ? (d.phase === 'warn' ? 0.12 : 0.62) : 0; level += (to - level) * (on ? 0.05 : 0.07); if (level < 0.01) return; const y = v.H * (1 - level), S = v.S; c.save(); const edge = (o: number, a: number) => { c.beginPath(); for (let x = -20; x <= v.W + 20; x += 18) c.lineTo(x, y + (sin(x / (52 * S) + v.t * 4 + o) * a + o * 8) * S); }; edge(1, 13); c.lineTo(v.W + 20, v.H + 10); c.lineTo(-20, v.H + 10); c.closePath(); c.globalAlpha = 0.4; c.fillStyle = '#4ab4f0'; c.fill(); edge(0, 13); c.globalAlpha = 0.95; c.strokeStyle = FOAM; c.lineWidth = 9 * S; c.stroke();
  for (let i = 0; i < 12; i++) { const q = (v.t * (0.4 + (i % 3) * 0.12) + i * 0.37) % 1; c.globalAlpha = 0.6 * (1 - q); c.strokeStyle = '#fff'; c.lineWidth = 3 * S; c.beginPath(); c.arc(((i * 0.618) % 1) * v.W, mix(v.H, y, q), (6 + (i % 4) * 4) * S, 0, 7); c.stroke(); } c.restore();
}

export const art: Art = {
  floor, glove: lash,
  thing(c, v, _b, race, e) { if (e.a === STRAW) void race; void c; void v; },
  under(c, v, race) {
    const m = marsh(race); for (const q of m.straws.values()) straw(c, v, q, false); wave(c, v, race); egg(c, v, race);
    race.level.near(lowest(v), highest(v) + 40, (e) => { if (e.k !== 'bact' || e.a) return; for (let i = 0; i < 2; i++) { const q = (v.t * 0.6 + i / 2 + e.id * 0.3) % 1; put(c, v, e.x + 20 + q * 26, e.y + 22 + q * 44, 0.7 + q * 0.5, 0, () => { c.globalAlpha = 1 - q; c.font = `30px ${DISPLAY}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = 7; c.strokeStyle = INK; c.strokeText('z', 0, 0); c.fillStyle = '#fff'; c.fillText('z', 0, 0); c.globalAlpha = 1; }); } });
  },
  hides: (r, race) => { const w = marsh(race).wave; return r !== race.me && !!w && !w.broke && marsh(race).rides.has(r) && r.y < w.y - 20; },
  over(c, v, race) { const m = marsh(race); for (const q of m.straws.values()) straw(c, v, q, true); if (race.me.dig > 0) flood(c, v, race); else level = 0; },
  hud(b, race) {
    sky(b, race); const m = marsh(race), t = race.t, n = t - m.wakeT < 1.1 && m.wakes > 1 ? 1 : 0; if (race.me.dig > 0) return; const q = t - m.bowlT; if (m.bowls > 2 && q < 1.2) { b.c.globalAlpha = min(1, (1.2 - q) * 4); b.text(tr(`STRIKE ×${m.bowls}`, `STRIKE ×${m.bowls}`), b.W / 2, b.H * 0.235, (28 + min(14, m.bowls * 0.7) + 40 * max(0, 0.12 - q)) * b.k, { f: m.bowls > 15 ? '#ff9ad0' : GOLD, w: b.W - 120 * b.k }); b.c.globalAlpha = 1; } void n;
  },
  camera(race, q, dt) {
    fresh(race); const m = marsh(race), w = m.wave, me = race.me, k = (s: number) => 1 - Math.exp(-s * dt); if (me.dig > 0) return false; if (!w || (w.broke && race.t - w.broke > 1.4)) { // wide enough to see every ditch, and how large a lake can be
      const b = m.basin(me.y); wide += ((b ? clamp((race.level.hw(me.y + 200) - 330) / 170) : 0) - wide) * k(1.8); if (wide < 0.02) return false; const L = race.level; q.z += (0.6 - q.z) * k(2.2 * wide); q.low += (0.7 - q.low) * k(2); q.y += (me.y + me.v * 0.05 - q.y) * k(13); q.x += (me.x * 0.62 + L.cx(me.y + 250) * 0.38 - q.x) * k(6); return true;
    }
    const riding = !!w.up && !w.broke, L = race.level; q.z += ((w.broke ? 0.5 : 0.46) - q.z) * k(2.4); q.low += ((riding ? 0.7 : w.broke ? 0.66 : 0.5) - q.low) * k(3); const ty = riding ? w.y + 235 : me.y; q.y += (ty - q.y) * k(riding ? 9 : 14); q.x += (L.cx(me.y + 150) * 0.62 + me.x * 0.38 - q.x) * k(5); return true;
  },
  tick(race, stage, dt) { const w = marsh(race).wave; if (!w || w.broke || race.me.dig > 0) return; stage.shake = max(stage.shake, w.up ? 3 : 7); if ((rumble -= dt) <= 0) { rumble = w.up ? 1.5 : 0.7; audio.fx.gust(1); } },
  event(e, stage) {
    const f = audio.fx, race = stage.race!, me = e.r === race.me; fresh(race);
    switch (e.k) {
      case 'mine:mood': { const y = race.me.y, m = marsh(race); if (race.me.dig > 0 || race.woke !== null || race.t < 0.5) return true; const b = m.basin(y);
        if (b?.z.n === SNORE) { say(race, tr('Chut… elle dort', 'Shh… asleep'), '#dcdcf6'); f.inhale(); } else if (b?.z.n === MOODY) { if (!fickle) { fickle = true; say(race, tr('ELLE CHANGE D’AVIS !', 'SHE CHANGED HER MIND!'), '#ff9272'); } f.flip(); } else if (e.s === 'mad' && m.surf && y < m.surf.y0) { say(race, tr('La mer se retire…', 'The sea goes out…'), '#ff9272'); f.inhale(); }
        return true; }
      case 'mine:turn': if (e.a) { say(race, tr('MARÉE HAUTE !', 'HIGH TIDE!')); f.surf(); f.laugh(); } else { say(race, tr('MARÉE BASSE !', 'LOW TIDE!'), '#b9c6f2'); f.growl(); f.goo(); } stage.shake = 12; return true;
      case 'mine:ball': say(race, tr('PLEINE LUNE !', 'FULL MOON!')); f.stretch(); return true;
      case 'mine:shoal': if (race.t - mudT > 0.8) { mudT = race.t; f.whoosh(); } return true;
      case 'mine:over': f.perfect(); f.step(min(7, e.a ?? 1)); stage.burst(race.me.x, race.me.y, 16, [FOAM, GOLD], 380, 7, 0); stage.shake = max(stage.shake, 6); stage.pop((e.a ?? 1) > 1 ? tr(`PAR-DESSUS ! ×${e.a}`, `OVER IT! ×${e.a}`) : tr('PAR-DESSUS !', 'OVER IT!'), GOLD, true); return true;
      case 'mine:wake': { const n = e.a ?? 1; f.near(); f.step(min(7, n)); if (n > 2) f.perfect(); stage.burst(race.me.x, race.me.y, 9 + 3 * min(6, n), [FOAM, GOLD], 320, 6, 1); stage.pop(n > 1 ? tr(`DERRIÈRE ! ×${n}`, `BEHIND IT! ×${n}`) : tr('DERRIÈRE !', 'BEHIND IT!'), n > 3 ? '#ff9ad0' : GOLD, n > 1); return true; }
      case 'mine:bowl': { const n = e.a ?? 1; f.bumper(true); if (n % 4 === 0) f.strike(min(5, n / 4)); stage.shake = max(stage.shake, min(18, 6 + n * 0.6)); stage.burst(e.x, e.y, 8, ['#ff7a5c', '#fff', GOLD], 420, 7, 1); return true; }
      case 'mine:sip': return true;
      case 'mine:swell': f.siren(); f.roar(); stage.shake = 16; say(race, tr('LA GRANDE VAGUE !!', 'THE GREAT WAVE!!')); return true;
      case 'mine:lift': if (me) { f.surf(); f.leap(); stage.flashIt(FOAM, 0.5); stage.shake = 22; stage.burst(race.me.x, race.me.y, 34, [FOAM, '#8fe3ff', GOLD], 620, 9, 0); } return true;
      case 'mine:trick': if (me) { const n = e.a ?? 1; f.spin(); f.step(min(7, n)); stage.burst(race.me.x, race.me.y, 12, [FOAM, GOLD], 420, 7, 1); stage.pop([tr('VRILLE !', 'SPIN!'), tr('LA CLASSE !', 'SO COOL!'), tr('ENCORE !', 'AGAIN!'), tr('LÉGENDAIRE !', 'LEGENDARY!')][min(3, n - 1)], n > 3 ? '#ff9ad0' : GOLD, true); } return true;
      case 'mine:gulp': if (me) { f.splash(); f.goo(); stage.burst(race.me.x, race.me.y, 14, [FOAM, '#8fe3ff'], 380, 8, 0); stage.pop(tr('BLOUB !', 'BLUB!'), '#8fe3ff', true); } return true;
      case 'mine:thrown': if (me) { stage.pop((e.a ?? 0) > 0.8 ? tr('AU SOMMET !!', 'TOP OF THE WAVE!!') : tr('PROJETÉ !', 'LAUNCHED!'), GOLD, true); } return true;
      case 'mine:break': broke = race.t; f.impact(); f.splash(); f.burst(); f.shoot(); stage.shake = 28; stage.flashIt('#fff', 0.7); stage.burst(race.me.x, race.me.y, 50, [FOAM, '#8fe3ff', GOLD], 820, 11, 0); return true;
      case 'mine:tears': f.splash(); f.surf(); stage.shake = 14; return true;
      case 'mine:dry': return true;
    }
    return e.k.startsWith('mine:');
  },
};
void BALL; void broke;
