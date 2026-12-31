// What level 10 draws, plays and says by itself (see `Art` in draw/acts.ts): the cloning lab, its machines, the clone that gets out of its tank, and an Egg that divides.
import * as audio from '../../audio';
import type { Duel } from '../../boss';
import { LIFT, soar, stunt as usual } from '../../draw/circuit';
import { cloneFrame } from '../../draw/cloning';
import type { Art } from '../../draw/acts';
import { INK, sprite, type C2, type P, type Pen } from '../../draw/ink';
import { sign, type Badge, type Board } from '../../draw/siege';
import { helix, highest, lowest, put, X, Y, type View } from '../../draw/things';
import { tr } from '../../i18n';
import { at, jugZ, LOW, sway, type Ent, type Hole, type Level, type Zone } from '../../level';
import { standing, type Race } from '../../race';
import { FUSE } from '../../stunts';
import { BIG, COIL, COPIED, HELIX, HELIX_LEN, RACKS, REAL, slope, SLY, SMALL, special, SPIN, strand, TANK, type Lab } from '../l10';

const MINT = '#7dffe0', PINK = '#ff9ad0', GOLD = '#ffd45c', STEEL = '#6579a8', PALE = '#a9b8dc', GLASS = '#d9f6ff';
const lab = (race: Race) => race.act as Lab;
/** The last picture: where things are on the screen, for whoever only gets a board. */
let last: View | null = null;
/** Halves of chromosomes in the air (`k` 0 and 1), pieces of the broken tank (2 and more). */
interface Bit { x: number; y: number; vx: number; vy: number; t: number; k: number }
let bits: Bit[] = [], clock = 0, owner: Race | null = null;
/** The two halves of the Egg: when they came apart, which one holds the nucleus (-1: the left one), and since when. */
const whole = () => ({ t: -9, side: -1, was: -1, moved: -9, key: '' });
let halves = whole();
const fresh = (race: Race) => { if (owner === race) return; owner = race; bits = []; halves = whole(); };

// ------------------------------------------------------------------ painting along the stream
/** Where a share of the width is on the screen: 0 for the left bank, 1 for the right one. */
const across = (v: View, L: Level, y: number, u: number) => { const a = at(L.lo, y); return X(v, a + (at(L.hi, y) - a) * u); };
/** A shape painted across the whole track between two heights. */
function band(c: C2, v: View, L: Level, y0: number, y1: number, a0 = 0, a1 = 1) {
  const n = Math.max(1, Math.ceil((y1 - y0) / 60)); c.beginPath();
  for (let i = 0; i <= n; i++) { const y = y0 + ((y1 - y0) * i) / n; if (i) c.lineTo(across(v, L, y, a0), Y(v, y)); else c.moveTo(across(v, L, y, a0), Y(v, y)); }
  for (let i = n; i >= 0; i--) { const y = y0 + ((y1 - y0) * i) / n; c.lineTo(across(v, L, y, a1), Y(v, y)); }
  c.closePath(); c.fill();
}
/** A line that follows the stream, at one share of the width. */
function along(c: C2, v: View, L: Level, u: number, y0: number, y1: number, inks: readonly (readonly [number, string])[]) {
  c.beginPath(); for (let y = y0; ; y += 50) { const q = Math.min(y, y1), x = across(v, L, q, u); if (y === y0) c.moveTo(x, Y(v, q)); else c.lineTo(x, Y(v, q)); if (q >= y1) break; }
  for (const [w, col] of inks) { c.strokeStyle = col; c.lineWidth = w * v.S; c.stroke(); }
}
/** A curved line from one bank to the other, like the edge of a liquid in a tube. */
function meniscus(c: C2, v: View, L: Level, y: number, sag: number, inks: readonly (readonly [number, string])[], a0 = 0, a1 = 1) {
  const a = across(v, L, y, a0), b = across(v, L, y, a1), yy = Y(v, y); c.beginPath(); c.moveTo(a, yy); c.quadraticCurveTo((a + b) / 2, yy + sag * 2 * v.S, b, yy);
  for (const [w, col] of inks) { c.strokeStyle = col; c.lineWidth = w * v.S; c.stroke(); }
}
/** Bubbles on their way up a liquid, always the same ones at the same place. `grow`: they swell as they go. */
function bubbles(c: C2, v: View, L: Level, y0: number, y1: number, step: number, r: number, grow = false) {
  const cell = 520; for (let i = Math.floor((y0 - cell) / step); i * step < y1; i++) {
    const h = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1, q = (v.t * (0.22 + h * 0.16) + h * 7) % 1, y = i * step + q * cell; if (y < y0 || y > y1) continue;
    const u = 0.1 + 0.8 * ((h * 13.7) % 1) + Math.sin(v.t * 2 + i) * 0.012, s = (r / 20) * (0.55 + h * 0.7) * (grow ? 0.45 + q * 1.5 : 1) * Math.min(1, q * 6, (1 - q) * 6);
    c.save(); c.translate(across(v, L, y, u), Y(v, y)); c.scale(v.S * s, v.S * s); sprite(c, 'l10bubble', 52, 52, 0, (p) => { p.blob(0, 0, 20, 20, { f: '#ffffff55', s: '#ffffffcc', lw: 3 }); p.line([[-11, -4], [-6, -11]], 4, '#fff'); }); c.restore();
  }
}
/** Marks on the glass, a long one every five. */
function marks(c: C2, v: View, L: Level, y0: number, y1: number, col: string) {
  c.strokeStyle = col; c.lineWidth = 5 * v.S; c.beginPath();
  for (let i = Math.ceil(y0 / 64); i * 64 < y1; i++) { const y = i * 64, w = i % 5 ? 20 : 40, x = X(v, at(L.lo, y) + 16); c.moveTo(x, Y(v, y)); c.lineTo(x + w * v.S, Y(v, y)); } c.stroke();
}

// ------------------------------------------------------------------ on the floor
function floor(c: C2, v: View, race: Race) {
  const L = race.level, a = lowest(v) - 60, b = highest(v) + 60, k = L.world.look, f = lab(race); c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
  if (f.wall) { // two tanks side by side, filled to the brim
    const y0 = Math.max(a, f.wall.y0), y1 = Math.min(b, f.twin ? f.from[1] - 330 : f.wall.y1); if (y0 < y1) { c.fillStyle = '#7fe6f5'; c.globalAlpha = 0.62; band(c, v, L, y0, y1); c.globalAlpha = 1; bubbles(c, v, L, y0, y1, 120, 15); }
  }
  for (const z of f.own) {
    const y0 = Math.max(a, z.y0), y1 = Math.min(b, z.y1); if (y0 >= y1) continue;
    if (z.n === COIL || z.n === HELIX) for (let y = Math.floor(y0 / 45) * 45; y < y1; y += 45) { const s = slope(z, y + 22); if (Math.abs(s) > 0.06) { c.globalAlpha = Math.abs(s) * 0.24; c.fillStyle = s > 0 ? '#fff' : INK; band(c, v, L, Math.max(y, y0), Math.min(y + 46, y1)); } } // the light on the slopes
    c.globalAlpha = 1;
    if (z.n === COIL) tube(c, v, L, y0, y1, '#6fe2f2', 0.6);
    else if (z.n === HELIX) dna(c, v, race, z, y0, y1);
    else if (z.n === SPIN) { c.globalAlpha = 0.3; for (let i = Math.floor((y0 - v.t * 420) / 230) - 1; i * 230 + v.t * 420 < y1 + 200; i++) { const y = i * 230 + v.t * 420; if (y > z.y0 + 90 && y < z.y1 - 20) meniscus(c, v, L, y, 66, [[70, k.deco2], [16, k.accent]]); } }
    else if (z.n === RACKS) racks(c, v, L, z, a, b);
    else if (z.n === BIG) { c.fillStyle = k.dark ? '#ff5a8a' : '#ffb347'; c.globalAlpha = k.dark ? 0.42 : 0.5; band(c, v, L, y0, y1); c.globalAlpha = 0.9; bubbles(c, v, L, y0, y1, 105, 30, true); }
    else if (z.n === SMALL) tube(c, v, L, y0, y1, MINT, 0.2);
    c.globalAlpha = 1;
  }
  for (const z of L.zones) if (z.k === 'fly' && z.y1 > a && z.y0 < b) basin(c, v, race, z);
  c.restore();
}
/** Inside a glass tube: a tinted liquid, marks on the glass, and a clamp now and then. */
function tube(c: C2, v: View, L: Level, y0: number, y1: number, liquid: string, a: number) {
  c.fillStyle = liquid; c.globalAlpha = a; band(c, v, L, y0, y1); c.globalAlpha = 0.8; for (const u of [0.045, 0.955]) along(c, v, L, u, y0, y1, [[9, '#fff']]);
  c.globalAlpha = 0.85; marks(c, v, L, y0, y1, L.world.look.dark ? '#ffffff' : '#17636f'); bubbles(c, v, L, y0, y1, 95, 13);
  c.globalAlpha = 0.5; for (let i = Math.ceil((y0 - 60) / 640); i * 640 < y1 + 60; i++) meniscus(c, v, L, i * 640, 22, [[30, INK], [21, STEEL], [6, PALE]]);
}
/** The double helix: base pairs like the rungs of a ladder, and two strands that take turns to pass over each other. */
const PAIRS = [['#ffd45c', '#ff9ad0'], ['#8fb4ff', '#7dffb0'], ['#ff9ad0', '#ffd45c'], ['#7dffb0', '#8fb4ff']];
function dna(c: C2, v: View, race: Race, z: Zone, y0: number, y1: number) {
  const L = race.level, S = v.S, me = race.me, x = (y: number, s: number) => X(v, L.cx(y) + strand(z, y, s) * L.hw(y)), end = Math.min(y1, z.y0 + HELIX_LEN), on = me.dig <= 0 && me.y > z.y0 && me.y < z.y1 && lab(race).reads(z, me); if (y0 >= end) return;
  c.lineCap = 'round'; for (let i = Math.ceil(y0 / 58); i * 58 < end; i++) {
    const y = i * 58, l = x(y, -1), r = x(y, 1), m = (l + r) / 2, yy = Y(v, y), pair = PAIRS[((i % 4) + 4) % 4], read = on && y < me.y && y > me.y - 1200; if (Math.abs(r - l) < 34 * S) continue;
    c.globalAlpha = read ? 1 : 0.8; c.strokeStyle = INK; c.lineWidth = 17 * S; c.beginPath(); c.moveTo(l, yy); c.lineTo(r, yy); c.stroke();
    c.lineWidth = 10 * S; for (const [from, col] of [[l, pair[0]], [r, pair[1]]] as const) { c.strokeStyle = read ? '#fff' : col; c.beginPath(); c.moveTo(from, yy); c.lineTo(m + (from < m ? -5 : 5) * S, yy); c.stroke(); }
  }
  // From one crossing to the next, so that one strand passes over the other, then under.
  c.globalAlpha = 1; for (let i = 0; i < 4; i++) {
    const p = Math.max(y0 - 40, z.y0 + (i ? i * 1500 - 750 : 0)), q = Math.min(end, z.y0 + (i * 1500 + 750)); if (p >= q) continue;
    for (const s of i % 2 ? [-1, 1] : [1, -1]) {
      c.beginPath(); for (let y = p; ; y += 36) { const h = Math.min(y, q); if (y === p) c.moveTo(x(h, s), Y(v, h)); else c.lineTo(x(h, s), Y(v, h)); if (h >= q) break; }
      c.lineCap = 'butt'; for (const [w, col] of s === COPIED ? [[44, '#5dffd655'], [32, INK], [23, '#3df5c4']] as const : [[30, INK], [21, '#7f6fe0']] as const) { c.strokeStyle = col; c.lineWidth = w * S; c.stroke(); }
      c.lineCap = 'round'; c.lineWidth = 6 * S; c.strokeStyle = s === COPIED ? '#fff' : '#b3a6ff'; if (s === COPIED) { c.setLineDash([26 * S, 40 * S]); c.lineDashOffset = -v.t * 260 * S - Y(v, 0) % (66 * S); } c.stroke(); c.setLineDash([]);
    }
  }
  for (const y of [z.y0, z.y0 + HELIX_LEN]) if (y > y0 - 40 && y < y1 + 40) for (const s of [-1, 1]) { c.beginPath(); c.arc(x(y, s), Y(v, y), 21 * S, 0, 7); c.fillStyle = s === COPIED ? '#c9fff0' : '#b3a6ff'; c.fill(); c.strokeStyle = INK; c.lineWidth = 6 * S; c.stroke(); }
}
/** Rows of test tubes, each with its own liquid, held by a steel shelf at both ends. */
const LIQUIDS = ['#5dffd6', '#ff9ad0', '#ffd45c', '#7fb8ff', '#b795ff'];
let rowsOf: Level | null = null, rows: { y0: number; y1: number; holes: Hole[] }[] = [];
function racks(c: C2, v: View, L: Level, z: Zone, a: number, b: number) {
  if (rowsOf !== L) { rowsOf = L; const inside = L.holes.filter((h) => h.y0 > z.y0 && h.y1 < z.y1 + 200); rows = [...new Set(inside.map((h) => h.y0))].map((y0) => { const holes = inside.filter((h) => h.y0 === y0).sort((m, n) => m.lo[0] - n.lo[0]); return { y0, y1: holes[0].y1, holes }; }); }
  for (const { y0, y1, holes } of rows) {
    if (y1 < a - 80 || y0 > b + 80) continue; const p = Math.max(a, y0), q = Math.min(b, y1), top = y0 + (y1 - y0) * 0.76;
    const side = (i: number, y: number, right: boolean) => { const h = holes[right ? i : i - 1]; return h ? at(right ? h.lo : h.hi, y - y0) : at(right ? L.hi : L.lo, y); };
    for (let i = 0; i <= holes.length; i++) for (const [from, to, alpha] of [[p, Math.min(q, top), 0.36], [Math.max(p, top), q, 0.12]] as const) {
      if (from >= to) continue; const n = Math.max(1, Math.ceil((to - from) / 70)); c.beginPath(); for (let j = 0; j <= n; j++) { const y = from + ((to - from) * j) / n; c.lineTo(X(v, side(i, y, false)), Y(v, y)); } for (let j = n; j >= 0; j--) { const y = from + ((to - from) * j) / n; c.lineTo(X(v, side(i, y, true)), Y(v, y)); }
      c.fillStyle = LIQUIDS[(i + Math.round(y0 / 100)) % 5]; c.globalAlpha = alpha; c.fill();
    }
    c.globalAlpha = 0.8; if (top > a && top < b) for (let i = 0; i <= holes.length; i++) { const l = X(v, side(i, top, false)), r = X(v, side(i, top, true)), yy = Y(v, top); c.strokeStyle = '#fff'; c.lineWidth = 6 * v.S; c.beginPath(); c.moveTo(l, yy); c.quadraticCurveTo((l + r) / 2, yy + 26 * v.S, r, yy); c.stroke(); }
    c.globalAlpha = 1; for (const y of [y0 - 34, y1 + 34]) if (y > a - 40 && y < b + 40) shelf(c, v, L, y, holes.length + 1);
  }
  bubbles(c, v, L, Math.max(a, z.y0), Math.min(b, z.y1), 130, 12);
}
/** The shelf that holds the tubes: a pale plate painted on the floor, nothing that could stop anybody. */
function shelf(c: C2, v: View, L: Level, y: number, n: number) {
  const x0 = across(v, L, y, 0), w = across(v, L, y, 1) - x0, S = v.S, yy = Y(v, y); c.globalAlpha = 0.34; c.fillStyle = PALE; c.fillRect(x0, yy - 21 * S, w, 42 * S);
  c.globalAlpha = 0.5; c.fillStyle = L.world.look.bg2; for (let i = 0; i < n * 3; i++) { c.beginPath(); c.arc(x0 + (w * (i + 0.5)) / (n * 3), yy, 11 * S, 0, 7); c.fill(); } c.globalAlpha = 1;
}
/** What the pack flies over: a basin, with culture dishes far below, sliding more slowly than the banks. */
function basin(c: C2, v: View, race: Race, z: Zone) {
  const L = race.level, k = L.world.look, S = v.S, y0 = Math.max(z.y0, lowest(v) - 60), y1 = Math.min(z.y1, highest(v) + 60); if (y0 < y1) {
    c.save(); c.beginPath(); const n = Math.max(1, Math.ceil((y1 - y0) / 60)); for (let i = 0; i <= n; i++) { const y = y0 + ((y1 - y0) * i) / n; c.lineTo(across(v, L, y, 0), Y(v, y)); } for (let i = n; i >= 0; i--) { const y = y0 + ((y1 - y0) * i) / n; c.lineTo(across(v, L, y, 1), Y(v, y)); } c.closePath(); c.fillStyle = k.dark ? k.line : '#1d93a3'; c.fill(); c.clip();
    for (let i = Math.floor((v.camY * 0.45 - 900) / 300); i < (v.camY * 0.45 + 1500) / 300; i++) { const h = Math.abs(Math.sin(i * 78.233) * 43758.5453) % 1, x = v.W / 2 + ((i % 2 ? 1 : -1) * (70 + h * 90) - v.camX * 0.15) * S, y = v.H * v.anchor - (i * 300 - v.camY * 0.45) * S; c.save(); c.translate(x, y); c.scale(S, S); c.rotate(h * 6); dish(c, k.dark, i); c.restore(); }
    c.restore();
  }
  for (const y of [z.y0, z.y1]) if (y > lowest(v) - 60 && y < highest(v) + 60) meniscus(c, v, L, y, y === z.y0 ? -14 : 14, [[40, k.line], [30, STEEL], [9, PALE]]);
}
const dish = (c: C2, dark: boolean, i: number) => sprite(c, `l10dish${+dark}${i & 1}`, 260, 260, 0, (p) => {
  p.blob(0, 0, 118, 118, { f: dark ? '#ffffff14' : '#ffffff40', s: dark ? '#ffffff55' : '#ffffffaa', lw: 6, n: 18, w: 0.01 }); p.blob(0, 0, 100, 100, { f: dark ? '#ff9ad026' : '#ffd5d866', s: false, n: 18, w: 0.01 });
  const cell = (x: number, y: number, r: number) => { p.blob(x, y, r, r, { f: dark ? '#7dffe033' : '#fff6f0aa', s: false }); p.blob(x, y, r * 0.42, r * 0.42, { f: dark ? '#7dffe055' : '#17808c66', s: false }); };
  if (i & 1) { cell(-22, 8, 32); cell(24, -6, 32); cell(44, 52, 17); cell(-50, -48, 14); } else { for (const [x, y] of [[-20, -20], [20, -22], [-22, 20], [18, 20]]) cell(x, y, 24); cell(-62, 34, 13); cell(58, -46, 12); }
}, 1, true);

// ------------------------------------------------------------------ things
const CHROMOS = [['#ffce3a', '#ffe88a'], ['#7a5cf0', '#b8a4ff'], ['#2f8fe8', '#9ad4ff']];
/** One half of a chromosome, on the side `s`. */
const chromatid = (p: Pen, s: number, [f, shine]: string[]) => { p.limb([[s * 21, -33], [s * 9, -14], [s * 6, 0], [s * 9, 15], [s * 22, 34]], 15, f, 3.4); for (const y of [-25, 26]) p.line([[s * 12, y], [s * 21, y + (y > 0 ? -5 : 5)]], 4, shine); };
const chromosome = (c: C2, i: number) => sprite(c, 'l10chromo' + i, 76, 96, 0, (p) => { for (const s of [-1, 1]) chromatid(p, s, CHROMOS[i]); p.blob(0, 0, 9, 8, { f: CHROMOS[i][1], lw: 3.4 }); });

function thing(c: C2, v: View, b: Parameters<NonNullable<Art['thing']>>[2], race: Race, e: Ent, t: number) {
  if (e.a === TANK) { usual(c, v, b, race, { ...e, k: 'pane', a: 0 }, t); if (e.tt && t - e.tt < 0.6) { const q = (t - e.tt) / 0.6; c.save(); c.strokeStyle = MINT; c.globalAlpha = 1 - q; c.lineWidth = 6 * v.S; c.beginPath(); c.ellipse(X(v, e.x), Y(v, e.y + 26), (20 + 90 * q) * v.S, (12 + 40 * q) * v.S, 0, 0, 7); c.stroke(); c.restore(); } return; }
  const w = e.tt ? t - e.tt : 9, a = w < 1.6 ? Math.sin(w * 13) * 0.5 * (1 - w / 1.6) : 0; put(c, v, e.x, e.y, e.ph ? 1 : 1.14 + Math.sin(v.t * 6) * 0.05, a, () => chromosome(c, e.ph ? 1 + (e.id & 1) : 0));
}

/** Machines of the lab in place of the usual hoops, targets, cannons and balls. */
function stunt(c: C2, v: View, race: Race, e: Ent, t: number, top: boolean): boolean {
  const since = e.tt === undefined ? 9 : t - e.tt;
  switch (e.k) {
    case 'hoop': { // a scanner ring, half behind the racers and half in front
      const got = e.tt !== undefined, q = got ? Math.max(0, 1 - since / 0.5) : 1; if (q <= 0) return true;
      put(c, v, e.x, e.y + e.b * LIFT, soar(e.b) * (1 + (1 - q) * 0.6), 0, () => {
        if (!top) { c.globalAlpha = 0.18; c.fillStyle = INK; c.beginPath(); c.ellipse(0, (e.b * LIFT) / soar(e.b), e.r, 9, 0, 0, 7); c.fill(); }
        const rx = e.r + 4, ry = e.r * 0.62, a0 = top ? 0 : Math.PI; c.globalAlpha = q; c.lineCap = 'round';
        for (const [w, col] of [[18, INK], [11, STEEL], [4, got ? '#fff' : MINT]] as const) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.ellipse(0, 0, rx, ry, 0, a0, a0 + Math.PI); c.stroke(); }
        if (!top) { c.globalAlpha = 0.2 * q; c.fillStyle = MINT; c.beginPath(); c.ellipse(0, 0, rx - 5, ry - 5, 0, 0, 7); c.fill(); return; }
        for (const s of [-1, 1]) { c.save(); c.translate(s * rx, 0); c.scale(s, 1); sprite(c, 'l10lens', 40, 44, 0, (p) => { p.poly([[-12, -13], [6, -15], [12, -7], [12, 8], [6, 15], [-12, 13]], { f: PALE, lw: 3.4 }); p.blob(-3, 0, 6, 7, { f: MINT, lw: 2.6 }); }); c.restore(); }
        const x = Math.cos(v.t * 4 + e.id), y = Math.sqrt(1 - x * x) * ry; c.fillStyle = '#fff'; c.beginPath(); c.arc(x * rx, y, 5, 0, 7); c.fill();
      }); return true;
    }
    case 'bull': { // a culture dish to land in
      const q = Math.max(0, 1 - since / 0.5); put(c, v, e.x, e.y, (e.r / 70) * (1 + q * 0.25 + Math.sin(v.t * 5 + e.id) * 0.02), 0, () => sprite(c, 'l10petri' + +(q > 0), 160, 160, v.boil, (p) => {
        p.blob(0, 0, 70, 70, { f: GLASS, lw: 5, n: 16, w: 0.01 }); p.blob(0, 0, 57, 57, { f: q > 0 ? '#ffe45c' : '#ff9fb4', lw: 3, n: 14, w: 0.015 }); for (let i = 0; i < 9; i++) { const a = i * 0.698 + 0.2; p.blob(Math.cos(a) * 44, Math.sin(a) * 44, 5 + (i % 3), 5 + (i % 3), { f: '#fff', s: false }); }
        p.blob(0, 0, 31, 31, { f: '#fff', lw: 3, w: 0.03 }); p.blob(0, 0, 14, 14, { f: '#7a5cf0', lw: 3 }); p.line([[-61, -14], [-52, -34], [-36, -49]], 6, '#fff');
      })); return true;
    }
    case 'cannon': return !top && (gun(c, v, race, e, t, since), true);
    case 'juggle': { // a nucleus, carried up and down by a pipette
      if (!top) return false; const z = jugZ(e, t); put(c, v, e.x, e.y + z * LIFT, (e.r / 34) * soar(z * 1.3), 0, () => {
        c.save(); c.translate(0, -86); sprite(c, 'l10pipette', 60, 150, 0, (p) => { p.shape([[-3, 62], [-4, 40], [-9, 22], [-9, -22], [9, -22], [9, 22], [4, 40], [3, 62]], { f: '#e8fbff', lw: 3.6 }); p.poly([[-7, 4], [7, 4], [6, 24], [2, 40], [-2, 40], [-6, 24]], { f: '#ffb3cf', s: false }); p.line([[-4, -14], [-4, 16]], 3, '#fff'); p.shape([[-11, -26], [-15, -46], [-9, -64], [0, -68], [9, -64], [15, -46], [11, -26]], { f: '#ff9a3c', lw: 3.8 }); p.limb([[-11, -24], [11, -24]], 6, GOLD, 3); p.line([[-7, -40], [-6, -55]], 4, '#ffd9b0'); }); c.restore();
        sprite(c, 'l10nucleus' + (e.id % 3), 84, 84, v.boil + e.id, (p) => { const [f, shine, core] = [['#a08bff', '#d6ccff', '#5a3fd0'], ['#6fbcff', '#c9e8ff', '#1f62c4'], ['#5fdcb4', '#cdfbea', '#178266']][e.id % 3]; p.blob(0, 0, 34, 34, { f, lw: 4.6, w: 0.02 }); p.blob(0, 0, 27, 27, { s: shine, lw: 3, w: 0.02 }); for (const [x, y, q] of [[-15, -9, 4.4], [-18, 6, 3.2], [-6, 19, 3.6], [-3, 3, 4], [16, -12, 4], [1, -18, 3.4]]) p.dot(x, y, q, core); p.blob(10, 11, 10, 9, { f: core, lw: 3 }); p.dot(7, 8, 2.6, '#fff'); });
      }); return true;
    }
  }
  return false;
}
/** The gene gun: it shoots whoever swims into it. Same aim and same fuse as any cannon. */
function gun(c: C2, v: View, race: Race, e: Ent, t: number, since: number) {
  const me = race.me, a = sway(e, t), mine = me.gun === e, q = mine ? me.gunT / FUSE : 0, kick = since < 0.3 ? 1 - since / 0.3 : 0, S = v.S;
  if (mine || race.racers.some((r) => r.gun === e) || Math.hypot(me.x - e.x, me.y - e.y) < 260) {
    c.save(); c.globalAlpha = 0.85; c.strokeStyle = MINT; c.lineWidth = 6 * S; c.lineCap = 'round'; c.setLineDash([2 * S, 16 * S]); c.lineDashOffset = -v.t * 60 * S; c.beginPath();
    for (let i = 1; i <= 10; i++) { const f = i / 10, x = X(v, e.x + a * e.b * f), y = Y(v, e.y + e.a * f + 520 * f * (1 - f) * LIFT); if (i === 1) c.moveTo(x, y); else c.lineTo(x, y); } c.stroke(); c.restore();
  }
  put(c, v, e.x, e.y, 1.05 + (mine ? Math.sin(v.t * 40) * 0.02 * q : 0), 0, () => {
    sprite(c, 'l10gunbase', 150, 120, 0, (p) => { p.blob(0, 16, 52, 30, { f: STEEL, lw: 4 }); p.blob(0, 12, 38, 20, { f: PALE, lw: 3 }); for (const s of [-1, 1]) p.dot(s * 44, 18, 4, MINT); });
    c.save(); c.rotate(a * 0.42); c.translate(0, kick * 14); sprite(c, 'l10gun', 110, 160, 0, (p) => { p.poly([[-24, 46], [-27, -6], [-19, -46], [19, -46], [27, -6], [24, 46]], { f: '#f4fbff', lw: 4.4 }); p.limb([[-20, -50], [20, -50]], 11, MINT, 3.4); p.blob(0, 6, 17, 27, { f: '#4b2f9e', lw: 3 }); p.c.save(); p.c.translate(0, 6); helix(p, 0.95); p.c.restore(); p.limb([[-22, 46], [22, 46]], 8, STEEL, 3); }); c.restore();
    if (mine) { c.strokeStyle = INK; c.lineWidth = 11; c.beginPath(); c.arc(0, 0, 66, -1.57, 4.71); c.stroke(); c.strokeStyle = q > 0.7 ? '#ff5d6c' : '#ffe45c'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.arc(0, 0, 66, -1.57, -1.57 + 6.283 * Math.max(0.01, 1 - q)); c.stroke(); }
  });
}

/** Where the growth bath or the micropipette begins: a cell that swells, or one that shrinks. */
function gate(c: C2, v: View, L: Level, y: number, k: number) {
  if (y < lowest(v) - 90 || y > highest(v) + 90) return; const a = across(v, L, y, 0), b = across(v, L, y, 1), yy = Y(v, y), S = v.S, big = k === BIG, col = big ? '#ffb347' : MINT; c.save(); c.lineCap = 'round';
  for (let i = 0; i < 3; i++) { c.globalAlpha = 0.95 - i * 0.22; c.strokeStyle = i % 2 ? '#fff' : col; c.lineWidth = (16 - i * 4) * S; c.beginPath(); for (let j = 0; j <= 16; j++) { const q = j / 16, x = a + (b - a) * q, o = (Math.sin(q * Math.PI) * (big ? 46 : -46) + Math.sin(j * 1.2 + v.t * 7 + i * 2) * 6 - i * 15) * S; if (j) c.lineTo(x, yy - o); else c.moveTo(x, yy - o); } c.stroke(); } c.restore();
  put(c, v, L.cx(y), y + (big ? 46 : -30), 1.35 + Math.sin(v.t * 7) * 0.06, 0, () => sprite(c, 'l10gate' + k, 170, 120, v.boil, (p) => {
    p.shape([[-70, -42], [0, -46], [70, -42], [74, 0], [70, 42], [0, 46], [-70, 42], [-74, 0]], { f: col, lw: 5 });
    const swimmer = (x: number, r: number) => { const y = -r * 0.62; p.line([[x, y], [x + r * 0.45, y + r * 1.3], [x - r * 0.4, y + r * 1.8], [x + r * 0.15, y + r * 2.4]], r * 0.36 + 2); p.blob(x, y, r * 0.8, r, { f: '#fff', lw: 3.6 }); };
    if (big) { swimmer(-44, 7); swimmer(36, 21); } else { swimmer(-36, 21); swimmer(46, 7); } const x = big ? -8 : 10; p.poly([[x - 16, -5], [x, -5], [x, -14], [x + 15, 0], [x, 14], [x, 5], [x - 16, 5]], { f: '#fff', lw: 3.4 });
  }));
}
/** The glass between your tank and that of your clone, and what three knocks do to it. */
function wall(c: C2, v: View, race: Race) {
  const f = lab(race), z = f.wall; if (!z) return; const end = f.twin ? f.from[1] - 330 : z.y1 - 10, L = race.level, S = v.S, y0 = Math.max(lowest(v) - 40, z.y0 + 90), y1 = Math.min(highest(v) + 40, end); if (y0 >= y1) return;
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round'; along(c, v, L, 0.5, y0, y1, [[56, INK], [46, STEEL], [30, GLASS]]); c.setLineDash([60 * S, 90 * S]); c.lineDashOffset = Y(v, 0) % (150 * S); along(c, v, L, 0.5, y0, y1, [[9, '#fff']]); c.setLineDash([]);
  for (let i = Math.ceil(y0 / 420); i * 420 < y1; i++) put(c, v, L.cx(i * 420), i * 420, 1, 0, () => sprite(c, 'l10clamp', 80, 44, 0, (p) => { p.limb([[-26, 0], [26, 0]], 18, PALE, 4); for (const s of [-1, 1]) p.dot(s * 24, 0, 4); }));
  if (f.crack > 0 && !f.twin) { // cracks run up the glass, just ahead of whoever is knocking
    const m = race.me; for (let i = 0; i < f.knocks; i++) put(c, v, L.cx(m.y + 60 - i * 60), m.y + 60 - i * 60, 0.9 + 0.22 * f.knocks, i * 3.1, () => sprite(c, 'l10crack', 130, 150, 0, (p) => { const cut = (...l: P[]) => p.paint(p.edges(l, false), { s: INK, lw: 4.6 }); cut([3, 0], [-10, 20], [4, 30], [-7, 50], [2, 68]); cut([-3, 0], [9, -18], [-6, -32], [6, -50], [-2, -70]); for (const s of [-1, 1]) { cut([0, 3], [s * 14, 10], [s * 16, 22], [s * 26, 26]); cut([0, -3], [s * 13, -12], [s * 24, -10]); } p.star(0, 0, 14, { f: '#fff', n: 7, in: 0.5, lw: 3.4 }); }));
  } c.restore();
}
/** The tubes of the centrifuge, thrown outwards along both banks. */
function rotor(c: C2, v: View, L: Level, z: Zone) {
  for (let i = Math.ceil(Math.max(lowest(v) - 90, z.y0 + 120) / 210); i * 210 < Math.min(highest(v) + 90, z.y1 - 60); i++) for (const s of [-1, 1]) {
    const y = i * 210 + (s > 0 ? 105 : 0); put(c, v, at(s < 0 ? L.lo : L.hi, y) + s * 52, y, 1, s * (1.12 + Math.sin(v.t * 30 + i) * 0.03), () => sprite(c, 'l10vial' + (((i % 3) + 3) % 3), 60, 120, 0, (p) => {
      const out = p.shape([[-15, 40], [-15, -28], [-10, -46], [0, -51], [10, -46], [15, -28], [15, 40]], { f: '#f4fdff', lw: 4 }); p.clip(out, () => p.poly([[-20, -60], [20, -60], [20, -4], [-20, 4]], { f: ['#ff9ad0', '#5dffd6', '#b795ff'][((i % 3) + 3) % 3], lw: 3 })); p.limb([[-16, 42], [16, 42]], 11, STEEL, 3.4); p.line([[-8, -30], [-8, 24]], 4, '#fff');
    }));
  }
}

// ------------------------------------------------------------------ the Egg divides
const HX = 128, HY = 330;
function divide(c: C2, v: View, race: Race) {
  const d = race.duel; if (race.me.fin !== null || !race.duel.on || d.heat !== 2 || halves.t < 0) return; const L = race.level, age = v.t - halves.t, up = Math.min(1, age / 0.45), cx = L.cx(L.len), cy = L.len + HY;
  // One membrane pinched in the middle, and the fibres that pull the two halves apart.
  const low = v.H < v.W * 1.9 ? -34 : 6; put(c, v, cx, cy + low, 1, 0, () => { c.scale(0.6 + 0.4 * up, 1 + Math.sin(v.t * 5) * 0.012); c.globalAlpha = up; sprite(c, 'l10mitosis', 600, 420, 0, (p) => {
    const q = p.shape([[0, -104], [-70, -164], [-176, -176], [-266, -120], [-288, 0], [-266, 122], [-176, 178], [-70, 164], [0, 104], [70, 164], [176, 178], [266, 122], [288, 0], [266, -120], [176, -176], [70, -164]], { f: '#ffd9e6', dots: '#ffbfd4', dr: 2, lw: 8 }); p.shape([[0, -84], [-74, -140], [-172, -152], [-244, -102], [-262, 0], [-244, 104], [-172, 154], [-74, 140], [0, 84], [74, 140], [172, 154], [244, 104], [262, 0], [244, -102], [172, -152], [74, -140]], { f: '#fff1f4', s: '#ff9fbd', lw: 5 });
    p.clip(q, () => { for (let i = -3; i <= 3; i++) p.line([[-150, i * 6], [-60, i * 25], [0, i * 27], [60, i * 25], [150, i * 6]], 5, i % 2 ? '#c9a8f5' : '#a98be8'); });
  }); });
  if (up < 1) return; const b = d.beat, key = `${d.n - (d.phase === 'act' ? 1 : 0)}:${d.at}`;
  if (special(b) === REAL && halves.key !== key) { halves.key = key; const to = b!.m === 'goL' ? -1 : 1; halves.was = halves.side; halves.side = to; halves.moved = v.t; if (halves.was !== to) audio.fx.shuffle(); }
  const q0 = Math.min(1, (v.t - halves.moved) / 0.32), q = q0 * q0 * (3 - 2 * q0), real = halves.was + (halves.side - halves.was) * q, off = halves.was === halves.side ? 0 : Math.sin(q * Math.PI) * 74, asked = special(b) === REAL, z0 = Math.min(1, (age - 0.45) * 5) * 1.02;
  const mood = d.result === 'lost' && d.since < 1.2 ? 2 : d.result === 'won' && d.since < 0.6 ? 1 : 0;
  for (const it of [false, true]) { const s = it ? real : -real, hot = it && asked && q0 >= 1, z = z0 * (hot ? 1.12 + Math.sin(v.t * 18) * 0.05 : 1), dy = (it ? 1 : -1) * off + Math.sin(v.t * 6 + (it ? 0 : 2)) * 7; put(c, v, cx + s * HX, cy + low + dy, z, Math.sin(v.t * 4 + (it ? 1 : 0)) * 0.04, () => half(c, it, mood, v.boil)); }
}
/** One of the two: the one with the nucleus, or its copy, which has none. */
const half = (c: C2, real: boolean, mood: number, boil: number) => sprite(c, `l10half${+real}${mood}`, 330, 320, boil, (p) => {
  p.blob(0, 0, 100, 104, { f: real ? '#ffb08a' : '#d2f7f4', dots: real ? '#ea7c58' : '#9fe3dc', dr: 2, lw: 7, w: 0.02, n: 14 });
  if (!real) for (const s of [-1, 1]) for (const d of [-1, 1]) p.limb([[s * 78, d * 122], [s * 118, d * 122], [s * 118, d * 82]], 9, MINT, 4);
  for (const s of [-1, 1]) { const x = s * 34; if (mood === 2) p.line([[x - 16, -28], [x, -44], [x + 16, -28]], 7); else { p.blob(x, -34, 19, mood ? 25 : 21, { f: '#fff', lw: 4.6 }); p.dot(x + 3, -28, mood ? 5 : 8); } if (mood !== 2) p.line(mood ? [[x - s * 14, -72], [x + s * 18, -62]] : [[x - s * 20, -52], [x + s * 20, -68]], 8); }
  if (mood === 1) p.blob(0, 8, 14, 10, { f: '#9c2a48', lw: 5 }); else p.line(mood === 2 ? [[-20, 2], [0, 14], [20, 2]] : [[-20, 8], [0, 3], [20, 8]], 7);
  if (real) { p.star(0, 56, 48, { f: '#fff3b0', n: 12, in: 0.72, s: false }); p.blob(0, 56, 33, 31, { f: '#ffc933', lw: 6 }); p.line([[-15, 60], [-6, 50], [2, 61], [12, 51]], 6, '#fff3b0'); p.blob(12, 68, 6, 5, { f: '#e8902c', s: false }); }
  else { p.c.setLineDash([11, 10]); p.blob(0, 56, 30, 28, { s: '#4fb3a8', lw: 5 }); p.c.setLineDash([]); }
});

// ------------------------------------------------------------------ the fight, on the screen
/** The glove only gives away the safe side halfway through the move. */
const coy = (race: Race) => { const d = race.duel, n = special(d.beat); return !!n && (d.phase === 'warn' || (d.asks && d.t < d.len * 0.5)); };
const ARROW: P[] = [[-68, -20], [10, -20], [10, -50], [74, 0], [10, 50], [10, 20], [-68, 20]];
/** The pink screen of the Egg, and on it, the opposite of what has to be done. */
function screen(b: Board, d: Duel) {
  const { c, k, t, W } = b, m = d.move!, fit = Math.max(0, Math.min(0.66, (b.H * 0.35 - b.bottom - 80 * k) / (315 * k))), y = b.H * 0.65 + 130 * k * fit, dir = m === 'goL' ? 1 : -1, warn = d.phase === 'warn', z = Math.min(1, warn ? d.t * 7 : 1) * k * fit; c.save(); c.translate(W / 2, y); c.scale(z, z);
  sprite(c, 'l10screen', 340, 320, 0, (p) => { p.poly([[-22, 104], [22, 104], [30, 146], [-30, 146]], { f: STEEL, lw: 6 }); p.limb([[-62, 148], [62, 148]], 12, PALE, 5); p.shape([[-152, -112], [0, -118], [152, -112], [156, 0], [152, 112], [0, 118], [-152, 112], [-156, 0]], { f: STEEL, lw: 8 }); p.shape([[-128, -88], [0, -92], [128, -88], [130, 0], [128, 88], [0, 92], [-128, 88], [-130, 0]], { f: PINK, lw: 6 }); for (let i = -5; i <= 5; i++) p.line([[-122, i * 16], [122, i * 16]], 2, '#ffffff44'); for (const s of [-1, 1]) p.line([[s * 112, -56], [s * 112, -74], [s * 92, -74]], 6, '#fff'); });
  const scan = Math.sin(t * 5) * 74; c.fillStyle = '#ffffff99'; c.fillRect(-122, scan - 3, 244, 6);
  c.scale(dir * (1 + Math.sin(t * 16) * 0.05), 1 + Math.sin(t * 16) * 0.05); sprite(c, 'l10arrow', 190, 150, b.boil, (p) => p.poly(ARROW, { f: '#fff', lw: 7 })); c.restore();
  if (!warn && d.asks && d.t > d.len * 0.5) { const s = -dir, x = W / 2 + s * 160 * k; c.save(); c.translate(x, b.H * 0.62); c.scale(k * s * 0.62, k * 0.62); sprite(c, 'l10true', 190, 150, b.boil, (p) => p.poly(ARROW, { f: '#8ee06a', lw: 8 })); c.restore(); }
}
/** The combo under way: what is shown on the pink screen points the wrong way, what depends on the nucleus shows only that. */
const badge: Badge = (d, i) => {
  const q = d.combo[i], kind = special(q);
  if (kind === SLY) return { label: tr('À l’envers !', 'Other way!'), color: PINK, draw(c) {
    c.strokeStyle = '#8a1d5c'; sign(c, q.m === 'goL' ? 'goR' : 'goL');
  } };
  if (kind === REAL) return { label: tr('Suis le noyau !', 'Follow the nucleus!'), draw(c) {
    c.fillStyle = '#ffc933'; c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 9, 0, 7); c.fill(); c.stroke();
  } };
};

export const art: Art = {
  size: (r, race) => lab(race)?.sizeOf(r) ?? 1, coy, floor, thing, badge, stunt,
  // The strands of the double helix are part of the floor: they pass over and under each other.
  rail: (_c, _v, race, q) => lab(race).own.some((z) => z.n === HELIX && q.y0 >= z.y0 && q.y0 < z.y1),
  hud(b, race) {
    const d = race.duel;
    if (d.on && special(d.beat) === SLY && (d.phase === 'warn' || d.asks)) screen(b, d);
  },
  under(c, v, race) {
    fresh(race); last = v; const L = race.level, f = lab(race); wall(c, v, race); divide(c, v, race);
    for (const z of f.own) if (z.n === BIG || z.n === SMALL) gate(c, v, L, z.y0, z.n); else if (z.n === SPIN && z.y1 > lowest(v) && z.y0 < highest(v)) rotor(c, v, L, z);
    const w = f.twin; if (w && w.gulp <= 0) { const [x, y] = standing(L, w); put(c, v, x, y + w.z * LIFT, v.fat * f.sizeOf(w) * (w.mega > 0 ? 1.7 : 1), 0, () => cloneFrame(c, v, 1.08)); }
  },
  over(c, v, race, t) {
    const f = lab(race), w = f.twin, dt = Math.max(0, Math.min(0.05, v.t - clock)); clock = v.t;
    for (const b of bits) {
      b.t += dt; b.x += b.vx * dt; b.y += b.vy * dt; const a = Math.min(1, (0.9 - b.t) * 4), up = Math.sin(Math.min(1, b.t / 0.9) * Math.PI); if (a <= 0) continue; c.globalAlpha = a;
      put(c, v, b.x, b.y + up * 90, 1 + up * 0.5, b.t * (b.k > 1 ? 11 : b.vx > 0 ? 7 : -7), () => {
        if (b.k > 1) sprite(c, 'l10shard' + (b.k % 3), 60, 60, 0, (p) => p.poly(([[[-18, -20], [16, -8], [-4, 22]], [[-22, -6], [10, -18], [18, 16]], [[-10, -24], [14, -2], [-2, 20], [-16, 6]]] as P[][])[b.k % 3], { f: GLASS, lw: 3 }));
        else sprite(c, 'l10chromatid' + b.k, 60, 96, 0, (p) => chromatid(p, b.vx > 0 ? 1 : -1, CHROMOS[1 + b.k]));
      });
    } c.globalAlpha = 1; bits = bits.filter((b) => b.t < 0.9);
    // The clone opens another airlock: a beam from one to the other.
    for (const r of f.rows) if (r.t && t - r.t < 0.7) {
      const q = (t - r.t) / 0.7, e = r.l[r.to], S = v.S; if (w && w.dig <= 0 && w.y < e.y) { c.save(); c.globalAlpha = 1 - q; c.lineCap = 'round'; for (const [n, col] of [[14, MINT], [5, '#fff']] as const) { c.strokeStyle = col; c.lineWidth = n * S; c.beginPath(); c.moveTo(X(v, w.x), Y(v, w.y + w.z * LIFT + 20)); c.lineTo(X(v, e.x), Y(v, e.y - 20)); c.stroke(); } c.restore(); }
      put(c, v, e.x, e.y + 30, 1 + q, 0, () => { c.globalAlpha = 1 - q; c.strokeStyle = MINT; c.lineWidth = 9; c.beginPath(); c.ellipse(0, 0, e.r * 0.8, 46, 0, 0, 7); c.stroke(); c.globalAlpha = 1; });
    }
  },
  event(e, stage) {
    const f = audio.fx, race = stage.race!, me = race.me;
    switch (e.k) {
      case 'zone': if (e.s === 'mirror' && e.y > 20000) { f.twin(true); return true; } return false;
      case 'mine:enter':
        if (e.a === BIG) { f.sequence(); stage.shake = 14; stage.flashIt(GOLD, 0.5); stage.pop(tr('ÉNORME !', 'HUGE!'), '#ffe45c', true); } else if (e.a === SMALL) { f.twin(false); stage.flashIt(MINT, 0.5); stage.pop(tr('Minuscule !', 'Tiny!'), MINT); }
        else if (e.a === RACKS) f.flip(); else if (e.a === SPIN) { f.leap(); stage.shake = 10; } else if (e.a === COIL || e.a === HELIX) { for (let i = 0; i < 7; i++) window.setTimeout(() => f.tick(i / 7), i * 110); if (e.a === HELIX) stage.pop(tr('Suis le brin vert !', 'Follow the green strand!'), '#5dffd6'); } return true;
      case 'mine:leave': if (e.a === SMALL || e.a === BIG) { f.flip(); stage.flashIt('#fff', 0.35); } return true;
      case 'mine:down': f.leap(); stage.shake = 8; return true;
      case 'mine:part': f.pop(); for (const s of [-1, 1]) bits.push({ x: e.x + s * 10, y: e.y, vx: (e.x - me.x) * 3 + s * (170 + Math.random() * 120), vy: me.v + 220 + Math.random() * 220, t: 0, k: Math.random() < 0.5 ? 0 : 1 }); return true;
      case 'mine:all': f.strike(5); f.disco(); stage.shake = 20; stage.flashIt('#fff', 0.5); stage.burst(e.x, e.y + 90, 40, ['#ffe45c', '#7a5cf0', '#4aa8ff', '#fff'], 620, 9, 1); stage.pop(tr('TOUS SÉPARÉS !', 'ALL SPLIT!'), '#ffe45c', true); return true;
      case 'mine:smash': f.strike(3); return true;
      case 'mine:knock': f.thud(); f.glass(); stage.shake = 8 + 4 * (e.a ?? 1); stage.burst(e.x, e.y, 10 + 5 * (e.a ?? 1), [GLASS, '#fff'], 330, 7, 3); return true;
      case 'mine:out': f.burst(); f.glass(); stage.shake = 28; stage.flashIt('#fff', 0.95); stage.burst(e.x, e.y, 60, [GLASS, '#79dff0', MINT], 700, 10, 3); for (let i = 0; i < 26; i++) bits.push({ x: e.x + (Math.random() - 0.5) * 60, y: e.y - 340 + i * 26, vx: (Math.random() - 0.5) * 900, vy: me.v * 0.8 + (Math.random() - 0.4) * 500, t: 0, k: 2 + (i % 3) }); stage.pop(tr('Ton clone s’échappe !', 'Your clone is escaping!'), MINT, true); return true;
      case 'mine:swap': f.flip(); stage.burst(e.x, e.y, 8, [MINT, '#fff'], 260, 6, 1); return true;
      case 'mine:split': halves = { ...whole(), t: last?.t ?? 0 }; f.glass(); f.twin(true); stage.shake = 22; return true;
    }
    return e.k.startsWith('mine:');
  },
};
