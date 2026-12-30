// How the white blood cell looks and sounds in its own film (see `l09.ts` for what it does). On the circuits it has a name; here the owner wants none.
import * as audio from '../../audio';
import type { Art } from '../../draw/acts';
import { CELL, josiane, lamp } from '../../draw/circuit';
import { INK, Pen, sprite, type C2, type P } from '../../draw/ink';
import { highest, lowest, put, X, Y, type View } from '../../draw/things';
import { tr } from '../../i18n';
import type { Ent, Level } from '../../level';
import type { Race } from '../../race';
import type { Stage } from '../../stage';
import type { Fish } from '../../stunts';
import { BITE, BREACH, FLEE, JAW, LOCK, MOUTH, SIGNS, span, STAY, UP, WIND, type Jo } from '../l09';

const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v), smooth = (f: number) => { const q = clamp(f, 0, 1); return q * q * (3 - 2 * q); };
const TOOTH = '#fffbe8', DANGER = '#ff2f55';
/** The boss of a level, if this race has one. */
const jo = (race: Race) => race.act as Jo;
/** A crowd of teeth, one after the other, along a line: `up` is where they point. */
const teeth = (p: Pen, x0: number, x1: number, y: number, up: number, n: number, lw = 3) => { const w = (x1 - x0) / n; for (let i = 0; i < n; i++) { const x = x0 + (i + 0.5) * w, l = up * (i % 2 ? 0.72 : 1); p.poly([[x - w * 0.52, y], [x + w * 0.52, y], [x + w * 0.06, y + l]], { f: TOOTH, lw }); } };
const eye = (p: Pen, x: number, y: number, r: number, lx: number, ly: number, frown = 0) => { p.blob(x, y, r, r * 1.08, { f: '#fff', lw: 4 }); p.dot(x + lx * r * 0.36, y + ly * r * 0.36, r * 0.42); p.dot(x + lx * r * 0.36 - r * 0.12, y + ly * r * 0.36 - r * 0.16, r * 0.13, '#fff'); if (frown) p.line([[x - frown * r * 0.95, y - r * 1.15], [x + frown * r * 0.9, y - r * 0.55]], 7); };

/** She comes out of the floor: `q` seconds after the first crack. Half warning, half mouth. */
function hatch(c: C2, v: View, race: Race, x: number, y: number, r: number, q: number, dark = false) {
  const warn = clamp(q / UP, 0, 1), up = clamp((q - UP) / 0.13, 0, 1), down = clamp((UP + STAY + 0.18 - q) / 0.32, 0, 1), o = Math.min(up, down); if (q > UP + STAY + 0.3) { scar(c, v, x, y, r); return; }
  put(c, v, x, y, 1, 0, () => {
    const p = new Pen(c, 9, v.boil, INK, 1.4), t = v.t;
    if (o <= 0) { // two eyes under a floor that is about to give way
      const R = r * (0.35 + 0.65 * warn), sh = Math.sin(t * 58) * 3 * warn; c.translate(sh, 0); c.save(); c.globalAlpha = 0.24 + 0.2 * Math.sin(t * 30) * warn; c.fillStyle = DANGER; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); c.globalAlpha = 0.9; c.strokeStyle = DANGER; c.lineWidth = 6; c.setLineDash([22, 14]); c.lineDashOffset = -t * 60; c.beginPath(); c.arc(0, 0, r, 0, 7); c.stroke(); c.restore();
      p.blob(0, 0, R * 0.8, R * 0.8, { f: CELL.maw, lw: 4, n: 13, w: 0.09 }); for (let i = 0; i < 7; i++) { const a = i * 0.898 + 0.3, l = R * (0.95 + 0.2 * (i % 2)); p.line([[Math.cos(a) * R * 0.76, Math.sin(a) * R * 0.76], [Math.cos(a + 0.12) * R * 0.9, Math.sin(a + 0.12) * R * 0.9], [Math.cos(a) * l, Math.sin(a) * l]], 4); }
      const look = clamp((race.me.x - x) / 140, -1, 1); for (const s of [-1, 1]) eye(p, s * R * 0.3, -2, R * 0.23, look, 0.7, s); return;
    }
    // The mouth itself, wide open towards the sky, then shut
    const bite = clamp((q - UP - 0.34) / 0.12, 0, 1), z = o * (1 + 0.14 * Math.max(0, 1 - (q - UP) * 7)); c.scale(z, z); for (const s of [-1, 1]) eye(p, s * r * 0.56, -r * 0.92, r * 0.27, clamp((race.me.x - x) / 140, -1, 1), dark ? 0 : 0.6, s);
    p.blob(0, 0, r * 1.1, r * 1.1, { f: CELL.body, dots: CELL.dots, dr: 2.2, lw: 5.5, n: 16, w: 0.03 }); p.blob(0, 0, r * 0.95, r * 0.95, { f: CELL.lip, lw: 4, n: 14, w: 0.03 }); p.blob(0, 0, r * 0.82, r * 0.82, { f: CELL.maw, lw: 4, n: 14, w: 0.02 });
    if (bite < 0.6) for (const [bx, by, br] of [[-0.24, 0.16, 0.13], [0.2, -0.14, 0.17], [0.1, 0.34, 0.08]]) p.blob(bx * r, by * r + Math.sin(t * 5 + bx * 9) * 3, br * r, br * r, { f: CELL.core, s: false });
    const n = 14, l = 0.32 + 0.56 * bite; for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832, w = 0.21, k = l * (i % 2 ? 0.8 : 1); p.poly([[Math.cos(a - w) * r * 0.86, Math.sin(a - w) * r * 0.86], [Math.cos(a + w) * r * 0.86, Math.sin(a + w) * r * 0.86], [Math.cos(a) * r * (0.86 - k), Math.sin(a) * r * (0.86 - k)]], { f: TOOTH, lw: 3 }); }
  });
}
/** Where she came out, the floor has been stitched back up. */
const scar = (c: C2, v: View, x: number, y: number, r: number) => put(c, v, x, y, r / 100, 0, () => sprite(c, 'scar', 190, 90, v.boil, (p) => { p.line([[-78, 6], [-30, -8], [24, 8], [78, -5]], 6); for (let i = -3; i <= 3; i++) p.line([[i * 22 - 4, -14], [i * 22 + 5, 15]], 5); }));

/** Her snout through a bank. It opens like a crocodile's, and shuts like a door. */
function snout(c: C2, v: View, race: Race, e: Ent, t: number) {
  const [a, b] = span(e), s = e.b < 0 ? 1 : -1, bank = s > 0 ? a : b, w = b - a, q = e.tt === undefined ? -1 : t - e.tt, warn = clamp(q / UP, 0, 1), o = Math.min(clamp((q - UP) / 0.13, 0, 1), clamp((UP + STAY + 0.12 - q) / 0.3, 0, 1)); if (q > UP + STAY + 0.4) return;
  put(c, v, bank, e.y, 1, 0, () => {
    c.scale(s, 1); const p = new Pen(c, 4, v.boil, INK, 1.4), T = v.t, sh = q > 0 && o <= 0 ? Math.sin(T * 60) * 4 : 0;
    if (q > 0 && o < 1) { c.save(); c.globalAlpha = (0.24 + 0.16 * Math.sin(T * 30)) * (1 - o); c.fillStyle = DANGER; c.beginPath(); c.roundRect(-30, -78, w + 26, 156, 40); c.fill(); c.globalAlpha = 0.9 * (1 - o); c.strokeStyle = DANGER; c.lineWidth = 6; c.setLineDash([22, 14]); c.lineDashOffset = -T * 60; c.stroke(); c.restore(); }
    if (o <= 0) { // eyes in the bank, waiting
      const out = 16 + 34 * warn + sh; p.shape([[-60, -92], [out * 0.5, -78], [out, -30], [out, 30], [out * 0.5, 78], [-60, 92]], { f: CELL.body, dots: CELL.dots, dr: 2.2, lw: 5 }); for (const k of [-1, 1]) eye(p, out * 0.35 - 6, k * 32, 21, q > 0 ? 0.9 : 0.3 * Math.sin(T * 1.3), clamp((e.y - race.me.y) / 260, -1, 1), k > 0 ? 0 : 0); if (q > 0) teeth(p, -10, out - 6, -9, 18, 3, 2.4); return;
    }
    const L = w * o, gape = 0.1 + 0.9 * (1 - smooth((q - UP - 0.36) / 0.1)); // jaws
    p.blob(L * 0.3, 0, L * 0.72, 40 * gape + 6, { f: CELL.maw, s: false });
    for (const k of [-1, 1]) { c.save(); c.translate(0, k * (8 + 24 * gape)); c.rotate(k * 0.1 * gape); c.scale(1, k); p.shape([[-70, -4], [L * 0.4, -2], [L - 14, -4], [L + 8, 16], [L - 10, 44], [L * 0.6, 56], [L * 0.2, 66], [-70, 76]], { f: CELL.body, dots: CELL.dots, dr: 2.2, lw: 5.5 }); p.line([[-60, 6], [L * 0.5, 5], [L - 14, 8]], 11, CELL.lip); teeth(p, 0, L - 8, 2, -(18 + 16 * gape), Math.max(4, Math.round(L / 34))); c.restore(); }
    for (const k of [-1, 1]) eye(p, L * 0.2 + k * 26, -70 - 20 * gape, 24, 0.8, clamp((e.y - race.me.y) / 260, -1, 1), k);
  });
}
/** Sleeping with her mouth open, right across the path. Or pretending to. */
function yawn(c: C2, v: View, race: Race, e: Ent) {
  const near = race.me.y > e.y - 700 && race.me.y < e.y + 40, r = e.r; put(c, v, e.x, e.y, 1, 0, () => {
    const p = new Pen(c, 6, v.boil, INK, 1.6), t = v.t, H = 128 + Math.sin(t * 1.6) * 6; p.blob(0, -70, r * 1.35, 230, { f: CELL.body, dots: CELL.dots, dr: 2.2, lw: 6, n: 18, w: 0.03 }); p.blob(0, 0, r * 1.04, H + 26, { f: CELL.lip, lw: 6, n: 14, w: 0.03 }); const m = p.blob(0, 0, r * 0.92, H, { f: CELL.maw, lw: 5, n: 14, w: 0.02 });
    p.clip(m, () => { for (const [x, y, k] of [[-50, 30, 22], [30, -20, 30], [70, 50, 16], [-20, -60, 14]]) p.blob(x, y + Math.sin(t * 2.4 + x) * 6, k, k, { f: CELL.core, s: false }); p.shape([[-70, H + 20], [-54, 60], [0, 36], [54, 60], [70, H + 20]], { f: CELL.shine, lw: 4 }); p.line([[0, 50], [0, H]], 4, CELL.core); });
    for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { const x = ((i - 4) / 4.5) * r * 0.88, y = s * Math.sqrt(Math.max(0.03, 1 - (x / (r * 0.92)) ** 2)) * H, l = s < 0 ? 38 : 20; p.poly([[x - 13, y + s * 5], [x + 13, y + s * 5], [x, y - s * l * (i % 2 ? 0.7 : 1)]], { f: TOOTH, lw: 3 }); }
    // One eye shut, one eye not quite
    for (const s of [-1, 1]) { const x = s * r * 0.5, y = -H - 52; p.blob(x, y, 42, 40, { f: '#fff', lw: 5 }); p.dot(x + clamp((race.me.x - e.x) / 90, -1, 1) * 12, y + 17, 14); const lid = s > 0 && near ? 0.25 : 0.86, k = 80 * lid; c.save(); c.beginPath(); c.rect(x - 50, y - 46, 100, k + 4); c.clip(); p.blob(x, y, 43, 41, { f: CELL.lip, lw: 5 }); c.restore(); p.line([[x - 40, y - 42 + k], [x, y - 36 + k], [x + 40, y - 42 + k]], 5); }
  });
  lamp(c, v, e.x + Math.sin(v.t * 1.7) * 30, e.y - 250 + Math.sin(v.t * 2.3) * 14);
}

/** Her shadow, under the floor: much too big. */
function shade(c: C2, v: View, x: number, y: number, z: number, a: number) { put(c, v, x, y, z, 0, () => { c.save(); c.globalAlpha = a; c.fillStyle = '#1b0f4a'; const k = Math.sin(v.t * 4) * 8; c.beginPath(); c.ellipse(0, 60, 190 + k, 210 - k, 0, 0, 7); c.fill(); for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * 190, 20 + k * s, 60, 34, s * 0.6, 0, 7); c.fill(); } c.restore(); }); }
/** Only her feeler sticks out. Everybody has seen that film. */
function fin(c: C2, v: View, x: number, y: number, a: number, lean: number) {
  put(c, v, x, y, 1.25, lean, () => { c.save(); c.globalAlpha = a; c.strokeStyle = '#fff'; c.lineCap = 'round'; for (let i = 0; i < 3; i++) { const q = (v.t * 1.1 + i / 3) % 1; c.globalAlpha = a * 0.75 * (1 - q); c.lineWidth = 6 * (1 - q) + 1; c.beginPath(); c.moveTo(-14 - q * 74, 26 + q * 120); c.quadraticCurveTo(-10 - q * 26, 20 + q * 30, 0, 8 + q * 14); c.quadraticCurveTo(10 + q * 26, 20 + q * 30, 14 + q * 74, 26 + q * 120); c.stroke(); } c.globalAlpha = a;
    sprite(c, 'fin', 130, 150, v.boil, (p) => { p.blob(0, 22, 30, 11, { f: CELL.maw, lw: 4 }); p.limb([[0, 22], [2, -6], [0, -26]], 13, CELL.lip, 4); for (const s of [-1, 1]) { p.limb([[0, -24], [s * 20, -42], [s * 30, -62]], 12, CELL.lip, 4); p.blob(s * 31, -65, 11, 11, { f: '#7dffd0', lw: 3.6 }); } }); c.restore(); });
}
/** A germ who has just seen her. */
const GERMS = ['#8ee06a', '#ffb03c', '#5fd3f3', '#ff9ad0'];
function runaway(c: C2, v: View, i: number, x: number, y: number) {
  put(c, v, x, y, 0.95 + (i % 3) * 0.16, Math.sin(v.t * 17 + i) * 0.16, () => { c.translate(0, -Math.abs(Math.sin(v.t * 13 + i * 2)) * 9); sprite(c, 'germ' + (i % 4), 80, 90, v.boil + i, (p) => { const f = GERMS[i % 4]; for (const s of [-1, 1]) { p.limb([[s * 9, 16], [s * 13, 27], [s * 8, 36]], 5, f, 2.6); p.limb([[s * 18, -4], [s * 29, -18], [s * 26, -31]], 5, f, 2.6); } p.blob(0, 0, 22, 23, { f, lw: 3.4 }); for (const s of [-1, 1]) { p.blob(s * 9, -5, 8, 9.5, { f: '#fff', lw: 2.6 }); p.dot(s * 9, -5, 2.6); } p.blob(0, 12, 6.5, 6, { f: '#5a1636', lw: 2.4 }); }); });
}
/** The lane she has chosen: whoever stays there gets bitten. */
function lane(c: C2, v: View, L: Level, x: number, y0: number, y1: number, w: number, k: number, sure: boolean) {
  const at = (y: number) => x + L.bend(y) - L.bend(y0), n = 8, l: P[] = [], r: P[] = []; for (let i = 0; i <= n; i++) { const y = y0 + ((y1 - y0) * i) / n; l.push([X(v, at(y) - w), Y(v, y)]); r.push([X(v, at(y) + w), Y(v, y)]); }
  c.save(); c.lineJoin = 'round'; c.beginPath(); for (const [i, q] of [...l, ...[...r].reverse()].entries()) if (i) c.lineTo(q[0], q[1]); else c.moveTo(q[0], q[1]); c.closePath(); c.globalAlpha = k * (sure ? 0.34 + 0.12 * Math.sin(v.t * 40) : 0.2); c.fillStyle = DANGER; c.fill();
  // Its edges are teeth, and they close in
  c.globalAlpha = k; c.fillStyle = TOOTH; c.strokeStyle = INK; c.lineWidth = 3 * v.S; const step = 64, out = (sure ? 40 : 26) * v.S; for (let y = Math.ceil(y0 / step) * step; y < y1; y += step) for (const s of [-1, 1]) { const px = X(v, at(y) + s * w), py = Y(v, y), h = step * 0.4 * v.S; c.beginPath(); c.moveTo(px, py - h); c.lineTo(px, py + h); c.lineTo(px - s * out, py); c.closePath(); c.fill(); c.stroke(); } c.restore();
}
/** Draws her anywhere, with the usual brush. */
const her = (c: C2, v: View, race: Race, f: Partial<Fish> & { x: number; y: number }, me = race.me) => josiane(c, v, { level: race.level, me, stunts: { fish: { v: 0, bite: 0, full: 0, gone: 0, t: 0, lunge: 9, snack: 1, near: false, ...f } } } as unknown as Race);
const stars = (c: C2, v: View, x: number, y: number, r: number, n = 5) => { for (let i = 0; i < n; i++) { const a = v.t * 4 + (i / n) * 6.283; put(c, v, x + Math.cos(a) * r, y + Math.sin(a) * r * 0.3, 1, v.t * 3 + i, () => sprite(c, 'dizzystar', 40, 40, v.boil, (p) => p.star(0, 0, 15, { f: '#ffe45c', lw: 3 }))); } };

let beat = 0;
export const art: Art = {
  floor(c, v, race, t) {
    const J = jo(race), L = race.level, me = race.me; if (!J?.zones) return;
    // Scene 1: a shadow, a feeler, and everybody running the other way
    const s = J.zones.find((z) => z.n === SIGNS); if (s && me.y > s.y0 - 200 && me.y < s.y1 + 900) { const p = J.prey, q = (me.y - s.y0) / (s.y1 - s.y0), a = clamp((me.y - s.y0 + 200) / 500, 0, 1) * clamp((s.y1 + 300 - me.y) / 400, 0, 1), y = p ? p.y : me.y + 330 + 90 * Math.sin(t * 0.9) + (q > 0.8 ? 80 : 0), x = p ? p.x : L.cx(y) + L.hw(y) * 0.52 * Math.sin(t * 1.15); if (a > 0) { shade(c, v, x, y - 30, 0.9, a * 0.3); fin(c, v, x, y, p ? a * clamp(1 - (t - p.t) * 4, 0, 1) : a, p ? 0 : -Math.cos(t * 1.15) * 0.35); } }
    const f = J.zones.find((z) => z.n === FLEE); if (f && J.fled) for (let i = 0; i < 16; i++) { const y = f.y0 + 1250 + i * 95 + (i % 4) * 50 - (t - J.fled) * (430 + (i % 5) * 34); if (y < lowest(v) - 60 || y > highest(v) + 60) continue; runaway(c, v, i, L.cx(y) + L.hw(y) * 0.78 * Math.sin(i * 2.4 + Math.sin(t * 2 + i) * 0.2), y); }
    const l = J.lane, h = race.stunts?.fish; if (l && h) { const q = (t - l.t) / WIND; if (l.go) { if (q < 0.5) lane(c, v, L, l.x + L.bend(h.y + 60) - L.bend(l.y), h.y + 60, Math.max(h.y + 120, me.y + 190), BITE, 1, true); } else lane(c, v, L, l.x + L.bend(h.y + 60) - L.bend(l.y), h.y + 60, me.y + 190, BITE + 34 * (1 - Math.min(1, q * 1.4)), clamp(q * 4, 0, 1), t - l.t > WIND * 0.82 - LOCK); }
    const d = J.down; if (d && !d.fear && !d.gone) { const y0 = Math.max(lowest(v), me.y - 120); if (d.y > y0) lane(c, v, L, d.x + L.bend(y0) - L.bend(d.y), y0, d.y - 60, 124, clamp((1600 - d.y + me.y) / 400, 0, 1), d.set); }
  },
  thing(c, v, _b, race, e, t) { if (e.a === BREACH) { if (e.tt !== undefined) hatch(c, v, race, e.x, e.y, e.r, t - e.tt); } else if (e.a === MOUTH) yawn(c, v, race, e); },
  under(c, v, race, t) {
    const J = jo(race), L = race.level, me = race.me; if (!J?.zones) return;
    L.near(lowest(v) - 120, highest(v) + 160, (e) => { if (e.k === 'own' && e.a === JAW) snout(c, v, race, e, t); });
    if (J.prey) hatch(c, v, race, J.prey.x, J.prey.y, 150, t - J.prey.t);
    const d = J.down; if (d) { her(c, v, race, { x: d.x, y: d.y, lunge: d.fear ? 9 : d.set ? -0.1 : 0.3, pose: { rot: d.rot, sx: d.fear ? 0.94 + 0.08 * Math.sin(t * 22) : 1, sy: d.fear ? 1.04 - 0.08 * Math.sin(t * 22) : 1, fear: d.fear ? 1 : 0 } }); if (d.fear) for (let i = 0; i < 4; i++) { const q = (t * 2.2 + i / 4) % 1, k = i % 2 ? 1 : -1; put(c, v, d.x + k * (150 + q * 90), d.y - 60 + 50 * q - i * 14, 1 - q * 0.5, k * 0.7, () => sprite(c, 'sweat', 30, 40, v.boil, (p) => p.shape([[0, -14], [8, 4], [0, 12], [-8, 4]], { f: '#8fe3ff', lw: 3 }))); } }
    const w = J.stuck, f = race.stunts?.fish; if (w && f && !w.through) { const y = w.y; for (let i = 0; i < 7; i++) { const a = -0.35 + i * 0.63, r = 190; put(c, v, w.x, y, 1, 0, () => { const p = new Pen(c, i, 0, INK, 0); p.line([[Math.cos(a) * r, -Math.sin(a) * 60], [Math.cos(a + 0.1) * (r + 26), -Math.sin(a + 0.1) * 100], [Math.cos(a) * (r + 50), -Math.sin(a) * 120]], 5); }); } stars(c, v, f.x, f.y - 60, 150); }
    // Last scene: up from the bottom of the cave
    if (me.dig > 0 && J.back) {
      const D = race.duel, q = t - J.back, cx = L.cx(L.len), live = me.fin === null && (D.move === 'goL' || D.move === 'goR'), gone = me.fin !== null ? t - me.fin : 0, low = lowest(v), base = low - 60 + (clamp(low + 215, L.len - 350, L.len - 250) - low + 60) * smooth(q / 0.8);
      if (gone) { const k = smooth(gone / 0.35), sq = Math.exp(-Math.max(0, gone - 0.35) * 5) * Math.sin(Math.max(0, gone - 0.35) * 24); if (gone < 4) { her(c, v, race, { x: cx, y: base + (L.len + 40 - base) * k, lunge: gone < 0.35 ? -0.1 : 9, pose: { rot: 0, sx: 1 + 0.24 * sq, sy: 1 - 0.24 * sq, fear: gone > 0.35 ? 1 : 0 } }); if (gone > 0.4) stars(c, v, cx, L.len - 10, 150); } return; }
      const back = (D.was === 'goL' || D.was === 'goR') && D.since < 0.32 ? 1 - D.since / 0.32 : 0, bs = D.was === 'goL' ? 1 : -1, s = back ? bs : D.move === 'goL' ? 1 : -1, u = back ? 0 : live ? (D.phase === 'warn' ? smooth(D.t / 0.25) : 1) : 0, hit = !back && live && D.phase === 'act' ? Math.max(0, 1 - Math.max(0, D.len - D.t) / 0.16) : 0, still = D.move === 'freeze';
      her(c, v, race, { x: cx + (live && !back ? s * 200 * u : bs * 200 * back + (still ? 0 : Math.sin(t * 1.5) * 90 * (1 - back))), y: base + 30 * u * (1 - hit) + 300 * Math.max(hit, back) + (still ? 60 : 0), lunge: hit > 0.9 || back > 0.8 ? 9 : live ? -0.1 : 9, bite: back > 0.7 ? 0.6 : 0, pose: { rot: live ? -s * 0.0001 : 0, sx: 1 - 0.12 * hit, sy: 1 + 0.18 * hit, fear: 0 } });
    }
  },
  over(c, v, race, t) {
    const J = jo(race), L = race.level, me = race.me; if (!J?.zones) return;
    if (me.dig <= 0 && L.zone('dark', me.y)) { // the light is out, but teeth shine
      const f = race.stunts?.fish; L.near(lowest(v), highest(v) + 80, (e) => { if (e.k !== 'own') return; const q = e.tt === undefined ? -1 : t - e.tt; if (q > UP + STAY) return; if (e.a === JAW) { if (q >= UP) snout(c, v, race, e, t); else peek(c, v, span(e)[e.b < 0 ? 0 : 1] + (e.b < 0 ? 22 : -22), e.y, race, q > 0); } else if (e.a === BREACH) { if (q > 0) hatch(c, v, race, e.x, e.y, e.r, q, true); else peek(c, v, e.x, e.y, race, false); } });
      if (f && !f.gone) { const o = Math.max(0.12, (f.lunge < 0 ? 1 : f.lunge < 0.9 ? 0.34 + 0.62 * (1 - f.lunge / 0.9) : 0.34) * (1 - Math.min(1, f.bite * 1.5))), H = 34 + o * 96, P = f.pose, k = 1.18; put(c, v, f.x, f.y, 1, 0, () => { c.scale(k * (P?.sx ?? 1), k * (P?.sy ?? 1)); c.fillStyle = TOOTH; for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { const x = Math.sin(((i - 4) / 4.6) * 1.35) * 134, y = 34 + s * Math.sqrt(Math.max(0.02, 1 - (x / 134) ** 2)) * H; c.beginPath(); c.moveTo(x - 12, y + s * 5); c.lineTo(x + 12, y + s * 5); c.lineTo(x, y - s * 30 * (0.5 + o * 0.7)); c.closePath(); c.fill(); } }); }
      const l = J.lane; if (l && f) lane(c, v, L, l.x + L.bend(f.y + 60) - L.bend(l.y), f.y + 60, me.y + 190, BITE, 0.7, l.go || t - l.t > WIND * 0.82 - LOCK);
    }
    // Something very big, coming from above
    const d = J.down; if (d && !d.gone && !d.fear && Y(v, d.y) < -40) { const x = clamp(X(v, d.x), 40, v.W - 40), k = v.W / 400; c.save(); c.translate(x, 142 * k); c.scale(k * (1.1 + Math.sin(v.t * 20) * 0.14), k * (1.1 + Math.sin(v.t * 20) * 0.14)); sprite(c, 'headon', 90, 90, v.boil, (p) => { p.poly([[0, 34], [36, -26], [-36, -26]], { f: '#ffe45c', lw: 5 }); teeth(p, -21, 21, -17, 15, 4, 2.4); teeth(p, -10, 10, 14, -13, 2, 2.4); }); c.restore(); }
  },
  glove(c, v, race) { // at the end, it is not a glove any more
    const J = jo(race), D = race.duel; if (!J?.back) return false; if (D.move !== 'goL' && D.move !== 'goR') return true; const L = race.level, s = D.move === 'goL' ? 1 : -1, cx = L.cx(L.len), y0 = lowest(v); lane(c, v, L, cx + s * 200 + L.bend(y0) - L.bend(L.len), y0, L.len + 60, 176, clamp(D.t * 6, 0, 1), D.phase === 'act'); return true;
  },
  event(e, st: Stage) {
    const f = audio.fx, r = st.race!, me = r.me; switch (e.k) {
      case 'mine:flee': f.scatter(); f.gust(-1); st.pop(tr('FUYEZ !', 'RUN!'), '#8ee06a', true); return true;
      case 'mine:rise': if (Math.abs(e.y - me.y) < 1400) { f.growl(); st.shake = Math.max(st.shake, 4); } return true;
      case 'mine:snap': f.crash(); f.clack(); st.shake = Math.max(st.shake, e.a ? 9 : 20); st.burst(e.x, e.y, e.a ? 12 : 30, [CELL.body, CELL.shine, '#fff'], 420, 9, 3); return true;
      case 'mine:gone': f.gulp(); st.pop(tr(`${e.s} a disparu…`, `${e.s} is gone…`), '#ff9fb0', true); return true;
      case 'mine:hunt': f.roar(); st.shake = 18; st.flashIt('#3a1f80', 0.5); st.pop([tr('LE VOILÀ !', 'HERE IT COMES!'), tr('DERRIÈRE TOI !', 'BEHIND YOU!'), tr('IL REVIENT !', 'IT IS BACK!')][Math.min(2, e.a ?? 0)], '#ff5f8a', true); return true;
      case 'mine:lost': f.twin(false); return true;
      case 'mine:pounce': f.gust(1); st.shake = Math.max(st.shake, 7); return true;
      case 'mine:missed': f.near(); if ((e.a ?? 0) < 2) st.pop(tr('Esquivé !', 'Dodged!'), '#8ee06a'); return true;
      case 'mine:hair': { const n = Math.min(9, e.a ?? 1); f.perfect(); f.boing(Math.min(4, n)); st.shake = Math.max(st.shake, 9); st.flashIt('#fff', 0.35); st.burst(e.x, e.y, 14 + n * 4, [TOOTH, '#ffe45c', '#8ee06a'], 420, 7, 1); st.pop(n > 1 ? tr(`À UN POIL ×${n} !`, `CLOSE SHAVE ×${n}!`) : tr('À UN POIL !', 'CLOSE SHAVE!'), '#ffe45c', true); return true; }
      case 'mine:spun': f.whoosh(); st.pop(tr('Trop glissant !', 'Too slippery!'), '#8fe3ff', true); return true;
      case 'mine:tooth': f.glass(); st.burst(e.x, e.y - 40, 9, [TOOTH], 380, 12, 1); st.pop(tr('Une dent en moins !', 'One tooth down!'), '#8fe3ff', true); return true;
      case 'mine:stuck': f.crash(); f.thud(); f.laugh(); st.shake = 24; st.burst(e.x, e.y, 34, [CELL.body, '#fff', CELL.shine], 560, 10, 3); st.pop(tr('TROP GROS !', 'TOO BIG!'), '#8ee06a', true); return true;
      case 'mine:through': f.crash(); f.roar(); f.glass(); st.shake = 30; st.flashIt('#fff', 0.6); st.burst(e.x, e.y, 60, [CELL.body, '#fff', '#ffb0bb', CELL.shine], 760, 15, 3); st.pop(tr('IL PASSE !!!', 'IT FITS!!!'), '#ff5f8a', true); return true;
      case 'mine:charge': f.roar(); st.shake = 12; if (e.a === 1) st.pop(tr('EN FACE !', 'HEAD ON!'), '#ff5f8a', true); return true;
      case 'mine:set': f.growl(); return true;
      case 'mine:scared': f.squish(3); f.siren(); st.shake = 10; st.pop(tr('IL A PEUR !', 'IT IS SCARED!'), '#ffe45c', true); return true;
      case 'mine:punch': f.strike(6); f.burp(true); st.shake = 26; st.flashIt('#fff', 0.7); st.burst(e.x, e.y, 50, [TOOTH, '#ffe45c', '#fff'], 700, 11, 1); st.pop(tr('BOTTÉ !', 'KICKED OUT!'), '#ffe45c', true); return true;
      case 'mine:inside': if (e.r === me) { f.gulp(); st.shake = 14; st.flashIt('#3a1f80', 0.9); st.pop(tr('GLOUPS !', 'GULP!'), '#c4b2f7', true); } return true;
      case 'mine:back': f.roar(); f.crash(); st.shake = 30; st.flashIt('#3a1f80', 0.7); st.pop(tr('OH NON. ENCORE LUI.', 'OH NO. NOT AGAIN.'), '#ff5f8a', true); return true;
      case 'mine:bitten': f.clack(); f.gulp(); st.shake = Math.max(st.shake, 12); st.say([tr(`Le globule croque ${e.s}. Personne ne bouge.`, `The cell nibbles ${e.s}. Nobody helps.`), tr(`${e.s} a un goût de reviens-y.`, `${e.s} tastes like more.`), tr(`Le globule recrache ${e.s}. Trop salé.`, `The cell spits ${e.s} out. Too salty.`)][Math.floor(st.race!.t * 1.3) % 3], true, true); return true;
      case 'clack': f.clack(); st.shake = 13; return true;
      case 'hunt': case 'lost': case 'breath': return true;
    }
    return false;
  },
  tick(race, st, dt) { // a heart, before there is any reason to be afraid
    const J = jo(race), me = race.me; if (!J?.zones) return; if (me.fin !== null && J.back) { const q = race.t - me.fin; if (q > 0.35 && q - dt <= 0.35) { audio.fx.glass(); audio.fx.thud(); st.shake = 24; st.say(tr('Le globule a mordu dans les épines. Aïe.', 'The cell bit into the spikes. Ouch.'), true, true); } return; } if (me.dig > 0) return; const z = J.at(SIGNS, race.me.y); if (!z) return; const q = (race.me.y - z.y0) / (z.y1 - z.y0); beat -= dt; if (beat <= 0 || beat > 2) { beat = 0.95 - 0.5 * q; audio.fx.heart(); st.shake = Math.max(st.shake, 1.5 + 2 * q); }
  },
};
/** Two white eyes, before the teeth. */
function peek(c: C2, v: View, x: number, y: number, race: Race, wide: boolean) { if ((v.t * 0.6 + y * 0.01) % 1 < 0.07 && !wide) return; const l = clamp((race.me.x - x) / 140, -1, 1); for (const s of [-1, 1]) put(c, v, x + s * 17, y, 1, 0, () => { c.fillStyle = '#fff'; c.beginPath(); c.ellipse(0, 0, 13, wide ? 17 : 10, 0, 0, 7); c.fill(); c.fillStyle = INK; c.beginPath(); c.arc(l * 5, 3, 5.5, 0, 7); c.fill(); }); }
