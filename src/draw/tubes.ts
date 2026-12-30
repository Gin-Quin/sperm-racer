// The tubes: carpets of lashes that carry everybody along, those who live there, the big sleeper they walk around, the squeezing muscles and the timekeeper.
// Warm colours go your way, cold ones come at you: that is all anybody needs to read at full speed.
import { at, barrier, laneRun, SIZE, type Ent, type Folk, type Zone } from '../level';
import type { Race } from '../race';
import { LIMIT } from '../stunts';
import type { Look } from '../world';
import { DISPLAY, INK, Pen, sprite, type C2, type P } from './ink';
import { eyesOn } from './themes';
import { highest, lowest, put, X, Y, type View } from './things';

const TAU = Math.PI * 2, mod = (a: number, n: number) => ((a % n) + n) % n;
/** Floor, lashes and arrows of the lanes that go your way, then of those that do not. */
const CARPET = (b: Look) => (b.dark ? [['#93407f', '#e58abf', '#ffd3ea'], ['#363c98', '#7f8ff0', '#c9d3ff']] : [['#ffb5ae', '#ef7f8b', '#ffffff'], ['#aab9fb', '#7488e6', '#ffffff']]);
/** The arrowhead that says which way a lane goes. */
const arrow = (c: C2) => { c.beginPath(); c.moveTo(0, -20); c.quadraticCurveTo(12, -4, 19, 12); c.quadraticCurveTo(6, 4, 0, 4); c.quadraticCurveTo(-6, 4, -19, 12); c.quadraticCurveTo(-12, -4, 0, -20); c.fill(); };

// ------------------------------------------------------------------ floors
/** Lanes of lashes, beating in waves towards wherever the lane goes. */
export function tube(c: C2, v: View, race: Race, z: Zone, b: Look, t: number) {
  const L = race.level, a = Math.max(z.y0, lowest(v) - 60), e = Math.min(z.y1, highest(v) + 60), S = v.S, K = z.lanes.length, col = CARPET(b), vs = z.lanes.map((q) => q.v * laneRun(q, t)[1]), ways = vs.map((q) => (q > 0 ? 0 : 1)); if (e <= a) return;
  const across = (y: number, u: number) => { const lo = at(L.lo, y); return X(v, lo + (at(L.hi, y) - lo) * u); }, border = (k: number) => (k <= 0 ? 0 : k >= K ? 1 : z.n ? k / K : 0.05 + (0.9 * k) / K); // `n`: walls stand between the lanes
  const stroke = (u: number, w: number, s: string, alpha: number, dash: number[], wave = 0) => { const n = dash[0] + dash[1]; c.globalAlpha = alpha; c.strokeStyle = s; c.lineWidth = w * S; c.setLineDash(dash.map((q) => q * S)); c.lineDashOffset = mod(a, n) * S; c.beginPath(); for (let y = a; ; y += 40) { const q = Math.min(y, e), x = across(q, u) + Math.sin(q / 47 + u * 20) * wave * S; if (y === a) c.moveTo(x, Y(v, q)); else c.lineTo(x, Y(v, q)); if (q >= e) break; } c.stroke(); };
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
  for (let k = 0; k < K; ) { // neighbours that go the same way share one carpet
    let n = k; while (n < K && ways[n] === ways[k]) n++; const l: P[] = [], r: P[] = [], [floor, lash] = col[ways[k]], dir = ways[k] ? -1 : 1, u0 = border(k), u1 = border(n);
    for (let y = a; ; y += 40) { const q = Math.min(y, e); l.push([across(q, u0), Y(v, q)]); r.push([across(q, u1), Y(v, q)]); if (q >= e) break; }
    c.globalAlpha = 1; c.beginPath(); [...l, ...r.reverse()].forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fillStyle = floor; c.fill();
    c.beginPath(); for (let i = Math.ceil(a / 42); i * 42 < e; i++) { const y = i * 42, x0 = at(L.lo, y), w = at(L.hi, y) - x0, xa = x0 + w * u0 + 16, xb = x0 + w * u1 - 14; for (let x = xa + (i % 2) * 15; x < xb; x += 30) { if (Math.abs(x - v.camX) * S > v.W / 2 + 20) continue; const q = Math.sin(y * 0.021 - dir * t * 7 + x * 0.012), px = X(v, x), py = Y(v, y); c.moveTo(px, py); c.quadraticCurveTo(px + 5 * S, py - dir * 8 * S, px + (3 + q * 7) * S, py - dir * (14 + q * 8) * S); } }
    c.strokeStyle = lash; c.lineWidth = 4.4 * S; c.globalAlpha = 0.6; c.stroke(); k = n;
  }
  // A thread between two lanes of the same way. Between two ways, a plump seam with holes to slip through.
  for (let k = 1; k < K; k++) if (ways[k] === ways[k - 1]) stroke(border(k), 4, col[ways[k]][2], 0.55, [5, 27], 3); else { stroke(border(k), 18, INK, 1, [58, 72], 4); stroke(border(k), 10, '#ffe45c', 1, [58, 72], 4); }
  c.setLineDash([]);
  for (let k = 0; k < K; k++) { const s = vs[k], run = mod(s * 0.5 * t, 420); for (let y = Math.floor((a - run) / 420) * 420 + run + 130 * (k % 2); y < e; y += 420) { const i = y - z.y0; if (i < 60 || y > z.y1 - 60) continue; put(c, v, at(z.lanes[k].xs, i), y, s > 700 ? 1.6 : 1.3, s > 0 ? 0 : Math.PI, () => { c.globalAlpha = s > 700 ? 0.9 : 0.6; c.fillStyle = s > 700 ? '#ffe45c' : col[ways[k]][2]; arrow(c); }); } }
  // A fringe at each end, combed by the flow
  for (const y of [z.y0 + 14, z.y1 - 14]) { if (y < a - 60 || y > e + 60) continue; const n = K * 3; for (let i = 0; i < n; i++) { const x0 = across(y, i / n), x1 = across(y, (i + 1) / n), w = (x1 - x0) / 2, up = (ways[Math.floor(i / 3)] ? 1 : -1) * (46 + 7 * Math.sin(t * 4 + i)) * S; c.globalAlpha = 1; c.fillStyle = i % 2 ? '#ffc4da' : '#ff9ec4'; c.strokeStyle = INK; c.lineWidth = 3.4 * S; c.beginPath(); c.moveTo(x0, Y(v, y)); c.bezierCurveTo(x0 + w * 0.2, Y(v, y) + up * 1.3, x1 - w * 0.2, Y(v, y) + up * 1.3, x1, Y(v, y)); c.quadraticCurveTo(x0 + w, Y(v, y) - up * 0.25, x0, Y(v, y)); c.fill(); c.stroke(); } }
  c.restore();
}
const around = (z: Zone) => { const wide = ((z.y1 - z.y0) / 2 - z.r) * 2; return { cy: (z.y0 + z.y1) / 2, wide, R: z.r - wide / 2 }; };
/** The way round the sleeper. Two big arrows part well before her: left or right, never straight on. */
export function ringway(c: C2, v: View, z: Zone, b: Look, t: number) {
  const col = CARPET(b), { cy, wide, R } = around(z), S = v.S, x = X(v, z.x), y = Y(v, cy), out = z.v > 0 ? 1 : -1; c.save();
  for (const side of [1, -1]) { c.strokeStyle = col[side === out ? 0 : 1][0]; c.lineWidth = (wide + 26) * S; c.beginPath(); c.arc(x, y, z.r * S, side > 0 ? -Math.PI / 2 : Math.PI / 2, side > 0 ? Math.PI / 2 : Math.PI * 1.5); c.stroke(); }
  c.lineCap = 'round'; const n = Math.round((TAU * z.r) / 42); for (const side of [1, -1]) { c.beginPath(); for (let i = 0; i < n; i++) { const a = (i / n) * TAU; if (Math.cos(a) * side <= 0) continue; for (let r = R + 14 + (i % 2) * 14; r < R + wide; r += 30) { const q = Math.sin(i * 0.9 - Math.sign(z.v) * t * 7 + r * 0.02), g = Math.sign(z.v) * (14 + q * 8), px = X(v, z.x + r * Math.cos(a)), py = Y(v, cy + r * Math.sin(a)); if (px < -20 || px > v.W + 20 || py < -20 || py > v.H + 20) continue; c.moveTo(px, py); c.lineTo(px - Math.sin(a) * g * S, py - Math.cos(a) * g * S); } } c.strokeStyle = col[side === out ? 0 : 1][1]; c.lineWidth = 4.4 * S; c.globalAlpha = 0.6; c.stroke(); }
  for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU + z.v * 0.5 * t; put(c, v, z.x + z.r * Math.cos(a), cy + z.r * Math.sin(a), 1.3, -a + (out > 0 ? 0 : Math.PI), () => { c.globalAlpha = 0.6; c.fillStyle = col[Math.cos(a) * out > 0 ? 0 : 1][2]; arrow(c); }); }
  // Seen from below, on the floor, in the player's way
  put(c, v, z.x, cy, 1, 0, () => { c.globalAlpha = 1; c.lineJoin = 'round'; for (const s of [-1, 1]) { const a0 = 1.02, r = R + wide * 0.52, ex = s * Math.cos(a0) * r, ey = Math.sin(a0) * r, path = () => { c.beginPath(); c.moveTo(s * 20, R + wide + 40); c.quadraticCurveTo(s * 26, R + wide * 0.62, ex, ey); }, head = () => { c.save(); c.translate(ex, ey); c.rotate(s * (Math.PI / 2 - a0 + 0.42)); c.scale(2.2, 2.2); arrow(c); c.restore(); };
    const f = s === out ? '#ffe45c' : '#8fa2ff'; path(); c.strokeStyle = INK; c.lineWidth = 30; c.stroke(); c.fillStyle = INK; c.save(); c.translate(ex, ey); c.rotate(s * (Math.PI / 2 - a0 + 0.42)); c.scale(2.7, 2.7); arrow(c); c.restore(); path(); c.strokeStyle = f; c.lineWidth = 19; c.stroke(); c.fillStyle = f; head(); } });
  c.restore();
}

// ------------------------------------------------------------------ the big sleeper
/** A gland, sound asleep right in the middle, as wide as the island itself: solid from edge to edge, so that nobody hopes to cross. */
export function gland(c: C2, v: View, race: Race) {
  for (const z of race.level.zones) {
    if (z.k !== 'gland' || z.y1 < lowest(v) || z.y0 > highest(v)) continue; const { cy, R } = around(z), k = 100 / R, sleep = Math.sin(v.t * 1.7);
    put(c, v, z.x, cy, (1 / k) * (1 + sleep * 0.008), 0, () => {
      const p = new Pen(c, 31, v.boil, INK, 0.7 * k), lw = (n: number) => n * k;
      c.fillStyle = 'rgba(18,8,40,.4)'; c.beginPath(); c.arc(5, 8, 104, 0, 7); c.fill();
      // A thick quilted rim, all the way round
      for (let i = 0; i < 22; i++) { const a = (i / 22) * TAU + 0.07; p.blob(Math.cos(a) * 88, Math.sin(a) * 88, 14.5, 14.5, { f: i % 2 ? '#ff6f9f' : '#ffd0e0', lw: lw(6), off: lw(1.3), w: 0.02 }); }
      p.blob(0, 0, 84, 84, { f: '#f0588e', lw: lw(6), off: lw(1.3), n: 18, w: 0.008 }); p.blob(-2, -4, 75, 74, { f: '#ff7dab', s: false, n: 18, w: 0.008 }); p.blob(-6, -10, 59, 56, { f: '#ff9ec2', s: false, n: 16, w: 0.01 });
      for (const [x, y, r] of [[-58, 30, 8], [56, 34, 10], [62, -8, 6], [-66, 2, 5], [40, 54, 5]]) p.blob(x, y, r, r * 0.9, { f: '#f0588e', s: false });
      p.shape([[-58, -26], [-44, -50], [-26, -60], [-38, -46], [-50, -24]], { f: '#ffe0ec', s: false });
      // Fast asleep
      for (const s of [-1, 1]) { p.line([[s * 40, -8], [s * 26, 0 + sleep], [s * 12, -8]], lw(8)); for (const q of [0, 1, 2]) p.line([[s * (17 + q * 9), -4 + (q === 1 ? 3 : 0)], [s * (17 + q * 10), 3 + (q === 1 ? 3 : 0)]], lw(4.6)); p.blob(s * 44, 13, 10, 6.5, { f: '#ff5d8f', s: false, a: 0.7 }); }
      p.blob(0, 22, 7 + sleep * 2, 6 + sleep * 3, { f: '#7a1f4d', lw: lw(5) }); const drip = 7 + 5 * (sleep + 1); p.blob(12 + drip * 0.6, 14 - drip * 0.3, drip, drip, { f: '#d6f4ff', a: 0.75, lw: lw(3.4) });
      // Nightcap
      p.shape([[-50, -34], [-34, -66], [6, -84], [50, -74], [74, -44], [66, -36], [48, -50], [44, -34]], { f: '#5a6be8', lw: lw(6) }); for (const [x, y] of [[-20, -56], [12, -66], [22, -48], [48, -62]]) p.star(x, y, 5.5, { f: '#ffe45c', s: false }); p.shape([[-56, -30], [-50, -41], [0, -46], [46, -41], [52, -30], [0, -34]], { f: '#fff6e6', lw: lw(5) }); p.blob(73, -38, 9.5, 9.5, { f: '#fff6e6', lw: lw(5) });
      // Her sign, for those who still wonder
      p.line([[0, 52], [0, 90]], lw(13)); p.poly([[-37, 49], [37, 47], [36, 77], [-36, 78]], { f: '#ffe45c', lw: lw(6), off: lw(1.3) }); for (const s of [-1, 1]) p.poly([[s * 31, 62.5], [s * 17, 52], [s * 17, 58.5], [s * 4, 58.5], [s * 4, 66.5], [s * 17, 66.5], [s * 17, 73]], { f: INK, s: false });
      c.font = `22px ${DISPLAY}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; for (let i = 0; i < 3; i++) { const f = mod(v.t * 0.33 + i / 3, 1); c.save(); c.globalAlpha = Math.min(1, 3 * f, 3 * (1 - f)); c.translate(18 + f * 40 + Math.sin(f * 9) * 4, 8 - f * 74); c.scale(0.5 + f * 0.8, 0.5 + f * 0.8); c.strokeStyle = INK; c.lineWidth = 5; c.strokeText('Z', 0, 0); c.fillStyle = '#fff'; c.fillText('Z', 0, 0); c.restore(); }
    });
  }
}

// ------------------------------------------------------------------ the locals
const WARM = ['#fff0dc', '#ffb7a0', '#ffd98a', '#ffc4da'], COLD = ['#a9b8ff', '#c3a9ff', '#8fd0f5', '#b5c6ff'];
export function folk(c: C2, v: View, race: Race, t: number) {
  const S = race.stunts!, half = v.W / v.S / 2 + 120; race.level.traffic(lowest(v) - 130, highest(v) + 130, t, (q) => {
    if (Math.abs(q.x - v.camX) > half) return; const w = S.wrecks.get(q.id); if (w) { const a = race.t - w[0]; if (a > 1.1) return; put(c, v, q.x + w[1] * a * 420, q.y + a * 260, 1 + Math.sin(a * 2.8) * 0.8, a * 11 * w[1], () => someone(c, q, v.boil)); return; }
    c.save(); c.globalAlpha = Math.max(0, q.on); put(c, v, q.x, q.y, 0.9 + 0.1 * q.on, q.a, () => {
      c.fillStyle = 'rgba(18,8,40,.32)'; c.beginPath(); c.ellipse(4, 7, q.w + 3, q.l + 2, 0, 0, 7); c.fill();
      // Whoever comes at you pushes a wave ahead.
      if (q.v < 0) { c.save(); c.strokeStyle = '#fff'; c.lineCap = 'round'; for (let i = 0; i < 3; i++) { const f = mod(v.t * 1.5 + i / 3 + q.id * 0.37, 1); c.globalAlpha = q.on * 0.7 * (1 - f); c.lineWidth = 6 - f * 3; c.beginPath(); c.arc(0, -q.l + 20, 32 + f * 46, -2.25, -0.9); c.stroke(); } c.restore(); }
      if (q.k === 'pill') { c.save(); c.globalAlpha = q.on; for (const [f, r, len] of [['#ff5d3c', 24, 74], ['#ffc93c', 15, 48]] as const) { const n = len + Math.sin(v.t * 40 + r) * 10; c.fillStyle = f; c.beginPath(); c.moveTo(-r, q.l * 0.7); c.quadraticCurveTo(-r, q.l + n * 0.4, 0, q.l + n); c.quadraticCurveTo(r, q.l + n * 0.4, r, q.l * 0.7); c.fill(); } c.restore(); }
      // Tails wag behind those who have one.
      if (q.k === 'chubby') { c.save(); c.lineCap = 'round'; const wag = (n: number) => Math.sin(v.t * 11 + q.id - n * 0.8) * (3 + n * 2.4); for (const [s, lw] of [[INK, 13], [(q.v < 0 && !q.round ? COLD : WARM)[q.id % 4], 6.6]] as const) { c.strokeStyle = s; c.lineWidth = lw; c.beginPath(); c.moveTo(0, 18); for (let n = 1; n < 6; n++) c.lineTo(wag(n), 18 + n * 7); c.stroke(); } c.restore(); }
      const s = Math.sin(v.t * (q.k === 'pill' ? 26 : 7) + q.id * 1.7) * (q.k === 'giant' ? 0.02 : 0.035); c.scale(1 + s, 1 - s); someone(c, q, v.boil);
    }); c.restore();
  });
}
/** Anybody from around here, seen from above, heading up. Only the kind, the number and the way they go matter. */
export function someone(c: C2, q: Pick<Folk, 'k' | 'id' | 'v' | 'round'>, boil: number) {
  const [w, l] = SIZE[q.k], lost = q.v < 0 && !q.round, n = q.id % 4, col = (lost ? COLD : WARM)[n];
  sprite(c, `folk${q.k}${lost ? 'b' : 'a'}${q.k === 'chubby' ? n : ''}`, w * 2 + 44, l * 2 + 44, boil + q.id, (p) => {
    /** The right way up on the screen, whichever way they go. Those who turned back look rather sorry about it. */
    const face = (y: number, d: number, r = 7.4, mouth = 11) => { p.c.save(); p.c.translate(0, y); if (lost) p.c.rotate(Math.PI); for (const s of [-1, 1]) { p.blob(s * d, 0, r, r * 1.08, { f: '#fff', lw: 2.4 }); p.dot(s * d, lost ? 1.5 : -1.5, r * 0.46); if (lost) p.line([[s * (d + r), -r - 1], [s * (d - r * 0.6), -r - 6]], 2.8); } if (mouth) { if (lost) p.line([[-6, mouth + 3], [-2, mouth], [2, mouth + 3], [6, mouth]], 2.4); else p.line([[-6, mouth - 1], [0, mouth + 3], [6, mouth - 1]], 2.4); } p.c.restore(); };
    if (q.k === 'chubby') { // a stout cousin out for a walk, or on the way home with the map
      p.shape([[0, -l * 1.02], [-w * 0.8, -l * 0.74], [-w * 1.08, -l * 0.12], [-w * 0.78, l * 0.4], [0, l * 0.6], [w * 0.78, l * 0.4], [w * 1.08, -l * 0.12], [w * 0.8, -l * 0.74]], { f: col, lw: 3.8 }); face(-l * 0.42, w * 0.38, 7.8);
      if (lost) { p.poly([[-20, -l * 0.98], [-7, -l * 0.9], [7, -l * 0.98], [20, -l * 0.9], [20, -l * 0.64], [7, -l * 0.72], [-7, -l * 0.64], [-20, -l * 0.72]], { f: '#fff6e6', lw: 2.4 }); p.line([[-13, -l * 0.78], [-3, -l * 0.84], [4, -l * 0.76]], 2.2, '#ff5d6c'); p.line([[10, -l * 0.86], [15, -l * 0.78]], 2, '#ff5d6c'); p.line([[15, -l * 0.86], [10, -l * 0.78]], 2, '#ff5d6c'); }
      else { const k = ['#4fc9b0', '#ff5d6c', '#5a6be8', '#8a5fd0'][n]; p.shape([[-w * 0.8, -l * 0.66], [-w * 0.62, -l * 0.98], [0, -l * 1.16], [w * 0.62, -l * 0.98], [w * 0.8, -l * 0.66], [0, -l * 0.76]], { f: k, lw: 3 }); p.blob(0, -l * 1.16, 6.5, 6.5, { f: '#fff', lw: 2.4 }); p.line([[-w * 0.7, -l * 0.7], [0, -l * 0.82], [w * 0.7, -l * 0.7]], 4, '#fff'); for (const s of [-1, 1]) p.blob(s * 17, -l * 0.14, 5, 3.6, { f: '#ff8f9c', s: false }); }
    } else if (q.k === 'lacto') { // a germ of the good kind, with whiskers all along and a fine moustache
      for (const s of [-1, 1]) for (let i = 0; i < 5; i++) p.line([[s * w * 0.8, -l * 0.55 + i * l * 0.28], [s * w * 1.24, -l * 0.45 + i * l * 0.28]], 3); p.shape([[-w * 0.92, l * 0.6], [-w * 0.96, -l * 0.6], [-w * 0.5, -l * 1.03], [w * 0.5, -l * 1.03], [w * 0.96, -l * 0.6], [w * 0.92, l * 0.6], [w * 0.5, l * 1.03], [-w * 0.5, l * 1.03]], { f: lost ? '#7fb8f0' : '#ff9a4a', lw: 3.8 });
      for (const y of [0.18, 0.46, 0.74]) p.line([[-w * 0.8, l * y], [0, l * (y + 0.07)], [w * 0.8, l * y]], 5, lost ? '#5a8fd8' : '#ffd08a'); face(-l * 0.46, w * 0.38, 7.4, 0); p.c.save(); p.c.translate(0, -l * 0.46); if (lost) p.c.rotate(Math.PI); p.shape([[0, 9], [-9, 7], [-18, 13], [-8, 16], [0, 13], [8, 16], [18, 13], [9, 7]], { f: '#5a2f4a', lw: 1.8 }); p.c.restore();
    } else if (q.k === 'mucus') { // a lump of slime, in no hurry, see-through and proud of it
      const f = lost ? '#9fdcf0' : '#cdea7a', d = lost ? '#6fbfe0' : '#a5cf4c'; p.shape([[0, -l * 1.02], [-w * 0.72, -l * 0.8], [-w * 1.02, -l * 0.2], [-w * 0.86, l * 0.2], [-w * 1.06, l * 0.62], [-w * 0.62, l * 1.02], [-w * 0.24, l * 0.8], [w * 0.12, l * 1.05], [w * 0.5, l * 0.82], [w * 0.98, l * 0.94], [w * 1.0, l * 0.3], [w * 0.84, l * 0.06], [w * 1.04, -l * 0.3], [w * 0.72, -l * 0.82]], { f, dots: d, dr: 1.8, lw: 3.8 });
      for (const [x, y, r] of [[-11, 14, 6], [10, 26, 8], [-6, 38, 4]]) { p.blob(x, y, r, r, { f: '#fff', lw: 2, a: 0.75 }); } p.shape([[-w * 0.62, -l * 0.08], [-w * 0.74, -l * 0.36], [-w * 0.5, -l * 0.7], [-w * 0.5, -l * 0.36]], { f: '#fff', s: false }); face(-l * 0.44, w * 0.36, 7.2);
    } else if (q.k === 'giant') { // soft, enormous, and unaware of the mattress on its back
      const f = '#c98af0'; for (const s of [-1, 1]) for (let i = 0; i < 9; i++) p.line([[s * w * 0.86, -l * 0.72 + i * l * 0.19], [s * w * 1.3, -l * 0.64 + i * l * 0.19]], 3.4); p.shape([[0, -l * 1.03], [-w * 0.74, -l * 0.84], [-w * 1.04, -l * 0.3], [-w * 1.0, l * 0.5], [-w * 0.6, l * 1.0], [w * 0.6, l * 1.0], [w * 1.0, l * 0.5], [w * 1.04, -l * 0.3], [w * 0.74, -l * 0.84]], { f, lw: 4 }); face(-l * 0.76, 12, 7.4, 11); for (const s of [-1, 1]) p.blob(s * 21, -l * 0.64, 5, 3.6, { f: '#ff7dab', s: false });
      p.shape([[-w * 0.76, -l * 0.46], [0, -l * 0.53], [w * 0.76, -l * 0.46], [w * 0.84, l * 0.2], [w * 0.76, l * 0.9], [0, l * 0.96], [-w * 0.76, l * 0.9], [-w * 0.84, l * 0.2]], { f: '#ffe45c', dots: '#ffc338', lw: 3.6 }); for (const y of [0.74, 0.41, 0.08, -0.25]) p.poly([[-w * 0.54, l * y], [0, l * (y - 0.17)], [w * 0.54, l * y], [w * 0.54, l * (y + 0.1)], [0, l * (y - 0.07)], [-w * 0.54, l * (y + 0.1)]], { f: '#ff5d8f', lw: 2 });
    } else if (q.k === 'conga') { // five of them in a line, hands on shoulders: the party has moved on
      const cs = lost ? ['#a9b8ff', '#8fd0f5', '#c3a9ff'] : ['#ffd98a', '#ffb7a0', '#fff0dc'], hats = ['#ff5d6c', '#4fc9b0', '#5a6be8']; for (let i = 4; i >= 0; i--) { const y = -l * 0.76 + i * l * 0.39, x = i ? (i % 2 ? 4 : -4) : 0; if (i) for (const s of [-1, 1]) p.limb([[x + s * 20, y - 2], [x + s * 24, y - 18], [s * 15, y - 32]], 5, cs[i % 3], 2.2); p.blob(x, y, w * 0.8, l * 0.24, { f: cs[i % 3], lw: 3.6 }); if (i) { p.blob(x, y + 1, 11, 11, { f: hats[i % 3], lw: 2.6 }); p.dot(x, y, 3.4, '#fff'); } } face(-l * 0.8, 10, 7, 10);
    } else { // a pill in a hurry, with goggles
      const cap = (y0: number, y1: number, f: string) => p.shape([[-w * 0.94, y0], [-w * 0.98, (y0 + y1) / 2], [-w * 0.62, y1], [0, y1 * 1.06], [w * 0.62, y1], [w * 0.98, (y0 + y1) / 2], [w * 0.94, y0], [0, y0]], { f, lw: 3.8 }); cap(-2, l * 0.96, '#fff'); cap(6, -l * 0.96, '#ff4f5f'); p.line([[-w * 0.98, 3], [0, 6], [w * 0.98, 3]], 5); p.shape([[-w * 0.66, -l * 0.3], [-w * 0.7, -l * 0.6], [-w * 0.44, -l * 0.8], [-w * 0.46, -l * 0.5]], { f: '#ffb0b8', s: false });
      p.line([[-w * 0.96, -l * 0.42], [w * 0.96, -l * 0.42]], 7); for (const s of [-1, 1]) { p.blob(s * 11, -l * 0.42, 10, 10, { f: '#ffc93c', lw: 2.6 }); p.blob(s * 11, -l * 0.42, 6.4, 6.6, { f: '#d6f4ff', lw: 2 }); p.dot(s * 11, -l * 0.45, 2.8); } p.line([[-7, -l * 0.17], [0, -l * 0.12], [7, -l * 0.17]], 2.6); p.poly([[5, l * 0.2], [-10, l * 0.5], [-1, l * 0.5], [-5, l * 0.78], [11, l * 0.42], [2, l * 0.42]], { f: '#ffe45c', lw: 2.6 });
    }
  });
}

// ------------------------------------------------------------------ muscles that squeeze
/** What stands between two pairs of flaps. Drawn after the banks, or they would hide it. */
export function pillar(c: C2, v: View, e: Ent) {
  put(c, v, e.x + e.r + 20, e.y - 8, 1, 0, () => sprite(c, 'muscle' + (e.id % 3), 90, 116, v.boil, (p) => { const f = ['#ff8a7c', '#ff7dab', '#ffb35c'][e.id % 3]; for (const s of [-1, 1]) { p.limb([[s * 18, 6], [s * 32, 0], [s * 30, -20]], 10, f, 2.8); p.blob(s * 27, -8, 8, 8, { f, lw: 2.8 }); } p.shape([[-17, 44], [-21, 14], [-17, -10], [-21, -36], [0, -48], [21, -36], [17, -10], [21, 14], [17, 44], [0, 50]], { f, lw: 3.6 }); eyesOn(p, 0, -22, 8, 5.4); for (const s of [-1, 1]) p.line([[s * 14, -34], [s * 3, -30]], 3); p.line([[-6, -8], [-2, -11], [2, -8], [6, -11]], 2.6); p.shape([[-16, 22], [16, 22], [14, 42], [-14, 42]], { f: '#5a6be8', lw: 2.6 }); }));
}
/** Two flaps that open and shut. */
export function valve(c: C2, v: View, e: Ent, t: number, since: number) {
  if (e.a) put(c, v, e.x, e.y + 26, 1.15 + Math.sin(v.t * 8) * 0.07, 0, () => sprite(c, 'valvego', 70, 70, v.boil, (p) => { p.blob(0, 0, 28, 28, { f: '#3fc96a', lw: 3.4 }); p.poly([[0, -17], [16, 3], [6, 3], [6, 16], [-6, 16], [-6, 3], [-16, 3]], { f: '#fff', lw: 2.4 }); }));
  const snap = since < 1.2, o = snap ? 1 - since * 0.4 + Math.sin(since * 30) * 0.12 * (1 - since / 1.2) : barrier(e, t), go = o > 0.6;
  for (const s of [-1, 1]) put(c, v, e.x + s * (e.r + 4), e.y, 1, s * (0.06 + o * 1.3), () => sprite(c, 'flap' + (go ? 'g' : 's') + s, 150, 60, v.boil, (p) => p.shape([[0, -12], [-s * 30, -13], [-s * 58, 1], [-s * 28, 11], [0, 13]], { f: go ? '#ffd0e0' : '#ff5d6c', dots: go ? '#ffb0ca' : '#d9304c', lw: 3.8 })));
  if (!e.a) put(c, v, e.x, e.y + 38, 1, 0, () => sprite(c, go ? 'valveok' : 'valveno', 30, 30, 0, (p) => p.blob(0, 0, 10, 10, { f: go ? '#4fe07a' : '#ff4f4f', lw: 3 })));
}

// ------------------------------------------------------------------ the timekeeper
/** The string to pluck, from bank to bank. `q`: how lately somebody went through, from 1 to 0. */
export function string(c: C2, v: View, race: Race, e: Ent, q: number) {
  const L = race.level, lo = at(L.lo, e.y), hi = at(L.hi, e.y), S = v.S; c.save(); c.lineCap = 'round'; c.beginPath(); for (let i = 0; i <= 40; i++) { const f = i / 40, x = X(v, lo + (hi - lo) * f), y = Y(v, e.y + Math.sin(f * Math.PI) * (Math.sin(f * 16 + v.t * 9) * 3 + Math.sin(f * Math.PI * 3) * Math.sin(v.t * 60) * 34 * q)); if (i) c.lineTo(x, y); else c.moveTo(x, y); }
  c.strokeStyle = INK; c.lineWidth = (13 + q * 6) * S; c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = (7 + q * 5) * S; c.stroke(); c.strokeStyle = '#ff5d6c'; c.setLineDash([18 * S, 26 * S]); c.stroke(); c.restore();
}
/** On the bank, a cell with a watch for a belly. The hand follows the player: past the mark, it works. */
export function timer(c: C2, v: View, race: Race, e: Ent) {
  const x = Math.min(at(race.level.hi, e.y) + 14, v.camX + v.W / v.S / 2 - 46), far = Math.min(1.25, race.me.v / LIMIT); put(c, v, x, e.y + 34, 1.05, far > 1 ? Math.sin(v.t * 40) * 0.05 : 0, () => {
    sprite(c, 'timer', 120, 160, v.boil, (p) => { for (const s of [-1, 1]) p.limb([[s * 14, 40], [s * 17, 58], [s * 25, 60]], 6, '#ffc93c', 2.6); p.limb([[-34, 8], [-48, -6], [-44, -26]], 6, '#ffc93c', 2.6); p.poly([[-7, -62], [7, -62], [7, -48], [-7, -48]], { f: '#ff5d6c', lw: 3 }); p.blob(0, 0, 47, 48, { f: '#ffc93c', lw: 4, n: 14, w: 0.015 }); eyesOn(p, 0, -33, 9, 6.4); p.blob(0, 10, 32, 32, { f: '#fff', lw: 3, n: 14, w: 0.015 }); p.c.strokeStyle = '#4fd08a'; p.c.lineWidth = 8; p.c.lineCap = 'butt'; p.c.beginPath(); p.c.arc(0, 10, 24, -0.244, 0.637); p.c.stroke(); for (let i = 0; i < 7; i++) { const a = 2.5 + (i / 6) * 4.42; p.line([[Math.cos(a) * 21, 10 + Math.sin(a) * 21], [Math.cos(a) * 27, 10 + Math.sin(a) * 27]], 2.4); } });
    c.save(); c.translate(0, 10); c.rotate(2.5 + (far / 1.25) * 4.42); c.strokeStyle = INK; c.lineCap = 'round'; c.lineWidth = 5; c.beginPath(); c.moveTo(-6, 0); c.lineTo(20, 0); c.stroke(); c.restore(); c.fillStyle = INK; c.beginPath(); c.arc(0, 10, 5, 0, 7); c.fill();
  });
}
