// The Egg: a grumpy planet in two shells, and everybody trying to get in.
import { hash, n2 } from '../../shared/rng';
import { bi, type Bi } from '../i18n';
import type { Level } from '../level';
import { EGG_IN, EGG_OUT, LAYERS, layerOf, standing, type Race, type Racer } from '../race';
import { EGG_LINES } from '../text';
import { BODY, DISPLAY, INK, Pen, sprite, type C2, type P } from './ink';
import { heartShape, put, X, Y, type View } from './things';

/** Distance from the centre where each layer starts: fluffy cells, jelly, yolk. */
const STEP = (EGG_OUT - EGG_IN) / LAYERS, JELLY = EGG_OUT - STEP, YOLK = JELLY - STEP;
export const LAYER_COL = ['#ff9ec4', '#c79bff', '#ffc93c'];
/** From half asleep to beside itself. */
const SKIN: [string, string, string][] = [['#ffe08a', '#ffc04a', '#fff3c4'], ['#ffc877', '#ff9f4a', '#ffe9b8'], ['#ff9d78', '#ff7058', '#ffd3b8']], GOLD: [string, string, string][] = [['#ffd23e', '#f0a020', '#fff4b0'], ['#ffc02e', '#ea8a12', '#ffeb9a'], ['#ff9b35', '#e8601c', '#ffdd9a']];

type Face = 'asleep' | 'cross' | 'furious' | 'panic' | 'in' | 'blow' | 'love';
/** The Egg minds the player first, then whoever is ahead. */
function faceOf(race: Race): { f: Face; heat: number } {
  const me = race.me, best = Math.max(0, ...race.racers.map((r) => r.dig)), heat = race.woke === null ? 0 : layerOf(me.dig > 0 ? me.dig : best);
  if (race.woke === null) return { f: 'asleep', heat }; if (me.fin !== null) return { f: me.rank === 1 ? 'love' : 'cross', heat: 0 };
  return { f: race.air > 0 ? 'in' : race.air < 0 ? 'blow' : (['cross', 'furious', 'panic'] as const)[heat], heat };
}

/** Those who made it swim laps inside. */
export function inYolk(L: Level, r: Racer, t: number): [number, number, number] {
  const q = t * 1.1 + (hash(r.id) % 60) / 10, a = r.spot * 0.6 + Math.sin(q) * 0.3, R = 258 + (hash(r.id) % 5) * 6;
  return [L.cx(L.len) + Math.sin(a) * R, L.len + EGG_OUT - Math.cos(a) * R, (Math.cos(q) > 0 ? 1 : -1) * 1.35 - a];
}

export function egg(c: C2, v: View, race: Race) {
  const L = race.level, y = Y(v, L.len); if (y < -60 || y > v.H + 1400 * v.S) return;
  const S = v.S, ex = X(v, L.cx(L.len)), ey = y - EGG_OUT * S, me = race.me, { f, heat } = faceOf(race), air = race.air, col = (L.world.gold ? GOLD : SKIN)[heat], digging = me.dig > 0 && me.fin === null;
  const jolt = digging ? Math.min(3, me.rate * 0.28) * Math.sin(v.t * 61) : 0, puff = air > 0 ? air * 0.055 : air * 0.03, beat = 1 + Math.sin(v.t * (2.2 + heat * 2.4)) * 0.01 + puff;
  if (race.woke !== null) rays(c, v, ex, ey, race, heat);
  c.save(); c.translate(ex + jolt * S, ey); c.scale(beat, beat);

  // Fluffy cells all around. They pop where somebody goes through.
  const holes = race.racers.filter((r) => r.dig > 0), n = 40;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + (race.woke === null ? v.t * 0.05 : 0), turn = Math.atan2(Math.sin(a), Math.cos(a)); if (Math.cos(a) < -0.2) continue;
    if (holes.some((r) => Math.abs(r.turn - turn) < 0.085 * Math.min(1, r.dig * 5))) continue;
    const R = (JELLY + 20 + (i % 2) * 9 + Math.sin(v.t * 3 + i) * 2) * S; c.save(); c.translate(Math.sin(a) * R, Math.cos(a) * R); c.scale(S * 1.12, S * 1.12); sprite(c, 'cor' + (i % 3), 74, 74, v.boil + i, (p) => { p.blob(0, 0, 27, 27, { f: ['#ff9ec4', '#ffb3d0', '#ff86b4'][i % 3], lw: 3.4 }); p.blob(-8, -9, 5, 7, { f: '#fff', s: false, a: 0.7, rot: 0.6 }); }); c.restore();
  }
  const p = new Pen(c, 8, v.boil, INK, 1.4);
  p.blob(0, 0, JELLY * S, JELLY * S, { f: '#e6ccff', lw: 5 * S, n: 22, w: 0.01 }); p.blob(-JELLY * 0.6 * S, JELLY * 0.7 * S, 34 * S, 12 * S, { f: '#fff', s: false, rot: 0.7, a: 0.8 });
  for (const r of holes) tunnel(c, r, S);
  p.blob(0, 0, YOLK * S, YOLK * S, { f: col[0], dots: col[1], dr: 2.4, lw: 6 * S, n: 22, w: 0.012 }); p.blob(-YOLK * 0.42 * S, -YOLK * 0.36 * S, YOLK * 0.2 * S, YOLK * 0.3 * S, { f: col[2], s: false, rot: 0.6 });
  if (L.world.gold) for (let i = 0; i < 7; i++) { const a = i * 2.4 + 0.6, q = YOLK * (0.62 + (i % 3) * 0.12) * S, z = 0.6 + 0.4 * Math.sin(v.t * 4 + i * 2); p.star(Math.cos(a) * q, Math.sin(a) * q, 15 * z * S, { f: '#fffbe0', s: false, n: 4, in: 0.3 }); }
  for (const r of holes) if (r.dig > 2 / LAYERS) { cracks(c, r, S); tunnel(c, r, S, true); }
  face(p, S * 2.5, YOLK * 0.36 * S, f, race, v);
  c.restore();
  if (f === 'asleep') for (let i = 0; i < 3; i++) { const q = (v.t * 0.5 + i / 3) % 1; c.globalAlpha = 1 - q; c.fillStyle = '#fff'; c.strokeStyle = INK; c.lineWidth = 6 * S; c.lineJoin = 'round'; c.font = `${(40 + i * 14) * S}px ${DISPLAY}`; c.textAlign = 'center'; c.textBaseline = 'middle'; const zx = ex + (120 + q * 90 + Math.sin(q * 8) * 14) * S, zy = ey + (40 - q * 170) * S; c.strokeText('z', zx, zy); c.fillText('z', zx, zy); c.globalAlpha = 1; }
  if (air < 0) gale(c, v, ex, ey + YOLK * 0.36 * S + 80 * S, -air); else if (race.woke !== null) mutter(c, v, race, f, ex, ey);
}

/** Sunbeams turning behind the Egg: something big is going on. */
function rays(c: C2, v: View, x: number, y: number, race: Race, heat: number) {
  const n = 14, R = v.H, a0 = v.t * (0.12 + heat * 0.12); c.globalAlpha = Math.min(1, (race.t - race.woke!) * 1.5) * 0.2; c.fillStyle = race.me.fin !== null ? '#fff' : ['#ffe45c', '#ff8a3c', '#ff4f6d'][heat]; c.beginPath();
  for (let i = 0; i < n; i++) { const a = a0 + (i / n) * 6.283; c.moveTo(x, y); c.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R); c.lineTo(x + Math.cos(a + 0.2) * R, y + Math.sin(a + 0.2) * R); c.closePath(); } c.fill(); c.globalAlpha = 1;
}

/** The way a racer has dug so far. Seen from the centre of the Egg. */
function tunnel(c: C2, r: Racer, S: number, yolk = false) {
  const to = EGG_OUT - r.dig * (EGG_OUT - EGG_IN) - 16, from = yolk ? YOLK + 4 : JELLY + 6; if (to > from - 6) return;
  const s = Math.sin(r.turn), k = Math.cos(r.turn); c.lineCap = 'round'; for (const [w, f] of [[r.kind === 'me' ? 62 : 48, INK], [r.kind === 'me' ? 52 : 39, yolk ? '#a8405a' : '#9a6ad0']] as const) { c.strokeStyle = f; c.lineWidth = w * S; c.beginPath(); c.moveTo(s * from * S, k * from * S); c.lineTo(s * to * S, k * to * S); c.stroke(); }
}
function cracks(c: C2, r: Racer, S: number) {
  const g = (r.dig - 2 / LAYERS) * LAYERS, seed = hash(r.id) % 90, n = r.kind === 'me' ? 7 : 3; c.strokeStyle = INK; c.lineCap = c.lineJoin = 'round'; c.lineWidth = (r.kind === 'me' ? 5 : 3.4) * S; c.beginPath();
  for (let i = 0; i < n; i++) { let a = r.turn + Math.PI + ((i + 0.5) / n - 0.5) * 2.7, x = Math.sin(r.turn) * (YOLK - 14), y = Math.cos(r.turn) * (YOLK - 14); const l = (0.5 + n2(i, seed) * 0.8) * g * (r.kind === 'me' ? 250 : 110); c.moveTo(x * S, y * S); for (let j = 0; j < 5; j++) { a += (n2(i * 7 + j, seed + 3) - 0.5) * 1.3; x += (Math.sin(a) * l) / 5; y += (Math.cos(a) * l) / 5; if (Math.hypot(x, y) > YOLK - 8) break; c.lineTo(x * S, y * S); } }
  c.stroke();
}

function face(p: Pen, k: number, fy: number, f: Face, race: Race, v: View) {
  const c = p.c, lead = race.order.find((r) => r.dig > 0 && r.fin === null) ?? race.me, gx = Math.max(-1, Math.min(1, lead.turn * 1.7)) * 8, air = race.air, t = v.t; c.save(); c.translate(0, fy); c.scale(k, k);
  const arc = (x: number, y: number, r: number, up: number) => p.line([[x - r, y], [x, y + up], [x + r, y]], 4.4);
  for (const s of [-1, 1]) {
    const x = s * 36, puffed = f === 'in' ? air : f === 'blow' ? -air * 0.5 : 0;
    p.blob(s * (60 + puffed * 8), 21, 13 + puffed * 13, 8 + puffed * 13, { f: f === 'panic' ? '#ffb59c' : f === 'furious' ? '#ff6a4f' : '#ff9e8a', s: puffed > 0.1 ? undefined : false, lw: 2.6 });
    if (f === 'asleep') { arc(x, -2, 17, 9); continue; }
    if (f === 'love') { c.save(); c.translate(x, 0); const z = 1 + Math.sin(t * 8) * 0.12; c.scale(z, z); heartShape(p, 19, '#ff4f6d', 3.4); c.restore(); continue; }
    if (f === 'in' || f === 'blow') { p.line([[x - s * 13, -9], [x + s * 9, 0], [x - s * 13, 9]], 4.8); continue; }
    const wide = f === 'panic', j = wide ? Math.sin(t * 34 + s) * 1.3 : 0; p.blob(x, 0, wide ? 24 : 21, wide ? 27 : 23, { f: '#fff', lw: 3.4 }); p.dot(x + gx + j, 11, wide ? 5.5 : 9); if (!wide) p.dot(x + gx - 3, 8, 2.6, '#fff');
    // Eyebrows do most of the talking.
    if (f === 'cross') p.line([[x - 21, -16 - s * 2], [x, -15], [x + 21, -16 + s * 2]], 6.5); else if (f === 'furious') p.line([[x - s * 24, -8], [x, -17], [x + s * 23, -29]], 8.5); else p.line([[x - s * 17, -38 + j], [x, -36], [x + s * 21, -28 + j]], 5.5);
  }
  if (f === 'asleep') p.blob(0, 28, 6 + Math.sin(t * 2) * 1.5, 6, { f: '#9c3a4a', lw: 3 });
  else if (f === 'cross') p.line([[-13, 31], [0, 27], [14, 33]], 4.6);
  else if (f === 'furious') { p.shape([[-23, 24], [0, 20], [23, 24], [22, 40], [0, 43], [-22, 40]], { f: '#fff', lw: 3.4 }); for (const x of [-11, 0, 11]) p.line([[x, 22], [x, 41]], 2.6); p.line([[-22, 32], [22, 32]], 2.6); c.save(); c.translate(76, -34); const z = 1 + Math.sin(t * 13) * 0.14; c.scale(z, z); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) p.line([[a * 13, b * 4], [a * 5, b * 5], [a * 4, b * 13]], 4.4, '#d8243f'); c.restore(); }
  else if (f === 'panic') { const w = Math.sin(t * 26) * 2; p.shape([[-17, 28 + w], [-6, 22 - w], [6, 23 + w], [18, 27 - w], [13, 42], [-13, 42]], { f: '#9c3a4a', lw: 3.4 }); for (let i = 0; i < 4; i++) { const q = (t * 1.5 + i * 0.27) % 1, s = i % 2 ? 1 : -1; p.blob(s * (62 + q * 34), -30 - q * 26 + q * q * 60, 4.4, 7, { f: '#8fe3ff', lw: 2.4, rot: s * 0.7 }); } }
  else if (f === 'in') p.blob(0, 30, 6, 5, { f: '#9c3a4a', lw: 3.4 }); else if (f === 'blow') p.blob(0, 31, 13 - air * 5, 13 - air * 7, { f: '#6e2338', lw: 4 });
  else p.shape([[-20, 23], [0, 28], [20, 23], [12, 40], [0, 44], [-12, 40]], { f: '#c8325a', lw: 3.4 });
  c.restore();
}

/** Its breath, fanning out over everybody. */
function gale(c: C2, v: View, x: number, y: number, k: number) {
  c.lineCap = 'round'; c.strokeStyle = '#fff'; for (let i = 0; i < 22; i++) { const a = ((i + 0.5) / 22 - 0.5) * 2.1, q = (v.t * 2.3 + i * 0.381) % 1, r0 = (60 + q * 480) * v.S, l = (50 + 70 * q) * v.S, bend = Math.sin(v.t * 9 + i) * 0.05; c.globalAlpha = k * 0.8 * (1 - q); c.lineWidth = (4 + q * 7) * v.S; c.beginPath(); c.moveTo(x + Math.sin(a) * r0, y + Math.cos(a) * r0); c.lineTo(x + Math.sin(a + bend) * (r0 + l), y + Math.cos(a + bend) * (r0 + l)); c.stroke(); }
  c.globalAlpha = 1;
}

/** What it thinks of all this. */
function mutter(c: C2, v: View, race: Race, f: Face, x: number, y: number) {
  const t = race.t - race.woke!, set: Bi[] = f === 'love' ? EGG_LINES.love : f === 'panic' ? EGG_LINES.panic : f === 'furious' ? EGG_LINES.furious : race.me.fin !== null ? EGG_LINES.late : EGG_LINES.cross, turn = Math.floor(t / 3.7), q = t % 3.7; if (v.hush || race.air || q > 2.7 || q < 0.15) return;
  const s = bi(set[(race.level.seed + turn) % set.length]), u = v.W / 400, z = u * Math.min(1, (q - 0.15) * 9) * (1 + Math.max(0, 0.3 - q) * 0.5); c.save(); c.translate(x, Math.max(190 * u, y - 52 * v.S)); c.scale(z, z); c.rotate(-0.03);
  c.font = `800 17px ${BODY}`; const w = Math.min(330, c.measureText(s).width) / 2 + 16; new Pen(c, 5, v.boil).shape([[-w, -17], [0, -21], [w, -17], [w + 2, 13], [16, 17], [4, 33], [-7, 17], [-w - 2, 13]], { f: '#fff', lw: 3.2 }); c.fillStyle = INK; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, 0, -2, 330); c.restore();
}

/** How far each rival has got: a small dial at the end of its tail, and a figure for the three ahead each time they reach a third. */
const seen = new WeakMap<Racer, { n: number; t: number }>(), MARKS = [0.3, 0.6, 0.9];
export function siegeTags(c: C2, v: View, race: Race) {
  if (race.woke === null) return; const top = race.order.filter((r) => r !== race.me && r.dig > 0 && r.fin === null).slice(0, 3);
  for (const r of race.racers) {
    if (r === race.me || r.dig <= 0 || r.fin !== null) continue; let m = seen.get(r); const n = MARKS.filter((q) => r.dig >= q).length; if (!m) seen.set(r, (m = { n, t: -9 })); if (n > m.n) { m.n = n; m.t = v.t; } else if (n < m.n && r.dig < 0.25) m.n = n;
    const hot = r.dig > 0.85, [px, py] = standing(race.level, r), a = r.turn, d = 104, x = px + Math.sin(a) * d, y = py - Math.cos(a) * d, age = v.t - m.t, big = age < 1.5 ? 1 + Math.max(0, 0.25 - age) * 3 : 0, tint = hot ? '#ff4fa0' : r.dig > 0.6 ? '#ff8a3c' : r.dig > 0.3 ? '#ffe45c' : '#fff';
    put(c, v, x, y, v.fat * 1.05, hot ? Math.sin(v.t * 40) * 0.12 : 0, () => {
      c.fillStyle = INK; c.beginPath(); c.arc(0, 0, 13, 0, 7); c.fill(); c.fillStyle = tint; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 9.5, -Math.PI / 2, -Math.PI / 2 + r.dig * 6.283); c.fill();
      if (!top.includes(r) || (!big && !hot)) return; const s = hot && !big ? '!' : `${Math.floor(r.dig * 100)} %`; c.font = `${hot ? 26 : 24}px ${DISPLAY}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = 7; c.strokeStyle = INK; c.scale(big || 1, big || 1); c.strokeText(s, 0, 30); c.fillStyle = tint; c.fillText(s, 0, 30);
    });
  }
  const lead = race.order.find((r) => r.fin === null); if (!lead || lead.dig <= 0) return; const [x, y] = standing(race.level, lead);
  put(c, v, x + Math.sin(lead.turn) * -46 * v.fat, y + Math.cos(lead.turn) * 46 * v.fat, v.fat, -lead.turn, () => sprite(c, 'crown', 40, 34, v.boil, (p) => { p.poly([[-14, 9], [-16, -8], [-7, 0], [0, -12], [7, 0], [16, -8], [14, 9]], { f: '#ffc93c', lw: 2.8 }); p.dot(0, 3, 2.6, '#ff5d6c'); }));
}
