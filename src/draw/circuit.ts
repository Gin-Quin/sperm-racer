// Free race scenery and obstacles. Some obstacles also appear in the story.
import { n2 } from '../../shared/rng';
import { ampOut, ampX, at, BEAT, EQ_BAR, eqOut, jugZ, lit, LOW, sway, thump, TILE, type Ent, type Zone } from '../level';
import type { Race, Racer } from '../race';
import { FUSE, WIND } from '../stunts';
import { motifOf, type Look } from '../world';
import { pillar, ringway, string, timer, tube, valve } from './tubes';
import { DISPLAY, INK, Pen, sprite, type C2, type P } from './ink';
import { drawSwimmer } from './swimmer';
import { airlock, cloneFrame, scanner, tank } from './cloning';
import { eyesOn } from './themes';
import * as games from './flagelle';
import { highest, lowest, put, X, Y, type View } from './things';

/** Units a drawing goes up for each unit of height, and how much it grows. */
export const LIFT = 0.62;
export const soar = (z: number) => 1 + z / 380;
const quad = (c: C2, pts: P[]) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); };

// ------------------------------------------------------------------ floors
/** Everything painted flat on the ground, below what stands on it. */
export function ground(c: C2, v: View, race: Race, b: Look, t: number) {
  const L = race.level, y0 = lowest(v) - 60, y1 = highest(v) + 60;
  if (L.world.circuit === 0) games.lanes(c, v, L);
  for (const z of L.zones) { if (z.y1 < y0 || z.y0 > y1) continue; if (z.k === 'tube') tube(c, v, race, z, b, t); else if (z.k === 'gland') ringway(c, v, z, b, t); else if (z.k === 'dance') tiles(c, v, race, z, b, t); else if (z.k === 'fly') chasm(c, v, race, z, b); else if (z.k === 'belly') gut(c, v, race, z); }
}
/** Outline of the stream between two heights. */
function strip(v: View, race: Race, a: number, z: number, st = 40): P[] { const L = race.level, l: P[] = [], r: P[] = []; for (let y = a; ; y += st) { const q = Math.min(y, z); l.push([X(v, at(L.lo, q)), Y(v, q)]); r.push([X(v, at(L.hi, q)), Y(v, q)]); if (q >= z) break; } return [...l, ...r.reverse()]; }

/** Only the lit membranes carry the glowing three-bead signal. */
const SIGNALS = ['#52ffd3', '#67deff', '#ffdf54', '#96ff69', '#85eeff'];
function tiles(c: C2, v: View, race: Race, z: Zone, b: Look, t: number) {
  const L = race.level, n = z.lanes.length || 5, r0 = Math.max(0, Math.floor((lowest(v) - z.y0) / TILE)), r1 = Math.min(Math.round((z.y1 - z.y0) / TILE) - 1, Math.floor((highest(v) - z.y0) / TILE)), beat = thump(t), S = v.S, me = race.me, [mr, mc] = race.stunts!.tileOf(z, me.x, me.y);
  c.save();
  for (let r = r0; r <= r1; r++) {
    const y = z.y0 + (r + 0.5) * TILE, lo = at(L.lo, y), w = (at(L.hi, y) - lo) / n;
    const yy = Y(v, y), hw = (w / 2 - 5) * S, hh = (TILE / 2 - 5) * S;
    for (let k = 0; k < n; k++) {
      const on = lit(z, r, k, t), x = X(v, lo + (k + 0.5) * w), q = on ? 1 + beat * 0.06 : 1;
      c.beginPath(); c.roundRect(x - hw * q, yy - hh * q, hw * q * 2, hh * q * 2, 23 * S);
      c.fillStyle = on ? SIGNALS[(r + k) % SIGNALS.length] : b.deco;
      c.strokeStyle = on ? b.line : b.bg2; c.lineWidth = 4 * S; c.fill(); c.stroke();
      if (!on) continue;
      if (r === mr && k === mc && race.t > 0) {
        c.strokeStyle = '#fff'; c.lineWidth = 5 * S;
        c.beginPath(); c.roundRect(x - hw, yy - hh, hw * 2, hh * 2, 23 * S); c.stroke();
      }
      c.save(); c.translate(x, yy); c.scale(S, S);
      sprite(c, '@tileCell', 110, 110, 0, (p) => {
        p.line([[-42, -24], [-40, -42], [-18, -43]], 7, '#ffffffcc'); p.dot(-6, -43, 3.4, '#ffffffcc');
        p.line([[39, 26], [37, 39], [21, 40]], 8, '#20123f2b');
      });
      const pulse = 0.9 + beat * 0.21; c.scale(pulse, pulse);
      sprite(c, '@tileSignal', 86, 86, 0, (p) => {
        p.blob(0, 0, 35, 34, { f: '#20123f4f', s: '#ffffff88', lw: 3 });
        for (const s of [-1, 1]) { p.line([[0, 10], [s * 16, -11]], 6, '#fff'); p.dot(s * 16, -11, 7.5, '#fff'); }
        p.dot(0, 10, 11, '#fff');
      });
      c.restore();
    }
  }
  c.restore();
}

/** Nothing under the feet: the ground opens on whatever lies far below. */
function chasm(c: C2, v: View, race: Race, z: Zone, b: Look) {
  const a = Math.max(z.y0, lowest(v) - 60), e = Math.min(z.y1, highest(v) + 60), S = v.S; if (e <= a) return; const p = new Path2D(), pts = strip(v, race, a, e, 30), half = pts.length / 2, rag = (y: number, i: number) => (n2(i, 7) - 0.5) * 26 * S + y;
  pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath();
  if (race.level.world.circuit === 0) return games.pool(c, v, race.level, z, p);
  c.save(); const g = c.createLinearGradient(0, Y(v, e), 0, Y(v, a)); g.addColorStop(0, b.dark ? '#120a3c' : '#8fd3ff'); g.addColorStop(1, b.dark ? '#3a1f7a' : '#d8f1ff'); c.save(); c.fillStyle = g; c.fill(p); c.restore(); c.clip(p);
  // Far below: stars or clouds, sliding more slowly than the banks.
  for (let i = Math.floor((v.camY * 0.45 - 900) / 130); i < (v.camY * 0.45 + 1500) / 130; i++) { const x = v.W / 2 + ((n2(i, 21) - 0.5) * 900 - v.camX * 0.15) * S, y = v.H * v.anchor - (i * 130 - v.camY * 0.45) * S; c.save(); c.translate(x, y); c.scale(S, S); if (b.dark) sprite(c, 'farstar' + (i & 1), 60, 60, 0, (q) => q.star(0, 0, i & 1 ? 9 : 14, { f: '#ffe9a8', n: 4, in: 0.35, s: false })); else sprite(c, 'cloud', 200, 90, 0, (q) => { for (const [u, w, r] of [[-50, 8, 26], [-14, -8, 34], [28, -2, 30], [60, 12, 20]]) q.blob(u, w, r, r * 0.8, { f: '#fff', s: false }); }); c.restore(); }
  c.restore();
  // Both edges, torn like paper.
  c.lineJoin = 'round'; for (const [y, on, dir] of [[z.y0, z.y0 > lowest(v) - 60, 1], [z.y1, z.y1 < highest(v) + 60, -1]] as const) { if (!on) continue; const x0 = X(v, at(race.level.lo, y)), x1 = X(v, at(race.level.hi, y)), n = 16, q: P[] = []; for (let i = 0; i <= n; i++) q.push([x0 + ((x1 - x0) * i) / n, rag(Y(v, y), i + (dir > 0 ? 0 : 40)) - dir * (i % 2 ? 0 : 9) * S]); quad(c, [...q, [x1, Y(v, y) + dir * 34 * S], [x0, Y(v, y) + dir * 34 * S]]); c.fillStyle = b.bg; c.fill(); c.beginPath(); q.forEach(([x, yy], i) => (i ? c.lineTo(x, yy) : c.moveTo(x, yy))); c.strokeStyle = b.line; c.lineWidth = 5 * S; c.stroke(); }
}
/** Inside Josiane: clear jelly, held together by threads, and her last meals, each kept in its own bubble. */
function gut(c: C2, v: View, race: Race, z: Zone) {
  const n = z.n ? (race.t % z.n) / z.n : 0, S = v.S, L = race.level; c.save(); c.lineCap = 'round'; c.strokeStyle = 'rgba(122,79,208,.2)'; c.lineWidth = 5 * S;
  // The threads cross from one side to the other, and tremble.
  for (let i = Math.floor((lowest(v) - 500) / 260); i * 260 < highest(v) + 60; i++) { const y0 = i * 260, y1 = y0 + 180 + n2(i, 35) * 300, s = i % 2 ? 1 : -1; if (y0 < z.y0 + 330 || y1 > z.y1) continue; const [a, d] = s > 0 ? [L.lo, L.hi] : [L.hi, L.lo], xa = X(v, at(a, y0)), xb = X(v, at(d, y1)), q = Math.sin(v.t * 2 + i) * 16 * S; c.beginPath(); c.moveTo(xa, Y(v, y0)); c.quadraticCurveTo((xa + xb) / 2 + q, Y(v, y0 + 30) + q, xb, Y(v, y1)); c.stroke(); }
  c.restore();
  // Her nucleus, far too big to be seen in one go
  for (let i = Math.ceil((lowest(v) - 400) / 2100); i * 2100 < highest(v) + 400; i++) { const y = i * 2100; if (y < z.y0 + 800 || y > z.y1 - 500) continue; put(c, v, L.cx(y) + (n2(i, 36) - 0.5) * 160, y, 1, Math.sin(v.t * 0.5 + i) * 0.1, () => { c.globalAlpha = 0.34; sprite(c, 'nucleus', 460, 420, 0, (p) => { const f = CELL.shine; p.limb([[-110, 60], [0, -70], [110, 50]], 62, f, 0); for (const [x, yy, r] of [[-112, 62, 86], [0, -76, 92], [112, 52, 80]]) p.blob(x, yy, r, r * 0.92, { f, s: false }); for (const [x, yy, r] of [[-130, 40, 22], [14, -96, 26], [96, 62, 20]]) p.blob(x, yy, r, r * 0.8, { f: CELL.core, s: false }); }); }); }
  for (let i = Math.floor((lowest(v) - 200) / 470); i * 470 < highest(v) + 100; i++) { const y = (i + n2(i, 31) * 0.6) * 470; if (y < z.y0 + 500 || y > z.y1 - 200) continue; const a = at(L.lo, y), w = at(L.hi, y) - a, u = n2(i, 32) < 0.5 ? 0.13 : 0.87, k = Math.floor(n2(i, 33) * 4); put(c, v, a + w * u, y + Math.sin(v.t * 2 + i) * 7, 0.9, Math.sin(v.t + i) * 0.35, () => sprite(c, 'meal' + k, 110, 110, v.boil, (p) => {
    p.blob(0, 0, 46, 46, { f: '#f7f2ff', lw: 3, a: 0.9 }); const out = (x: number, yy: number, d: number) => { for (const s of [-1, 1]) { p.line([[x + s * d - 4, yy - 4], [x + s * d + 4, yy + 4]], 2.6); p.line([[x + s * d - 4, yy + 4], [x + s * d + 4, yy - 4]], 2.6); } };
    if (k === 0) { for (let j = 0; j < 9; j++) { const q = j * 0.698; p.line([[Math.cos(q) * 17, Math.sin(q) * 17], [Math.cos(q) * 28, Math.sin(q) * 28]], 3); p.dot(Math.cos(q) * 29, Math.sin(q) * 29, 4); } p.blob(0, 0, 20, 20, { f: '#ff8a5c', lw: 3 }); out(0, -2, 7); p.line([[-5, 9], [0, 7], [5, 9]], 2.4); } // a virus
    else if (k === 1) { p.blob(0, 8, 24, 18, { f: '#ffd93c', lw: 3 }); p.blob(12, -14, 14, 13, { f: '#ffd93c', lw: 3 }); p.dot(15, -17, 2.6); p.poly([[24, -14], [38, -9], [24, -6]], { f: '#ff8a3c', lw: 2.4 }); } // a mistake
    else if (k === 2) { for (const j of [-1, 0, 1]) p.line([[-22, j * 6], [-31, j * 8 - 3], [-37, j * 9 + 2]], 2.4); p.blob(3, 0, 27, 16, { f: '#5fc48a', lw: 3 }); out(10, -2, 6); p.line([[5, 8], [10, 6], [15, 8]], 2.4); } // a germ
    else { p.blob(0, 0, 28, 25, { f: '#f0566a', lw: 3 }); p.blob(0, 1, 16, 13, { f: '#d23a55', s: false }); out(0, -2, 8); p.line([[-4, 8], [0, 6], [4, 8]], 2.4); } // a red cell that was in the way
    p.blob(-24, -27, 8, 5, { f: '#fff', s: false, rot: -0.7 });
  })); }
  // About to hiccup: the whole place turns violet.
  if (z.n && race.me.y > z.y0 && race.me.y < z.y1 && n > 0.84) { c.save(); c.globalAlpha = ((n - 0.84) / 0.16) * 0.28; c.fillStyle = CELL.core; c.fillRect(0, 0, v.W, v.H); c.restore(); }
}

// ------------------------------------------------------------------ single things
const flat = (f: string) => ({ f, s: false as const });
/** Draws one of the things that only circuits have. Returns false for the others. */
export function stunt(c: C2, v: View, b: Look, race: Race, e: Ent, t: number): boolean {
  const me = race.me, bo = v.boil + e.id, near = Math.max(0, 1 - Math.hypot(me.x - e.x, me.y - e.y) / 260), since = e.tt === undefined ? 9 : t - e.tt;
  const stadium = race.level.world.circuit === 0;
  switch (e.k) {
    case 'bull': {
      const q = Math.max(0, 1 - since / 0.5);
      put(c, v, e.x, e.y, (e.r / 70) * (1 + q * 0.25 + Math.sin(v.t * 5 + e.id) * 0.02), 0, () => {
        if (stadium) return games.target(c, v.boil, q > 0);
        sprite(c, q > 0 ? 'bullhit' : 'bull', 160, 160, v.boil, (p) => { p.blob(0, 0, 70, 70, { f: q > 0 ? '#ffe45c' : '#fff', lw: 4, n: 14, w: 0.02 }); p.blob(0, 0, 53, 53, { f: '#ff5d6c', lw: 2.4, n: 12, w: 0.02 }); p.blob(0, 0, 35, 35, { f: '#fff', lw: 2.4, w: 0.02 }); p.blob(0, 0, 18, 18, { f: '#ffc93c', lw: 2.6, w: 0.02 }); });
      }); return true;
    }
    case 'tramp': {
      const q = Math.max(0, 1 - since / 0.55), w = Math.sin(q * 16) * q * 0.22, idle = Math.abs(Math.sin(v.t * 3.4 + e.id)) * 0.05;
      put(c, v, e.x, e.y, e.r / 48, 0, () => {
        c.scale(1 + w, 1 - w + idle);
        if (stadium) return games.trampoline(c, bo);
        sprite(c, '@tramp', 140, 130, bo, (p) => {
          for (const s of [-1, 1]) for (const k of [-1, 1]) p.line([[s * 36, k * 26], [s * 46, k * 38]], 5); p.blob(0, 0, 54, 42, { f: b.accent, lw: 4, n: 12, w: 0.02 }); for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.283; p.line([[Math.cos(a) * 41, Math.sin(a) * 31], [Math.cos(a) * 49, Math.sin(a) * 38]], 2.6); } p.blob(0, 0, 40, 30, { f: '#3f58e0', lw: 3, n: 12, w: 0.02 }); for (const y of [9, -5]) p.poly([[-17, y + 7], [0, y - 9], [17, y + 7], [17, y + 13], [0, y - 2], [-17, y + 13]], { f: '#fff', lw: 2 });
        });
      }); return true;
    }
    case 'cannon': { const a = sway(e, t), used = race.racers.some((r) => r.gun === e), mine = me.gun === e, q = mine ? me.gunT / FUSE : 0, kick = since < 0.3 ? 1 - since / 0.3 : 0;
      if (used || near > 0) {
        c.save(); c.globalAlpha = 0.8; c.strokeStyle = '#fff'; c.lineWidth = 5 * v.S; c.lineCap = 'round'; c.setLineDash([2 * v.S, 16 * v.S]); c.lineDashOffset = -v.t * 60 * v.S; c.beginPath();
        for (let i = 1; i <= 10; i++) { const f = i / 10, x = X(v, e.x + a * e.b * f), y = Y(v, e.y + e.a * f + 4 * 130 * f * (1 - f) * LIFT); if (i === 1) c.moveTo(x, y); else c.lineTo(x, y); }
        if (stadium && !b.dark) { c.save(); c.strokeStyle = INK; c.lineWidth = 9 * v.S; c.stroke(); c.restore(); }
        c.stroke(); c.restore();
      }
      put(c, v, e.x, e.y, 1.05 + (mine ? Math.sin(v.t * 40) * 0.02 * q : 0), 0, () => {
        if (stadium) games.base(c, v.boil);
        else sprite(c, 'gunbase', 150, 120, v.boil, (p) => { for (const s of [-1, 1]) { p.blob(s * 40, 12, 19, 25, { f: '#c8744a', lw: 3.6 }); p.blob(s * 40, 12, 7, 9, { f: '#ffc93c', lw: 2.6 }); } p.poly([[-34, 2], [34, 2], [28, 34], [-28, 34]], { f: '#8a4a2e', lw: 3.4 }); });
        c.save(); c.rotate(a * 0.42); c.translate(0, kick * 14);
        if (stadium) games.cannon(c, v.boil);
        else sprite(c, 'gun', 110, 160, v.boil, (p) => { p.shape([[-27, 44], [-31, 8], [-25, -44], [25, -44], [31, 8], [27, 44], [0, 56]], { f: '#e8403c', lw: 4 }); for (const y of [-22, 8, 34]) p.line([[-28, y], [0, y + 3], [28, y]], 6, '#ffc93c'); p.blob(0, -48, 31, 14, { f: '#ffc93c', lw: 3.6 }); p.blob(0, -48, 22, 8.6, { f: INK, lw: 2 }); p.star(0, 20, 9, { f: '#fff', lw: 2 }); });
        c.restore();
        if (mine) { c.strokeStyle = INK; c.lineWidth = 11; c.beginPath(); c.arc(0, 0, 66, -1.57, 4.71); c.stroke(); c.strokeStyle = q > 0.7 ? '#ff5d6c' : '#ffe45c'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.arc(0, 0, 66, -1.57, -1.57 + 6.283 * Math.max(0.01, 1 - q)); c.stroke(); } }); return true; }
    case 'juggle': { const z = jugZ(e, t), low = z < LOW + 20; put(c, v, e.x, e.y, 1, 0, () => { c.globalAlpha = 0.28 + 0.3 * (1 - z / 175); c.fillStyle = INK; c.beginPath(); c.ellipse(0, 6, e.r * (1.1 - z / 400), e.r * (0.72 - z / 600), 0, 0, 7); c.fill(); c.globalAlpha = 1; if (low) { c.strokeStyle = '#ff4f6d'; c.lineWidth = 4; c.setLineDash([9, 7]); c.beginPath(); c.arc(0, 0, e.r + 9, 0, 7); c.stroke(); c.setLineDash([]); } }); return true; }
    case 'coin': if (!e.b) coin(c, v, e, 0, race); return true;
    case 'timer': string(c, v, race, e, Math.max(0, 1 - since / 0.4)); return true;
    case 'valve': valve(c, v, e, t, since); return true;
    case 'amp': amp(c, v, race, e, t); return true;
    case 'pane': pane(c, v, b, race, e); return true;
    case 'hoop': hoop(c, v, e, t, false, stadium); return true;
  }
  return false;
}
/** Those found on another day are only a memory. */
function coin(c: C2, v: View, e: Ent, z: number, race: Race) { const w = Math.cos(v.t * 3.4 + e.id), old = race.stunts!.had & (1 << e.ph); put(c, v, e.x, e.y + z * LIFT, soar(z) * 1.1, 0, () => { if (old) c.globalAlpha = 0.42; else sprite(c, 'coinrays', 150, 150, v.boil, (p) => p.star(0, 0, 60, { f: '#fff3b0', n: 12, in: 0.55, s: false, a: 0.6 })); c.scale(Math.max(0.16, Math.abs(w)), 1); sprite(c, 'coin' + (w > 0 ? 1 : 0), 80, 80, v.boil, (p) => { p.blob(0, 0, 31, 31, { f: '#ffc93c', lw: 4, w: 0.02 }); p.blob(0, 0, 22, 22, { f: '#ffe88a', lw: 2.4, w: 0.02 }); if (w > 0) { eyesOn(p, 0, -4, 7, 4.4); p.line([[-7, 7], [0, 11], [7, 7]], 2.6); } else p.star(0, 0, 13, { f: '#ffc93c', lw: 2.4 }); }); }); }

/** A hoop, half behind the racers and half in front. */
function hoop(c: C2, v: View, e: Ent, t: number, front: boolean, stadium: boolean) {
  const got = e.tt !== undefined, q = got ? Math.max(0, 1 - (t - e.tt!) / 0.5) : 0; if (got && q <= 0) return; put(c, v, e.x, e.y + e.b * LIFT, soar(e.b) * (1 + (1 - q) * (got ? 0.6 : 0)), 0, () => {
    if (!front) { c.globalAlpha = 0.18; c.fillStyle = INK; c.beginPath(); c.ellipse(0, (e.b * LIFT) / soar(e.b), e.r, 9, 0, 0, 7); c.fill(); } c.globalAlpha = got ? q : 1; const ry = e.r * 0.62, a0 = front ? 0 : Math.PI, n = 9; c.lineCap = 'round';
    if (stadium) return games.hoop(c, e.r + 4, ry, a0, v.t + e.id);
    for (const [w, col] of [[15, INK], [8, '#ff8a3c'], [3.4, '#ffe45c']] as const) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.ellipse(0, 0, e.r + 4, ry, 0, a0, a0 + Math.PI); c.stroke(); }
    for (let i = 0; i <= n; i++) { const a = a0 + (i / n) * Math.PI, h = 11 + 8 * Math.abs(Math.sin(v.t * 11 + i * 2.1 + e.id)), x = Math.cos(a) * (e.r + 4), y = Math.sin(a) * ry; c.fillStyle = i % 2 ? '#ff5d3c' : '#ffb52e'; c.beginPath(); c.moveTo(x - 6, y); c.quadraticCurveTo(x - 7, y - h * 0.6, x + Math.sin(v.t * 9 + i) * 3, y - h - 5); c.quadraticCurveTo(x + 7, y - h * 0.6, x + 6, y); c.fill(); }
  });
}

/** A contracting cell. Its pulse traces the full reach of the next strike. */
function amp(c: C2, v: View, race: Race, e: Ent, t: number) {
  const o = ampOut(e, t), f = ampX(e, t), dir = e.a < 0 ? 1 : -1, S = v.S, h = e.r + 3;
  const base = (e.a < 0 ? e.lo : e.hi) - dir * 40, tip = (f - base) * dir, far = (e.x - base) * dir;
  const soon = o === 0 && ampOut(e, t + BEAT * 0.9) > 0.5, hot = o > 0.5, beat = thump(t);
  const b = race.level.world.look, colour = hot || soon ? b.danger : '#ed94ee';
  c.save(); c.translate(X(v, base), Y(v, e.y)); c.scale(dir * S, S); c.lineJoin = c.lineCap = 'round';
  if (soon || hot) {
    c.globalAlpha = hot ? 0.2 : 0.16 + 0.2 * beat; c.fillStyle = hot ? '#fff' : b.danger;
    c.fillRect(0, -h, far, h * 2); c.globalAlpha = 1;
    if (soon) {
      const mid = (tip + far) / 2;
      c.strokeStyle = '#ff8994'; c.lineWidth = 4;
      c.beginPath(); c.moveTo(tip, 0); c.lineTo(mid - 25, 0); c.lineTo(mid - 14, -10); c.lineTo(mid - 7, 8);
      c.lineTo(mid, -25); c.lineTo(mid + 9, 21); c.lineTo(mid + 19, 0); c.lineTo(far - 6, 0); c.stroke();
      c.fillStyle = '#ffb8b2'; c.beginPath(); c.arc(far - 6, 0, 5 + beat, 0, 7); c.fill();
      c.strokeStyle = b.danger; c.beginPath(); c.moveTo(far - 2, 2 - h); c.lineTo(far - 2, h - 2); c.stroke();
    }
  }
  c.fillStyle = hot ? '#a92c66' : '#632463'; c.strokeStyle = INK; c.lineWidth = 4.5;
  c.beginPath(); c.roundRect(0, -h * 0.62, tip - 30, h * 1.24, 12); c.fill(); c.stroke();
  c.strokeStyle = colour; c.lineWidth = 5; c.beginPath();
  for (let i = 0; i < 9; i++) {
    const x = tip - (52 + i * 26); if (x < 6) break;
    c.moveTo(x, -h * 0.46); c.quadraticCurveTo(x - 20, 0, x, h * 0.46);
  }
  c.stroke();
  c.translate(tip, 0);
  const q = 1 + (o > 0.9 ? 0.07 : 0);
  c.save(); c.scale(q, q);
  sprite(c, '@ampCell' + (hot ? 2 : soon ? 1 : 0), 116, 116, v.boil, (p) => {
    p.shape([[-3, -45], [-1, 0], [-3, 45], [-20, 51], [-44, 40], [-53, 14], [-49, -19], [-38, -44], [-20, -50]], { f: colour, lw: 4.4 });
    p.line([[-35, -29], [-25, -42], [-14, -40]], 5, '#ffffffb0');
    p.dot(-31, 31, 5, '#20123f55'); p.dot(-20, 37, 3, '#20123f55');
    p.blob(-22, 0, 17, 26, { f: hot ? '#882054' : '#55215f', lw: 2.5 });
    for (const s of [-1, 1]) {
      p.blob(-19, s * 10, 9.5, 9, { f: '#fff', lw: 2.4 });
      p.dot(-16, s * 10, hot ? 4.8 : 3.8);
      if (hot || soon) p.line([[-29, s * 21], [-10, s * 14]], 4);
    }
  });
  c.restore();
  if (o > 0.92) {
    c.globalAlpha = 0.8; c.strokeStyle = '#fff'; c.lineWidth = 4;
    for (const k of [-1, 0, 1]) {
      c.beginPath(); c.moveTo(12, k * 26); c.lineTo(30 + 8 * Math.random(), k * 36); c.stroke();
    }
  }
  c.restore();
}

/** A mirror shows your face. A doorway does not. */
function pane(c: C2, v: View, b: Look, race: Race, e: Ent) {
  const S = v.S, w = e.r * S, x = X(v, e.x), y = Y(v, e.y), me = race.me, h = 58 * S, d = e.y - me.y; if (y < -90 || y > v.H + 90) return;
  const lab = motifOf(race.level.world) === 'lab';
  if (lab && e.a) return airlock(c, v, x, y, w);
  c.save(); c.lineJoin = 'round'; const post = (px: number) => { c.fillStyle = '#ffd45c'; c.strokeStyle = INK; c.lineWidth = 3.6 * S; c.beginPath(); c.roundRect(px - 7 * S, y - h - 4 * S, 14 * S, h + 18 * S, 5 * S); c.fill(); c.stroke(); };
  if (e.a) { // the way out: curtains drawn aside, and a carpet
    c.globalAlpha = 0.55; c.fillStyle = b.accent; quad(c, [[x - w * 0.62, y + 90 * S], [x + w * 0.62, y + 90 * S], [x + w * 0.62, y - 70 * S], [x - w * 0.62, y - 70 * S]]); c.fill(); c.globalAlpha = 1; for (const s of [-1, 1]) { c.fillStyle = '#e0305a'; c.strokeStyle = INK; c.lineWidth = 3 * S; c.beginPath(); c.moveTo(x + s * w, y - h); c.lineTo(x + s * w * 0.42, y - h); c.quadraticCurveTo(x + s * w * 0.62, y - h * 0.4, x + s * w * 0.86, y + 6 * S); c.lineTo(x + s * w, y + 6 * S); c.closePath(); c.fill(); c.stroke(); post(x + s * w); }
    c.strokeStyle = '#fff'; c.lineWidth = 6 * S; c.lineCap = 'round'; for (let i = 0; i < 2; i++) { const q = ((v.t * 1.6 + i * 0.5) % 1) * 90 * S; c.globalAlpha = 0.9; c.beginPath(); c.moveTo(x - 15 * S, y + 70 * S - q); c.lineTo(x, y + 56 * S - q); c.lineTo(x + 15 * S, y + 70 * S - q); c.stroke(); } c.restore(); return; }
  if (e.dead) { c.restore(); return; }
  c.fillStyle = lab ? '#bd9bfa' : b.dark ? '#8fb4ff' : '#bfe4ff'; c.strokeStyle = INK; c.lineWidth = 5 * S; c.beginPath(); c.rect(x - w, y - h, w * 2, h + 8 * S); c.fill(); c.stroke(); c.beginPath(); c.rect(x - w, y - h, w * 2, h + 8 * S); c.clip();
  // The reflection comes to meet whoever swims towards it.
  const near = Math.max(0, 1 - Math.max(0, d) / 900), rx = Math.max(x - w * 0.62, Math.min(x + w * 0.62, X(v, me.x))); if (d > -30) { c.save(); c.translate(rx, y - h * 0.32 + (1 - near) * 14 * S); const k = S * (0.72 + near * 0.4); c.scale(-k, k); c.rotate(Math.PI); c.globalAlpha = 0.85; drawSwimmer(c, { skin: me.skin, genome: me.genome, phase: me.phase, drive: me.drive, lean: me.lean, rush: 0, mood: near > 0.75 ? 'hurt' : 'go', t: v.t, boil: v.boil }); c.restore(); }
  if (lab) { c.restore(); return tank(c, v, x, y, w); }
  c.globalAlpha = 0.65; c.fillStyle = '#fff'; const q = ((v.t * 0.35 + e.id * 0.37) % 1) * 3 - 1; for (const [o, ww] of [[0, 0.22], [0.34, 0.09]]) quad(c, [[x + (q + o) * w, y + 9 * S], [x + (q + o + ww) * w, y + 9 * S], [x + (q + o + ww + 0.3) * w, y - h], [x + (q + o + 0.3) * w, y - h]]), c.fill(); c.restore(); c.save(); c.lineJoin = 'round'; for (const s of [-1, 1]) post(x + s * w); c.fillStyle = '#ffd45c'; c.strokeStyle = INK; c.lineWidth = 3.4 * S; c.beginPath(); c.roundRect(x - w, y - h - 10 * S, w * 2, 13 * S, 5 * S); c.fill(); c.stroke(); c.restore();
}

// ------------------------------------------------------------------ dancing walls
/** Cells in the walls stretch to the music. The longer the cell, the warmer its colour. */
const MEMBRANES = ['#9a82ff', '#be81ff', '#ef87ee', '#ff77ba', '#ff847f'];
export function bars(c: C2, v: View, race: Race, b: Look, t: number) {
  const L = race.level, S = v.S;
  for (const z of L.zones) {
    if (z.k !== 'eq' || z.y1 < lowest(v) - 60 || z.y0 > highest(v) + 60) continue;
    const i0 = Math.max(0, Math.floor((lowest(v) - z.y0) / EQ_BAR) - 1), i1 = Math.min(Math.round((z.y1 - z.y0) / EQ_BAR) - 1, Math.ceil((highest(v) - z.y0) / EQ_BAR)), beat = thump(t);
    for (let i = i0; i <= i1; i++) for (const s of [-1, 1]) {
      const y = z.y0 + (i + 0.5) * EQ_BAR, out = eqOut(z, s, y, t), w = 2 * L.hw(y);
      if (out <= 0.004) continue;
      const bank = at(s < 0 ? L.lo : L.hi, y), len = out * w + 30, hh = EQ_BAR / 2 - 4;
      c.save(); c.translate(X(v, bank - s * out * w), Y(v, y)); c.scale(s * S, S);
      c.fillStyle = MEMBRANES[Math.min(4, Math.floor(out * 7))]; c.strokeStyle = b.line; c.lineWidth = 4.4;
      c.beginPath(); c.roundRect(0, -hh, len, 2 * hh, 21); c.fill(); c.stroke();
      c.lineCap = 'round'; c.lineWidth = 7; c.strokeStyle = '#ffffff88';
      c.beginPath(); c.moveTo(10, -15); c.quadraticCurveTo(12, -28, 26, -28); c.lineTo(Math.max(26, len - 12), -28); c.stroke();
      // The nucleus and little suspended vesicles bob in opposite directions.
      if (len > 95) {
        c.save(); c.translate(88, 5 - 8 * beat);
        sprite(c, '@eqDrops', 66, 48, 0, (p) => { p.dot(-22, 7, 5, '#20123f40'); p.dot(-10, -4, 3, '#20123f40'); p.blob(10, -2, 13, 9, { f: '#20123f40', s: false, rot: -0.5 }); p.dot(6, -3, 3, '#ffffff77'); });
        c.restore();
      }
      const face = n2(i, s + 5) < 0.3 && out > 0.1;
      c.translate(26, 2 + beat * 4); c.scale(1 + beat * 0.12, 1 - beat * 0.09);
      sprite(c, '@eqCell' + (face ? i % 2 : 2), 50, 50, v.boil, (p) => {
        if (!face) { p.blob(4, 0, 17, 18, { f: '#20123f37', s: false }); p.dot(0, -5, 6, '#ffffff77'); return; }
        p.blob(0, 0, 19, 20, { f: '#ffffff55', s: false });
        eyesOn(p, -2, -4, 8, 6, -1);
        if (i % 2) p.blob(-3, 11, 5, 4, { f: '#7a1f5d', lw: 2 }); else p.line([[-10, 9], [-3, 15], [5, 9]], 2.8);
      });
      c.restore();
    }
  }
}

// ------------------------------------------------------------------ Josiane
/** A big white blood cell with teeth. Nobody has ever seen all of her. `o`: how far her mouth is open, from 0 to 1. */
export function josiane(c: C2, v: View, race: Race) {
  const f = race.stunts?.fish; if (!f) return; const me = race.me, y = Y(v, f.y), S = v.S; if (y > v.H + 620 * S) return; const lunge = f.lunge < 0 ? 1 : f.lunge < WIND ? 1 - f.lunge / WIND : 0, o = f.full > 0 ? 0.16 + 0.12 * Math.abs(Math.sin(v.t * 13)) : Math.max(0.12, (0.34 + 0.12 * Math.sin(v.t * 3) + 0.62 * lunge) * (1 - Math.min(1, f.bite * 1.5))), sh = lunge > 0 && f.lunge > 0 ? Math.sin(v.t * 60) * 3 : 0;
  c.save(); c.translate(X(v, f.x) + sh * S, y); c.scale(S * 1.18, S * 1.18); const P = f.pose, fear = P?.fear ?? 0; if (P) { c.rotate(P.rot); c.scale(P.sx, P.sy); } const p = new Pen(c, 5, v.boil, INK, 1.6), t = v.t;
  // What she drags behind her: jelly, stretched into fingers that let go of a drop now and then
  for (const [x, len, k] of [[-92, 18, 0], [-14, 58, 1], [78, 30, 2]] as const) { const w = Math.sin(t * 5 + k * 2) * 22, e = 330 + len + Math.sin(t * 3 + k) * 14; p.shape([[x - 52, 280], [x - 34 + w * 0.3, e - 40], [x - 24 + w * 0.7, e - 10], [x + w * 0.7, e + 8], [x + 24 + w * 0.7, e - 10], [x + 34 + w * 0.3, e - 40], [x + 52, 280]], { f: CELL.body, lw: 5 }); const q = (t * 0.7 + k * 0.37) % 1; p.blob(x + w * 0.7, e + 14 + q * 60, 11 * (1 - q), 12 * (1 - q), { f: CELL.body, lw: 3 }); }
  // Two soft arms, reaching for whoever swims ahead
  for (const s of [-1, 1]) { const g = Math.sin(t * 5 + s) * 10, up = 30 + lunge * 46; c.save(); c.translate(s * 150, 196); p.shape([[-s * 12, 34], [s * 44, 38 + g * 0.4], [s * 74, 4 + g], [s * 82, -up + g], [s * 66, -up - 18 + g], [s * 54, -up + 8 + g], [s * 40, -up - 8 + g], [s * 32, -6 + g * 0.6], [-s * 8, -34]], { f: CELL.body, lw: 5 }); c.restore(); }
  // The bulk: a bag of jelly that never keeps its shape, with everything showing through
  const rim: P[] = []; for (let i = 0; i < 22; i++) { const a = (i / 22) * 6.2832, r = 1 + 0.04 * Math.sin(a * 6 + t * 2.6) + 0.026 * Math.sin(a * 4 - t * 1.9); rim.push([Math.cos(a) * 186 * r, 180 + Math.sin(a) * 182 * r]); }
  const hull = p.shape(rim, { f: CELL.body, dots: CELL.dots, dr: 2.2, lw: 6 }); p.clip(hull, () => {
    for (const [x, yy, r] of [[-128, 204, 11], [-112, 262, 8], [134, 226, 10], [112, 288, 12], [-70, 330, 9], [62, 338, 8], [0, 196, 8], [146, 172, 7], [-146, 156, 8]]) p.blob(x + Math.sin(t * 1.4 + x) * 5, yy + Math.cos(t * 1.7 + r) * 5, r, r, { f: CELL.grain, s: false });
    // Her nucleus: a string of lobes curled up on one side, like the real ones, seen through the jelly
    const n = Math.sin(t * 1.3) * 5, lobes = [[-58, 226 + n, 30], [-66, 282 - n, 36], [-10, 316 + n, 33], [44, 284 - n, 29]] as const; p.line(lobes.map(([x, yy]) => [x, yy] as P), 30, CELL.shine); for (const [x, yy, r] of lobes) p.blob(x, yy, r, r * 0.94, { f: CELL.shine, s: false, n: 9, w: 0.05 }); for (const [x, yy, r] of lobes) p.blob(x + 3, yy + 3, r * 0.6, r * 0.52, { f: CELL.core, s: false, a: 0.55 });
  });
  // The mouth: far too many teeth, and nothing but jelly behind them
  const H = 34 + o * 96, top = 34; p.blob(0, top, 158, H + 24, { f: CELL.lip, lw: 6, n: 14, w: 0.03 }); const m = p.blob(0, top, 134, H, { f: CELL.maw, lw: 5, n: 14, w: 0.02 }); p.clip(m, () => { for (const [x, u, r] of [[-62, 0.5, 20], [8, 0.72, 27], [70, 0.38, 17], [-14, 0.1, 11], [40, -0.2, 8]]) { const yy = top + H * u + Math.sin(t * 2.4 + x) * 5; p.blob(x, yy, r, r, { f: CELL.core, s: false }); p.blob(x - r * 0.3, yy - r * 0.35, r * 0.28, r * 0.24, { f: CELL.shine, s: false }); } });
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { const a = (i - 4) / 4.6, x = Math.sin(a * 1.35) * 134, e = Math.sqrt(Math.max(0.02, 1 - (x / 134) ** 2)) * H, l = (22 + 16 * n2(i, s + 3)) * (0.5 + o * 0.7), b = top + s * e; p.poly([[x - 12, b + s * 5], [x + 12, b + s * 5], [x + (n2(i, 9) - 0.5) * 9, b - s * l]], { f: '#fffbe8', lw: 3 }); }
  // Eyes that never leave the player
  const look = Math.max(-1, Math.min(1, (me.x - f.x) / 160)); for (const s of [-1, 1]) { const ex = s * 104, ey = 122 + H * 0.2; p.blob(ex, ey, 43, 46, { f: '#fff', lw: 5 }); p.dot(ex + look * 14, ey - 16, 17); p.dot(ex + look * 14 - 5, ey - 22, 5, '#fff'); p.line([[ex - s * 40, ey - 34 + lunge * 16 - fear * 34], [ex + s * 34, ey - 52 - lunge * 8 + fear * 14]], 11, INK); }
  if (f.full > 0) for (const s of [-1, 1]) p.blob(s * 150, 110 + Math.sin(v.t * 13) * 10, 34, 40, { f: CELL.body, lw: 5 });
  // Her feeler: an antibody, and the light it carries
  const [lx, ly] = bulb(v.t); if (P?.rot) { c.restore(); return; } p.limb([[0, -H + 14], [lx * 0.3, -H * 0.5 - 62], [lx * 0.7, -140], [lx, ly]], 8, CELL.lip, 3.4); for (const s of [-1, 1]) { p.limb([[lx, ly], [lx + s * 22, ly - 26], [lx + s * 33, ly - 50]], 8, CELL.lip, 3.4); p.blob(lx + s * 34, ly - 53, 9, 9, { f: '#7dffd0', lw: 3 }); } c.restore(); lamp(c, v, f.x + lx * 1.18 * (P?.sx ?? 1), f.y - ly * 1.18 * (P?.sy ?? 1));
}
/** Colours of a white blood cell, as seen under a microscope: nearly white, with a violet heart. */
export const CELL = { body: '#e9e2ff', dots: '#d3c6fb', grain: '#b9a4f2', core: '#7a4fd0', shine: '#a987ee', lip: '#c4b2f7', maw: '#2c1763' };
export const bulb = (t: number) => [Math.sin(t * 1.7) * 46, -176 - Math.sin(t * 2.3) * 14];
/** In the dark, the lamp still shows. So do her eyes. */
export function glow(c: C2, v: View, race: Race) { const f = race.stunts?.fish; if (!f) return; const [x, y] = bulb(v.t); const sx = f.pose?.sx ?? 1, sy = f.pose?.sy ?? 1; lamp(c, v, f.x + x * 1.18 * sx, f.y - y * 1.18 * sy); for (const s of [-1, 1]) put(c, v, f.x + s * 122 * sx, f.y - 170 * sy, 1, 0, () => { c.fillStyle = '#fff'; c.beginPath(); c.ellipse(0, 0, 26, 30, 0, 0, 7); c.fill(); c.fillStyle = INK; c.beginPath(); c.arc(0, -10, 12, 0, 7); c.fill(); }); }
export function lamp(c: C2, v: View, x: number, y: number) { put(c, v, x, y, 1 + Math.sin(v.t * 9) * 0.06, 0, () => { c.fillStyle = 'rgba(125,255,208,.16)'; for (const r of [120, 80, 48]) { c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); } sprite(c, 'lamp', 70, 70, v.boil, (p) => { p.blob(0, 0, 23, 24, { f: '#7dffd0', lw: 4 }); p.blob(-6, -7, 7, 8, flat('#fff')); }); }); }

/** Josiane from very close, wide open, right across the track: teeth, then nothing but jelly. */
export function maw(c: C2, v: View, race: Race, front: boolean) {
  const L = race.level; for (const z of L.zones) {
    if (z.k !== 'belly' || z.y0 < lowest(v) - 420 || z.y0 > highest(v) + 260) continue; const y = z.y0, lo = at(L.lo, y), hi = at(L.hi, y), w = hi - lo, cx = (lo + hi) / 2, S = v.S; c.save(); const p = new Pen(c, 9, v.boil, INK, 1.4);
    if (!front) {
      // Her skin, opening like a curtain of jelly: the edges ripple, drops hang from them.
      c.fillStyle = CELL.maw; quad(c, strip(v, race, y - 30, y + 330)); c.fill(); c.clip(); const edge = (dy: number, up: number, k: number): P[] => Array.from({ length: 15 }, (_, i) => [((i / 14) - 0.5) * (w + 40), -dy + up * (12 + 11 * Math.sin(i * 1.5 + v.t * 3 + k) + 8 * Math.sin(i * 0.7 - v.t * 2))] as P);
      put(c, v, cx, y, 1, 0, () => {
        for (let i = 0; i < 9; i++) { const r = 9 + n2(i, 44) * 17, x = (n2(i, 45) - 0.5) * w * 0.86, yy = -40 - n2(i, 46) * 220 + Math.sin(v.t * 2 + i) * 7; p.blob(x, yy, r, r, { f: CELL.core, s: false }); p.blob(x - r * 0.3, yy - r * 0.35, r * 0.28, r * 0.24, { f: CELL.shine, s: false }); }
        p.shape([...edge(-18, -1, 0), [w / 2 + 60, 90], [-w / 2 - 60, 90]], { f: CELL.lip, lw: 5 }); p.shape([...edge(318, 1, 2), [w / 2 + 60, -420], [-w / 2 - 60, -420]], { f: CELL.lip, lw: 5 });
      }); c.restore(); continue;
    }
    put(c, v, cx, y, 1, 0, () => {
      const R = w / 2; for (const s of [-1, 1]) p.shape([[s * (R + 150), 130], [s * (R - 26), 66], [s * (R - 34), -120], [s * (R - 8), -250], [s * (R + 150), -300]], { f: CELL.body, dots: CELL.dots, dr: 2.2, lw: 6 }); // corners of the lips
      for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const yy = 48 - i * 56, l = 40 + 20 * n2(i, s + 6); p.poly([[s * (R - 24), yy + 21], [s * (R - 24), yy - 21], [s * (R - 24 - l), yy + 5]], { f: '#fffbe8', lw: 3.4 }); }
      for (const s of [-1, 1]) { p.blob(s * (R + 46), -150, 47, 50, { f: '#fff', lw: 5.4 }); p.dot(s * (R + 46) - s * 13, -130, 18); p.dot(s * (R + 46) - s * 18, -137, 5, '#fff'); p.line([[s * (R + 4), -206], [s * (R + 92), -186]], 12); }
    }); c.restore();
  }
}

// ------------------------------------------------------------------ mirrors
/** The double, on the other side of the mirror. */
export function double(c: C2, v: View, race: Race) {
  const w = race.stunts!.twin, me = race.me, z = race.level.zone('mirror', me.y); if (!z || me.dig > 0) return;
  const lab = motifOf(race.level.world) === 'lab', S = v.S;
  c.save(); c.strokeStyle = lab && !race.level.world.look.dark ? '#166579' : '#fff'; c.globalAlpha = 0.5; c.lineWidth = 3 * S; c.setLineDash([12 * S, 12 * S]); c.lineDashOffset = v.t * 40 * S; c.beginPath(); for (let y = me.y - 260; y <= me.y + 620; y += 40) { const x = X(v, race.level.cx(y)); if (y === me.y - 260) c.moveTo(x, Y(v, y)); else c.lineTo(x, Y(v, y)); } c.stroke(); c.restore();
  if (!w.on) return; const k = S * v.fat * 1.16 * Math.min(1, 0.4 + w.since * 2.4); c.save(); c.translate(X(v, w.x), Y(v, w.y));
  if (lab) cloneFrame(c, v, k);
  else { c.fillStyle = 'rgba(196,255,240,.42)'; c.beginPath(); c.arc(0, 4 * k, 34 * k, 0, 7); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 3.4 * k; c.setLineDash([9 * k, 7 * k]); c.lineDashOffset = -v.t * 30; c.stroke(); c.setLineDash([]); }
  c.scale(-k, k); if (me.twirl) c.rotate(me.twirl); c.globalAlpha = 0.86; drawSwimmer(c, { skin: me.skin, genome: me.genome, phase: me.phase, drive: me.drive, lean: me.lean, rush: me.rush, mood: 'happy', t: v.t, boil: v.boil }); c.restore();
}
/** Curtains of light where a rule begins or ends. */
export function portals(c: C2, v: View, race: Race) {
  const L = race.level, S = v.S; for (const z of L.zones) { if (z.k !== 'flip' && z.k !== 'mirror') continue; for (const y of [z.y0, z.y1]) {
    if (y < lowest(v) - 40 || y > highest(v) + 40) continue; const a = X(v, at(L.lo, y)), b = X(v, at(L.hi, y)), yy = Y(v, y);
    if (motifOf(L.world) === 'lab') { scanner(c, v, a, b, yy, z.k === 'flip'); continue; }
    const col = z.k === 'flip' ? ['#ff9ad0', '#fff'] : ['#7dffe0', '#fff']; c.save(); c.lineCap = 'round'; for (let k = 0; k < 3; k++) { c.globalAlpha = 0.85 - k * 0.22; c.strokeStyle = col[k % 2]; c.lineWidth = (13 - k * 3) * S; c.beginPath(); for (let i = 0; i <= 14; i++) { const x = a + ((b - a) * i) / 14, q = yy + (Math.sin(i * 1.3 + v.t * 7 + k * 2) * 8 - k * 15) * S; if (i) c.lineTo(x, q); else c.moveTo(x, q); } c.stroke(); } c.restore();
    put(c, v, L.cx(y), y + 6, 1.1 + Math.sin(v.t * 6) * 0.06, 0, () => sprite(c, 'gate' + z.k, 110, 80, v.boil, (p) => { p.blob(0, 0, 40, 30, { f: col[0], lw: 4 }); if (z.k === 'flip') for (const s of [-1, 1]) p.poly([[s * 28, 0], [s * 10, -14], [s * 10, 14]], { f: '#fff', lw: 2.8 }); else for (const s of [-1, 1]) { p.blob(s * 13, -2, 8.6, 10, { f: '#fff', lw: 2.6 }); p.dot(s * 13 - 2.6, -3, 1.6); p.dot(s * 13 + 2.6, -3, 1.6); } p.line([[0, -22], [0, 22]], 3.4); }));
  } }
}

// ------------------------------------------------------------------ up in the air
/** Shadow of somebody in flight. */
export function shadow(c: C2, v: View, r: Racer) { put(c, v, r.x, r.y, v.fat, 0, () => { c.globalAlpha = 0.34; c.fillStyle = INK; c.beginPath(); c.ellipse(0, 6, Math.max(8, 26 - r.z * 0.05), Math.max(5, 17 - r.z * 0.035), 0, 0, 7); c.fill(); }); }
/** Whatever hangs above the racers’ heads. */
export function above(c: C2, v: View, race: Race, vis: Ent[], t: number) {
  const stadium = race.level.world.circuit === 0;
  for (const e of vis) {
    if (e.k === 'hoop') hoop(c, v, e, t, true, stadium);
    else if (e.k === 'coin' && e.b && !e.dead) coin(c, v, e, e.b, race);
    else if (e.k === 'juggle') {
      const z = jugZ(e, t);
      put(c, v, e.x, e.y + z * LIFT, (e.r / 34) * soar(z * 1.3), t * 3 + e.id, () => {
        if (stadium) return games.ball(c, v.boil + e.id, z < LOW + 20);
        sprite(c, 'jug' + (e.id % 3), 84, 84, v.boil + e.id, (p) => { const col = ['#ff5d6c', '#4aa8ff', '#8ee06a'][e.id % 3]; const q = p.blob(0, 0, 34, 34, { f: '#fff', lw: 4, w: 0.02 }); p.clip(q, () => { for (let i = 0; i < 3; i++) { const a = (i * Math.PI * 2) / 3; p.poly([[0, 0], [Math.cos(a) * 60, Math.sin(a) * 60], [Math.cos(a + 1.05) * 60, Math.sin(a + 1.05) * 60]], { f: col, lw: 2.6 }); } }); p.blob(0, 0, 9, 9, { f: '#ffc93c', lw: 2.6 }); });
      });
    } else if (e.k === 'timer') timer(c, v, race, e);
    else if (e.k === 'valve') pillar(c, v, e);
  }
}
