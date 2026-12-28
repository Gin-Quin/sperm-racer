// The race: the start, the chase, the Egg at the end of it all, and the whole crowd wiggling for its life.
import { n2 } from '../../shared/rng';
import type { Genome } from '../../shared/genes';
import { drawSwimmer, NAKED } from '../draw/swimmer';
import { TINTS } from '../beast/kit';
import { dots, Pen, type C2, type P } from '../draw/ink';
import { at, clamp, ease, guy, lerp, packed, PINK, pop, shake, span, tad, type Face, type Shot } from './cast';
import { M } from './marks';
import { veil } from './valley';

const { sin, cos, PI, max, min, abs, floor, hypot, atan2 } = Math;
const NONE = {} as Genome;
/** Ours, seen by the race: smaller, and with the headband it has earned. */
const ours = (f: Shot, x: number, y: number, s: number, rot: number, face: Face) => at(f.c, x, y, s * 0.285, rot, () => { const p = new Pen(f.c, 61, f.boil); p.lk = 1.35; guy(p, { col: PINK, face, look: [0, -0.7], tail: 'swim', phase: f.t * 24, drive: 0.8, wear: ['band'] }, f.t); });
/** The rivals, from the next-door neighbour to the walking curiosity shop. */
export const RIVALS: [number, number][] = [[14, 9], [106, 14], [31, 12], [20, 4], [64, 16], [47, 7], [88, 11], [53, 18]];
const swim = (c: C2, i: number, x: number, y: number, s: number, rot: number, t: number, boil: number, o: { lean?: number; rush?: number; hurt?: boolean } = {}) => at(c, x, y, s, rot, () => drawSwimmer(c, { skin: { pack: i < 0 ? NAKED : packed(...RIVALS[i % RIVALS.length]), trail: 0 }, genome: NONE, phase: t * 22 + i * 1.7, drive: 1, rush: o.rush ?? 2, lean: o.lean ?? 0, mood: o.hurt ? 'hurt' : 'go', t, boil, star: true, big: s > 2 }));

/** Down the pipe, seen from inside. Rings fly past, two colours in turn. */
function tunnel(f: Shot, far: number, x: number, y: number, a = '#ff94ab', b = '#f7698a', deep = '#5a1f4a') {
  const { c, t, H } = f, n = 24; c.fillStyle = a; c.fillRect(-300, -H - 40, 600, H * 2 + 80); const k0 = floor(far), u0 = far - k0;
  for (let i = 0; i < n; i++) { const z = 0.2 + (i + 1 - u0) * 0.25, r = 150 / z; if (r > 900) continue; const m = r > 260 ? 0 : 1 - r / 260, px = x * (1 - r / 900), py = y * (1 - r / 900), id = k0 + i, odd = ((id % 2) + 2) % 2; c.beginPath(); for (let j = 0; j <= 44; j++) { const q = (j / 44) * PI * 2, w = 1 + sin(q * 3 + id * 1.7) * 0.05 + sin(q * 7 - id * 2.3) * 0.022; const X = px + cos(q) * r * w * 0.94, Y = py + sin(q) * r * w * 1.18; if (j) c.lineTo(X, Y); else c.moveTo(X, Y); } c.closePath(); c.fillStyle = odd ? a : b; c.fill(); if (m > 0) { c.save(); c.globalAlpha = m; c.fillStyle = deep; c.fill(); c.restore(); } c.strokeStyle = 'rgba(70,15,50,.55)'; c.lineWidth = min(6, 1.5 / z + 0.5); c.stroke(); }
  // Folds along the wall.
  c.strokeStyle = 'rgba(255,255,255,.28)'; for (let i = 0; i < 9; i++) { const q = (i / 9) * PI * 2 + 0.3; c.lineWidth = 5; c.beginPath(); c.moveTo(x * 0.5 + cos(q) * 210, y * 0.5 + sin(q) * 250); c.lineTo(cos(q) * 620, sin(q) * 720); c.stroke(); }
  const g = c.createRadialGradient(x, y, 2, x, y, 120); g.addColorStop(0, '#fff3c4'); g.addColorStop(0.35, 'rgba(255,214,140,.7)'); g.addColorStop(1, 'rgba(255,170,150,0)'); c.fillStyle = g; c.fillRect(-300, -H, 600, H * 2);
  c.strokeStyle = '#fff'; c.lineCap = 'round'; for (let i = 0; i < 26; i++) { const q = n2(i, 14) * 6.283, u = (t * 2.6 + n2(i, 15)) % 1, r0 = 40 + u * u * 520, l = 14 + u * 150; c.globalAlpha = u * 0.85; c.lineWidth = 1 + u * 6; c.beginPath(); c.moveTo(x + cos(q) * r0, y + sin(q) * r0); c.lineTo(x + cos(q) * (r0 + l), y + sin(q) * (r0 + l)); c.stroke(); } c.globalAlpha = 1;
}

/** Side by side at the start, then all of them over the camera, then after them. */
export function start(f: Shot) {
  const { c, t, H } = f, leap = M.go + 0.28;
  if (t < leap + 0.36) {
    const u = span(t, leap, leap + 0.36), p = new Pen(c, 61, f.boil), go = t > M.go + 0.06, s = f.s; tunnel(f, 0.4 + u * 2, 0, -90, '#ffa08a', '#f9785f'); if (go) shake(f, 5);
    // The lights.
    at(c, 0, -H + 160 - u * 260, pop(span(s, 0, 0.2)), 0, () => { p.shape([[-92, -34], [92, -34], [96, 0], [92, 34], [-92, 34], [-96, 0]], { f: '#2a2050', lw: 4 }); for (let i = 0; i < 3; i++) { const lit = go || s > i * 0.13; p.blob((i - 1) * 58, 0, 22, 22, { f: !lit ? '#41346b' : go ? '#5fe07a' : '#ff4f5d', lw: 3.6 }); if (go) { c.globalAlpha = 0.35; p.dot((i - 1) * 58, 0, 34, '#9bffb0'); c.globalAlpha = 1; } } });
    for (const [i, x, y, k] of [[4, -150, -44, 1.5], [1, 146, -40, 1.5], [5, -72, -70, 1.3], [6, 78, -66, 1.3], [0, -136, 84, 2.3], [2, 138, 88, 2.3]] as const) { const z = 1 + u * u * (4 + i % 3); swim(c, i, x * (1 + u * u * 1.6), (y + sin(t * 9 + i) * 3) * (1 - u) + u * u * (i % 2 ? -460 : 420), k * z * 0.92, sin(t * 26 + i) * 0.05, t, f.boil); }
    const z = 1.02 * (1 + u * u * 5); at(c, 0, 110 + sin(t * 24) * 2 + u * u * 130, z, 0, () => guy(p, { col: PINK, face: go ? 'shout' : 'effort', look: [0, -0.2], tail: 'swim', phase: t * 26, drive: 0.5, wear: ['band'] }, t)); veil(f, '#fff', span(u, 0.8, 1)); return;
  }
  const s = t - leap - 0.36; chase(f, s, 0.9); veil(f, '#fff', 1 - span(s, 0, 0.18));
}
/** From behind, in the thick of it. */
function chase(f: Shot, s: number, speed: number) {
  const { c, t } = f, x = sin(t * 1.9) * 54, y = -96 + cos(t * 1.5) * 34; c.save(); shake(f, 2.4); c.rotate(sin(t * 1.9) * 0.09); tunnel(f, t * 7 * speed, x, y);
  // The far ones first: a swarm around the light.
  for (let i = 0; i < 46; i++) { const u = (n2(i, 81) + s * 0.07) % 1, q = n2(i, 82) * 6.283 + t * 0.3, r = 12 + (1 - u) * 74; at(c, x + cos(q) * r, y + sin(q) * r * 1.2, 0.09 + (1 - u) * 0.3, atan2(-cos(q), sin(q)) * 0.3 + sin(t * 9 + i) * 0.2, () => tad(c, i, t * 24 + i)); }
  const pack = [[6, 0.55, -1.9, 0.1], [3, 0.7, 2.2, 0.32], [5, 0.85, -0.4, 0.5], [1, 1.15, 0.7, 0.2], [4, 1.4, 2.6, 0.7], [0, 1.75, -2.6, 0.9]] as const;
  for (const [i, k, a, ph] of pack) { const w = t * 1.3 + ph * 7, r = 82 + k * 66, q = a + sin(w) * 0.35, K = k * (1 + sin(w * 0.8) * 0.12) * 1.15; swim(c, i, x * 0.7 + cos(q) * r, y * 0.5 + 60 + sin(q) * r * 0.86, K, (x - cos(q) * r) * 0.0016 + sin(w * 2) * 0.1, t, f.boil); }
  ours(f, x * 0.35 + sin(t * 4) * 26, 128 + cos(t * 3) * 10, 2.9, x * 0.002 + cos(t * 4) * 0.18, 'effort'); c.restore();
}

/** Ours again, from the front, then one long picture without a cut: from above, elbowing through people who have no elbows; then the camera looks up, there is a light at the end, and it flies into it. */
export function fight(f: Shot) {
  const { c, t } = f, s = t - M.fight + 0.2, cut = M.fight + 1.45;
  if (t < cut) {
    c.save(); shake(f, 3.4); tunnel(f, -t * 8, 0, -60, '#ffab84', '#f98056'); const p = new Pen(c, 61, f.boil), adv = ease(span(s, 0, 1.7));
    for (const [i, x, y, k] of [[2, -112, -92, 1.1], [6, 118, -108, 1.1], [1, -146, 26, 1.7], [4, 150, 10, 1.7], [0, -122, 172, 2.5], [5, 128, 188, 2.5]] as const) swim(c, i, x * (1 + adv * 0.24) + sin(t * 7 + i) * 9, y + cos(t * 6 + i * 2) * 11 + adv * 40, k * (1 - adv * 0.1), sin(t * 8 + i) * 0.14, t, f.boil);
    at(c, sin(t * 5) * 12, 52 - adv * 26, 1.06 + adv * 0.42, sin(t * 5 + 1) * 0.1, () => guy(p, { col: PINK, face: 'effort', tail: 'swim', phase: t * 30, drive: 0.7, wear: ['band'], sweat: true }, t)); c.restore(); return;
  }
  pipe(f, t - cut);
}
/** When the camera starts to look up, when it leaves the tunnel, and when the Egg opens its eyes. */
export const LOOK = M.egg - 1.6, OUT = M.ovule - 0.2, EYES = M.ovule + 0.05;
/** Half of an arch, from the floor to the top, for a tunnel 150 wide on each side. */
const ARCH: P[] = [[150, 0], [166, 60], [172, 140], [166, 230], [140, 315], [92, 385], [40, 420], [0, 428]];
const F = 320, NEAR = 26, BAND = 92, FAR = 2700;
/** The tunnel as a real place: x to the right, y up, z towards the Egg. The same place whether the camera looks down or ahead. */
function pipe(f: Shot, u: number) {
  const { c, t, H } = f, tilt = ease(span(t, LOOK, LOOK + 1.45)), run = span(t, LOOK + 1.25, OUT), rush = run ** 1.5, z0 = t * 620 + 900 * rush, gone = max(0, t - OUT);
  // Where the tunnel ends. Seen from here it doubles, and doubles again: a camera that flies at a light.
  const mouth = run <= 0 ? FAR : gone > 0 ? 150 - gone * 1400 : Math.exp(lerp(Math.log(FAR), Math.log(150), rush)), pitch = lerp(PI / 2, 0.17, tilt), S = sin(pitch), C = cos(pitch), high = lerp(320, 132, tilt), cx = sin(t * 1.7) * 12 * tilt * (1 - rush);
  const see = (x: number, y: number, dz: number): [number, number, number] => { const dy = y - high, d = -dy * S + dz * C; return [(x - cx) * F / d, -(dy * C + dz * S) * F / d, d]; }, hy = -(S / C) * F, bend = (z: number) => 1 + sin(z * 0.0062) * 0.13 + sin(z * 0.017) * 0.045;
  c.save(); if (!gone) { shake(f, 2 + rush * 2.4); c.rotate(sin(t * 1.7) * 0.05 * tilt * (1 - rush)); }
  // What waits outside, then the light it sheds: blinding first, until the eyes get used to it.
  const seen = ease(span(t, OUT - 0.5, OUT + 0.3)), k = Math.exp(lerp(Math.log(0.06), 0, 1 - (1 - span(t, OUT - 0.75, OUT + 1)) ** 2.2)); if (tilt > 0.5) egg(f, k, lerp(hy, 0, ease(span(t, OUT - 0.1, OUT + 1)))); else { c.fillStyle = '#ffc9a8'; c.fillRect(-320, -H - 60, 640, H * 2 + 120); }
  if (tilt > 0.5 && seen < 1) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 1 - seen; c.fillStyle = '#fff3c8'; c.fillRect(-320, -H - 60, 640, H * 2 + 120); c.restore(); }
  // The walls, ring after ring, from the far end to behind our back.
  const cut = (a: [number, number, number][], x: (i: number) => [number, number, number]) => { const l: P[] = []; for (let i = 0; i < a.length; i++) { const [X, Y, d] = a[i]; if (d >= NEAR) l.push([X, Y]); const n = a[i + 1]; if (n && (d >= NEAR) !== (n[2] >= NEAR)) { let lo = i, hi = i + 1; const want = d >= NEAR; for (let q = 0; q < 9; q++) { const m = (lo + hi) / 2; if ((x(m)[2] >= NEAR) === want) lo = m; else hi = m; } const [X1, Y1] = x(want ? lo : hi); l.push([X1, Y1]); } } return l; };
  const arch = (z: number, dz: number, q: number) => { const b = bend(z), at = (i: number) => { const a = min(ARCH.length - 1, floor(i)), n = min(ARCH.length - 1, a + 1), m = i - a; return see(q * lerp(ARCH[a][0], ARCH[n][0], m) * b, lerp(ARCH[a][1], ARCH[n][1], m), dz); }; return cut(ARCH.map((_, i) => at(i)), at); };
  const trace = (l: P[], first: boolean) => { for (const [i, [x, y]] of l.entries()) if (i || !first) c.lineTo(x, y); else c.moveTo(x, y); }, back = lerp(-560, -110, tilt), n0 = Math.ceil((z0 + min(mouth, FAR)) / BAND), n1 = floor((z0 + back) / BAND); c.lineJoin = c.lineCap = 'round';
  if (mouth > back) for (let n = n0; n >= n1; n--) {
    const a = max(n * BAND - z0, back), b = min((n + 1) * BAND - z0, mouth); if (b <= a) continue; const za = a + z0, zb = b + z0, wa = 150 * bend(za), wb = 150 * bend(zb), odd = ((n % 2) + 2) % 2, dim = clamp((b - 500) / 2200) * tilt;
    const A = see(-wa, 0, a), B = see(wa, 0, a), D = see(wb, 0, b), E = see(-wb, 0, b); if (D[2] > NEAR) { const lift = A[2] < NEAR ? (NEAR - A[2]) / (E[2] - A[2]) : 0, a2 = lerp(a, b, lift), w2 = lerp(wa, wb, lift), A2 = see(-w2, 0, a2), B2 = see(w2, 0, a2); void B; c.fillStyle = c.strokeStyle = odd ? '#ffc9a8' : '#ffc09c'; c.lineWidth = 1.2; c.beginPath(); trace([[A2[0], A2[1]], [B2[0], B2[1]], [D[0], D[1]], [E[0], E[1]]], true); c.closePath(); c.fill(); c.stroke();
      if (b < 900) { c.fillStyle = '#ffae86'; for (let i = 0; i < 7; i++) { const [X, Y, d] = see((n2(n, i + 3) - 0.5) * 1.8 * wa, 0, n * BAND - z0 + 12 + n2(n, i + 23) * (BAND - 24)); if (n * BAND - z0 + BAND > mouth) continue; if (d < NEAR * 2 || abs(X) > 240) continue; const m = (5 + n2(n, i + 43) * 6) * F / d; c.beginPath(); c.ellipse(X, Y, m, m * clamp(high / d, 0.12, 1), 0, 0, 7); c.fill(); } } }
    for (const q of [-1, 1]) { const l0 = arch(za, a, q), l1 = arch(zb, b, q); if (l0.length < 2 && l1.length < 2) continue; c.fillStyle = c.strokeStyle = odd ? '#ff7885' : '#f7667a'; c.lineWidth = 1.2; c.beginPath(); trace([...l0, ...l1.reverse()], true); c.closePath(); c.fill(); c.stroke(); if (dim > 0) { c.save(); c.globalAlpha = dim * 0.8; c.fillStyle = '#ffd9a0'; c.fill(); c.restore(); }
      const far = max(NEAR, a), pen = min(5, 900 / far); if (l0.length > 1) { c.strokeStyle = 'rgba(90,18,52,.5)'; c.lineWidth = pen; c.beginPath(); trace(l0, true); c.stroke(); }
      const e0 = see(q * wa, 0, a), e1 = see(q * wb, 0, b); if (e0[2] > NEAR && e1[2] > NEAR) for (const [col, w] of [['#20123f', 13], ['#ffd84a', 6.4]] as const) { c.strokeStyle = col; c.lineWidth = max(0.6, w * F / ((e0[2] + e1[2]) / 2)); c.beginPath(); trace([[e0[0], e0[1]], [e1[0], e1[1]]], true); c.stroke(); } }
  }
  // The lip of the tunnel.
  if (tilt > 0.5 && mouth > NEAR * 2 && mouth < 1500) { const l = [...arch(z0 + mouth, mouth, -1), ...arch(z0 + mouth, mouth, 1).reverse()], m = F / mouth; if (l.length > 3) for (const [col, w] of [['#20123f', 15], ['#ffd84a', 7]] as const) { c.strokeStyle = col; c.lineWidth = w * m; c.beginPath(); trace(l, true); c.closePath(); c.stroke(); } }
  // The light itself, over the walls.
  if (tilt > 0.2 && gone < 0.5) { const r = lerp(120, 460, rush) * (1 + sin(t * 9) * 0.03), g = c.createRadialGradient(-cx * 0.1, hy, 2, 0, hy, r), a = tilt * (1 - span(t, OUT - 0.25, OUT + 0.3)); g.addColorStop(0, `rgba(255,252,228,${a})`); g.addColorStop(0.22, `rgba(255,236,170,${a * 0.72})`); g.addColorStop(1, 'rgba(255,200,140,0)'); c.fillStyle = g; c.fillRect(-320, -H - 60, 640, H * 2 + 120); }
  // Everybody, the far ones first. The camera ends up overtaking them all, but for one.
  const who: [number, () => void][] = [], put = (x: number, y: number, dz: number, draw: (x: number, y: number, k: number) => void) => { const [X, Y, d] = see(x, y, dz); if (d < 70 || dz > mouth + 500 || abs(X) > 330 || abs(Y) > H + 200) return; who.push([d, () => draw(X, Y, F / d)]); }, lane = (k: number, ph: number) => sin(t * k + ph) * 104;
  const ahead = lerp(lerp(-150, 60, ease(span(u, 0, 1.5))), 262, tilt) + rush * 420, mx = lane(5.2, 0.4) * 0.72 * (1 - tilt * 0.55) * (1 - rush * 0.8);
  if (!gone) for (const [i, y0, dv, k, ph] of [[0, 230, -90, 2.1, 1], [2, 60, -150, 1.7, 3], [6, -30, -200, 2.4, 5], [5, 150, -130, 2, 0.2], [1, -210, -30, 2.6, 2], [3, 420, -120, 1.5, 4], [4, 610, -90, 1.9, 1.5], [7, 760, -110, 2.2, 0.6], [0, 980, -120, 1.8, 2.6], [5, 1180, -130, 2.3, 3.4]] as const) {
    const dz = y0 + u * dv + tilt * 330 - rush * 1500; let x = lane(k, ph); const near = hypot(x - mx, dz - ahead), hurt = near < 74; if (hurt) x += Math.sign(x - mx || 1) * (74 - near); put(x, 26, dz, (X, Y, m) => { swim(c, i, X, Y, 1.75 * m, cos(t * k + ph) * 0.24, t, f.boil, { hurt }); if (hurt) for (let j = 0; j < 4; j++) new Pen(c, j, f.boil).star(X + (mx - x) * m * 0.5 + cos(j * 1.6 + t * 9) * 30 * m, Y + sin(j * 1.6 + t * 9) * 30 * m, 13 * m, { f: '#ffe45c', lw: 2.8, rot: t * 7 }); });
  }
  if (tilt > 0 && !gone) for (let i = 0; i < 44; i++) put((n2(i, 82) - 0.5) * 270, 20 + n2(i, 83) * 150, 700 + n2(i, 81) * 1900 - rush * 1500, (X, Y, m) => at(c, X, Y, m * 1.15, sin(t * 9 + i) * 0.2, () => tad(c, i, t * 24 + i)));
  if (!gone) put(mx, 26, ahead, (X, Y, m) => ours(f, X, Y, 2.5 * m, cos(t * 5.2 + 0.4) * 0.36 * (1 - tilt * 0.4), 'effort')); who.sort((a, b) => b[0] - a[0]); for (const [, d] of who) d();
  // Speed.
  c.strokeStyle = '#fff'; c.lineCap = 'round'; const fast = (1 - tilt) * 0.75 + tilt * (0.35 + 0.65 * rush); if (!gone) for (let i = 0; i < 22; i++) { const v = (t * (2 + rush) + n2(i, 15)) % 1; c.globalAlpha = fast * (tilt > 0.5 ? v : sin(v * PI)); if (tilt > 0.5) { const q = n2(i, 14) * 6.283, r0 = 60 + v * v * 520, l = 14 + v * 150; c.lineWidth = 1 + v * 5; c.beginPath(); c.moveTo(cos(q) * r0, hy + sin(q) * r0); c.lineTo(cos(q) * (r0 + l), hy + sin(q) * (r0 + l)); c.stroke(); } else { const x = (n2(i, 92) - 0.5) * 300, y = lerp(-H - 120, H + 60, v); c.lineWidth = 3.4; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 60 + n2(i, 93) * 70); c.stroke(); } } c.globalAlpha = 1;
  c.restore(); // one of them made it out, and looks very small
  if (gone) { const v = ease(span(gone, 0, 1.6)); ours(f, sin(t * 3) * 7 * (1 - v * 0.5), lerp(-4, H * 0.56, v), lerp(1.15, 0.62, v), cos(t * 5.2) * 0.2, 'effort'); }
}

// ------------------------------------------------------------------ the Egg
/** Larger than a planet, older than anger. `k`: how big it looks, 1 once we are there; `y`: where the horizon is. */
function egg(f: Shot, k: number, y: number) {
  const { c, t, H } = f, s = t - OUT, u = clamp(k), g = c.createLinearGradient(0, -H, 0, H); g.addColorStop(0, '#0d0724'); g.addColorStop(0.55, '#2c1458'); g.addColorStop(1, '#7a2f7a'); c.fillStyle = g; c.fillRect(-300, -H - 40, 600, H * 2 + 80);
  for (let i = 0; i < 70; i++) { const x = (n2(i, 101) - 0.5) * 440 - u * 16 * n2(i, 103), y = (n2(i, 102) - 0.5) * H * 2; c.globalAlpha = 0.4 + 0.6 * abs(sin(t * 1.6 + i)); c.fillStyle = i % 5 ? '#fff' : '#ffd8f0'; c.beginPath(); c.arc(x, y, 0.8 + n2(i, 104) * 1.7, 0, 7); c.fill(); } c.globalAlpha = 1;
  const X = 0, Y = lerp(y, -34, u), R = 214 * (1 + max(0, s - 1) * 0.02), p = new Pen(c, 8, f.boil), breath = 1 + sin(t * 1.5) * 0.008; c.save(); c.translate(X, Y); c.scale(breath * k, breath * k);
  const halo = c.createRadialGradient(0, 0, R * 0.8, 0, 0, R * 2.1); halo.addColorStop(0, 'rgba(255,226,150,.85)'); halo.addColorStop(0.3, 'rgba(255,150,190,.4)'); halo.addColorStop(1, 'rgba(160,100,240,0)'); c.fillStyle = halo; c.fillRect(-900, -900, 1800, 1800);
  c.save(); c.globalAlpha = 0.22; c.fillStyle = '#fff0b8'; c.beginPath(); for (let i = 0; i < 18; i++) { const a = t * 0.07 + (i / 18) * PI * 2, w = 0.06 + 0.05 * sin(i * 5); c.moveTo(cos(a) * R, sin(a) * R); c.lineTo(cos(a - w) * 1100, sin(a - w) * 1100); c.lineTo(cos(a + w * 2) * 1100, sin(a + w * 2) * 1100); } c.fill(); c.restore();
  // Rings, half of them behind.
  const ring = (front: boolean) => { for (const [k, w, col] of [[1.5, 15, '#ffc93c'], [1.68, 7, '#ff9ec4'], [1.8, 4, '#c79bff']] as const) { c.save(); c.rotate(-0.24); c.strokeStyle = '#20123f'; c.lineWidth = w + 6; c.beginPath(); c.ellipse(0, R * 0.42, R * k, R * k * 0.2, 0, front ? 0 : PI, front ? PI : PI * 2); c.stroke(); c.strokeStyle = col; c.lineWidth = w; c.stroke(); c.restore(); } };
  ring(false); const n = 34; for (let i = 0; i < n; i++) { const a = (i / n) * PI * 2 + t * 0.05, r = R * 1.07 + (i % 2) * 6; p.blob(cos(a) * r, sin(a) * r, 23, 23, { f: ['#ff9ec4', '#ffb3d0', '#ff86b4'][i % 3], lw: 3.4 }); p.dot(cos(a) * r - 6, sin(a) * r - 8, 4, 'rgba(255,255,255,.7)'); }
  p.blob(0, 0, R * 1.03, R * 1.03, { f: '#e6ccff', lw: 4.4, n: 22, w: 0.01 }); const ball = p.curve(Array.from({ length: 22 }, (_, i) => [cos((i / 22) * PI * 2) * R * 0.95, sin((i / 22) * PI * 2) * R * 0.95] as P), true), sh = c.createRadialGradient(-R * 0.35, -R * 0.45, R * 0.1, 0, 0, R * 1.05); sh.addColorStop(0, '#fff8d8'); sh.addColorStop(0.4, '#ffe08a'); sh.addColorStop(0.8, '#ffb54a'); sh.addColorStop(1, '#e0708a'); c.fillStyle = sh; c.fill(ball); p.paint(ball, { dots: 'rgba(240,140,60,.4)', dr: 2.4, lw: 4.4, off: 0 });
  p.clip(ball, () => { for (let i = 0; i < 6; i++) { const y = -R + i * R * 0.38 + 20, w = sin(t * 0.5 + i) * 26; p.line([[-R, y + w * 0.4], [-R * 0.3 + w, y + 16], [R * 0.3 + w, y + 8], [R, y + 24]], 7, 'rgba(255,255,255,.22)'); } });
  // Its face: calm, and lit from within.
  const o = ease(span(t, EYES, EYES + 0.6)); c.save(); c.translate(0, -R * 0.06); for (const q of [-1, 1]) { const x = q * R * 0.34, w = R * 0.19, h = R * 0.115 * o; if (o > 0.04) { c.save(); c.shadowColor = '#fffbe0'; c.shadowBlur = 44 * o; const e = p.curve([[x - w, 0], [x - w * 0.4, -h], [x + w * 0.4, -h], [x + w, 0], [x + w * 0.4, h], [x - w * 0.4, h]], true); c.fillStyle = '#fffdf0'; c.fill(e); c.restore(); p.paint(e2(p, x, w, h), { lw: 4 }); p.clip(e2(p, x, w, h), () => { c.fillStyle = '#7a4fe0'; c.beginPath(); c.arc(x, 0, R * 0.075, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(x, 0, R * 0.034, 0, 7); c.fill(); }); } else p.line([[x - w, 0], [x, R * 0.05], [x + w, 0]], 5); p.line([[x - w * 1.05, -h - R * 0.05], [x, -h - R * 0.105], [x + w * 1.05, -h - R * 0.05]], 4.6); }
  p.line([[-R * 0.12, R * 0.32], [0, R * 0.345], [R * 0.12, R * 0.32]], 5); p.star(0, -R * 0.4, R * 0.1, { f: '#fffbe0', lw: 3.4, n: 4, in: 0.32, rot: sin(t) * 0.1 }); c.restore();
  ring(true); c.restore();
  // Those who came for it: so many specks.
  if (s > 0)   for (let i = 0; i < 54; i++) { const k = n2(i, 111), x = (n2(i, 112) - 0.5) * 420, y = H + 60 - s * (34 + k * 50) - k * 130; at(c, x + sin(t * 3 + i) * 5, y, 0.17 + k * 0.17, (X - x) * 0.0016 + sin(t * 9 + i) * 0.14, () => tad(c, i, t * 22 + i)); }
}
const e2 = (p: Pen, x: number, w: number, h: number) => { const q = new Path2D(); q.moveTo(x - w, 0); q.quadraticCurveTo(x, -h * 1.9, x + w, 0); q.quadraticCurveTo(x, h * 1.9, x - w, 0); void p; return q; };

/** From very high: a tide of tails around one tiny seat. */
export function crowd(f: Shot) {
  const { c, t, s, H } = f, z = lerp(1.5, 0.82, ease(span(s, 0, 2.6))), p = new Pen(c, 44, f.boil); c.fillStyle = '#4b1f63'; c.fillRect(-300, -H - 40, 600, H * 2 + 80); c.fillStyle = dots('#5d2b78', 2.8, 11); c.fillRect(-300, -H - 40, 600, H * 2 + 80); c.save(); c.translate(0, -20); c.rotate(s * 0.07); c.scale(z, z);
  const g = c.createRadialGradient(0, 0, 20, 0, 0, 300); g.addColorStop(0, 'rgba(255,226,140,.9)'); g.addColorStop(0.35, 'rgba(255,140,170,.35)'); g.addColorStop(1, 'rgba(120,60,180,0)'); c.fillStyle = g; c.fillRect(-400, -400, 800, 800);
  for (let ring = 27; ring >= 0; ring--) { const r0 = 62 + ring * 20, n = floor(r0 / 6.4); for (let i = 0; i < n; i++) { const id = ring * 131 + i, a = ((i + (ring & 1) * 0.5) / n) * PI * 2 + sin(t * 2.4 + id * 1.7) * 0.05 + (ring % 2 ? 1 : -1) * t * 0.05, r = r0 + sin(t * 6 + id * 2.3) * 8, x = cos(a) * r, y = sin(a) * r; if (abs(x * z) > 330 || abs(y * z) > H + 60) continue; at(c, x, y, 0.36, a - PI / 2 + sin(t * 8 + id) * 0.32, () => tad(c, id * 7, t * 26 + id)); } }
  // The seat.
  const b = 1 + sin(t * 5) * 0.04; for (let i = 0; i < 14; i++) p.blob(cos((i / 14) * PI * 2 + t * 0.2) * 40, sin((i / 14) * PI * 2 + t * 0.2) * 40, 9, 9, { f: i % 2 ? '#ff9ec4' : '#ffb3d0', lw: 2.6 }); at(c, 0, 0, b, -s * 0.07, () => { p.blob(0, 0, 36, 36, { f: '#ffe08a', dots: '#ffc04a', dr: 1.6, lw: 3.6 }); for (const q of [-1, 1]) p.line([[q * 12 - 6, -3], [q * 12, 0], [q * 12 + 6, -3]], 3); p.line([[-5, 12], [0, 13], [5, 12]], 3); });
  c.restore(); veil(f, '#fff', 1 - span(s, 0, 0.15));
}

/** One tail from very close, still for a moment, then frantic; then others, more and more of them. */
export function tails(f: Shot) {
  const { c, t, s, H } = f, p = new Pen(c, 71, f.boil), glide = ease(span(t, M.wiggle + 0.75, M.drone - 0.1)), mad = span(t, M.wiggle + 0.95, M.wiggle + 1.5), cam = glide * 640; c.fillStyle = '#ffb27e'; c.fillRect(-300, -H - 40, 600, H * 2 + 80); c.save(); c.translate(-(cam * 0.5) % 44, 0); c.fillStyle = dots('#ff9c64', 3.4, 11); c.fillRect(-300, -H - 40, 700, H * 2 + 80); c.restore(); if (mad) shake(f, mad * 2.4);
  const top = -H * 0.84, amp = lerp(20, 58, ease(mad)), rate = 3 + 23 * mad;
  for (const [i, x0, k, col] of [[0, 760, 0.62, 7], [1, 640, 0.75, 3], [2, 560, 0.7, 9], [3, 470, 0.9, 1], [4, 690, 1, 0], [5, 330, 0.85, 5], [6, 560, 1.15, 12], [7, 0, 1.25, PINK]] as const) {
    const x = (x0 - cam) * (0.72 + k * 0.28) + (i === 7 ? 10 : 0); if (abs(x) > 420) continue; const q = TINTS[col], ph = t * rate + i * 1.3, pts: P[] = [], L = (H * 1.05 + 130) * k ** 0.6; for (let j = 0; j < 17; j++) { const u = j / 16; pts.push([x + sin(ph - u * 6.6) * amp * k * (0.25 + u), top + (i % 3) * 34 + 40 * k + u * L]); }
    p.ribbon(pts, (u) => 62 * k * (1 - u) ** 0.75 + 5, { f: q.a, dots: q.b, dr: 1.6, lw: 5 }); p.line(pts.slice(0, 12).map(([X, Y], j) => [X - 13 * k * (1 - j / 14), Y] as P), 6 * k, q.c); at(c, x, top + (i % 3) * 34 - 44 * k, k * 2.1, sin(ph) * 0.05 * mad, () => { p.blob(0, 0, 62, 62, { f: q.a, dots: q.b, dr: 1.2, lw: 4 / 1.3 }); p.blob(-32, -34, 7, 14, { f: '#fff', s: false, a: 0.6, rot: 0.7 }); });
    if (mad > 0.4) for (const e of [-1, 1]) for (let j = 0; j < 3; j++) { const [X, Y] = pts[8 + j * 3], o = 58 * k * (0.6 + j * 0.3); p.line([[X + e * o, Y - 20], [X + e * (o + 9), Y], [X + e * o, Y + 20]], 4, '#fff'); }
  }
  if (s < 0.25) veil(f, '#fff', 1 - s * 4);
}
/** When the drone dives into the pack, when it reaches the one in front, when it lets go to see them all. */
export const DIVE = M.drone + 1, MEET = M.heir - 0.35, RISE = M.heir + 0.1;
/**
 * Like a drone over the pack: a cruise, low and banking, then a dive between them, faster and faster, up to the one in front; then up and away, until the whole tide is in the picture, with ours at its tip and the Egg at the end.
 * Everything lies on a flat sea, in units of about a body. `D`: how far ahead of the camera the first row swims.
 */
export function drone(f: Shot) {
  const { c, t, s, H } = f, dive = span(t, DIVE, MEET), up = ease(span(t, RISE, RISE + 1.3)), low = ease(dive), D = lerp(lerp(44 - s * 4.3, 1, dive * dive * (3 - 2 * dive)), 20 + s * 0.2, up), hot = sin(dive ** 1.4 * PI) * (1 - up), calm = 1 - ease(span(t, DIVE + 0.8, MEET));
  const bank = sin(s * 2.3) * 0.13 * (0.25 + 0.75 * calm) * (1 - up), hor = lerp(lerp(-H * 0.46, -H * 0.3, low), -H * 0.39, up), cy = lerp(lerp(1.5, 1.25, low), 8.6, up), F = 300 + 60 * low * (1 - up), cx = sin(s * 1.9) * 1.7 * calm, swum = t * 5.2; c.save(); c.rotate(bank); c.scale(1.18, 1.18); shake(f, 1.4 * (1 - up) + 3.4 * hot);
  const g = c.createLinearGradient(0, -H, 0, hor); g.addColorStop(0, '#5b2a86'); g.addColorStop(1, '#ff9fa8'); c.fillStyle = g; c.fillRect(-400, -H * 1.4, 800, H * 2.8);
  const p = new Pen(c, 91, f.boil), er = min(lerp(56, 104, ease(span(t, M.drone, RISE + 1))), (H / 1.18 - 8 + hor) / 1.72), ex = -cx * 12, glow = c.createRadialGradient(ex, hor - er * 0.5, 10, ex, hor - er * 0.5, 330); glow.addColorStop(0, 'rgba(255,238,170,.95)'); glow.addColorStop(1, 'rgba(255,170,150,0)'); c.fillStyle = glow; c.fillRect(-400, hor - 400, 800, 500); for (let i = 0; i < 22; i++) p.blob(ex + cos((i / 22) * PI * 2) * er * 1.06, hor - er * 0.5 + sin((i / 22) * PI * 2) * er * 1.06, er * 0.15, er * 0.15, { f: i % 2 ? '#ff9ec4' : '#ffb3d0', lw: 2.8 }); p.blob(ex, hor - er * 0.5, er, er, { f: '#ffe08a', dots: '#ffc04a', dr: 1.8, lw: 3.8, n: 16, w: 0.01 }); for (const q of [-1, 1]) p.line([[ex + q * er * 0.32 - er * 0.15, hor - er * 0.6], [ex + q * er * 0.32, hor - er * 0.55], [ex + q * er * 0.32 + er * 0.15, hor - er * 0.6]], 3.6); p.line([[ex - er * 0.1, hor - er * 0.28], [ex, hor - er * 0.26], [ex + er * 0.1, hor - er * 0.28]], 3.4);
  c.fillStyle = '#ff8a86'; c.fillRect(-400, hor, 800, H * 2.4); const off = (((swum - D) % 2.4) + 2.4) % 2.4; for (let i = 26; i >= 0; i--) { const z0 = max(0.3, i * 2.4 - off + 0.3), z1 = i * 2.4 - off + 1.5; if (z1 < 0.35) continue; const y0 = hor + (cy * F) / z0, y1 = hor + (cy * F) / z1; c.fillStyle = '#ff7b7b'; c.fillRect(-400, y1, 800, y0 - y1); } const haze = c.createLinearGradient(0, hor, 0, hor + 90); haze.addColorStop(0, '#ffc2b0'); haze.addColorStop(1, 'rgba(255,170,150,0)'); c.fillStyle = haze; c.fillRect(-400, hor, 800, 90);
  // The one in front, in a light of its own, with a wake of gold.
  const zo = D + 1.35, seen = 1 - span(zo, 22, 26); if (seen > 0) {
    const k = F / zo, x = (sin(t * 4) * 0.12 - cx) * k, size = 8.4 / zo + 0.3 * up, y = hor + cy * k - 26 * size + sin(t * 5) * 1.6 * size, R = 34 * size + 22; c.save(); c.globalAlpha = seen;
    const wake = c.createLinearGradient(0, y, 0, y + R * 2.6); wake.addColorStop(0, 'rgba(255,244,190,.85)'); wake.addColorStop(1, 'rgba(255,226,140,0)'); c.fillStyle = wake; c.beginPath(); c.moveTo(x - R * 0.2, y); c.lineTo(x + R * 0.2, y); c.lineTo(x + R * 0.75, y + R * 2.6); c.lineTo(x - R * 0.75, y + R * 2.6); c.fill();
    const halo = c.createRadialGradient(x, y, 4, x, y, R * 1.5); halo.addColorStop(0, 'rgba(255,250,214,.95)'); halo.addColorStop(1, 'rgba(255,240,170,0)'); c.fillStyle = halo; c.fillRect(x - R * 1.5, y - R * 1.5, R * 3, R * 3); ours(f, x, y, size, cos(t * 4) * 0.14 - bank, 'effort'); c.restore();
  }
  // Rows of them, laid flat on the sea, in the shape of an arrow. They swim forward too, just not as fast as the camera.
  const step = 0.62, gap = 0.44, last = floor(min(D + 26, 60) / step); for (let r = max(0, Math.ceil((D - 25) / step)); r <= last; r++) { const d = r * step, z1 = D - d; if (z1 < 0.42) break; const wide = min(8.5, 0.4 + d * 0.56), reach = min(wide, 250 / (F / z1) + 1.2); for (let i = -Math.ceil(reach / gap); i <= reach / gap; i++) { const n = r * 17 + i * 5 + 4000, z = z1 + (n2(n % 991, 123) - 0.5) * 0.4, k = F / z, y = hor + cy * k; if (z < 0.42 || y - k * 0.7 > H * 1.2) continue; const x = i * gap + (n2(n % 997, 121) - 0.5) * 0.4 + sin(t * 2 + n) * 0.07 - cx, X = x * k; if (abs(X) > 290) continue; c.save(); c.translate(X, y); c.scale(k / 92, (k / 92) * clamp(cy * 0.3, 0.56, 0.86)); c.rotate(sin(t * 7 + n) * 0.13 - x * 0.05); tad(c, n, t * 28 + n); c.restore(); } }
  const lines = 0.8 * (1 - up) + 0.5 * hot; for (let i = 0; i < 14 + 22 * hot; i++) { const q = (t * (2.1 + hot) + n2(i, 131)) % 1, a = 0.35 + n2(i, 132) * 2.44, r0 = 60 + q * q * 480; c.globalAlpha = min(1, q * lines); p.line([[cos(a) * r0, hor + sin(a) * r0], [cos(a) * (r0 + (70 + 90 * hot) * q), hor + sin(a) * (r0 + (70 + 90 * hot) * q)]], 2 + q * 3, '#fff'); c.globalAlpha = 1; } c.restore();
}
