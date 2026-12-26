// Pictures that only the circuits need: big top, traffic, Josiane, loudspeakers, dance floors and mirrors.
import { n2 } from '../../shared/rng';
import { ampOut, ampX, at, barrier, BEAT, EQ_BAR, eqOut, jugZ, lit, LOW, SIZE, sway, thump, TILE, type Car, type Ent, type Zone } from '../level';
import type { Race, Racer } from '../race';
import { FUSE, WIND } from '../stunts';
import type { Look } from '../world';
import { DISPLAY, INK, Pen, sprite, type C2, type P } from './ink';
import { drawSwimmer } from './swimmer';
import { eyesOn } from './themes';
import { highest, lowest, put, X, Y, type View } from './things';

/** Units a drawing goes up for each unit of height, and how much it grows. */
export const LIFT = 0.62;
export const soar = (z: number) => 1 + z / 380;
const NEON = ['#ff3d8f', '#3ff0ff', '#ffe14a', '#9dff5a', '#b57bff'];
const quad = (c: C2, pts: P[]) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); };

// ------------------------------------------------------------------ floors
/** Everything painted flat on the ground, below what stands on it. */
export function ground(c: C2, v: View, race: Race, b: Look, t: number) {
  const L = race.level, y0 = lowest(v) - 60, y1 = highest(v) + 60;
  for (const z of L.zones) { if (z.y1 < y0 || z.y0 > y1) continue; if (z.k === 'road') road(c, v, race, z, b); else if (z.k === 'circle') circle(c, v, race, z, b); else if (z.k === 'dance') tiles(c, v, race, z, b, t); else if (z.k === 'fly') chasm(c, v, race, z, b); else if (z.k === 'belly') gut(c, v, race, z); }
}
/** Outline of the stream between two heights. */
function strip(v: View, race: Race, a: number, z: number, st = 40): P[] { const L = race.level, l: P[] = [], r: P[] = []; for (let y = a; ; y += st) { const q = Math.min(y, z); l.push([X(v, at(L.lo, q)), Y(v, q)]); r.push([X(v, at(L.hi, q)), Y(v, q)]); if (q >= z) break; } return [...l, ...r.reverse()]; }

const TAR = (b: Look) => (b.dark ? ['#3d3f63', '#363859', '#fff6e6'] : ['#5b5f86', '#525679', '#fff6e6']);
function road(c: C2, v: View, race: Race, z: Zone, b: Look) {
  const L = race.level, a = Math.max(z.y0, lowest(v) - 60), e = Math.min(z.y1, highest(v) + 60), S = v.S, K = z.lanes.length, [tar, , line] = TAR(b); if (e <= a) return;
  c.save(); quad(c, strip(v, race, a, e)); c.fillStyle = tar; c.fill(); c.clip(); c.lineCap = 'butt';
  const lane = (u: number, w: number, col: string, dash: number[], dx = 0) => { c.strokeStyle = col; c.lineWidth = w * S; c.setLineDash(dash.map((q) => q * S)); c.beginPath(); for (let y = a; ; y += 40) { const q = Math.min(y, e), x = X(v, at(L.lo, q) + (at(L.hi, q) - at(L.lo, q)) * u) + dx * S; if (y === a) c.moveTo(x, Y(v, q)); else c.lineTo(x, Y(v, q)); if (q >= e) break; } c.stroke(); };
  c.lineDashOffset = -Y(v, 0) % (90 * S) ; // dashes stay put as the camera moves
  const off = ((a % 90) + 90) % 90; c.lineDashOffset = off * S;
  for (let k = 1; k < K; k++) { const u = 0.05 + (0.9 * k) / K, p = z.lanes[k - 1].v, q = z.lanes[k].v; if (p < 0 !== q < 0) { lane(u, 5, '#ffd93c', [], -5); lane(u, 5, '#ffd93c', [], 5); } else lane(u, 6, line, [48, 42]); }
  c.lineDashOffset = 0; lane(0.045, 5, line, []); lane(0.955, 5, line, []); c.setLineDash([]);
  // A zebra crossing at each end
  for (const y of [z.y0 + 34, z.y1 - 34]) { if (y < a - 60 || y > e + 60) continue; const lo = X(v, at(L.lo, y)), hi = X(v, at(L.hi, y)); c.fillStyle = line; for (let x = lo + 8 * S; x < hi - 14 * S; x += 40 * S) c.fillRect(x, Y(v, y) - 24 * S, 22 * S, 48 * S); }
  // Arrows on the tarmac tell which way each lane goes.
  for (let y = Math.floor(a / 520) * 520; y < e; y += 520) for (let k = 0; k < K; k++) { const yy = y + 130 * (k % 2) + 100, i = yy - z.y0; if (i < 40 || yy > z.y1 - 40) continue; const x = at(z.lanes[k].xs, i), up = z.lanes[k].v > 0; put(c, v, x, yy, 1, up ? 0 : Math.PI, () => { c.globalAlpha = up ? 0.34 : 0.75; c.fillStyle = up ? line : '#ff8a7a'; c.beginPath(); c.moveTo(0, -34); c.lineTo(15, -6); c.lineTo(5, -6); c.lineTo(5, 32); c.lineTo(-5, 32); c.lineTo(-5, -6); c.lineTo(-15, -6); c.fill(); }); }
  c.restore();
}
function circle(c: C2, v: View, race: Race, z: Zone, b: Look) {
  const [tar, , line] = TAR(b), cy = (z.y0 + z.y1) / 2, S = v.S, x = X(v, z.x), y = Y(v, cy), C = (z.y1 - z.y0) / 2, w = (C - z.r) * 2; c.save();
  c.strokeStyle = tar; c.lineWidth = (w + 26) * S; c.beginPath(); c.arc(x, y, z.r * S, 0, 7); c.stroke(); c.strokeStyle = line; c.lineWidth = 5 * S; c.setLineDash([44 * S, 34 * S]); c.beginPath(); c.arc(x, y, (z.r + w * 0.5) * S, 0, 7); c.stroke(); c.beginPath(); c.arc(x, y, (z.r - w * 0.46) * S, 0, 7); c.stroke(); c.setLineDash([]);
  const dir = Math.sign(z.v); for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.283 + 0.3; put(c, v, z.x + z.r * Math.cos(a), cy + z.r * Math.sin(a), 1, -a + (dir > 0 ? 0 : Math.PI), () => { c.globalAlpha = 0.5; c.fillStyle = line; c.beginPath(); c.moveTo(0, -28); c.lineTo(13, -4); c.lineTo(5, -4); c.lineTo(5, 24); c.lineTo(-5, 24); c.lineTo(-5, -4); c.lineTo(-13, -4); c.fill(); }); }
  c.restore();
}

/** Tiles that light up with the music. */
function tiles(c: C2, v: View, race: Race, z: Zone, b: Look, t: number) {
  const L = race.level, n = z.lanes.length || 5, r0 = Math.max(0, Math.floor((lowest(v) - z.y0) / TILE)), r1 = Math.min(Math.round((z.y1 - z.y0) / TILE) - 1, Math.floor((highest(v) - z.y0) / TILE)), beat = thump(t), S = v.S, me = race.me, [mr, mc] = race.stunts!.tileOf(z, me.x, me.y);
  c.save(); for (let r = r0; r <= r1; r++) {
    const y = z.y0 + (r + 0.5) * TILE, lo = at(L.lo, y), w = (at(L.hi, y) - lo) / n;
    for (let k = 0; k < n; k++) { const on = lit(z, r, k, t), x = X(v, lo + (k + 0.5) * w), yy = Y(v, y), hw = (w / 2 - 5) * S, hh = (TILE / 2 - 5) * S, q = on ? 1 + beat * 0.06 : 1, here = r === mr && k === mc && race.t > 0; c.globalAlpha = on ? 1 : 0.55; c.fillStyle = INK; c.beginPath(); c.roundRect(x - hw * q - 2 * S, yy - hh * q - 2 * S, (hw * q + 2 * S) * 2, (hh * q + 2 * S) * 2, 14 * S); c.fill(); c.fillStyle = on ? NEON[(r + k) % 5] : b.dark ? '#2e2160' : '#e8b90a'; c.beginPath(); c.roundRect(x - hw * q, yy - hh * q, hw * q * 2, hh * q * 2, 12 * S); c.fill(); if (on) { c.globalAlpha = 0.25 + beat * 0.5; c.fillStyle = '#fff'; c.beginPath(); c.roundRect(x - hw * 0.62, yy - hh * 0.62, hw * 1.24, hh * 1.24, 9 * S); c.fill(); } if (here && on) { c.globalAlpha = 1; c.strokeStyle = '#fff'; c.lineWidth = 5 * S; c.beginPath(); c.roundRect(x - hw, yy - hh, hw * 2, hh * 2, 12 * S); c.stroke(); } }
  }
  c.restore();
}

/** Nothing under the feet: the ground opens on whatever lies far below. */
function chasm(c: C2, v: View, race: Race, z: Zone, b: Look) {
  const a = Math.max(z.y0, lowest(v) - 60), e = Math.min(z.y1, highest(v) + 60), S = v.S; if (e <= a) return; const p = new Path2D(), pts = strip(v, race, a, e, 30), half = pts.length / 2, rag = (y: number, i: number) => (n2(i, 7) - 0.5) * 26 * S + y;
  pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); c.save(); const g = c.createLinearGradient(0, Y(v, e), 0, Y(v, a)); g.addColorStop(0, b.dark ? '#120a3c' : '#8fd3ff'); g.addColorStop(1, b.dark ? '#3a1f7a' : '#d8f1ff'); c.save(); c.fillStyle = g; c.fill(p); c.restore(); c.clip(p);
  // Far below: stars or clouds, sliding more slowly than the banks.
  for (let i = Math.floor((v.camY * 0.45 - 900) / 130); i < (v.camY * 0.45 + 1500) / 130; i++) { const x = v.W / 2 + ((n2(i, 21) - 0.5) * 900 - v.camX * 0.15) * S, y = v.H * v.anchor - (i * 130 - v.camY * 0.45) * S; c.save(); c.translate(x, y); c.scale(S, S); if (b.dark) sprite(c, 'farstar' + (i & 1), 60, 60, 0, (q) => q.star(0, 0, i & 1 ? 9 : 14, { f: '#ffe9a8', n: 4, in: 0.35, s: false })); else sprite(c, 'cloud', 200, 90, 0, (q) => { for (const [u, w, r] of [[-50, 8, 26], [-14, -8, 34], [28, -2, 30], [60, 12, 20]]) q.blob(u, w, r, r * 0.8, { f: '#fff', s: false }); }); c.restore(); }
  c.restore();
  // Both edges, torn like paper.
  c.lineJoin = 'round'; for (const [y, on, dir] of [[z.y0, z.y0 > lowest(v) - 60, 1], [z.y1, z.y1 < highest(v) + 60, -1]] as const) { if (!on) continue; const x0 = X(v, at(race.level.lo, y)), x1 = X(v, at(race.level.hi, y)), n = 16, q: P[] = []; for (let i = 0; i <= n; i++) q.push([x0 + ((x1 - x0) * i) / n, rag(Y(v, y), i + (dir > 0 ? 0 : 40)) - dir * (i % 2 ? 0 : 9) * S]); quad(c, [...q, [x1, Y(v, y) + dir * 34 * S], [x0, Y(v, y) + dir * 34 * S]]); c.fillStyle = b.bg; c.fill(); c.beginPath(); q.forEach(([x, yy], i) => (i ? c.lineTo(x, yy) : c.moveTo(x, yy))); c.strokeStyle = b.line; c.lineWidth = 5 * S; c.stroke(); }
}
/** The belly of Josiane heaves, and everything she has ever swallowed floats about. */
function gut(c: C2, v: View, race: Race, z: Zone) {
  const n = z.n ? (race.t % z.n) / z.n : 0, S = v.S, L = race.level; c.save(); c.lineCap = 'round';
  for (let y = Math.floor(Math.max(z.y0 + 300, lowest(v)) / 230) * 230; y < Math.min(z.y1, highest(v) + 60); y += 230) { const a = at(L.lo, y), b = at(L.hi, y), w = 12 + 8 * Math.sin(v.t * 2.4 - y / 260); c.strokeStyle = 'rgba(200,52,79,.38)'; c.lineWidth = w * S; c.beginPath(); c.moveTo(X(v, a), Y(v, y)); c.quadraticCurveTo(X(v, (a + b) / 2), Y(v, y + 80), X(v, b), Y(v, y)); c.stroke(); }
  c.restore();
  for (let i = Math.floor((lowest(v) - 200) / 470); i * 470 < highest(v) + 100; i++) { const y = (i + n2(i, 31) * 0.6) * 470; if (y < z.y0 + 500 || y > z.y1 - 200) continue; const a = at(L.lo, y), w = at(L.hi, y) - a, u = n2(i, 32) < 0.5 ? 0.13 : 0.87, k = Math.floor(n2(i, 33) * 4); put(c, v, a + w * u, y + Math.sin(v.t * 2 + i) * 7, 0.9, Math.sin(v.t + i) * 0.35, () => sprite(c, 'junk' + k, 90, 90, v.boil, (p) => {
    if (k === 0) { p.shape([[-20, -30], [2, -30], [4, 6], [28, 14], [28, 28], [-20, 28]], { f: '#6d5a48', lw: 3 }); for (const q of [-18, -8, 2]) p.line([[-8, q], [3, q + 2]], 2, '#fff'); }
    else if (k === 1) { p.blob(0, 8, 24, 18, { f: '#ffd93c', lw: 3 }); p.blob(12, -14, 14, 13, { f: '#ffd93c', lw: 3 }); p.dot(15, -17, 2.6); p.poly([[24, -14], [38, -9], [24, -6]], { f: '#ff8a3c', lw: 2.4 }); }
    else if (k === 2) { p.shape([[-34, 4], [-20, -22], [0, -30], [20, -22], [34, 4], [17, -2], [0, 4], [-17, -2]], { f: '#5fb0ff', lw: 3 }); p.line([[0, 0], [0, 26], [8, 32], [13, 25]], 3.4); }
    else { p.poly([[-26, -8], [26, -8], [26, 26], [-26, 26]], { f: '#c8744a', lw: 3 }); p.shape([[-26, -8], [-16, -28], [16, -28], [26, -8]], { f: '#e08a5c', lw: 3 }); p.poly([[-6, -13], [6, -13], [6, 3], [-6, 3]], { f: '#ffd93c', lw: 2.4 }); }
  })); }
  // About to hiccup: the whole place blushes.
  if (z.n && race.me.y > z.y0 && race.me.y < z.y1 && n > 0.84) { c.save(); c.globalAlpha = ((n - 0.84) / 0.16) * 0.28; c.fillStyle = '#ff3d5c'; c.fillRect(0, 0, v.W, v.H); c.restore(); }
}

// ------------------------------------------------------------------ single things
const flat = (f: string) => ({ f, s: false as const });
/** Draws one of the things that only circuits have. Returns false for the others. */
export function stunt(c: C2, v: View, b: Look, race: Race, e: Ent, t: number): boolean {
  const me = race.me, bo = v.boil + e.id, near = Math.max(0, 1 - Math.hypot(me.x - e.x, me.y - e.y) / 260), since = e.tt === undefined ? 9 : t - e.tt;
  switch (e.k) {
    case 'bull': { const q = Math.max(0, 1 - since / 0.5); put(c, v, e.x, e.y, (e.r / 70) * (1 + q * 0.25 + Math.sin(v.t * 5 + e.id) * 0.02), 0, () => sprite(c, q > 0 ? 'bullhit' : 'bull', 160, 160, v.boil, (p) => { p.blob(0, 0, 70, 70, { f: q > 0 ? '#ffe45c' : '#fff', lw: 4, n: 14, w: 0.02 }); p.blob(0, 0, 53, 53, { f: '#ff5d6c', lw: 2.4, n: 12, w: 0.02 }); p.blob(0, 0, 35, 35, { f: '#fff', lw: 2.4, w: 0.02 }); p.blob(0, 0, 18, 18, { f: '#ffc93c', lw: 2.6, w: 0.02 }); })); return true; }
    case 'tramp': { const q = Math.max(0, 1 - since / 0.55), w = Math.sin(q * 16) * q * 0.22, idle = Math.abs(Math.sin(v.t * 3.4 + e.id)) * 0.05; put(c, v, e.x, e.y, e.r / 48, 0, () => { c.scale(1 + w, 1 - w + idle); sprite(c, '@tramp', 140, 130, bo, (p) => {
      for (const s of [-1, 1]) for (const k of [-1, 1]) p.line([[s * 36, k * 26], [s * 46, k * 38]], 5); p.blob(0, 0, 54, 42, { f: b.accent, lw: 4, n: 12, w: 0.02 }); for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.283; p.line([[Math.cos(a) * 41, Math.sin(a) * 31], [Math.cos(a) * 49, Math.sin(a) * 38]], 2.6); } p.blob(0, 0, 40, 30, { f: '#3f58e0', lw: 3, n: 12, w: 0.02 }); for (const y of [9, -5]) p.poly([[-17, y + 7], [0, y - 9], [17, y + 7], [17, y + 13], [0, y - 2], [-17, y + 13]], { f: '#fff', lw: 2 }); }); }); return true; }
    case 'cannon': { const a = sway(e, t), used = race.racers.some((r) => r.gun === e), mine = me.gun === e, q = mine ? me.gunT / FUSE : 0, kick = since < 0.3 ? 1 - since / 0.3 : 0;
      if (used || near > 0) { c.save(); c.globalAlpha = 0.8; c.strokeStyle = '#fff'; c.lineWidth = 5 * v.S; c.lineCap = 'round'; c.setLineDash([2 * v.S, 16 * v.S]); c.lineDashOffset = -v.t * 60 * v.S; c.beginPath(); for (let i = 1; i <= 10; i++) { const f = i / 10, x = X(v, e.x + a * e.b * f), y = Y(v, e.y + e.a * f + 4 * 130 * f * (1 - f) * LIFT); if (i === 1) c.moveTo(x, y); else c.lineTo(x, y); } c.stroke(); c.restore(); }
      put(c, v, e.x, e.y, 1.05 + (mine ? Math.sin(v.t * 40) * 0.02 * q : 0), 0, () => { sprite(c, 'gunbase', 150, 120, v.boil, (p) => { for (const s of [-1, 1]) { p.blob(s * 40, 12, 19, 25, { f: '#c8744a', lw: 3.6 }); p.blob(s * 40, 12, 7, 9, { f: '#ffc93c', lw: 2.6 }); } p.poly([[-34, 2], [34, 2], [28, 34], [-28, 34]], { f: '#8a4a2e', lw: 3.4 }); }); c.save(); c.rotate(a * 0.42); c.translate(0, kick * 14); sprite(c, 'gun', 110, 160, v.boil, (p) => { p.shape([[-27, 44], [-31, 8], [-25, -44], [25, -44], [31, 8], [27, 44], [0, 56]], { f: '#e8403c', lw: 4 }); for (const y of [-22, 8, 34]) p.line([[-28, y], [0, y + 3], [28, y]], 6, '#ffc93c'); p.blob(0, -48, 31, 14, { f: '#ffc93c', lw: 3.6 }); p.blob(0, -48, 22, 8.6, { f: INK, lw: 2 }); p.star(0, 20, 9, { f: '#fff', lw: 2 }); }); c.restore();
        if (mine) { c.strokeStyle = INK; c.lineWidth = 11; c.beginPath(); c.arc(0, 0, 66, -1.57, 4.71); c.stroke(); c.strokeStyle = q > 0.7 ? '#ff5d6c' : '#ffe45c'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.arc(0, 0, 66, -1.57, -1.57 + 6.283 * Math.max(0.01, 1 - q)); c.stroke(); } }); return true; }
    case 'juggle': { const z = jugZ(e, t), low = z < LOW + 20; put(c, v, e.x, e.y, 1, 0, () => { c.globalAlpha = 0.28 + 0.3 * (1 - z / 175); c.fillStyle = INK; c.beginPath(); c.ellipse(0, 6, e.r * (1.1 - z / 400), e.r * (0.72 - z / 600), 0, 0, 7); c.fill(); c.globalAlpha = 1; if (low) { c.strokeStyle = '#ff4f6d'; c.lineWidth = 4; c.setLineDash([9, 7]); c.beginPath(); c.arc(0, 0, e.r + 9, 0, 7); c.stroke(); c.setLineDash([]); } }); return true; }
    case 'coin': if (!e.b) coin(c, v, e, 0, race); return true;
    case 'radar': { const L = race.level, lo = at(L.lo, e.y), hi = at(L.hi, e.y), q = Math.max(0, 1 - since / 0.4); c.save(); c.strokeStyle = q > 0 ? '#fff' : '#ff5d6c'; c.lineWidth = (4 + q * 10) * v.S; c.setLineDash([22 * v.S, 14 * v.S]); c.globalAlpha = 0.9; c.beginPath(); c.moveTo(X(v, lo), Y(v, e.y)); c.lineTo(X(v, hi), Y(v, e.y)); c.stroke(); c.restore(); if (q > 0) { c.save(); c.globalAlpha = q * 0.6; c.fillStyle = '#fff'; quad(c, [[X(v, hi), Y(v, e.y + 46)], [X(v, lo), Y(v, e.y + 200)], [X(v, lo), Y(v, e.y - 160)]]); c.fill(); c.restore(); } return true; }
    case 'toll': { put(c, v, e.x + e.r + 20, e.y - 8, 1, 0, () => sprite(c, 'booth' + (e.id % 3), 70, 110, v.boil, (p) => { p.poly([[-20, -30], [20, -30], [20, 40], [-20, 40]], { f: ['#ff8a3c', '#4fc9b0', '#ff9ad0'][e.id % 3], lw: 3.6 }); p.poly([[-26, -44], [26, -44], [22, -28], [-22, -28]], { f: '#fff6e6', lw: 3.4 }); p.poly([[-14, -20], [14, -20], [14, 6], [-14, 6]], { f: '#b9e8ff', lw: 2.8 }); p.dot(-5, -8, 2.6); p.dot(5, -8, 2.6); p.line([[-5, 0], [0, -1.6], [5, 0]], 2.2); p.line([[-14, 20], [14, 20]], 3); }));
      const o = barrier(e, t), snap = since < 1.2, S = v.S, x0 = X(v, e.x - e.r), y = Y(v, e.y), len = e.r * 2 * S * (snap ? 0.34 : 1 - o * 0.86); if (e.a) { put(c, v, e.x, e.y + 26, 1.15 + Math.sin(v.t * 8) * 0.07, 0, () => sprite(c, 'tollgo', 70, 70, v.boil, (p) => { p.blob(0, 0, 28, 28, { f: '#3fc96a', lw: 3.4 }); p.poly([[0, -17], [16, 3], [6, 3], [6, 16], [-6, 16], [-6, 3], [-16, 3]], { f: '#fff', lw: 2.4 }); })); }
      else { c.save(); c.translate(x0, y); c.rotate(snap ? -0.5 : -o * 1.15); c.fillStyle = INK; c.beginPath(); c.roundRect(-4 * S, -10 * S, len + 8 * S, 20 * S, 8 * S); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.roundRect(0, -6 * S, len, 12 * S, 5 * S); c.fill(); c.clip(); c.fillStyle = '#ff4f4f'; for (let i = 0; i < 6; i++) c.fillRect((i * 24 + 6) * S, -6 * S, 12 * S, 12 * S); c.restore(); put(c, v, e.x, e.y + 34, 1, 0, () => sprite(c, o > 0.6 ? 'tollok' : 'tollno', 30, 30, 0, (p) => p.blob(0, 0, 10, 10, { f: o > 0.6 ? '#4fe07a' : '#ff4f4f', lw: 3 }))); } return true; }
    case 'amp': amp(c, v, race, e, t); return true;
    case 'pane': pane(c, v, b, race, e); return true;
    case 'hoop': hoop(c, v, e, t, false); return true;
  }
  return false;
}
/** Those found on another day are only a memory. */
function coin(c: C2, v: View, e: Ent, z: number, race: Race) { const w = Math.cos(v.t * 3.4 + e.id), old = race.stunts!.had & (1 << e.ph); put(c, v, e.x, e.y + z * LIFT, soar(z) * 1.1, 0, () => { if (old) c.globalAlpha = 0.42; else sprite(c, 'coinrays', 150, 150, v.boil, (p) => p.star(0, 0, 60, { f: '#fff3b0', n: 12, in: 0.55, s: false, a: 0.6 })); c.scale(Math.max(0.16, Math.abs(w)), 1); sprite(c, 'coin' + (w > 0 ? 1 : 0), 80, 80, v.boil, (p) => { p.blob(0, 0, 31, 31, { f: '#ffc93c', lw: 4, w: 0.02 }); p.blob(0, 0, 22, 22, { f: '#ffe88a', lw: 2.4, w: 0.02 }); if (w > 0) { eyesOn(p, 0, -4, 7, 4.4); p.line([[-7, 7], [0, 11], [7, 7]], 2.6); } else p.star(0, 0, 13, { f: '#ffc93c', lw: 2.4 }); }); }); }

/** A ring of fire, half behind the racers and half in front. */
function hoop(c: C2, v: View, e: Ent, t: number, front: boolean) {
  const got = e.tt !== undefined, q = got ? Math.max(0, 1 - (t - e.tt!) / 0.5) : 0; if (got && q <= 0) return; put(c, v, e.x, e.y + e.b * LIFT, soar(e.b) * (1 + (1 - q) * (got ? 0.6 : 0)), 0, () => {
    if (!front) { c.globalAlpha = 0.18; c.fillStyle = INK; c.beginPath(); c.ellipse(0, (e.b * LIFT) / soar(e.b), e.r, 9, 0, 0, 7); c.fill(); } c.globalAlpha = got ? q : 1; const ry = e.r * 0.62, a0 = front ? 0 : Math.PI, n = 9; c.lineCap = 'round';
    for (const [w, col] of [[15, INK], [8, '#ff8a3c'], [3.4, '#ffe45c']] as const) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.ellipse(0, 0, e.r + 4, ry, 0, a0, a0 + Math.PI); c.stroke(); }
    for (let i = 0; i <= n; i++) { const a = a0 + (i / n) * Math.PI, h = 11 + 8 * Math.abs(Math.sin(v.t * 11 + i * 2.1 + e.id)), x = Math.cos(a) * (e.r + 4), y = Math.sin(a) * ry; c.fillStyle = i % 2 ? '#ff5d3c' : '#ffb52e'; c.beginPath(); c.moveTo(x - 6, y); c.quadraticCurveTo(x - 7, y - h * 0.6, x + Math.sin(v.t * 9 + i) * 3, y - h - 5); c.quadraticCurveTo(x + 7, y - h * 0.6, x + 6, y); c.fill(); }
  });
}

/** A loudspeaker punching out of the wall. */
function amp(c: C2, v: View, race: Race, e: Ent, t: number) {
  const o = ampOut(e, t), f = ampX(e, t), dir = e.a < 0 ? 1 : -1, S = v.S, y = Y(v, e.y), h = (e.r + 3) * S, base = X(v, e.a < 0 ? e.lo : e.hi) - dir * 40 * S, tip = X(v, f), soon = o === 0 && ampOut(e, t + BEAT * 0.9) > 0.5, col = NEON[e.id % 5], hot = o > 0.5; c.save(); c.lineJoin = 'round';
  // Where it is about to strike
  if (soon || hot) { const far = X(v, e.x), a = hot ? 0.2 : 0.16 + 0.2 * thump(t); c.globalAlpha = a; c.fillStyle = hot ? '#fff' : '#ff4f6d'; c.fillRect(Math.min(base, far), y - h, Math.abs(far - base), h * 2); c.globalAlpha = 1; }
  c.fillStyle = '#241a4a'; c.strokeStyle = INK; c.lineWidth = 4.5 * S; c.beginPath(); c.rect(Math.min(base, tip - dir * 30 * S), y - h * 0.62, Math.abs(tip - dir * 30 * S - base), h * 1.24); c.fill(); c.stroke();
  c.strokeStyle = col; c.lineWidth = 4 * S; for (let i = 0; i < 9; i++) { const x = tip - dir * (52 + i * 26) * S; if ((x - base) * dir < 6 * S) break; c.beginPath(); c.moveTo(x, y - h * 0.5); c.lineTo(x - dir * 10 * S, y); c.lineTo(x, y + h * 0.5); c.stroke(); }
  c.translate(tip, y); c.scale(dir * S, S); const q = 1 + (o > 0.9 ? 0.07 : 0); c.scale(q, q); sprite(c, `amp${e.id % 5}${hot ? 'x' : ''}`, 96, 120, v.boil, (p) => { p.poly([[-40, -46], [-2, -48], [-2, 48], [-40, 46]], { f: col, lw: 4.4 }); p.blob(-20, -20, 12, 17, { f: INK, lw: 2 }); p.blob(-20, 22, 13, 19, { f: INK, lw: 2 }); p.blob(-18, -20, 6, 9, flat('#fff')); p.blob(-18, 22, hot ? 9 : 6, hot ? 13 : 9, flat(hot ? '#ff4f6d' : '#fff')); p.dot(-15, -19, 3.4); }); c.restore();
  if (o > 0.92) { c.save(); c.globalAlpha = 0.8; c.strokeStyle = '#fff'; c.lineWidth = 4 * S; c.lineCap = 'round'; for (const k of [-1, 0, 1]) { c.beginPath(); c.moveTo(tip + dir * 12 * S, y + k * 26 * S); c.lineTo(tip + dir * (30 + 8 * Math.random()) * S, y + k * 36 * S); c.stroke(); } c.restore(); }
}

/** A mirror shows your face. A doorway does not. */
function pane(c: C2, v: View, b: Look, race: Race, e: Ent) {
  const S = v.S, w = e.r * S, x = X(v, e.x), y = Y(v, e.y), me = race.me, h = 58 * S, d = e.y - me.y; if (y < -90 || y > v.H + 90) return; c.save(); c.lineJoin = 'round'; const post = (px: number) => { c.fillStyle = '#ffd45c'; c.strokeStyle = INK; c.lineWidth = 3.6 * S; c.beginPath(); c.roundRect(px - 7 * S, y - h - 4 * S, 14 * S, h + 18 * S, 5 * S); c.fill(); c.stroke(); };
  if (e.a) { // the way out: curtains drawn aside, and a carpet
    c.globalAlpha = 0.55; c.fillStyle = b.accent; quad(c, [[x - w * 0.62, y + 90 * S], [x + w * 0.62, y + 90 * S], [x + w * 0.62, y - 70 * S], [x - w * 0.62, y - 70 * S]]); c.fill(); c.globalAlpha = 1; for (const s of [-1, 1]) { c.fillStyle = '#e0305a'; c.strokeStyle = INK; c.lineWidth = 3 * S; c.beginPath(); c.moveTo(x + s * w, y - h); c.lineTo(x + s * w * 0.42, y - h); c.quadraticCurveTo(x + s * w * 0.62, y - h * 0.4, x + s * w * 0.86, y + 6 * S); c.lineTo(x + s * w, y + 6 * S); c.closePath(); c.fill(); c.stroke(); post(x + s * w); }
    c.strokeStyle = '#fff'; c.lineWidth = 6 * S; c.lineCap = 'round'; for (let i = 0; i < 2; i++) { const q = ((v.t * 1.6 + i * 0.5) % 1) * 90 * S; c.globalAlpha = 0.9; c.beginPath(); c.moveTo(x - 15 * S, y + 70 * S - q); c.lineTo(x, y + 56 * S - q); c.lineTo(x + 15 * S, y + 70 * S - q); c.stroke(); } c.restore(); return; }
  if (e.dead) { c.restore(); return; }
  c.fillStyle = b.dark ? '#8fb4ff' : '#bfe4ff'; c.strokeStyle = INK; c.lineWidth = 5 * S; c.beginPath(); c.rect(x - w, y - h, w * 2, h + 8 * S); c.fill(); c.stroke(); c.beginPath(); c.rect(x - w, y - h, w * 2, h + 8 * S); c.clip();
  // The reflection comes to meet whoever swims towards it.
  const near = Math.max(0, 1 - Math.max(0, d) / 900), rx = Math.max(x - w * 0.62, Math.min(x + w * 0.62, X(v, me.x))); if (d > -30) { c.save(); c.translate(rx, y - h * 0.32 + (1 - near) * 14 * S); const k = S * (0.72 + near * 0.4); c.scale(-k, k); c.rotate(Math.PI); c.globalAlpha = 0.85; drawSwimmer(c, { skin: me.skin, genome: me.genome, phase: me.phase, drive: me.drive, lean: me.lean, rush: 0, mood: near > 0.75 ? 'hurt' : 'go', t: v.t, boil: v.boil }); c.restore(); }
  c.globalAlpha = 0.65; c.fillStyle = '#fff'; const q = ((v.t * 0.35 + e.id * 0.37) % 1) * 3 - 1; for (const [o, ww] of [[0, 0.22], [0.34, 0.09]]) quad(c, [[x + (q + o) * w, y + 9 * S], [x + (q + o + ww) * w, y + 9 * S], [x + (q + o + ww + 0.3) * w, y - h], [x + (q + o + 0.3) * w, y - h]]), c.fill(); c.restore(); c.save(); c.lineJoin = 'round'; for (const s of [-1, 1]) post(x + s * w); c.fillStyle = '#ffd45c'; c.strokeStyle = INK; c.lineWidth = 3.4 * S; c.beginPath(); c.roundRect(x - w, y - h - 10 * S, w * 2, 13 * S, 5 * S); c.fill(); c.stroke(); c.restore();
}

// ------------------------------------------------------------------ dancing walls
/** Bars of an equaliser growing out of the banks. */
export function bars(c: C2, v: View, race: Race, b: Look, t: number) {
  const L = race.level, S = v.S; for (const z of L.zones) {
    if (z.k !== 'eq' || z.y1 < lowest(v) - 60 || z.y0 > highest(v) + 60) continue; const i0 = Math.max(0, Math.floor((lowest(v) - z.y0) / EQ_BAR) - 1), i1 = Math.min(Math.round((z.y1 - z.y0) / EQ_BAR) - 1, Math.ceil((highest(v) - z.y0) / EQ_BAR)); c.save(); c.lineJoin = 'round';
    for (let i = i0; i <= i1; i++) for (const s of [-1, 1]) { const y = z.y0 + (i + 0.5) * EQ_BAR, out = eqOut(z, s, y, t), w = 2 * L.hw(y); if (out <= 0.004) continue; const bank = at(s < 0 ? L.lo : L.hi, y), x0 = X(v, bank + s * 30), x1 = X(v, bank - s * out * w), yy = Y(v, y), hh = (EQ_BAR / 2 - 4) * S, col = NEON[Math.min(4, Math.floor(out * 7))]; c.fillStyle = col; c.strokeStyle = b.line; c.lineWidth = 4.4 * S; c.beginPath(); c.roundRect(Math.min(x0, x1), yy - hh, Math.abs(x1 - x0), hh * 2, 10 * S); c.fill(); c.stroke(); c.globalAlpha = 0.35; c.fillStyle = '#fff'; c.beginPath(); c.roundRect(Math.min(x0, x1) + 5 * S, yy - hh + 5 * S, Math.max(0, Math.abs(x1 - x0) - 10 * S), 10 * S, 5 * S); c.fill(); c.globalAlpha = 1;
      if (n2(i, s + 5) < 0.3 && out > 0.1) put(c, v, bank - s * (out * w - 26), y, 1, 0, () => sprite(c, 'eqface' + (i % 2), 50, 40, v.boil, (p) => { eyesOn(p, 0, -3, 8, 5.4, -s); if (i % 2) p.blob(0, 11, 5, 4, { f: '#7a1f5d', lw: 2 }); else p.line([[-7, 9], [0, 13], [7, 9]], 2.6); })); }
    c.restore();
  }
}

// ------------------------------------------------------------------ traffic
const PAINT = ['#ff5d6c', '#4aa8ff', '#8ee06a', '#ff9ad0', '#fff6e6', '#b78bff'];
export function cars(c: C2, v: View, race: Race, t: number) {
  const S = race.stunts!, half = v.W / v.S / 2 + 120; race.level.traffic(lowest(v) - 130, highest(v) + 130, t, (q) => {
    if (Math.abs(q.x - v.camX) > half) return; const w = S.wrecks.get(q.id); if (w) { const a = race.t - w[0]; if (a > 1.1) return; put(c, v, q.x + w[1] * a * 420, q.y + a * 260, 1 + Math.sin(a * 2.8) * 0.8, a * 11 * w[1], () => car(c, q, v.boil)); return; }
    c.save(); c.globalAlpha = Math.max(0, q.on); put(c, v, q.x, q.y, 0.9 + 0.1 * q.on, q.a, () => { c.fillStyle = 'rgba(18,8,40,.35)'; c.beginPath(); c.roundRect(-q.w - 2, -q.l + 6, q.w * 2 + 9, q.l * 2 + 2, 14); c.fill(); if (!q.round || q.v < 0) { c.save(); c.globalAlpha *= 0.26; c.fillStyle = '#fff3b0'; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * q.w * 0.6, -q.l); c.lineTo(s * q.w * 0.6 - 26, -q.l - 130); c.lineTo(s * q.w * 0.6 + 26, -q.l - 130); c.fill(); } c.restore(); } c.translate(0, Math.sin(v.t * 21 + q.id) * 0.9); car(c, q, v.boil); if (q.k === 'ambulance') { const on = Math.floor(v.t * 7) % 2; for (const s of [-1, 1]) { c.fillStyle = (s > 0) === !!on ? '#4aa8ff' : '#ff5d6c'; c.beginPath(); c.arc(s * 10, -14, 9, 0, 7); c.fill(); c.globalAlpha = 0.3; c.beginPath(); c.arc(s * 10, -14, 30, 0, 7); c.fill(); c.globalAlpha = 1; } } }); c.restore();
  });
}
function car(c: C2, q: Car, boil: number) {
  const [w, l] = SIZE[q.k], col = PAINT[q.id % PAINT.length]; sprite(c, `car${q.k}${q.k === 'mini' || q.k === 'van' || q.k === 'ramp' ? q.id % PAINT.length : ''}`, w * 2 + 26, l * 2 + 40, boil + q.id, (p) => {
    const body = (f: string) => p.shape([[-w, l * 0.9], [-w, -l * 0.5], [-w * 0.8, -l * 0.97], [0, -l * 1.02], [w * 0.8, -l * 0.97], [w, -l * 0.5], [w, l * 0.9], [w * 0.5, l], [-w * 0.5, l]], { f, lw: 3.8 }), eyes = (y: number, r = 7) => { for (const s of [-1, 1]) { p.blob(s * w * 0.55, y, r, r * 1.05, { f: '#fff', lw: 2.4 }); p.dot(s * w * 0.55, y - 2, r * 0.45); } }, glass = (y0: number, y1: number, k = 0.76) => p.shape([[-w * k, y1], [-w * k * 0.86, y0], [w * k * 0.86, y0], [w * k, y1]], { f: '#b9e8ff', lw: 2.8 });
    for (const s of [-1, 1]) for (const y of [-l * 0.56, l * 0.56]) p.poly([[s * w * 0.86, y - 9], [s * w * 1.13, y - 9], [s * w * 1.13, y + 9], [s * w * 0.86, y + 9]], { f: INK, lw: 2 });
    if (q.k === 'mini') { body(col); p.line([[0, -l * 0.9], [0, l * 0.9]], 7, '#fff'); glass(-l * 0.32, -l * 0.02); glass(l * 0.62, l * 0.4, 0.6); eyes(-l * 0.74); p.line([[-8, -l * 0.56], [0, -l * 0.5], [8, -l * 0.56]], 2.4); }
    else if (q.k === 'taxi') { body('#ffc93c'); for (let i = 0; i < 6; i++) p.c.fillStyle = i % 2 ? INK : '#fff', p.c.fillRect(-w * 0.9 + i * w * 0.3, l * 0.16, w * 0.3, 8); glass(-l * 0.34, -l * 0.06); glass(l * 0.66, l * 0.42, 0.62); p.poly([[-15, -4], [15, -4], [15, 9], [-15, 9]], { f: '#fff', lw: 2.4 }); p.c.fillStyle = INK; p.c.font = `10px ${DISPLAY}`; p.c.textAlign = 'center'; p.c.fillText('TAXI', 0, 6); eyes(-l * 0.76); }
    else if (q.k === 'van') { body(col); glass(-l * 0.62, -l * 0.36, 0.8); p.poly([[-w * 0.72, -l * 0.22], [w * 0.72, -l * 0.22], [w * 0.72, l * 0.8], [-w * 0.72, l * 0.8]], { f: '#fff6e6', lw: 2.6 }); p.blob(0, l * 0.28, 13, 9, { f: '#ff8a3c', lw: 2.4 }); p.line([[-13, l * 0.28], [-20, l * 0.28 - 7], [-20, l * 0.28 + 7], [-13, l * 0.28]], 2.4); eyes(-l * 0.82, 6); }
    else if (q.k === 'ramp') { body(col); glass(-l * 0.8, -l * 0.6, 0.82); eyes(-l * 0.9, 6); p.poly([[-w * 0.9, -l * 0.5], [w * 0.9, -l * 0.5], [w * 0.9, l * 0.98], [-w * 0.9, l * 0.98]], { f: '#ffe45c', dots: '#ffb52e', lw: 3.4 }); for (const y of [0.76, 0.42, 0.08, -0.26]) p.poly([[-w * 0.6, l * y], [0, l * (y - 0.17)], [w * 0.6, l * y], [w * 0.6, l * (y + 0.1)], [0, l * (y - 0.07)], [-w * 0.6, l * (y + 0.1)]], { f: '#ff5d3c', lw: 2 }); }
    else if (q.k === 'bus') { body('#4fc9b0'); glass(-l * 0.88, -l * 0.7, 0.86); for (const y of [-0.5, -0.08, 0.34]) p.poly([[-w * 0.66, l * y], [w * 0.66, l * y], [w * 0.66, l * (y + 0.28)], [-w * 0.66, l * (y + 0.28)]], { f: '#a8f0e0', lw: 2.4 }); p.line([[-w * 0.9, l * 0.76], [w * 0.9, l * 0.76]], 7, '#ffe45c'); eyes(-l * 0.94, 6); }
    else { body('#ffffff'); glass(-l * 0.6, -l * 0.34, 0.8); p.line([[-w * 0.94, l * 0.72], [w * 0.94, l * 0.72]], 7, '#ff5d6c'); p.line([[0, l * 0.12], [0, l * 0.56]], 9, '#ff5d6c'); p.line([[-13, l * 0.34], [13, l * 0.34]], 9, '#ff5d6c'); eyes(-l * 0.8, 6); }
  });
}

// ------------------------------------------------------------------ Josiane
/** Nobody has ever seen all of her. `o`: how far her mouth is open, from 0 to 1. */
export function josiane(c: C2, v: View, race: Race) {
  const f = race.stunts?.fish; if (!f) return; const me = race.me, y = Y(v, f.y), S = v.S; if (y > v.H + 620 * S) return; const lunge = f.lunge < 0 ? 1 : f.lunge < WIND ? 1 - f.lunge / WIND : 0, o = f.full > 0 ? 0.16 + 0.12 * Math.abs(Math.sin(v.t * 13)) : Math.max(0.12, (0.34 + 0.12 * Math.sin(v.t * 3) + 0.62 * lunge) * (1 - Math.min(1, f.bite * 1.5))), sh = lunge > 0 && f.lunge > 0 ? Math.sin(v.t * 60) * 3 : 0;
  c.save(); c.translate(X(v, f.x) + sh * S, y); c.scale(S * 1.18, S * 1.18); const p = new Pen(c, 5, v.boil, INK, 1.6), body = '#4a3a92', dark = '#35286e', wag = Math.sin(v.t * 7) * 0.16;
  // Tail and fins first, then the bulk
  c.save(); c.translate(0, 330); c.rotate(wag); p.shape([[-20, -30], [-84, 90], [-30, 74], [0, 104], [30, 74], [84, 90], [20, -30]], { f: '#ff5f8a', lw: 5 }); c.restore(); for (const s of [-1, 1]) { c.save(); c.translate(s * 146, 190); c.rotate(s * (0.4 + Math.sin(v.t * 9) * 0.25)); p.shape([[0, -24], [s * 92, 10], [s * 76, 40], [s * 84, 66], [0, 40]], { f: '#ff5f8a', lw: 5 }); c.restore(); }
  p.blob(0, 176, 176, 186, { f: body, dots: dark, dr: 2.2, lw: 6, n: 14, w: 0.03 }); for (const [x, yy, r] of [[-70, 250, 20], [54, 290, 26], [90, 214, 14], [-24, 310, 13], [-112, 190, 12]]) p.blob(x, yy, r, r * 0.8, { f: '#6a55c0', s: false });
  // The mouth: far too many teeth
  const H = 34 + o * 96, top = 34; p.blob(0, top, 158, H + 24, { f: '#6a55c0', lw: 6, n: 14, w: 0.02 }); const m = p.blob(0, top, 134, H, { f: '#6b1230', lw: 5, n: 14, w: 0.02 }); c.save(); c.clip(m); p.blob(0, top + H * 0.78, 74, H * 0.62, { f: '#ff7a9c', lw: 4 }); p.line([[0, top + H * 0.4], [0, top + H]], 4); c.restore();
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { const a = (i - 4) / 4.6, x = Math.sin(a * 1.35) * 134, e = Math.sqrt(Math.max(0.02, 1 - (x / 134) ** 2)) * H, l = (22 + 16 * n2(i, s + 3)) * (0.5 + o * 0.7), b = top + s * e; p.poly([[x - 12, b + s * 5], [x + 12, b + s * 5], [x + (n2(i, 9) - 0.5) * 9, b - s * l]], { f: '#fffbe8', lw: 3 }); }
  // Eyes that never leave the player
  const look = Math.max(-1, Math.min(1, (me.x - f.x) / 160)); for (const s of [-1, 1]) { const ex = s * 104, ey = 122 + H * 0.2; p.blob(ex, ey, 43, 46, { f: '#fff', lw: 5 }); p.dot(ex + look * 14, ey - 16, 17); p.dot(ex + look * 14 - 5, ey - 22, 5, '#fff'); p.line([[ex - s * 40, ey - 34 + lunge * 16], [ex + s * 34, ey - 52 - lunge * 8]], 11, INK); }
  if (f.full > 0) for (const s of [-1, 1]) p.blob(s * 150, 110 + Math.sin(v.t * 13) * 10, 34, 40, { f: body, lw: 5 });
  // Her lamp
  const [lx, ly] = bulb(v.t); p.limb([[0, 118], [-40 + lx * 0.2, 0], [lx * 0.6, -120], [lx, ly]], 8, '#6a55c0', 3.4); c.restore(); lamp(c, v, f.x + lx * 1.18, f.y - ly * 1.18);
}
const bulb = (t: number) => [Math.sin(t * 1.7) * 46, -176 - Math.sin(t * 2.3) * 14];
/** In the dark, the lamp still shows. So do her eyes. */
export function glow(c: C2, v: View, race: Race) { const f = race.stunts?.fish; if (!f) return; const [x, y] = bulb(v.t); lamp(c, v, f.x + x * 1.18, f.y - y * 1.18); for (const s of [-1, 1]) put(c, v, f.x + s * 122, f.y - 170, 1, 0, () => { c.fillStyle = '#fff'; c.beginPath(); c.ellipse(0, 0, 26, 30, 0, 0, 7); c.fill(); c.fillStyle = INK; c.beginPath(); c.arc(0, -10, 12, 0, 7); c.fill(); }); }
export function lamp(c: C2, v: View, x: number, y: number) { put(c, v, x, y, 1 + Math.sin(v.t * 9) * 0.06, 0, () => { c.fillStyle = 'rgba(125,255,208,.16)'; for (const r of [120, 80, 48]) { c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); } sprite(c, 'lamp', 70, 70, v.boil, (p) => { p.blob(0, 0, 23, 24, { f: '#7dffd0', lw: 4 }); p.blob(-6, -7, 7, 8, flat('#fff')); }); }); }

/** The other end of Josiane, wide open, right across the track. */
export function maw(c: C2, v: View, race: Race, front: boolean) {
  const L = race.level; for (const z of L.zones) {
    if (z.k !== 'belly' || z.y0 < lowest(v) - 420 || z.y0 > highest(v) + 260) continue; const y = z.y0, lo = at(L.lo, y), hi = at(L.hi, y), w = hi - lo, cx = (lo + hi) / 2, S = v.S, open = 0.5 + 0.5 * Math.sin(v.t * 3); c.save(); const p = new Pen(c, 9, v.boil, INK, 1.4);
    if (!front) { c.fillStyle = '#6b1230'; quad(c, strip(v, race, y - 30, y + 330)); c.save(); c.globalAlpha = 0.92; c.fill(); c.restore(); put(c, v, cx, y + 120, 1, 0, () => { p.shape([[-w * 0.3, -150], [-w * 0.36, 30], [-w * 0.2, 130], [0, 150 + open * 14], [w * 0.2, 130], [w * 0.36, 30], [w * 0.3, -150]], { f: '#ff7a9c', lw: 5 }); p.line([[0, -140], [0, 90]], 5, '#c8344f'); }); c.restore(); continue; }
    put(c, v, cx, y, 1, 0, () => {
      const R = w / 2; for (const s of [-1, 1]) p.shape([[s * (R + 150), 130], [s * (R - 26), 66], [s * (R - 34), -120], [s * (R - 8), -250], [s * (R + 150), -300]], { f: '#4a3a92', dots: '#35286e', dr: 2.2, lw: 6 }); // corners of the lips
      for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const yy = 48 - i * 56, l = 40 + 20 * n2(i, s + 6); p.poly([[s * (R - 24), yy + 21], [s * (R - 24), yy - 21], [s * (R - 24 - l), yy + 5]], { f: '#fffbe8', lw: 3.4 }); }
      for (const s of [-1, 1]) { p.blob(s * (R + 46), -150, 47, 50, { f: '#fff', lw: 5.4 }); p.dot(s * (R + 46) - s * 13, -130, 18); p.dot(s * (R + 46) - s * 18, -137, 5, '#fff'); p.line([[s * (R + 4), -206], [s * (R + 92), -186]], 12); }
    }); c.restore();
  }
}

// ------------------------------------------------------------------ mirrors
/** The double, on the other side of the mirror. */
export function double(c: C2, v: View, race: Race) {
  const w = race.stunts!.twin, me = race.me, z = race.level.zone('mirror', me.y); if (!z || me.dig > 0) return; const cx = race.level.cx(me.y), S = v.S; c.save(); c.strokeStyle = '#fff'; c.globalAlpha = 0.5; c.lineWidth = 3 * S; c.setLineDash([12 * S, 12 * S]); c.lineDashOffset = v.t * 40 * S; c.beginPath(); for (let y = me.y - 260; y <= me.y + 620; y += 40) { const x = X(v, race.level.cx(y)); if (y === me.y - 260) c.moveTo(x, Y(v, y)); else c.lineTo(x, Y(v, y)); } c.stroke(); c.restore();
  if (!w.on) return; const k = S * v.fat * 1.16 * Math.min(1, 0.4 + w.since * 2.4); c.save(); c.translate(X(v, w.x), Y(v, w.y)); c.fillStyle = 'rgba(196,255,240,.42)'; c.beginPath(); c.arc(0, 4 * k, 34 * k, 0, 7); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 3.4 * k; c.setLineDash([9 * k, 7 * k]); c.lineDashOffset = -v.t * 30; c.stroke(); c.setLineDash([]); c.scale(-k, k); if (me.twirl) c.rotate(me.twirl); c.globalAlpha = 0.86; drawSwimmer(c, { skin: me.skin, genome: me.genome, phase: me.phase, drive: me.drive, lean: me.lean, rush: me.rush, mood: 'happy', t: v.t, boil: v.boil }); c.restore(); void cx;
}
/** Curtains of light where a rule begins or ends. */
export function portals(c: C2, v: View, race: Race) {
  const L = race.level, S = v.S; for (const z of L.zones) { if (z.k !== 'flip' && z.k !== 'mirror') continue; for (const y of [z.y0, z.y1]) {
    if (y < lowest(v) - 40 || y > highest(v) + 40) continue; const a = X(v, at(L.lo, y)), b = X(v, at(L.hi, y)), yy = Y(v, y), col = z.k === 'flip' ? ['#ff9ad0', '#fff'] : ['#7dffe0', '#fff']; c.save(); c.lineCap = 'round'; for (let k = 0; k < 3; k++) { c.globalAlpha = 0.85 - k * 0.22; c.strokeStyle = col[k % 2]; c.lineWidth = (13 - k * 3) * S; c.beginPath(); for (let i = 0; i <= 14; i++) { const x = a + ((b - a) * i) / 14, q = yy + (Math.sin(i * 1.3 + v.t * 7 + k * 2) * 8 - k * 15) * S; if (i) c.lineTo(x, q); else c.moveTo(x, q); } c.stroke(); } c.restore();
    put(c, v, L.cx(y), y + 6, 1.1 + Math.sin(v.t * 6) * 0.06, 0, () => sprite(c, 'gate' + z.k, 110, 80, v.boil, (p) => { p.blob(0, 0, 40, 30, { f: col[0], lw: 4 }); if (z.k === 'flip') for (const s of [-1, 1]) p.poly([[s * 28, 0], [s * 10, -14], [s * 10, 14]], { f: '#fff', lw: 2.8 }); else for (const s of [-1, 1]) { p.blob(s * 13, -2, 8.6, 10, { f: '#fff', lw: 2.6 }); p.dot(s * 13 - 2.6, -3, 1.6); p.dot(s * 13 + 2.6, -3, 1.6); } p.line([[0, -22], [0, 22]], 3.4); }));
  } }
}

// ------------------------------------------------------------------ up in the air
/** Shadow of somebody in flight. */
export function shadow(c: C2, v: View, r: Racer) { put(c, v, r.x, r.y, v.fat, 0, () => { c.globalAlpha = 0.34; c.fillStyle = INK; c.beginPath(); c.ellipse(0, 6, 26 - r.z * 0.05, 17 - r.z * 0.035, 0, 0, 7); c.fill(); }); }
/** Whatever hangs above the racers’ heads. */
export function above(c: C2, v: View, race: Race, vis: Ent[], t: number) {
  for (const e of vis) { if (e.k === 'hoop') hoop(c, v, e, t, true); else if (e.k === 'coin' && e.b && !e.dead) coin(c, v, e, e.b, race); else if (e.k === 'juggle') { const z = jugZ(e, t); put(c, v, e.x, e.y + z * LIFT, (e.r / 34) * soar(z * 1.3), t * 3 + e.id, () => sprite(c, 'jug' + (e.id % 3), 84, 84, v.boil + e.id, (p) => { const col = ['#ff5d6c', '#4aa8ff', '#8ee06a'][e.id % 3]; const q = p.blob(0, 0, 34, 34, { f: '#fff', lw: 4, w: 0.02 }); p.clip(q, () => { for (let i = 0; i < 3; i++) { const a = (i * Math.PI * 2) / 3; p.poly([[0, 0], [Math.cos(a) * 60, Math.sin(a) * 60], [Math.cos(a + 1.05) * 60, Math.sin(a + 1.05) * 60]], { f: col, lw: 2.6 }); } }); p.blob(0, 0, 9, 9, { f: '#ffc93c', lw: 2.6 }); })); } else if (e.k === 'radar') radar(c, v, race, e); }
}
function radar(c: C2, v: View, race: Race, e: Ent) { const L = race.level, x = Math.min(at(L.hi, e.y) + 10, v.camX + v.W / v.S / 2 - 40); put(c, v, x, e.y + 30, 1.05, 0, () => sprite(c, 'radar', 90, 130, v.boil, (p) => { p.line([[0, 58], [0, 14]], 8); p.poly([[-26, -34], [26, -34], [26, 20], [-26, 20]], { f: '#c8d2e0', lw: 4 }); p.blob(-4, -12, 14, 14, { f: INK, lw: 3 }); p.blob(-4, -12, 7, 7, flat('#8fe3ff')); p.dot(16, -24, 4, '#ff4f4f'); p.line([[-18, 9], [18, 9]], 3); })); }
