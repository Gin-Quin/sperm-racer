// Draws a race: the place, its banks and islands, what lies on the track, the racers and the weather.
import { n2 } from '../../shared/rng';
import { at, entX, entY, SKIN, thump, type Ent, type Hole, type Level } from '../level';
import { BOT_KINDS, gust, resting, standing, waveY, wavesPast, type Race, type Racer } from '../race';
import { egg, inYolk, siegeTags } from './egg';
import { bi, getLang, type Bi } from '../i18n';
import { motifOf, type Look } from '../world';
import { artOf } from './acts';
import { drawSwimmer, excess, type Mood } from './swimmer';
import * as tubes from './tubes';
import * as show from './circuit';
import { picket } from './picket';
import { shield } from './shield';
import { DISPLAY, BODY, floorDots, INK, Pen, scaleOf, sprite, type C2, type P } from './ink';
import { boulder, crest, current, highest, lowest, NUC, pipe, project, put, rail, thing, X, Y, type View } from './things';
import { eyesOn, SCENERY } from './themes';

export { BODY, DISPLAY } from './ink';
export { helix, heartShape, NUC, nucSprite, project, type View } from './things';

// ------------------------------------------------------------------ floor
function backdrop(c: C2, v: View, L: Level) {
  const b = L.world.look, art = SCENERY[L.world.dress ?? L.world.theme], S = v.S, half = v.W / S / 2;
  // Halftone bands drifting slowly. Every pixel is painted once: this is the biggest surface of the picture.
  const q = scaleOf(c), whole = (n: number) => Math.round(n * q) / q, bands = v.H / 280 + 2.2; c.save(); c.translate(whole(-20), whole(((v.camY * S * 0.25) % 280) - 300));
  c.fillStyle = b.bg; for (let i = 0; i < bands; i++) c.fillRect(0, i * 280 + 198, v.W + 40, 84);
  for (let i = 0; i < bands; i++) { c.fillStyle = floorDots(c, b.bg2, b.bg, i % 2 ? 2.6 : 1.8, 8); c.fillRect(0, i * 280, v.W + 40, 200); }
  c.restore();
  // Far silhouettes, in two layers that slide at their own pace
  for (const [par, cell, sc, seed] of [[0.3, 340, 1.5, 11], [0.55, 290, 1, 29]] as const) {
    const bx = v.camX * par, by = v.camY * par, i0 = Math.floor((by - (v.H * (1 - v.anchor)) / S) / cell) - 1, i1 = Math.ceil((by + (v.H * v.anchor) / S) / cell) + 1, k0 = Math.floor((bx - half) / cell) - 1, k1 = Math.ceil((bx + half) / cell);
    for (let i = i0; i <= i1; i++) for (let k = k0; k <= k1; k++) {
      const h = i * 31 + k * 17; if (n2(h, seed + 2) < 0.52) continue;
      const x = (k + 0.2 + n2(h, seed) * 0.6) * cell, y = (i + n2(h, seed + 1) * 0.7) * cell, kind = Math.floor(n2(h, seed + 5) * art.deco.length);
      c.save(); c.translate(v.W / 2 + (x - bx) * S, v.H * v.anchor - (y - by) * S); c.scale(S * sc, S * sc); sprite(c, `@deco.${kind}`, 180, 200, 0, (p) => art.deco[kind](p, b.deco, b.deco2)); c.restore();
    }
  }
}

/** Small flat things stuck to the floor: they give the speed something to rush past. */
function litter(c: C2, v: View, L: Level) {
  const b = L.world.look, art = SCENERY[L.world.dress ?? L.world.theme], soap = L.world.twist === 'soap', cell = 190, half = v.W / v.S / 2, i0 = Math.floor(lowest(v) / cell) - 1, i1 = Math.ceil(highest(v) / cell), k0 = Math.floor((v.camX - half) / cell) - 1, k1 = Math.ceil((v.camX + half) / cell);
  for (let i = i0; i <= i1; i++) for (let k = k0; k <= k1; k++) {
    const h = i * 13 + k * 71; if (n2(h, 71) < 0.5) continue; const x = (k + n2(h, 72)) * cell, y = (i + n2(h, 73)) * cell, q = Math.floor(n2(h, 74) * art.litter.length);
    put(c, v, x, y, 0.75 + n2(h, 75) * 0.6, n2(h, 76) * 6, () => { if (soap && n2(h, 77) < 0.6) sprite(c, 'soapy', 90, 90, 0, (p) => { for (const [a, d, r] of [[-16, 8, 17], [14, -10, 22], [20, 24, 9]]) { p.c.globalAlpha = 0.5; p.blob(a, d, r, r, { f: '#ffffff', s: false }); p.c.globalAlpha = 0.9; p.blob(a - r * 0.3, d - r * 0.3, r * 0.22, r * 0.3, { f: '#fff', s: false }); } }); else sprite(c, `@lit.${q}`, 76, 76, 0, (p) => art.litter[q](p, b.deco, b.deco2)); });
  }
}

/** Tiny onlookers swimming about. They scatter when somebody rushes through. */
function shoals(c: C2, v: View, L: Level, race: Race) {
  const b = L.world.look, me = race.me, cell = 620;
  for (let i = Math.max(0, Math.floor(lowest(v) / cell)); i <= highest(v) / cell; i++) {
    if (n2(i, 81 + (L.seed % 13)) < 0.3) continue; const y = (i + 0.3 + n2(i, 82) * 0.4) * cell, side = n2(i, 83) < 0.5 ? 0.28 : 0.72, a = at(L.lo, y), d = at(L.hi, y), x = a + (d - a) * side, n = 4 + Math.floor(n2(i, 84) * 5);
    for (let k = 0; k < n; k++) {
      const o = k * 2.4 + n2(k + i, 85) * 2, r = 14 + (k % 3) * 15, t = v.t * (0.8 + (k % 3) * 0.3) + o; let px = x + Math.cos(t) * r, py = y + Math.sin(t * 1.3) * r * 0.8, rot = Math.atan2(-Math.sin(t), -Math.cos(t * 1.3)) ;
      const dx = px - me.x, dy = py - me.y, q = Math.hypot(dx, dy), run = Math.max(0, 1 - q / 170); if (run > 0) { const m = run * 95; px += ((dx || 1) / (q || 1)) * m; py += (dy / (q || 1)) * m; rot = Math.atan2(dx, dy); }
      put(c, v, px, py, 0.9 + run * 0.35, rot + Math.sin(v.t * 14 + k) * 0.2, () => sprite(c, '@shoal', 26, 40, v.boil + k, (p) => { p.line([[0, 2], [2, 9], [-1, 16]], 2.4, b.line); p.blob(0, -4, 6, 7, { f: b.soft, lw: 2.2, s: b.line }); p.dot(-2, -6, 1.3, b.line); p.dot(2, -6, 1.3, b.line); }));
    }
  }
}

// ------------------------------------------------------------------ banks
const CHEERS: Bi[] = [['Allez !', 'Go go go!'], ['Plus vite !', 'Faster!'], ['C’est qui ?', 'Who’s that?'], ['Bravo !', 'Bravo!'], ['Doucement !', 'Easy now!'], ['Il pleut ?', 'Is it raining?'], ['À gauche !', 'Go left!'], ['Mamaaan !', 'Mummyyy!'], ['Oh !', 'Oh!'], ['Champion !', 'Champion!'], ['Attention !', 'Watch out!'], ['Encore eux…', 'Them again…']];

/** Banks are made of jelly: they bulge where a racer brushes past, and ripple behind. */
function jelly(race: Race, y: number, wall: number, side: number): number {
  const m = race.me, d = y - m.y; if (d > 220 || d < -520) return 0; const amp = race.level.world.twist === 'spring' ? 1.9 : 1, near = Math.max(0, 1 - Math.abs(wall - m.x) / (m.mega > 0 ? 190 : 110)), go = Math.min(1.3, m.v / 700);
  const push = near * go * (m.mega > 0 ? 30 : 17) * Math.exp(-((d / 75) ** 2)), wake = d < 0 ? Math.exp(d / 190) * (1.2 + Math.min(4, m.rush) * 1.9) * Math.sin(d / 21 + race.t * 24 + side) * Math.max(0.35, near) : 0;
  return (push + wake) * amp;
}
function bank(v: View, race: Race, f: (y: number) => number, y0: number, y1: number, side: number, st: number, cap?: (y: number) => number): P[] {
  const pts: P[] = [], wave = SCENERY[race.level.world.dress ?? race.level.world.theme].wave, n0 = Math.ceil(y0 / st), n1 = Math.floor(y1 / st); let first = true;
  const one = (y: number, n: number) => { const x = f(y), j = (n2(n, side * 3 + v.boil) - 0.5) * 1.6; let o = wave(y + side * 40) + jelly(race, y, x, side); if (cap) o = Math.min(o, cap(y)); pts.push([X(v, x + side * (o + j)), Y(v, y)]); };
  for (let n = n0; n <= n1; n++) { if (first && n * st > y0 + 0.5) one(y0, n - 1); first = false; one(n * st, n); } if (n1 * st < y1 - 0.5) one(y1, n1 + 1);
  return pts;
}
const trace = (c: C2, pts: P[], dx = 0, wob = 0, more = false) => { if (!more) c.beginPath(); pts.forEach((q, i) => { const x = q[0] + dx + (wob ? Math.sin(i * 0.7 + wob) * 2 : 0); if (i) c.lineTo(x, q[1]); else c.moveTo(x, q[1]); }); };

/** Fills a mass of wall: colour, halftone, growth rings and whatever is buried in it. */
function mass(c: C2, v: View, b: Look, p: Path2D, edges: [P[], number][], inside?: () => void) {
  c.fillStyle = floorDots(c, b.wall2, b.wall, 1.9, 7, X(v, 0), Y(v, 0)); c.fill(p); c.save(); c.clip(p);
  c.lineCap = 'round'; c.strokeStyle = b.wall2; c.lineWidth = 3 * v.S; c.beginPath(); for (const [e, s] of edges) for (const o of [15, 31, 52]) trace(c, e, s * o * v.S, o, true); c.stroke();
  inside?.(); c.restore();
}

function local(c: C2, v: View, race: Race, x: number, y: number, i: number, side: number, s = 1) {
  const L = race.level, art = SCENERY[L.world.dress ?? L.world.theme], k = Math.floor(n2(i, side + 5) * 3), me = race.me, near = Math.max(0, 1 - Math.abs(y - me.y) / 300) * (race.t > 0 ? 1 : 0.3), motif = motifOf(L.world);
  const pulse = motif === 'pulse' ? thump(Math.max(0, race.t)) : null;
  const hop = (pulse ?? Math.abs(Math.sin(v.t * (4 + k + near * 7) + i))) * (3 + near * 13);
  const sway = pulse === null ? Math.sin(v.t * 12 + i) * near * 0.12 : (pulse - 0.3) * (i % 2 ? 0.4 : -0.4);
  put(c, v, x, y + hop, s * (1 + near * 0.12), side * 0.2 + sway, () => sprite(c, `@loc.${k}.${getLang()}`, 74, 76, v.boil + i, art.locals[k]));
  if (!motif && !art.hush && near > 0.2 && race.t > 0 && n2(i, 91 + side) > 0.72) {
    const say = art.cheers ?? CHEERS, word = bi(say[Math.floor(n2(i, 92 + side) * say.length)]); put(c, v, x - side * 8, y + 62 + hop, 1.1, 0, () => { c.font = `700 15px ${BODY}`; const w = c.measureText(word).width / 2 + 9; new Pen(c, i, v.boil).shape([[-w, -13], [0, -16], [w, -13], [w, 9], [6, 12], [0, 23], [-5, 12], [-w, 9]], { f: '#fff6e6', lw: 2.6 }); c.fillStyle = INK; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(word, 0, -1); });
  }
}

function walls(c: C2, v: View, race: Race) {
  const L = race.level, b = L.world.look, art = SCENERY[L.world.dress ?? L.world.theme], y0 = lowest(v) - 40, y1 = highest(v) + 40, st = v.S * 400 / v.W < 0.7 ? 16 : 13, S = v.S, elastic = L.world.twist === 'spring', half = v.W / S / 2;
  const buried = (x: number, y: number, h: number, s: number) => { const kind = Math.floor(n2(h, 95) * art.deco.length); put(c, v, x, y, s, n2(h, 96) * 0.8 - 0.4, () => sprite(c, `@bur.${kind}`, 180, 200, 0, (p) => art.deco[kind](p, b.wall2, b.wall))); };
  const outline = (pts: P[]) => { c.lineJoin = 'round'; trace(c, pts); c.strokeStyle = b.line; c.lineWidth = (elastic ? 11 : 4.2) * S; c.stroke(); if (elastic) { c.strokeStyle = b.accent; c.lineWidth = 5.4 * S; c.stroke(); } };
  for (const side of [-1, 1]) {
    const line = side < 0 ? L.lo : L.hi, f = (y: number) => at(line, y), pts = bank(v, race, f, y0, y1, side, st), ex = side < 0 ? -30 : v.W + 30; if (pts.every((q) => (side < 0 ? q[0] < -8 : q[0] > v.W + 8))) continue;
    const p = new Path2D(); p.moveTo(ex, pts[0][1]); for (const q of pts) p.lineTo(q[0], q[1]); p.lineTo(ex, pts[pts.length - 1][1]); p.closePath();
    mass(c, v, b, p, [[pts, side]], () => { for (let i = Math.floor(y0 / 270); i <= Math.ceil(y1 / 270); i++) { const h = i * 5 + side, y = (i + n2(h, 97) * 0.6) * 270, x = f(y) + side * (120 + n2(h, 98) * 90); if (Math.abs(x - v.camX) < half + 90) buried(x, y, h, 0.75); } });
    outline(pts);
    for (let i = Math.floor(y0 / 170); i <= Math.ceil(y1 / 170); i++) { if (n2(i, side + 9 + (L.seed % 31)) < 0.55) continue; const y = (i + n2(i, side + 3) * 0.45) * 170, x = f(y) + side * 27; if (Math.abs(x - v.camX) < half + 40) local(c, v, race, x, y, i, side); }
  }
  const seen = new Set<Hole>(); for (let y = y0 - 400; y <= y1 + 400; y += 400) for (const h of L.holesNear(y)) seen.add(h); for (const h of L.holesNear(y1 + 400)) seen.add(h);
  for (const h of seen) {
    if (h.seal && h.y0 > y0 - 60 && h.y0 - SKIN < y1) skin(c, v, race, h);
    if (h.y1 < y0 || h.y0 > y1) continue; const a = Math.max(h.y0, y0), z = Math.min(h.y1, y1), wide = (y: number) => Math.max(0, at(h.hi, y - h.y0) - at(h.lo, y - h.y0)), cap = (y: number) => wide(y) * 0.38;
    const lp = bank(v, race, (y) => at(h.lo, y - h.y0), a, z, 1, st, cap), rp = bank(v, race, (y) => at(h.hi, y - h.y0), a, z, -1, st, cap); if (lp.length < 2 || rp.length < 2) continue;
    const p = new Path2D(); lp.forEach((q, i) => (i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1]))); for (let i = rp.length - 1; i >= 0; i--) p.lineTo(rp[i][0], rp[i][1]); p.closePath();
    const mid = (y: number) => (at(h.lo, y - h.y0) + at(h.hi, y - h.y0)) / 2;
    mass(c, v, b, p, [[lp, 1], [rp, -1]], () => { for (let i = Math.floor(a / 260); i <= Math.ceil(z / 260); i++) { const y = (i + 0.3) * 260; if (y < h.y0 || y > h.y1 || wide(y) < 210) continue; const x = mid(y) + (n2(i, 99 + h.id) - 0.5) * (wide(y) - 190); if (Math.abs(x - v.camX) < half + 90) buried(x, y, i * 3 + h.id, Math.min(1.3, wide(y) / 260)); } });
    outline(lp); outline(rp);
    // Whoever lives there comes to the shore to watch.
    for (let i = Math.floor(a / 150); i <= Math.ceil(z / 150); i++) { const y = (i + 0.4) * 150; if (y < h.y0 + 60 || y > h.y1 - 60) continue; const w = wide(y), q = n2(i, 101 + h.id); if (w < 62 || q < (h.islet ? 0.35 : 0.5)) continue; const side = w < 130 ? 0 : q < 0.75 ? 1 : -1, x = side ? (side > 0 ? at(h.lo, y - h.y0) + 28 : at(h.hi, y - h.y0) - 28) : mid(y); if (Math.abs(x - v.camX) < half + 40) local(c, v, race, x, y, i + h.id * 7, side, w < 130 ? Math.min(1.1, w / 78) : 1); }
  }
}

/** Thin skin across the mouth of a secret path. Enough speed bursts it. */
function skin(c: C2, v: View, race: Race, h: Hole) {
  const L = race.level, b = L.world.look, ax = at(h.seal < 0 ? L.lo : L.hi, h.y0 - SKIN), bx = h.lo[0], ay = h.y0 - SKIN, p = new Pen(c, h.id + 3, v.boil, b.line, 0.9), S = v.S, dx = bx - ax, len = Math.hypot(dx, SKIN), nx = SKIN / len, ny = -dx / len, ready = race.me.rush >= 1.6;
  const pts = (off: number, f0: number, f1: number): P[] => { const o: P[] = []; for (let i = 0; i <= 10; i++) { const f = f0 + ((f1 - f0) * i) / 10, w = Math.sin(f * 9 + v.t * 5) * 4 * Math.sin(f * Math.PI) + off; o.push([X(v, ax + dx * f + nx * w), Y(v, ay + SKIN * f + ny * w)]); } return o; };
  if (h.open) { for (const [f0, f1] of [[0, 0.16], [0.86, 1]]) p.shape([...pts(-8, f0, f1), ...pts(8, f0, f1).reverse()], { f: b.soft, lw: 3 * S, a: 0.8 }); return; }
  p.shape([...pts(-11, 0, 1), ...pts(11, 0, 1).reverse()], { f: b.soft, lw: 4 * S, a: 0.88 }); c.save(); c.lineCap = 'round'; c.strokeStyle = b.accent; c.lineWidth = 4 * S; c.setLineDash([3 * S, 15 * S]); trace(c, pts(0, 0.03, 0.97)); c.stroke(); c.restore();
  // Cracks and arrows: this is a way in, not a wall.
  const s = h.seal < 0 ? 1 : -1; for (const f of [0.3, 0.55, 0.8]) { const x = ax + dx * f, y = ay + SKIN * f; put(c, v, x + s * nx * 40, y + s * ny * 40 - 4, 1 + (ready ? Math.sin(v.t * 14) * 0.12 : 0), Math.atan2(-s * nx, -s * ny) + Math.PI, () => sprite(c, ready ? 'skingo' : 'skinno', 56, 56, v.boil, (q) => { q.poly([[-16, 8], [0, -14], [16, 8], [0, 1]], { f: ready ? '#ffe45c' : '#fff', lw: 3 }); })); }
}

// ------------------------------------------------------------------ racers
export function moodOf(r: Racer): Mood {
  if (resting(r)) return BOT_KINDS[r.ai.kind] === 'sleeper' ? 'sleep' : 'happy';
  if (r.slip > 0.35 && r.slip < 1.05 && r.brake <= 0) return 'hurt';
  if (r.stun > 0 || (r.inv > 0.7 && r.kind !== 'net' && r.hits > 0 && r.v < 330)) return 'hurt';
  if (r.fin !== null || r.mega > 0 || r.surf > 0 || r.pipe) return 'happy';
  return 'go';
}

const RUSHC = ['#ffffff', '#ffe45c', '#ff8a3c', '#ff4fa0'];
export const rushColor = (rush: number) => RUSHC[Math.max(0, Math.min(3, Math.floor(rush + 0.25)))];

/** Racers that the level keeps out of sight. */
let hidden: ((r: Racer) => boolean) | null = null, sized: ((r: Racer) => number) | null = null;
function racer(c: C2, v: View, L: Level, r: Racer, me: boolean, dark: boolean) {
  const [wx, wy, turn] = r.fin === null ? standing(L, r) : inYolk(L, r, v.t), [x, y] = project(v, wx, wy), far = excess(r.skin.pack) * v.S * v.fat * 1.5; if (y < -120 - far || y > v.H + 130 + far || x < -90 - far || x > v.W + 90 + far) return;
  if (r.gulp > 0 || hidden?.(r)) return; if (r.z > 4) show.shadow(c, v, r);
  const S = v.S * v.fat, giant = r.mega > 0 ? 1 + 0.75 * Math.min(1, r.mega * 3) : 1, k = S * (r.st.radius < 13 ? 0.82 : 1) * (me ? 1.2 : 0.98) * giant * (sized?.(r) ?? 1) * (r.pipe ? 0.85 : 1) * show.soar(r.z) * (r.gun ? 0.8 : 1), up = r.z * show.LIFT * v.S, out = r.gun ? 0.42 * Math.sin(r.lean / 0.7) : 0;
  c.save(); c.translate(x + (r.gun ? Math.sin(out) * 62 * v.S : 0), y - up - (r.gun ? Math.cos(out) * 62 * v.S : 0)); c.scale(k, k); if (turn) c.rotate(turn);
  if (me) { c.fillStyle = dark ? 'rgba(255,255,255,.2)' : 'rgba(255,255,255,.5)'; c.beginPath(); c.arc(0, 4, 31 + Math.sin(v.t * 6) * 1.5, 0, 7); c.fill(); }
  // Riding a wave: a little board under the belly
  if (r.surf > 0) { c.save(); c.rotate(r.lean * 0.3 + Math.sin(v.t * 9) * 0.08); sprite(c, 'board', 80, 110, v.boil, (p) => { p.shape([[0, -46], [17, -20], [18, 18], [9, 42], [-9, 42], [-18, 18], [-17, -20]], { f: '#ff7a4f', lw: 3.2 }); p.line([[0, -38], [0, 36]], 4, '#fff6e6'); }); c.restore(); }
  // The faster, the thicker the bow wave in front of the head.
  if (r.rush > 0.8 && r.dig <= 0 && r.brake <= 0) { const w = Math.min(1, (r.rush - 0.8) / 2); c.strokeStyle = rushColor(r.rush); c.lineCap = 'round'; for (let i = 0; i < (r.rush > 2 ? 2 : 1); i++) { c.globalAlpha = 0.9 - i * 0.4; c.lineWidth = 3 + 4 * w; c.beginPath(); c.arc(0, 6, 29 + i * 9 + Math.sin(v.t * 30) * 1.2, -Math.PI / 2 - 0.55 - w * 0.5, -Math.PI / 2 + 0.55 + w * 0.5); c.stroke(); } }
  c.globalAlpha = 1;
  if (r.dig <= 0 && (r.dash > 0 || r.boost > 0 || r.strike)) { const p = new Pen(c, 3, v.boil); for (const s of [-1, 0, 1]) p.poly([[s * 11 - 6, 14], [s * 11 + Math.sin(v.t * 40 + s) * 3, r.dash > 0 || r.strike ? 66 : 42], [s * 11 + 6, 14]], { f: s ? '#ff8a3c' : '#ffe45c', lw: 2.4 }); }
  {
    if (r.twirl) c.rotate(r.twirl);
    const flick = r.inv > 0 && r.spin <= 0 && Math.floor(v.t * 14) % 2 === 0 && r.mega <= 0 && r.hits > 0 && !r.pipe && !r.hop && !r.gun;
    if (flick) c.globalAlpha = 0.45;
    if (r.dig > 0 && r.fin === null) c.translate(Math.sin(v.t * 47) * Math.min(2.6, r.rate * 0.3), -Math.abs(Math.sin(r.phase / 2)) * 5); // head first, again and again
    drawSwimmer(c, { skin: r.skin, genome: r.genome, phase: r.phase, drive: r.dig > 0 ? Math.min(1.1, 0.3 + r.rate / 9) : r.brake > 0 ? 0.1 : r.drive, lean: r.lean, rush: r.rush, mood: moodOf(r), t: v.t, boil: v.boil, ghost: r.fin !== null && r.kind !== 'me', star: me });
    c.globalAlpha = 1;
  }
  if (r.twirl) c.rotate(-r.twirl); if (turn) c.rotate(-turn); c.translate(0, 3); shield(c, r, v.t, v.boil);
  c.restore();
  c.save(); c.translate(x, y - up); c.scale(S, S);
  if (r.spin > 0) { c.strokeStyle = me ? '#ffc93c' : '#ffffff'; c.lineWidth = 5; c.lineCap = 'round'; for (const o of [0, 2.1, 4.2]) { c.beginPath(); c.arc(0, 0, 33, v.t * 18 + o, v.t * 18 + o + 1.2); c.stroke(); } }
  if (r.stun > 0) for (let i = 0; i < 3; i++) { const a = v.t * 7 + i * 2.1; c.save(); c.translate(Math.cos(a) * 21, -25 + Math.sin(a) * 6); sprite(c, 'stun', 22, 22, v.boil, (p) => p.star(0, 0, 8, { f: '#ffe45c', lw: 2 })); c.restore(); }
  c.restore();
}

/** Names already written in this picture: the next ones step over them. */
const names: [number, number, number][] = [];
function tag(c: C2, v: View, r: Racer, me: boolean) {
  const [x, y] = project(v, r.x, r.y), S = v.S * v.fat; if (me || r.fin !== null || r.dig > 0 || y < 40 || y > v.H + 20) return;
  const z = Math.max(12.5 * (v.W / 400), 11 * S); // readable however far the camera is
  c.font = `800 ${z}px ${BODY}`; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.lineJoin = 'round'; c.lineWidth = z * 0.32;
  c.strokeStyle = r.bot ? 'rgba(32,18,63,.7)' : INK; c.fillStyle = r.bot ? '#fff6e6' : '#ffe45c'; const half = c.measureText(r.name).width / 2 + z * 0.3; let ty = y - (r.star && r.rank === 1 ? 72 : 47) * S; // above its crown
  for (let i = 0; i < 4 && names.some((n) => Math.abs(n[0] - x) < n[2] + half && Math.abs(n[1] - ty) < z * 1.05); i++) ty -= z * 1.15; names.push([x, ty, half]);
  c.strokeText(r.name, x, ty); c.fillText(r.name, x, ty);
}

// ------------------------------------------------------------------ weather
/** Gusts blow leaves and streaks across the track, a whisper announces them. */
function wind(c: C2, v: View, b: Look, t: number) {
  const g = gust(t), k = Math.abs(g); if (k < 0.01) return; const dir = Math.sign(g), warn = k < 0.05, W = v.W, H = v.H; c.save(); c.lineCap = 'round'; c.strokeStyle = b.dark ? '#fff' : INK;
  for (let i = 0; i < 15; i++) {
    const y = ((i * 0.618 + 0.13) % 1) * H, q = (v.t * (warn ? 0.25 : 1.5) * (0.8 + (i % 4) * 0.15) + i * 0.37) % 1, x = (dir > 0 ? q : 1 - q) * (W + 260) - 130, l = (warn ? 34 : 130) * (0.6 + (i % 3) * 0.3);
    c.globalAlpha = warn ? 0.35 : 0.2 + k * 0.45; c.lineWidth = warn ? 2 : 3; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + dir * l * 0.6, y - 7, x + dir * l, y); if (i % 3 === 0) c.arc(x + dir * l, y - 7, 7, Math.PI / 2, dir > 0 ? -Math.PI * 0.8 : Math.PI * 1.8, dir > 0); c.stroke();
  }
  c.restore();
}

/** Lights out: a halo around the player, glowing prizes, and eyes in the dark. */
function night(c: C2, v: View, race: Race, vis: Ent[], t: number, dim = 1) {
  const m = race.me, [x, y0] = project(v, m.x, m.y), y = y0 - 130 * v.S, S = v.S, r = 430 * S * (m.mega > 0 ? 1.5 : 1), g = c.createRadialGradient(x, y, r * 0.42, x, y, r); g.addColorStop(0, 'rgba(12,6,34,0)'); g.addColorStop(0.7, `rgba(12,6,34,${0.72 * dim})`); g.addColorStop(1, `rgba(12,6,34,${0.93 * dim})`);
  // Chrome keeps dithering whatever is painted after a gradient, which is ten times slower: hence the save and restore.
  c.save(); c.fillStyle = g; c.fillRect(0, 0, v.W, v.H); c.restore();
  for (const e of vis) {
    const ex = X(v, entX(e, t)), ey = Y(v, entY(e, t)), d = Math.hypot(ex - x, ey - y); if (d < r * 0.7) continue; const a = Math.min(1, (d - r * 0.7) / (r * 0.25));
    if (e.k === 'nuc' || e.k === 'gene' || e.k === 'ring' || e.k === 'shield') { c.globalAlpha = a * (0.4 + 0.2 * Math.sin(v.t * 5 + e.id)); c.fillStyle = e.k === 'nuc' ? NUC[e.a % 4] : e.k === 'shield' ? '#8fe3ff' : '#ffe45c'; c.beginPath(); c.arc(ex, ey, 17 * S, 0, 7); c.fill(); }
    else if ((v.t * 0.7 + e.id * 0.31) % 1 > 0.08 && ['spike', 'bact', 'pillar', 'rotor', 'boulder', 'bubble', 'whirl', 'bumper', 'worm'].includes(e.k)) { c.globalAlpha = a; c.fillStyle = e.k === 'bumper' || e.k === 'bubble' ? '#bff7d0' : '#fff'; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(ex + s * 6 * S, ey, 3.6 * S, 4.6 * S, 0, 0, 7); c.fill(); } }
  }
  c.globalAlpha = 1;
}

/** `under` draws whatever belongs just below the racers. */
export function renderRace(c: C2, race: Race, v: View, under?: () => void) {
  const L = race.level, b = L.world.look, y0 = lowest(v) - 130, y1 = highest(v) + 200, t = Math.max(0, race.t), me = race.me, half = v.W / v.S / 2 + 140;
  const S = race.stunts, art = artOf(race); hidden = art?.hides ? (r) => art.hides!(r, race) : null; sized = art?.size ? (r) => art.size!(r, race) : null;
  if (art?.scene?.(c, v, race, t)) { // somewhere else altogether: only the racers are the same
    under?.(); art.under?.(c, v, race, t); for (let i = race.order.length - 1; i >= 0; i--) if (race.order[i] !== me) racer(c, v, L, race.order[i], false, b.dark); racer(c, v, L, me, true, b.dark); art.over?.(c, v, race, t); return;
  }
  backdrop(c, v, L); litter(c, v, L); if (S) show.ground(c, v, race, b, t); art?.floor?.(c, v, race, t);
  const vis: Ent[] = []; L.near(y0, y1, (e) => { if (e.k === 'worm' || e.k === 'gate' || e.k === 'picket' || e.k === 'amp' || e.k === 'timer' || e.k === 'own' || Math.abs(e.x - v.camX) < half + e.r + Math.abs(e.k === 'spike' || e.k === 'bact' ? e.a : 0)) vis.push(e); });
  const bands = L.empty ? [] : [...new Set([...L.bandsNear(y0), ...L.bandsNear(me.y), ...L.bandsNear(y1)])].filter((q) => q.y1 > y0 && q.y0 < y1);
  for (const q of bands) if (q.k === 'flow' || q.k === 'against') current(c, v, b, q);
  for (const e of vis) if (e.k === 'acid' || e.k === 'whirl') thing(c, v, b, race, e, t);
  if (!L.empty) shoals(c, v, L, race);
  if (!L.world.story?.bare) egg(c, v, race);
  for (const q of bands) if (q.k === 'rail' && !art?.rail?.(c, v, race, q)) rail(c, v, b, q, me.rail === q, me.y);
  const stunt = (e: Ent) => art?.stunt?.(c, v, race, e, t, false) || show.stunt(c, v, b, race, e, t); if (S) for (const e of vis) if (e.k === 'bull') stunt(e);
  for (const e of vis) if (!LATER.has(e.k) && !(S && e.k !== 'bull' && stunt(e)) && !art?.dress?.(c, v, b, race, e, t)) thing(c, v, b, race, e, t);
  if (art?.thing) for (const e of vis) if (e.k === 'own') art.thing(c, v, b, race, e, t);
  if (S) { tubes.folk(c, v, race, t); show.bars(c, v, race, b, t); }
  for (const e of vis) if (e.k === 'picket') picket(c, v, b, e, t);
  for (const m of race.mines) put(c, v, m.x, m.y, 1, Math.sin(v.t * 9 + m.x) * 0.15, () => sprite(c, 'mine', 50, 56, v.boil, (p) => { p.blob(0, 2, 15, 19, { f: '#fffaf0', lw: 3 }); eyesOn(p, 0, 0, 5, 3); p.line([[-8, -6], [-2, -3]], 2); p.line([[8, -6], [2, -3]], 2); }));
  for (const e of vis) if (e.k === 'curtain' || e.k === 'gate') thing(c, v, b, race, e, t);
  for (const s of race.shots) put(c, v, s.x, s.y, 1, Math.atan2(s.vx, s.vy), () => sprite(c, 'shot', 20, 44, v.boil, (p) => p.poly([[0, -18], [6, 15], [-6, 15]], { f: '#ff8fb5', lw: 2.4 })));
  const away = me.dig <= 0; // the weather keeps out of the Egg’s cave
  if (away && L.world.twist === 'tide' && race.t > 0) for (let n = Math.max(0, wavesPast(race.t, y1) - 1); n <= wavesPast(race.t, y0); n++) { const y = waveY(race.t, n); if (y > y0 && y < y1) crest(c, v, y, b); }
  walls(c, v, race); if (S) { tubes.gland(c, v, race); show.maw(c, v, race, false); show.josiane(c, v, race); }
  for (const q of bands) if (q.k === 'pipe') pipe(c, v, b, q, false);
  under?.(); art?.under?.(c, v, race, t);
  for (let i = race.order.length - 1; i >= 0; i--) { const r = race.order[i]; if (r !== me) racer(c, v, L, r, false, b.dark); }
  if (S) show.double(c, v, race); racer(c, v, L, me, true, b.dark); siegeTags(c, v, race); if (S) { show.above(c, v, race, art?.stunt ? vis.filter((e) => !art.stunt!(c, v, race, e, t, true)) : vis, t); show.maw(c, v, race, true); show.portals(c, v, race); }
  for (const q of bands) if (q.k === 'pipe') pipe(c, v, b, q, true);
  // Names for friends only; a crown is enough to spot the leader.
  names.length = 0; for (const r of race.racers) if ((r.kind === 'net' && !r.bot) || r.star) tag(c, v, r, r === me);
  const lead = race.order[0]; if (lead && lead.fin === null && lead.dig <= 0 && !race.tuto && !race.act?.brawl && !race.lost && race.t > 0) put(c, v, lead.x, lead.y + 48 * v.fat + lead.z * show.LIFT * 1.5 + Math.sin(v.t * 5) * 2, v.fat, 0, () => sprite(c, 'crown', 40, 34, v.boil, (p) => { p.poly([[-14, 9], [-16, -8], [-7, 0], [0, -12], [7, 0], [16, -8], [14, 9]], { f: '#ffc93c', lw: 2.8 }); p.dot(0, 3, 2.6, '#ff5d6c'); }));
  for (const m of race.mobs) mob(c, v, b, race, m);
  if (away && L.world.twist === 'wind' && race.t > 0) wind(c, v, b, race.t);
  if (away && L.world.twist === 'night') night(c, v, race, vis, t);
  const dark = S && away ? L.zone('dark', me.y) : null; if (dark) { night(c, v, race, vis, t, Math.min(1, (me.y - dark.y0) / 500, (dark.y1 - me.y) / 400)); show.glow(c, v, race); }
  art?.over?.(c, v, race, t);
}
const LATER = new Set(['acid', 'whirl', 'curtain', 'gate', 'picket', 'own']);

/** A boulder on its way down. */
function mob(c: C2, v: View, b: Look, race: Race, m: Race['mobs'][number]) {
  if (Math.abs(m.y - race.me.y) > 2600) return; const y = Y(v, m.y);
  if (y < -80) { // still out of sight: warn where it comes from
    const x = Math.max(30, Math.min(v.W - 30, X(v, m.x))), f = 0.8 + Math.sin(v.t * 16) * 0.2; c.save(); c.translate(x, 128 * (v.W / 400)); c.scale((v.W / 400) * f, (v.W / 400) * f); sprite(c, 'warn', 60, 60, v.boil, (p) => { p.poly([[0, -20], [22, 17], [-22, 17]], { f: '#ffe45c', lw: 4 }); p.c.fillStyle = INK; p.c.font = `26px ${DISPLAY}`; p.c.textAlign = 'center'; p.c.fillText('!', 0, 13); }); c.restore(); return; }
  put(c, v, m.x, m.y, m.r / 38, m.ph * 0.42, () => boulder(c, b, v.boil));
}
