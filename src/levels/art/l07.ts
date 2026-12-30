// What level 7 draws, plays and says by itself (see `Art` in draw/acts.ts): planets that are lost things, a copper T as big as a station, and a sun with a temper.
import * as audio from '../../audio';
import type { Duel } from '../../boss';
import type { Art } from '../../draw/acts';
import { BODY, INK, Pen, sprite, type C2, type P } from '../../draw/ink';
import { dial, lid, meter, pimples, shout, streak, strip, stripY, type Board } from '../../draw/siege';
import { eyesOn } from '../../draw/themes';
import { highest, lowest, project, put, X, Y, type View } from '../../draw/things';
import { tr } from '../../i18n';
import { at, type Ent, type Level } from '../../level';
import { standing, type Race } from '../../race';
import { ARMS, armAt, BALL, ECLIPSE, FALL, FLOAT, HALL, NAP, SAT, TAPE, WELL, type Orbit } from '../l07';

const GOLD = '#ffe45c', COPPER = '#e8894a', SHINE = '#ffd0a0', RUST = '#a94f2c', TEAL = '#7dffe0', { sin, cos, min, max, abs, PI } = Math, clamp = (v: number, a = 0, b = 1) => min(b, max(a, v)), ease = (f: number) => { const q = clamp(f); return q * q * (3 - 2 * q); };
const orbit = (race: Race) => race.act as Orbit;
/** The last picture: where things are on the screen, for whoever only gets a board. */
let last: View | null = null, owner: Race | null = null, taught = false, dawn = -9, jolt = -9;
/** Trail of the last throw, and pieces of tape. */
let trail: P[] = [];
const fresh = (race: Race) => { if (owner === race) return; owner = race; trail = []; dawn = jolt = -9; };

// ------------------------------------------------------------------ lost things
/** One lost thing, drawn as a planet some 50 units in radius. */
const LOST: ((p: Pen) => void)[] = [
  (p) => { p.blob(0, 0, 50, 50, { f: '#ff7ab8', lw: 5, w: 0.02, n: 16 }); for (const a of [-0.5, 0, 0.5]) p.line([[-44, a * 40 - 8], [0, a * 60 - 16], [44, a * 40 + 6]], 4, '#c93f86'); p.line([[-20, 44], [6, 0], [16, -46]], 4, '#c93f86'); p.line([[-36, 32], [-12, 0], [-8, -46]], 4, '#c93f86'); p.line([[40, 26], [62, 44], [50, 62], [74, 70]], 5, '#ff7ab8'); }, // a ball of wool
  (p) => { p.blob(0, 0, 50, 50, { f: '#fff', lw: 5, w: 0.015, n: 16 }); for (const [i, f] of ['#4aa8ff', '#ffce3a', '#3fe0a0'].entries()) { const a = i * 2.094, b = a + 1.05; p.shape([[0, 0], [cos(a) * 46, sin(a) * 46], [cos((a + b) / 2) * 50, sin((a + b) / 2) * 50], [cos(b) * 46, sin(b) * 46]], { f, lw: 3.4 }); } p.blob(0, 0, 9, 9, { f: '#fff', lw: 3.4 }); }, // a beach ball
  (p) => { p.blob(0, 0, 50, 50, { f: '#5fd3f3', lw: 5, w: 0.01, n: 16 }); p.blob(0, 0, 37, 37, { f: '#8fe3ff', lw: 3.4, w: 0.01, n: 16 }); for (const x of [-12, 12]) for (const y of [-12, 12]) p.blob(x, y, 6.5, 6.5, { f: INK, lw: 2 }); p.line([[-12, -12], [12, 12]], 4, '#fff'); p.line([[12, -12], [-12, 12]], 4, '#fff'); }, // a button
  (p) => { p.blob(0, 0, 50, 50, { f: '#d6f04a', lw: 5, w: 0.015, n: 16 }); p.line([[-40, -30], [-16, -8], [-14, 14], [-34, 36]], 6, '#fff'); p.line([[40, -30], [16, -10], [16, 12], [36, 34]], 6, '#fff'); }, // a tennis ball
  (p) => { p.blob(0, 0, 50, 50, { f: '#f4f1ff', lw: 5, w: 0.03, n: 16 }); for (const y of [-22, -6]) p.line([[-46, y], [0, y + 10], [46, y]], 8, '#8a5cff'); p.shape([[10, 14], [44, 4], [66, 26], [52, 50], [24, 44]], { f: '#f4f1ff', lw: 5 }); p.line([[56, 20], [60, 40]], 7, '#8a5cff'); }, // a rolled-up sock
  (p) => { p.blob(0, 0, 50, 50, { f: '#ffce3a', lw: 5, w: 0.01, n: 16 }); p.blob(0, 0, 39, 39, { f: '#fffbe8', lw: 3.4, w: 0.01, n: 16 }); for (let i = 0; i < 12; i++) p.dot(cos(i * 0.5236) * 31, sin(i * 0.5236) * 31, i % 3 ? 2 : 3.6); p.line([[0, 0], [0, -22]], 5); p.line([[0, 0], [15, 9]], 5); p.blob(0, -58, 9, 9, { f: '#ffce3a', lw: 4 }); }, // a pocket watch
  (p) => { p.blob(0, 0, 50, 50, { f: '#2a2358', lw: 5, w: 0.01, n: 16 }); p.blob(-20, -24, 8, 12, { f: '#8d84d8', s: false, rot: 0.7 }); p.blob(4, 4, 24, 24, { f: '#fff', lw: 3 }); p.blob(4, -3, 6, 6, { s: INK, lw: 4 }); p.blob(4, 11, 7.5, 7.5, { s: INK, lw: 4 }); }, // the eight
  (p) => { p.blob(0, 0, 50, 50, { f: '#9ff0d8', lw: 5, w: 0.01, n: 16 }); p.shape([[-30, -22], [0, -32], [30, -12], [16, 6], [-10, -6], [-26, 16], [-38, 0]], { f: '#3f7dff', s: false }); p.shape([[34, 6], [20, 32], [-8, 36], [6, 18]], { f: '#ff9ad0', s: false }); p.blob(-22, -26, 7, 10, { f: '#fff', s: false, rot: 0.7 }); }, // a marble
];
const lostThing = (c: C2, k: number, boil: number) => sprite(c, 'l07lost' + (k % LOST.length), 168, 168, boil, LOST[k % LOST.length]);
const TINT = ['#ffce3a', '#4aa8ff', '#ff9ad0', '#8a5cff', '#3fe0a0', '#ff9a3c'];
const ball = (c: C2, k: number, boil: number) => sprite(c, 'l07ball' + (k % 15), 90, 90, boil, (p) => { const f = TINT[k % 6]; p.blob(0, 0, 34, 34, { f: k % 2 ? '#fffbe8' : f, lw: 4.4, w: 0.01, n: 14 }); if (k % 2) p.shape([[-32, -13], [0, -16], [32, -13], [32, 13], [0, 16], [-32, 13]], { f, lw: 3 }); p.blob(0, 0, 13, 13, { f: '#fff', lw: 2.6 }); p.blob(-17, -20, 5, 8, { f: '#fff', s: false, rot: 0.7 }); p.c.fillStyle = INK; p.c.font = `800 17px ${BODY}`; p.c.textAlign = 'center'; p.c.textBaseline = 'middle'; p.c.fillText(String((k % 15) + 1), 0, 1); });

/** A ring, and the spot on it where the nose points at the sky. */
function well(c: C2, v: View, race: Race, e: Ent) {
  const o = orbit(race), me = race.me, s = o.spins.get(me), on = s?.e === e, ahead = e.y - me.y, S = v.S, x = X(v, e.x), y = Y(v, e.y), R = e.r * S, near = ahead > 0 && ahead < 900 ? 1 - ahead / 900 : 0; c.save(); c.lineCap = 'round';
  c.globalAlpha = 0.14 + 0.1 * near; c.fillStyle = GOLD; c.beginPath(); c.arc(x, y, R, 0, 7); c.fill(); c.globalAlpha = ahead < -e.r && !on ? 0.4 : 1; c.setLineDash([]); c.strokeStyle = INK; c.lineWidth = 11 * S; c.beginPath(); c.arc(x, y, R, 0, 7); c.stroke(); c.strokeStyle = on ? '#fff' : GOLD; c.lineWidth = 5 * S; c.setLineDash([24 * S, 13 * S]); c.lineDashOffset = -v.t * 70 * S; c.beginPath(); c.arc(x, y, R, 0, 7); c.stroke(); c.setLineDash([]);
  for (const d of on ? [s!.dir] : [-1, 1]) { // the way out: on the right when going round anticlockwise, on the left otherwise
    const w = on ? o.turn(me, s!) * 0.062 : 0.42, hot = on && abs(Math.atan2(sin(s!.phi), cos(s!.phi))) < w, z = hot ? 1.5 : on ? 1.15 : 0.8, m = d > 0 ? 0 : PI; for (const [lw, col] of [[25, INK], [15, hot ? '#fff' : '#8ee06a']] as const) { c.strokeStyle = col; c.lineWidth = lw * z * S; c.beginPath(); c.arc(x, y, R, m - w, m + w); c.stroke(); }
    c.save(); c.translate(x + d * R, y); c.scale(S * z, S * z); for (const [lw, col] of [[11, INK], [5, '#fff']] as const) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(-9, 5); c.lineTo(0, -6); c.lineTo(9, 5); c.stroke(); } c.restore();
  }
  c.restore(); put(c, v, e.x, e.y, (e.r * 0.5) / 50 * (1 + (on ? 0.06 * sin(v.t * 16) : 0)), sin(v.t * 0.7 + e.id) * 0.35, () => { lostThing(c, e.b, v.boil); }); put(c, v, e.x, e.y, e.r / 104, 0, () => face(c, on, v.boil));
}
/** Half asleep, until somebody drops by. */
const face = (c: C2, on: boolean, boil: number) => sprite(c, 'l07face' + +on, 60, 40, boil, (p) => { if (on) eyesOn(p, 0, 0, 13, 9); else for (const s of [-1, 1]) p.line([[s * 13 - 8, 0], [s * 13, 5], [s * 13 + 8, 0]], 4); });

// ------------------------------------------------------------------ the satellite
const WIDE = 44;
const beam = (c: C2, len: number, i: number) => sprite(c, 'l07arm' + i, 100, len + 240, 0, (p) => { // along the canvas y, from the hub (bottom) to the tip (top)
  const h = len / 2, w = WIDE / 2; p.shape([[-w, h], [-w, -h + 20], [0, -h - 8], [w, -h + 20], [w, h]], { f: COPPER, lw: 7 }); const c2 = p.c; c2.fillStyle = SHINE; c2.fillRect(-w + 8, -h + 30, 8, len - 60); c2.fillStyle = RUST; c2.fillRect(w - 11, -h + 30, 6, len - 60);
  for (let y = -h + 60; y < h - 60; y += 34) p.line([[-w + 1, y + 9], [w - 1, y - 9]], 4.5, RUST); if (!i) for (const s of [-1, 1]) p.limb([[s * 8, -h], [s * 20, -h - 40], [s * 4, -h - 74], [s * 24, -h - 108]], 6, '#8fe3ff', 4); p.blob(0, -h + 6, 32, 32, { f: i ? '#fffbe8' : TEAL, lw: 7 }); p.blob(0, -h + 6, 15, 15, { f: i ? '#ff8a3c' : '#fff', lw: 4 });
});
/** The whole thing: three arms, a hub with one eye, and a light that has been turning for nobody for years. */
export function satellite(c: C2, v: View, x: number, y: number, turn: (i: number) => number, z: number, look: number, flash: boolean) {
  for (const [i, a] of ARMS.entries()) { const q = turn(i), l = a.len; put(c, v, x + cos(q) * l * 0.5 * z, y + sin(q) * l * 0.5 * z, z, PI / 2 - q, () => beam(c, l, i)); }
  if (flash) { const a = v.t * 3.4; put(c, v, x, y, z, a, () => { c.globalAlpha = 0.24; c.fillStyle = '#ffb03c'; for (const s of [0, PI]) { c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 430, s - 0.26, s + 0.26); c.closePath(); c.fill(); } c.globalAlpha = 1; }); }
  put(c, v, x, y, z * 1.25, 0, () => { sprite(c, 'l07hub', 210, 210, v.boil, (p) => { p.blob(0, 0, 84, 84, { f: COPPER, lw: 7, w: 0.01, n: 18 }); p.blob(0, 0, 66, 66, { f: '#7d3a24', lw: 5, w: 0.01, n: 18 }); for (let i = 0; i < 8; i++) p.dot(cos(i * 0.785) * 75, sin(i * 0.785) * 75, 4.4, '#5b2616'); p.blob(-40, -56, 18, 7, { f: SHINE, s: false, rot: -0.6 }); });
    const p = new Pen(c, 5, v.boil); p.blob(0, 2, 44, 42, { f: '#fff', lw: 5 }); p.dot(look * 17, 6, 17); p.dot(look * 17 - 6, 0, 5, '#fff'); p.line([[-46, -38], [0, -26], [46, -38]], 11); });
}
/** Yellow tape across the hall. It does what it can. */
function tape(c: C2, v: View, L: Level, e: Ent, t: number) {
  const a = at(L.lo, e.y), b = at(L.hi, e.y), S = v.S, q = e.tt ? (t - e.tt) / 0.9 : -1; if (q > 1) return; const y = Y(v, e.y), w = b - a, half = (from: number, to: number) => { c.fillStyle = '#ffce3a'; c.strokeStyle = INK; c.lineWidth = 6 * S; c.beginPath(); c.rect(from * S, -26 * S, (to - from) * S, 52 * S); c.fill(); c.stroke(); c.fillStyle = INK; c.font = `800 ${34 * S}px ${BODY}`; c.textAlign = 'center'; c.textBaseline = 'middle'; const s = tr('ACCÈS INTERDIT', 'KEEP OUT'), n = Math.max(1, Math.round((to - from) / 420)); for (let i = 0; i < n; i++) c.fillText(s, (from + ((i + 0.5) * (to - from)) / n) * S, 2 * S); };
  c.save(); if (q < 0) { c.translate(X(v, a), y); half(0, w); } else { c.globalAlpha = 1 - q * q; const m = clamp(owner!.me.x - a, 60, w - 60); c.save(); c.translate(X(v, a), y); c.rotate(-0.2 - q * 1.3); half(0, m); c.restore(); c.translate(X(v, b), y); c.rotate(0.2 + q * 1.3); half(m - w, 0); } c.restore();
}

// ------------------------------------------------------------------ on the floor
function floor(c: C2, v: View, race: Race) {
  fresh(race); last = v; const o = orbit(race), L = race.level, a = lowest(v) - 60, b = highest(v) + 60, S = v.S; c.save(); c.lineCap = 'round';
  for (const z of o.own) {
    if (z.y1 < a || z.y0 > b) continue;
    if (z.n === FALL || z.n === FLOAT) { // specks that drift about, then streaks that race past
      const fall = z.n === FALL, n = 26, H = 1500, sp = fall ? -900 : 26; c.strokeStyle = '#fff'; for (let i = 0; i < n; i++) { const k = (i * 0.618) % 1, y = z.y0 + ((((i * 397 + race.t * sp * (0.7 + k * 0.6)) % H) + H) % H) + Math.floor((v.camY - z.y0) / H) * H, len = fall ? 90 + 150 * k : 0; for (const q of [y - H, y, y + H]) { if (q < Math.max(a, z.y0) || q > Math.min(b, z.y1)) continue; const x = X(v, L.cx(q) + L.hw(q) * 0.94 * (k * 2 - 1)); c.globalAlpha = fall ? 0.2 + 0.25 * k : 0.55; c.lineWidth = (fall ? 5 : 7) * S; c.beginPath(); c.moveTo(x, Y(v, q)); c.lineTo(x, Y(v, q + len) + 0.1); c.stroke(); } }
    } else if (z.n === HALL && o.sat) { // the ground it sweeps, and which way
      const e = o.sat, x = X(v, e.x), y = Y(v, e.y), R = 585 * S; c.globalAlpha = 0.16; c.fillStyle = '#ffce3a'; c.beginPath(); c.arc(x, y, R, 0, 7); c.fill(); c.globalAlpha = 0.9; c.strokeStyle = '#ffce3a'; c.lineWidth = 12 * S; c.setLineDash([46 * S, 34 * S]); c.lineDashOffset = v.t * 1.9 * -585 * S; c.beginPath(); c.arc(x, y, R, 0, 7); c.stroke(); c.setLineDash([]);
    }
  }
  c.restore();
}
function thing(c: C2, v: View, _b: unknown, race: Race, e: Ent, t: number) {
  if (e.a === WELL) well(c, v, race, e); else if (e.a === BALL) put(c, v, e.x, e.y, (e.r / 34) * (1 + 0.03 * sin(v.t * 3 + e.id)), 0, () => ball(c, e.b, v.boil)); else if (e.a === TAPE) tape(c, v, race.level, e, t);
}

// ------------------------------------------------------------------ the sun
const EY = 440, SUN = ['#ffd94a', '#ffb845', '#ff8a52'];
/** What passes in front of it: the lost satellite, home at last. `f`: 0 on its way in, 1 in the middle, 2 gone. */
function eclipse(c: C2, v: View, race: Race) {
  const d = race.duel, L = race.level, on = d.on && d.beat?.m === 'mash' && d.beat.n === ECLIPSE, q = on ? (d.phase === 'warn' ? ease(d.t / d.len) : 1) : dawn > -9 ? 1 + ease((v.t - dawn) / 0.7) : 2; if (q >= 2) return; const cx = L.cx(L.len), cy = L.len + EY, off = (q - 1) * -1050, full = 1 - min(1, abs(q - 1) * 1.6);
  c.save(); c.globalAlpha = 0.62 * (1 - min(1, abs(q - 1) * 1.15)); c.fillStyle = '#0d0630'; c.fillRect(0, 0, v.W, v.H); c.restore();
  if (full > 0) put(c, v, cx, cy, 1, v.t * 0.25, () => { c.globalAlpha = full; for (let i = 0; i < 2; i++) sprite(c, 'l07corona' + i, 1060, 1060, v.boil, (p) => p.star(0, 0, i ? 440 : 515, { f: i ? '#fff3c0' : '#ffae3c', n: 17, in: 0.84, s: false })); c.globalAlpha = 1; });
  put(c, v, cx + off, cy, 1, 0, () => sprite(c, 'l07moon', 860, 860, 0, (p) => { p.blob(0, 0, 405, 405, { f: '#221447', lw: 12, w: 0.008, n: 24 }); for (const [x, y, r] of [[-170, -190, 60], [210, -120, 44], [-250, 60, 36], [130, 230, 50]]) p.blob(x, y, r, r * 0.9, { f: '#2f1d5e', lw: 5 }); }));
  satellite(c, v, cx + off, cy - 165, (i) => armAt(race.t * 0.7, i), 0.42, sin(v.t * 2), true);
}
/** Dead asleep in the middle of its own game. */
function nap(c: C2, v: View, race: Race) {
  const d = race.duel; if (!d.asks || d.beat?.m !== 'mash' || d.beat.n !== NAP) return; const L = race.level, x = L.cx(L.len), y = L.len + 318, z = min(1, d.t * 9); const heat = race.duel.heat, skin = SUN[heat]; put(c, v, x, y, z, 0, () => sprite(c, 'l07nap' + heat, 420, 260, v.boil, (p) => { for (const s of [-1, 1]) { p.blob(s * 88, 8, 78, 74, { f: skin, lw: 6, w: 0.015, n: 16 }); p.line([[s * 88 - 66, 18], [s * 88, 46], [s * 88 + 66, 18]], 12); } p.blob(0, 86, 50, 26, { f: skin, s: false }); p.blob(4, 86, 24, 20, { f: '#8a2436', lw: 6 }); }));
  for (let i = 0; i < 3; i++) { const q = (v.t * 0.9 + i / 3) % 1; put(c, v, x + 110 + q * 90, y + 60 + q * 150, 0.7 + i * 0.25, 0.1, () => { c.globalAlpha = 1 - q; sprite(c, 'l07z', 90, 90, 0, (p) => { const l: P[] = [[-20, -24], [20, -24], [-20, 24], [20, 24]]; p.c.lineJoin = 'round'; p.line(l, 1); for (const [w, s] of [[22, INK], [11, '#fff']] as const) { p.c.strokeStyle = s; p.c.lineWidth = w; p.c.beginPath(); l.forEach((o, j) => (j ? p.c.lineTo(...o) : p.c.moveTo(...o))); p.c.stroke(); } }); c.globalAlpha = 1; }); }
}
/** A flare leaps out of one side and licks half of the cave. */
function flare(c: C2, v: View, race: Race): boolean {
  const d = race.duel, live = d.move === 'goL' || d.move === 'goR', back = !live && (d.was === 'goL' || d.was === 'goR') && d.since < 0.3; if (!live && !back) return true;
  const s = (live ? d.move : d.was) === 'goL' ? 1 : -1, L = race.level, cx = L.cx(L.len), S = v.S, warn = live && d.phase === 'warn', f = back ? 1 - d.since / 0.3 : warn ? 0.18 + 0.1 * sin(v.t * 30) : 0.3 + 0.7 * ease(1 - (d.len - d.t) / 0.4);
  if (live) { const x0 = X(v, cx - s * 26), x1 = s > 0 ? v.W + 20 : -20, y0 = Y(v, L.len + 40); c.save(); c.globalAlpha = (0.22 + 0.14 * sin(v.t * 26)) * (warn ? 0.6 : 1); c.fillStyle = '#ff5a1f'; c.fillRect(min(x0, x1), y0, abs(x1 - x0), v.H - y0); c.restore(); }
  const p = new Pen(c, 31, v.boil), tongue = (k: number, f0: string, lw: number) => { const y0 = Y(v, L.len + 170), h = 560 * f * k * S, w = 165 * k * S, x = X(v, cx + s * 205), j = (i: number) => sin(v.t * 14 + i * 2) * 14 * S; p.shape([[x - w, y0 - 60 * S], [x - w * 0.95, y0 + h * 0.35], [x - w * 0.5 + j(1), y0 + h * 0.62], [x - w * 0.42 + j(2), y0 + h * 0.98], [x - w * 0.1, y0 + h * 0.68], [x + w * 0.12 + j(3), y0 + h * 1.08], [x + w * 0.35, y0 + h * 0.66], [x + w * 0.62 + j(4), y0 + h * 0.86], [x + w * 0.9, y0 + h * 0.32], [x + w, y0 - 60 * S]], { f: f0, lw: lw * S }); };
  tongue(1, '#ff6a1f', 8); tongue(0.7, '#ffb52e', 0.01); tongue(0.42, '#fff3b0', 0.01); return true;
}

// ------------------------------------------------------------------ the fight, on the screen
/** One, two, three… and nobody knows what comes after three. */
function move(b: Board, race: Race, d: Duel): boolean {
  if (!d.on || !last) return false; const q = d.beat, me = race.me, { k, W, t } = b, [px, py] = project(last, ...(standing(race.level, { ...me, dig: 0.001, slip: 0 }).slice(0, 2) as P)), y = b.H < W * 1.9 ? b.H * 0.665 : stripY(b) + 54 * k /* on a short phone, below everybody: the face has to be seen */, napping = q?.m === 'mash' && q.n === NAP, dark = q?.m === 'mash' && q.n === ECLIPSE, counts = d.phase === 'warn' && (napping || q?.m === 'freeze');
  if (!d.combo.some((s) => s.n === NAP || s.n === ECLIPSE || s.m === 'freeze')) return false;
  if (d.asks && q?.m === 'turn') lid(b, d, px, py); else if (d.asks && q?.m === 'mash') meter(b, d.count / q.n, px, py, dark ? tr('Personne ne voit !', 'Nobody can see!') : tr('Vite !', 'Quick!'), dark ? '#7a5cff' : '#8ee06a'); else if (q?.m === 'charge') { const full = me.brake >= q.n; meter(b, me.brake / (q.n * 2), px, py, full ? tr('Lâche !', 'Let go!') : tr('Recule…', 'Pull back…'), full ? '#8ee06a' : '#ffb03c', 0.5); } else dial(b, race, px, py);
  pimples(b, d); const big = (s: string, f: string, z: number) => b.text(s, W / 2, y, (z + sin(t * 22) * 1.6) * k, { f, w: W - 36 * k });
  if (counts) { const n = min(2, Math.floor((d.t / d.len) * 3)), u = (d.t / d.len) * 3 - n; b.text([tr('UN…', 'ONE…'), tr('DEUX…', 'TWO…'), tr('TROIS…', 'THREE…')][n], W / 2, y, (44 + 12 * n + 30 * max(0, 0.3 - u)) * k, { f: ['#fff', GOLD, '#ffb03c'][n], w: W - 36 * k }); }
  else if (d.asks && q?.m === 'freeze') { big(tr('SOLEIL !', 'SUN!'), '#ff4f6d', 62); b.text(tr('Ne bouge plus !', 'Do not move!'), W / 2, y + 42 * k, 21 * k, {}); }
  else if (d.asks && napping) { big(tr('SIESTE !', 'NAP TIME!'), '#8ee06a', 58); b.text(tr('Frétille, il dort !', 'Wiggle, it is asleep!'), W / 2, y + 42 * k, 21 * k, {}); }
  else if (dark && (d.asks || d.phase === 'warn')) { big(tr('ÉCLIPSE !', 'ECLIPSE!'), '#c9b8ff', 58); if (d.asks) b.text(tr('À fond, il ne voit rien !', 'Flat out, it cannot see!'), W / 2, y + 42 * k, 21 * k, {}); }
  else if (!counts && q?.m !== 'freeze' && !napping && !dark) shout(b, d, me);
  // After three, the badge does not say what is coming either.
  strip(b, Object.create(d, { combo: { value: d.combo.map((s, i) => (s.m === 'mash' && s.n === NAP && !(i < d.at || (i === d.at && d.phase === 'act')) ? { ...s, m: 'freeze' } : s)) } }) as Duel); streak(b, d); return true;
}

export const art: Art = {
  floor, thing: thing as Art['thing'], move, glove: flare,
  coy: (race) => { const d = race.duel; return !!d.on && d.beat?.m === 'mash' && d.beat.n === ECLIPSE; },
  under(c, v, race) {
    const o = orbit(race), e = o.sat; if (e && abs(e.y - v.camY) < 700 + v.H / v.S) { const j = v.t - jolt < 0.5 ? sin(v.t * 70) * 12 * (1 - (v.t - jolt) / 0.5) : 0; satellite(c, v, e.x + j, e.y, (i) => armAt(race.t, i), 1, clamp((race.me.x - e.x) / 260, -1, 1), true); }
    nap(c, v, race); eclipse(c, v, race);
    const me = race.me; if (me.hop && race.t - o.shot.t < 3) { trail.push([me.x, me.y + me.z * 0.62]); if (trail.length > 26) trail.shift(); } else trail.shift(); // the wake of a good throw
    if (trail.length > 3 && o.shot.q) { const q = o.shot.q > 1 ? 1 : 0.55; c.save(); c.lineCap = c.lineJoin = 'round'; for (const [w, col, a] of [[30 * q, '#ff8a3c', 0.5], [15 * q, GOLD, 0.8]] as const) { c.strokeStyle = col; for (let i = 1; i < trail.length; i++) { const f = i / trail.length; c.globalAlpha = a * f; c.lineWidth = w * f * v.S * v.fat; c.beginPath(); c.moveTo(X(v, trail[i - 1][0]), Y(v, trail[i - 1][1])); c.lineTo(X(v, trail[i][0]), Y(v, trail[i][1])); c.stroke(); } } c.restore(); }
  },
  over(c, v, race) {
    const o = orbit(race); for (const b of o.balls) put(c, v, b.x, b.y, b.k < 0 ? (b.r / 50) * (1 + min(0.5, b.t)) : b.r / 34, b.k < 0 ? b.t * 9 : b.roll, () => { if (b.k < 0) lostThing(c, -1 - b.k, v.boil); else ball(c, b.k, v.boil); });
  },
  hud(b, race) { const o = orbit(race), q = race.t - o.potT; if (o.pot < 3 || q > 1.1 || race.me.dig > 0) return; b.c.globalAlpha = min(1, (1.1 - q) * 4); b.text(tr(`CARAMBOLAGE ×${o.pot}`, `PILE-UP ×${o.pot}`), b.W / 2, b.H * 0.235, (26 + min(14, o.pot * 0.6) + 40 * max(0, 0.12 - q)) * b.k, { f: o.pot > 19 ? '#ff9ad0' : GOLD, w: b.W - 40 * b.k }); b.c.globalAlpha = 1; },
  camera(race, q, dt) {
    const o = orbit(race), me = race.me, k = (s: number) => 1 - Math.exp(-s * dt), wide = 400 / 1210; fresh(race); if (me.dig > 0) return false;
    const z = o.zone(me.y), e = o.sat, s = o.spins.get(me);
    if (z?.n === HALL && e) { // far enough to see the whole thing, and to feel very small
      const held = o.hangs.has(me), past = me.y > e.y + 700, tz = past ? 0.46 : wide, near = clamp((me.y - (e.y - 1500)) / 1300); q.z += (tz - q.z) * k(past ? 1.6 : 2.6); q.low += ((held ? 0.56 : 0.66 - 0.06 * near) - q.low) * k(3);
      const ty = held ? e.y + 40 : me.y + 40; q.y += (ty - q.y) * k(held ? 4 : 9); q.x += (race.level.cx(me.y) + (past ? (me.x - race.level.cx(me.y)) * 0.7 : 0) - q.x) * k(4); return true;
    }
    if (s) { q.y += (s.e.y + 90 - q.y) * k(7); q.x += (s.e.x * 0.6 + race.level.cx(s.e.y) * 0.4 - q.x) * k(5); q.z += (0.66 - q.z) * k(1.5); q.low += (0.52 - q.low) * k(3); return true; }
    if (z?.n === FALL) { q.z += (0.54 - q.z) * k(1.6); q.low += (0.76 - q.low) * k(2); q.y += (me.y + 60 - q.y) * k(12); q.x += (race.level.cx(me.y + 250) * 0.5 + me.x * 0.5 - q.x) * k(5); return true; }
    return false;
  },
  tick(race, stage) { const o = orbit(race), s = o.spins.get(race.me); if (!taught && s && s.phi > 0.4) stage.guide = 'dash'; else if (stage.guide === 'dash' && !s) stage.guide = null; },
  event(e, stage) {
    const f = audio.fx, race = stage.race!, me = e.r === race.me, now = last?.t ?? 0;
    switch (e.k) {
      case 'mine:catch': if (me) { f.whirl(); stage.burst(e.x, e.y, 8, [GOLD, '#fff'], 260, 5, 1); } return true;
      case 'mine:soon': f.tick(0.1); return true;
      case 'mine:sling': {
        if (!me) return true; const n = Number(e.s), q = e.a ?? 0; trail = []; if (q) taught = true; if (q < 1) { f.leap(); return true; } f.shoot(); if (q < 2) { stage.shake = 6; stage.burst(race.me.x, race.me.y, 12, [GOLD, '#fff'], 340, 6, 1); stage.pop(tr('Joli !', 'Nice!'), '#fff'); return true; }
        f.perfect(); if (n > 1) f.step(n); stage.shake = 9 + min(8, n * 2); stage.burst(race.me.x, race.me.y, 22 + 5 * min(6, n), [GOLD, '#fff', TEAL], 460 + 40 * min(6, n), 8, 1); stage.pop(n > 1 ? tr(`FRONDE ×${n} !`, `SLING ×${n}!`) : tr('PARFAIT !', 'PERFECT!'), n > 3 ? '#ff9ad0' : GOLD, true); return true;
      }
      case 'mine:enter': if (e.a === FLOAT) { f.whoosh(); stage.pop(tr('Plus rien ne pèse…', 'Nothing weighs a thing…'), '#c9d8ff', true); } else if (e.a === FALL) { f.leap(); f.gust(1); stage.shake = 16; stage.flashIt('#fff', 0.45); stage.pop(tr('… SAUF TOI !', '… EXCEPT YOU!'), GOLD, true); } else if (e.a === HALL) { f.siren(); } return true;
      case 'mine:tape': f.snap(); f.whoosh(); stage.shake = 8; stage.burst(e.x, e.y, 14, ['#ffce3a', INK], 380, 7, 3); return true;
      case 'mine:grab': if (me) { f.load(); f.thud(); jolt = now; stage.shake = 14; stage.pop(tr('Accroche-toi !', 'Hold on!'), '#fff', true); } return true;
      case 'mine:hurl': if (me) { trail = []; jolt = now; f.shoot(); f.burst(); if ((e.a ?? 0) > 1) f.perfect(); stage.shake = 26; stage.flashIt('#fff', 0.7); stage.burst(e.x, e.y, 46, [COPPER, GOLD, '#fff'], 760, 10, 1); stage.pop((e.a ?? 0) > 1 ? tr('CATAPULTÉ !!', 'CATAPULTED!!') : tr('LANCÉ !', 'THROWN!'), GOLD, true); } return true;
      case 'mine:pot': { const n = e.a ?? 1; f.bumper(true); stage.burst(e.x, e.y, 5, ['#fff', GOLD], 260, 5, 1); stage.shake = max(stage.shake, min(16, 4 + n * 0.6)); if (n % 5 === 0) f.strike(min(5, n / 5)); return true; }
      case 'mine:smash': if (me) { f.strike(4); stage.shake = 20; stage.burst(e.x, e.y, 26, [GOLD, '#fff', TEAL], 560, 8, 1); stage.pop(tr('ADIEU, PLANÈTE !', 'SO LONG, PLANET!'), GOLD, true); } return true;
      case 'mine:eclipse': f.whoosh(); f.flip(); return true;
      case 'mine:dawn': dawn = now; f.flip(); stage.flashIt('#ffe9a0', 0.45); return true;
    }
    return e.k.startsWith('mine:');
  },
};
