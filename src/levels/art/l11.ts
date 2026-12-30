// What level 11 draws, plays and says by itself (see `Art` in draw/acts.ts): the inside of the rubber, the capote, the fight against it, and both ways it can end.
// Seen from above: the pack is inside, at the bottom. Beyond the latex is daylight, so close that it shines through.
import { packBody } from '../../../shared/beast';
import { n2 } from '../../../shared/rng';
import * as audio from '../../audio';
import type { MoveKind } from '../../boss';
import type { Art } from '../../draw/acts';
import { BODY, enterWorld, INK, Pen, sprite, type C2, type P } from '../../draw/ink';
import { alarm, dial, meter, pimples, shout, standings, streak, strip, stripY, type Board } from '../../draw/siege';
import { bodyOf } from '../../draw/swimmer';
import { highest, lowest, project, put, X, Y, type View } from '../../draw/things';
import { bi, ordinal, tr, type Bi } from '../../i18n';
import { at } from '../../level';
import { EGG_IN, EGG_OUT, type Race, type Racer } from '../../race';
import type { Guide, Stage } from '../../stage';
import type { Latex } from '../l11';

const MINT = '#a9f0dc', PALE = '#e6fff6', SHADE = '#5fc4ae', DAY = '#fff3c4', DAY2 = '#ffe79c', BANK = '#ff7a4f', BANK2 = '#ea5a38', DOME = 230, TIP = { h: 96, w: 40 };
const act = (race: Race) => race.act as Latex | null;
const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v), ease = (q: number) => { const v = clamp(q); return v * v * (3 - 2 * v); };

// ------------------------------------------------------------------ what is remembered from one picture to the next
/** Everything here belongs to one race, and is forgotten with it. Times are those of the screen (`v.t`), for what must go on while the race holds its breath. */
interface Memo { race: Race | null; t: number; W: number; H: number; seen: number; beat: number; next: number; lag: number; gone: boolean; pop: number; bang: number; low: number; known: Partial<Record<MoveKind, number>>; voice: { r: Racer; s: string; t: number }[]; talk: number; hid: boolean; phrase: number; slept: Set<Racer>; quietT: number; free: boolean; /** What is shouted between two combos. */ cry: { s: string; f: string; t: number } | null }
const blank = (): Memo => ({ race: null, t: 0, W: 390, H: 844, seen: 1, beat: -9, next: 0, lag: 0, gone: false, pop: -1, bang: -1, low: 0, known: {}, voice: [], talk: 1.2, hid: false, phrase: 0, slept: new Set(), quietT: 0, free: false, cry: null });
let M = blank(); const memo = (race: Race) => { if (M.race !== race) { M = { ...blank(), race, W: M.W, H: M.H, t: M.t, phrase: (M.phrase + 1) % PHRASES.length }; } return M; };

// ------------------------------------------------------------------ words
const TOGETHER: Bi[] = [['Tous ensemble !', 'All together!'], ['On lâche rien !', 'Never give up!'], ['Pousse !', 'Push!'], ['Elle bouge !', 'It moved!'], ['Je vois du jour !', 'I can see daylight!'], ['Avec toi !', 'With you!'], ['Encore un coup !', 'One more!'], ['Mon nez !', 'My nose!'], ['On y est presque !', 'Almost there!']];
const TIRED: Bi[] = [['Je fatigue…', 'I’m getting tired…'], ['J’ai froid au flagelle…', 'My tail is cold…'], ['Il reste combien ?', 'How long have we got?'], ['Vite…', 'Hurry…'], ['Je sens plus mon flagelle.', 'I can’t feel my tail.']];
const DYING: Bi[] = [['On y était presque…', 'We were almost there…'], ['On reste ensemble, hein ?', 'We’ll stay together, right?'], ['Je ferme les yeux deux secondes.', 'I’ll just close my eyes for a second.']];
/** The last thing on screen. One a race, in turn. */
const PHRASES: Bi[] = [
  ['De l’autre côté, quelqu’un ne saura jamais qu’on venait.', 'On the other side, someone will never know we were coming.'],
  ['Il manquait si peu. L’épaisseur d’un presque rien.', 'So little was missing. The thickness of almost nothing.'],
  ['Ils se sont endormis au même endroit, sans faire de bruit.', 'They fell asleep in the same place, without a sound.'],
  ['Des millions à y croire. Personne pour s’en souvenir.', 'Millions of them believed. No one is left to remember.'],
  ['La lumière est restée allumée. Personne n’est venu.', 'The light was left on. Nobody came.'],
];

// ------------------------------------------------------------------ sounds
const later = (d: number) => { const s = audio.studio(); return s ? s.ac.currentTime + d : 0; };
const snd = {
  /** Every stroke comes back, a little later and a little duller. */
  echo() { const s = audio.studio(); if (s) for (const [d, g] of [[0.17, 0.07], [0.34, 0.03]]) s.noise(0.09, 620, { to: 380, g, q: 2, at: later(d) }); },
  rim() { const s = audio.studio(); if (!s) return; s.tone(150, 0.9, { to: 62, type: 'triangle', g: 0.4 }); s.noise(0.9, 900, { to: 200, g: 0.3 }); },
  bump() { audio.studio()?.tone(120, 0.22, { to: 70, type: 'triangle', g: 0.16 }); },
  /** Stretched further and further, until it squeals. */
  sink() { const s = audio.studio(); if (!s) return; s.tone(130, 0.5, { to: 45, g: 0.8 }); s.noise(0.4, 500, { to: 120, g: 0.5 }); s.tone(140, 1.1, { to: 760, type: 'sawtooth', g: 0.09, a: 0.3 }); s.tone(146, 1.1, { to: 790, type: 'triangle', g: 0.18, a: 0.3 }); },
  twang() { const s = audio.studio(); if (!s) return; s.tone(820, 0.9, { to: 58, type: 'triangle', g: 0.5 }); s.tone(210, 0.7, { to: 40, g: 0.9 }); s.noise(0.5, 2600, { to: 200, g: 0.6 }); for (let i = 0; i < 5; i++) s.tone(230 - i * 26, 0.12, { to: 330 - i * 30, type: 'triangle', g: 0.2 - i * 0.034, at: later(0.16 + i * 0.13) }); },
  creak() { const s = audio.studio(); if (!s) return; s.tone(96, 0.9, { to: 250, type: 'sawtooth', g: 0.06, a: 0.15 }); s.noise(0.8, 320, { to: 900, g: 0.12, q: 7 }); },
  push(rate: number) { const s = audio.studio(), h = Math.min(1, rate / 10); if (s) { s.tone(118 + 80 * h, 0.09, { to: 62, type: 'triangle', g: 0.2 + 0.1 * h }); s.noise(0.05, 420 + 500 * h, { g: 0.1, q: 4 }); } },
  ram(p: number) { const s = audio.studio(); if (!s) return; s.tone(150, 0.4, { to: 34, g: 0.5 + 0.45 * p }); s.noise(0.2, 900, { to: 140, g: 0.3 + 0.35 * p, q: 0.7 }); s.tone(260, 0.5, { to: 520 + 260 * p, type: 'triangle', g: 0.2, at: later(0.05) }); },
  slap() { const s = audio.studio(); if (!s) return; s.noise(0.1, 2300, { to: 500, g: 0.7 }); s.tone(420, 0.35, { to: 70, type: 'triangle', g: 0.45 }); },
  tear(n: number) { const s = audio.studio(); if (!s) return; for (let i = 0; i < 9; i++) s.noise(0.05, 1400 + i * 420, { g: 0.32, q: 3, at: later(i * 0.032) }); s.tone(200, 0.6, { to: 40, g: 0.7 }); [0, 7, 12].slice(0, n + 1).forEach((d, i) => s.tone(s.hz(67 + d), 0.4, { type: 'triangle', g: 0.16, at: later(0.2 + i * 0.07) })); },
  /** The biggest bang of the game. */
  bang() { const s = audio.studio(); if (!s) return; s.noise(0.09, 5200, { g: 1, q: 0.4, type: 'highpass' }); s.noise(1.6, 1500, { to: 90, g: 1, q: 0.4 }); s.tone(210, 1.5, { to: 22, g: 1 }); s.tone(90, 1.2, { to: 28, type: 'sawtooth', g: 0.3 }); s.noise(2.2, 500, { to: 6500, g: 0.25, at: later(0.15) }); [60, 64, 67, 72, 76, 79, 84, 88].forEach((m, i) => { s.tone(s.hz(m), 0.6, { type: 'sawtooth', g: 0.09, at: later(0.35 + i * 0.05) }); s.tone(s.hz(m + 12), 0.5, { type: 'triangle', g: 0.13, at: later(0.35 + i * 0.05) }); }); },
  heart(g: number) { const s = audio.studio(); if (s) for (const d of [0, 0.2]) s.tone(70, 0.16, { to: 40, g: (d ? 0.4 : 0.6) * g, at: later(d) }); },
  /** Four notes on a music box that nobody will wind up again. */
  lullaby() { const s = audio.studio(); if (!s) return; [[76, 0], [72, 0.85], [69, 1.75], [64, 2.9]].forEach(([m, d], i) => { s.tone(s.hz(m), 2.6, { type: 'triangle', g: 0.13 - i * 0.022, at: later(d), a: 0.02 }); s.tone(s.hz(m + 12), 1.8, { g: 0.045 - i * 0.008, at: later(d), a: 0.02 }); }); },
};

// ------------------------------------------------------------------ the latex
const N = 44;
/** Its edge from bank to bank, on the screen: `off` units further out. */
function edge(v: View, a: Latex, off: number): P[] {
  const o: P[] = []; for (let i = 0; i <= N; i++) { const q = -Math.cos((i / N) * Math.PI), x = q * a.half, m = Math.sqrt(1 - q * q); const y = a.at(x) + off * (0.45 + 0.55 * m); o.push([X(v, a.mid + x + q * off * 0.6 * (1 - m)), Y(v, y)]); } return o;
}
const trace = (c: C2, pts: P[], move = true) => pts.forEach(([x, y], i) => (i || !move ? c.lineTo(x, y) : c.moveTo(x, y)));
/** A part of a line, from one share of it to another. */
const cut = (pts: P[], a: number, b: number) => pts.slice(Math.round(a * N), Math.round(b * N) + 1);
function gloss(c: C2, pts: P[], w: number, a: number, col = '#fff') { if (pts.length < 2) return; c.globalAlpha = a; c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); trace(c, pts); c.stroke(); c.globalAlpha = 1; }

/** Daylight, and the world that goes on without us: everything past the latex. */
function outside(c: C2, v: View, race: Race, line: P[], dim: number) {
  const L = race.level, y1 = highest(v) + 60, a = act(race)!, top = -40, base = line[0][1]; if (y1 < a.wall) return;
  c.save(); c.beginPath(); c.moveTo(-60, base); trace(c, line, false); c.lineTo(v.W + 60, base); c.lineTo(v.W + 60, top); c.lineTo(-60, top); c.closePath(); c.fillStyle = DAY; c.fill(); c.clip();
  // Wide rays turning slowly round something warm, far ahead.
  const cx = X(v, a.mid), cy = Y(v, a.wall + 1500); c.fillStyle = DAY2; for (let i = 0; i < 9; i++) { const q = (i / 9) * 6.283 + v.t * 0.07, R = v.H * 1.7; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(q) * R, cy + Math.sin(q) * R); c.lineTo(cx + Math.cos(q + 0.33) * R, cy + Math.sin(q + 0.33) * R); c.fill(); }
  for (const s of [-1, 1]) { const pts: P[] = []; for (let y = a.wall - 20; y <= y1; y += 60) pts.push([X(v, at(s < 0 ? L.lo : L.hi, y)), Y(v, y)]); if (pts.length < 2) continue; const ex = s < 0 ? -60 : v.W + 60; c.beginPath(); c.moveTo(ex, pts[0][1]); trace(c, pts, false); c.lineTo(ex, pts[pts.length - 1][1]); c.closePath(); c.fillStyle = BANK; c.fill(); c.strokeStyle = BANK2; c.lineWidth = 9 * v.S; c.beginPath(); trace(c, pts.map(([x, y]) => [x + s * 24 * v.S, y] as P)); c.stroke(); c.strokeStyle = INK; c.lineWidth = 4.2 * v.S; c.beginPath(); trace(c, pts); c.stroke(); }
  if (dim > 0) { c.globalAlpha = dim; c.fillStyle = '#241238'; c.fillRect(-60, top, v.W + 120, Math.max(0, base - top) + 40); } c.restore();
}

/** Holes, once it is worn thin: where, and how wide they end up. */
const HOLES: [number, number][] = [[-0.52, 1], [0.34, 1.15], [-0.14, 0.85], [0.66, 0.8]];
const holeAt = (a: Latex, i: number) => clamp((1 / 3 - a.hp) * 3 * 1.6 - i * 0.22) * HOLES[i][1];
function membrane(c: C2, v: View, race: Race, a: Latex) {
  const S = v.S, tight = clamp(Math.max(0, a.at(0) - a.rest(0)) / 380), thick = (30 - 15 * tight) * (0.78 + 0.22 * a.hp), inner = edge(v, a, 0), outer = edge(v, a, thick), base = Y(v, a.wall), dim = race.lost ? 0.18 + clamp((race.t - race.lost.t - 1) / 4) * 0.55 : (1 - a.energy) * 0.18;
  outside(c, v, race, outer, dim);
  // The reservoir: an empty little pocket that nods with every blow.
  { const x = X(v, a.mid), [, y] = outer[N / 2], sway = a.waves.reduce((s, w) => s + (race.t - w.t < 1 ? Math.sin((race.t - w.t) * 22) * (1 - race.t + w.t) * w.a * 0.4 : 0), 0) + Math.sin(v.t * 1.6) * 4; c.save(); c.translate(x, y + 7 * S); c.scale(S, S); c.lineJoin = 'round'; const h = TIP.h * (1 - 0.25 * tight), w = TIP.w * (1 - 0.15 * tight);
    c.beginPath(); c.moveTo(-w - 16, 4); c.quadraticCurveTo(-w + 6, -4, -w, -h * 0.42); c.bezierCurveTo(-w - 4 + sway, -h * 1.12, w + 4 + sway, -h * 1.12, w, -h * 0.42); c.quadraticCurveTo(w - 6, -4, w + 16, 4); c.closePath(); c.globalAlpha = 0.86; c.fillStyle = MINT; c.fill(); c.globalAlpha = 1; c.strokeStyle = INK; c.lineWidth = 5; c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 7; c.lineCap = 'round'; c.globalAlpha = 0.9; c.beginPath(); c.moveTo(-w * 0.5 + sway * 0.4, -h * 0.4); c.quadraticCurveTo(-w * 0.55 + sway * 0.7, -h * 0.72, -w * 0.12 + sway * 0.8, -h * 0.8); c.stroke(); c.restore(); }
  // A veil on the near side, thinner and thinner: the latex curves down towards us.
  for (const [d, al] of [[96, 0.13], [44, 0.16]] as const) { const l = edge(v, a, -d); c.globalAlpha = al; c.fillStyle = PALE; c.beginPath(); trace(c, inner); trace(c, l.reverse(), false); c.closePath(); c.fill(); } c.globalAlpha = 1;
  // The skin itself.
  c.beginPath(); trace(c, inner); trace(c, [...outer].reverse(), false); c.closePath(); c.globalAlpha = 0.93; c.fillStyle = tight > 0.55 ? PALE : MINT; c.fill(); c.globalAlpha = 1;
  gloss(c, edge(v, a, thick * 0.22), thick * 0.3 * S, 0.8, SHADE); gloss(c, cut(edge(v, a, thick * 0.68), 0.12, 0.4), thick * 0.34 * S, 0.95); gloss(c, cut(edge(v, a, thick * 0.68), 0.44, 0.48), thick * 0.34 * S, 0.95); gloss(c, cut(edge(v, a, thick * 0.6), 0.76, 0.86), thick * 0.24 * S, 0.75);
  c.strokeStyle = INK; c.lineJoin = c.lineCap = 'round'; c.lineWidth = 5.4 * S; c.beginPath(); trace(c, outer); c.stroke(); c.lineWidth = 4 * S; c.beginPath(); trace(c, inner); c.stroke();
  // A big window of light on its belly, like on any balloon.
  gloss(c, cut(edge(v, a, -26), 0.14, 0.33), 13 * S, 0.5); gloss(c, cut(edge(v, a, -26), 0.37, 0.4), 13 * S, 0.5);
  const p = new Pen(c, 7, v.boil), spot = (u: number, off: number): P => { const x = u * a.half; return project(v, a.mid + x, a.at(x) + off); };
  // Second act: it wrinkles, and a seam gives way.
  const worn = clamp((0.86 - a.hp) * 2.4); if (worn > 0) for (let i = 0; i < 11; i++) { const u = -0.86 + i * 0.172, l = (26 + 34 * n2(i, 5)) * worn, k = (n2(i, 6) - 0.5) * 0.07; if (n2(i, 7) > worn) continue; p.line([spot(u, -5), spot(u + k, -l * 0.55), spot(u + k * 0.4, -l)], 3 * S, SHADE); }
  const crack = clamp((0.66 - a.hp) * 3.4); if (crack > 0) { const z0 = 0.4, z1 = 0.62, open = crack * 15 * (1 + 0.5 * a.jolt), up: P[] = [], dn: P[] = []; for (let i = 0; i <= 8; i++) { const f = i / 8, u = z0 + (z1 - z0) * f - 0.02, w = Math.sin(f * Math.PI) * open; up.push(spot(u, thick * 0.5 + w)); dn.push(spot(u, thick * 0.5 - w)); } p.poly([...up, ...dn.reverse()], { f: DAY, lw: 3 * S }); for (let i = 0; i < 6; i++) { const u = z0 - 0.05 + i * 0.056; p.line([spot(u - 0.012, -7), spot(u + 0.012, thick + 7)], (i % 2 && crack > 0.6 ? 1.8 : 3.6) * S, '#ff7aa8'); } }
  // Last act: it is more hole than latex.
  HOLES.forEach(([u], i) => { const o = holeAt(a, i); if (o <= 0) return; const [x, y] = spot(u, thick * 0.5), z = o * (1 + 0.22 * a.jolt) * S; c.save(); c.translate(x, y); c.rotate(u * 0.9); c.scale(z, z); p.poly(Array.from({ length: 12 }, (_, k): P => { const q = (k / 12) * 6.283, r = k % 2 ? 0.72 : 1.08; return [Math.cos(q) * 31 * r, Math.sin(q) * 24 * r]; }), { f: DAY, lw: 3.4 }); p.dot(-4, -3, 9, '#fff'); c.restore(); });
  // Where it is glued to the banks.
  for (const s of [-1, 1]) { c.fillStyle = MINT; c.strokeStyle = INK; c.lineWidth = 4.6 * S; const x0 = X(v, a.mid + s * a.half), x1 = s < 0 ? -40 : v.W + 40; c.beginPath(); c.rect(Math.min(x0, x1), base - 13 * S, Math.abs(x1 - x0), 26 * S); c.fill(); c.stroke(); gloss(c, [[x0 + s * 12 * S, base - 5 * S], [x0 + s * 130 * S, base - 5 * S]], 5 * S, 0.9); }
}
/** What is left of it once it has burst: two rags flapping in the wind. */
function rags(c: C2, v: View, race: Race, a: Latex) {
  const y = Y(v, a.wall); if (y < -200 || y > v.H + 200) return; const S = v.S, p = new Pen(c, 12, v.boil); if (race.level.world.look.id !== 's10.out') outside(c, v, race, [[X(v, a.mid - a.half), y], [X(v, a.mid + a.half), y]], 0);
  for (const s of [-1, 1]) { c.save(); c.translate(X(v, a.mid + s * a.half), y); c.scale(-s * S, S); const f = (i: number) => Math.sin(v.t * 21 + i * 1.3) * (3 + i * 3.2); p.shape([[-20, 14], [30, 8 + f(1)], [70, -18 + f(2)], [112, -34 + f(3)], [96, -58 + f(3)], [70, -52 + f(2)], [48, -76 + f(2)], [20, -44 + f(1)], [-20, -16]], { f: MINT, lw: 4.4 }); p.line([[4, -14], [40, -30 + f(1)], [70, -40 + f(2)]], 6, '#fff'); c.restore(); }
}

/** The mouth of it: a big rolled ring that everybody dives through. `front`: the half that passes over the racers. */
function rim(c: C2, v: View, race: Race, a: Latex, front: boolean) {
  const y = Y(v, a.rim), S = v.S; if (y < -160 || y > v.H + 160) return; const [l, r] = [at(race.level.lo, a.rim), at(race.level.hi, a.rim)], x = X(v, (l + r) / 2), rx = ((r - l) / 2 + 26) * S, ry = 74 * S; c.lineCap = 'butt';
  for (const [w, col, dy] of [[60, INK, 0], [50, MINT, 0], [30, '#c9f7ea', -4], [9, '#ffffff', -12], [6, SHADE, 15]] as const) { c.strokeStyle = col; c.lineWidth = w * S; c.beginPath(); c.ellipse(x, y + dy * S, rx, ry, 0, front ? 0 : Math.PI, front ? Math.PI : Math.PI * 2); c.stroke(); }
}
/** The banks inside: smooth, shiny, and the floor shows the folds of the tube rushing by. */
function tube(c: C2, v: View, race: Race, a: Latex) {
  const L = race.level, y0 = Math.max(lowest(v) - 40, a.rim), y1 = Math.min(highest(v) + 40, a.wall); if (y1 <= y0) return; const S = v.S;
  c.lineCap = 'round'; for (let i = Math.floor(y0 / 210); i <= y1 / 210; i++) { const y = i * 210; if (y < y0 || y > y1) continue; const x0 = X(v, at(L.lo, y)), x1 = X(v, at(L.hi, y)), yy = Y(v, y); c.globalAlpha = 0.17; c.strokeStyle = MINT; c.lineWidth = 7 * S; c.beginPath(); c.moveTo(x0, yy); c.quadraticCurveTo((x0 + x1) / 2, yy - 70 * S, x1, yy); c.stroke(); }
  c.globalAlpha = 1; for (const s of [-1, 1]) for (const [off, w, al, col] of [[54, 60, 0.5, MINT], [17, 11, 0.95, '#ffffff'], [84, 7, 0.7, '#ffffff'], [36, 5, 0.6, SHADE]] as const) { const pts: P[] = []; for (let y = y0; y <= y1; y += 50) pts.push([X(v, at(s < 0 ? L.lo : L.hi, y) + s * off), Y(v, y)]); gloss(c, pts, w * S, al, col); }
}

// ------------------------------------------------------------------ people
function bubble(c: C2, v: View, x: number, y: number, s: string, age: number, life: number, soft = false) {
  const q = Math.min(1, age * 7) * clamp((life - age) * 3); if (q <= 0) return; const z = Math.max(v.S * 1.3, v.W / 470) * (soft ? 1 : 0.7 + 0.3 * q); c.save(); c.font = `800 15px ${BODY}`; const w = c.measureText(s).width / 2 + 11, half = w * z; c.globalAlpha = q; c.translate(clamp(x, half + 6, v.W - half - 6), y); c.scale(z, z);
  const tail = clamp((x - clamp(x, half + 6, v.W - half - 6)) / z, -w + 14, w - 14); new Pen(c, s.length, v.boil).shape([[-w, -14], [0, -17], [w, -14], [w, 10], [tail + 8, 13], [tail, -26], [tail - 8, 13], [-w, 10]].map(([a, b]) => [a, b === -26 ? 27 : b] as P), { f: soft ? '#d9d2ea' : '#fff6e6', lw: 2.8 }); c.fillStyle = INK; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, 0, -2); c.restore();
}
const cry = (s: string, f: string) => { M.cry = { s, f, t: M.t }; };
const speak = (r: Racer | undefined, s: Bi) => { if (!r) return; M.voice = M.voice.filter((q) => q.r !== r).slice(-1); M.voice.push({ r, s: bi(s), t: M.t }); };
/** The same creature, eyes shut. */
const shutEyes = (pack: string) => { const b = structuredClone(bodyOf(pack)); let any = false; for (const l of b.layers) if (EYES.has(l.p)) { l.p = 9; l.v = 0; l.hide = false; any = true; } if (!any) b.layers.push({ p: 9, v: 0, c: 0, x: 18, y: -12, s: 0.85, r: 0, flip: false, back: false, hide: false, pair: true }); return packBody(b); };
const EYES = new Set(Array.from({ length: 21 }, (_, i) => i + 1));

// ------------------------------------------------------------------ on the screen
/** What is left of it, in three pieces, and what is left of us. */
function bars(b: Board, race: Race, a: Latex) {
  const { c, W, k, t, top } = b, x0 = 18 * k, w = W - 36 * k, y = top + 58 * k, h = 24 * k, f = a.hp; M.seen += (f - M.seen) * (f > M.seen ? 0.4 : 0.05); const j = a.jolt * Math.sin(t * 70) * 4 * k;
  b.text(tr('LA CAPOTE', 'THE CONDOM'), x0, top + 28 * k, 30 * k, { a: 'left', f: MINT, w: W / 2 - 46 * k }); b.text(tr(`${a.crew.length} à pousser`, `${a.crew.length} pushing`), W - x0, top + 28 * k, 17 * k, { a: 'right', font: BODY, w: W / 2 - 46 * k });
  c.save(); c.translate(j, 0); c.fillStyle = INK; c.beginPath(); c.roundRect(x0 - 5 * k, y - 5 * k, w + 10 * k, h + 10 * k, 16 * k); c.fill();
  for (let i = 0; i < 3; i++) { const xa = x0 + (w * i) / 3 + (i ? 2 : 0) * k, len = w / 3 - (i ? 2 : 0) * k - (i < 2 ? 2 : 0) * k, full = clamp(f * 3 - i), was = clamp(M.seen * 3 - i), col = ['#ff5f8a', '#ffb03c', MINT][i]; c.save(); c.beginPath(); c.roundRect(xa, y, len, h, 9 * k); c.clip(); c.fillStyle = '#4a3a74'; c.fillRect(xa, y, len, h); c.fillStyle = '#fff'; c.fillRect(xa, y, len * was, h); c.fillStyle = col; c.fillRect(xa, y, len * full, h); c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(xa, y + 4 * k, len * full, 4 * k); c.restore(); }
  c.restore();
  // Our strength: a heart that beats slower and slower.
  const e = a.energy, left = a.left, hot = left < 10, y2 = y + h + 24 * k, beat = Math.max(0, 1 - (t - M.beat) * 3.2), xh = x0 + 13 * k, xb = x0 + 33 * k, wb = w - 33 * k - (hot ? 44 * k : 0), col = e > 0.5 ? '#8ee06a' : e > 0.25 ? '#ffc93c' : '#ff4f6d';
  c.fillStyle = INK; c.beginPath(); c.roundRect(xb - 4 * k, y2 - 11 * k, wb + 8 * k, 22 * k, 11 * k); c.fill(); c.fillStyle = '#4a3a74'; c.beginPath(); c.roundRect(xb, y2 - 7 * k, wb, 14 * k, 7 * k); c.fill(); if (e > 0.01) { c.fillStyle = hot && Math.sin(t * 14) > 0.3 ? '#fff' : col; c.beginPath(); c.roundRect(xb, y2 - 7 * k, Math.max(12 * k, wb * e), 14 * k, 7 * k); c.fill(); }
  b.text(tr('ÉNERGIE', 'ENERGY'), xb + 10 * k, y2 + 1 * k, 12 * k, { a: 'left', font: BODY, lw: 3.4 * k });
  c.save(); c.translate(xh, y2); const z = k * (0.92 + 0.42 * beat); c.scale(z, z); sprite(c, 'l11heart' + (e > 0.25 ? 0 : 1), 44, 44, b.boil, (p) => p.shape([[0, 15], [-14, 2], [-15, -8], [-7, -15], [0, -7], [7, -15], [15, -8], [14, 2]], { f: e > 0.25 ? '#ff7aa8' : '#ff4f6d', lw: 3.4 })); c.restore();
  if (hot) b.text(String(Math.ceil(left)), W - x0 - 12 * k, y2 + 1 * k, (30 + 10 * beat) * k, { f: '#ff4f6d' });
}
const GUIDE: Partial<Record<MoveKind, Guide>> = { back: 'back', charge: 'back', up: 'dash', upL: 'dashL', upR: 'dashR', mash: 'wiggle', goL: 'goL', goR: 'goR' };
function fight(b: Board, race: Race, stage: Stage, a: Latex) {
  const d = race.duel, m = d.move, { k, W, H } = b, px = W / 2, py = Math.max(H * 0.6, stripY(b) + 176 * k), me = race.me, beat = d.beat; bars(b, race, a);
  if (d.asks && m === 'mash') meter(b, d.count / beat!.n, px, py, tr('À fond !', 'Flat out!'), '#ff4fa0'); else if (d.on && m === 'charge') { const full = me.brake >= beat!.n; meter(b, me.brake / (beat!.n * (a.last ? 1.35 : 2)), px, py, full ? tr('Lâche !', 'Let go!') : tr('Recule…', 'Pull back…'), full ? '#8ee06a' : '#ffb03c', a.last ? 0.74 : 0.5); } else dial(b, race, px, py);
  const q = M.cry, age = q ? b.t - q.t : 9; if (q && age < 1.3 && (d.phase === 'calm' || d.result === 'lost' && !d.asks && d.phase === 'act')) { b.c.globalAlpha = clamp((1.3 - age) * 4); b.text(q.s, W / 2, Math.max(H * 0.275, stripY(b) + 30 * k) - age * 10 * k, 38 * k * (1 + Math.max(0, 0.14 - age) * 3), { f: q.f, w: W - 36 * k }); b.c.globalAlpha = 1; }
  pimples(b, d); shout(b, d, me); strip(b, d); if (!a.last) streak(b, d);
  const g = m && GUIDE[m]; if (g && (M.known[m!] ?? 0) < 2 && (d.phase === 'warn' || d.asks) && me.brake <= 0) stage.ghost(g, W / 2, H * 0.86, k); else if (!m && d.on && me.rate < 1.8 && me.stun <= 0) stage.ghost('wiggle', W / 2, H * 0.88, k);
}
/** The biggest word of the game. */
function boom(b: Board, age: number) {
  const { c, W, H, k } = b; if (age < 0 || age > 1.25) return; const q = Math.min(1, age * 9), z = k * (0.3 + 0.95 * q + 0.22 * Math.max(0, 1 - age * 5)) * (1 + 0.05 * age), al = clamp((1.25 - age) * 5); c.save(); c.globalAlpha = al; c.translate(W / 2, H * 0.36); c.rotate(-0.09 + 0.03 * Math.sin(age * 34) * Math.max(0, 1 - age)); c.scale(z, z);
  sprite(c, 'l11pop', 420, 330, b.boil, (p) => { p.star(0, 0, 196, { f: '#ff4fa0', n: 13, in: 0.68, lw: 7 }); p.star(0, 0, 158, { f: '#ffe45c', n: 13, in: 0.7, lw: 5, rot: 0.2 }); p.star(0, 0, 118, { f: '#fff', n: 13, in: 0.76, s: false, rot: 0.4 }); }); b.text(tr('POP !', 'POP!'), 0, 2, 96, { f: '#ff4fa0', lw: 20 }); c.restore();
}
/** Cuts a sentence into lines that fit. */
function lines(c: C2, s: string, max: number): string[] { const all = c.measureText(s).width, w = Math.min(max, (all / Math.ceil(all / max)) * 1.12), o: string[] = []; let l = ''; for (const q of s.split(' ')) { const n = l ? l + ' ' + q : q; if (l && c.measureText(n).width > w) { o.push(l); l = q; } else l = n; } return [...o, l]; }

export const art: Art = {
  floor(c, v, race) { const a = act(race); if (a) tube(c, v, race, a); },
  under(c, v, race) {
    const a = act(race); if (!a) return; const m = memo(race); m.t = v.t; m.W = v.W; m.H = v.H; tube(c, v, race, a); rim(c, v, race, a, false);
    if (a.scene === 'free') { rags(c, v, race, a); return; } if (highest(v) > a.wall - 80 && lowest(v) < a.wall + 900) membrane(c, v, race, a);
  },
  over(c, v, race) {
    const a = act(race); if (!a) return; const m = memo(race), S = v.S; rim(c, v, race, a, true); const near = highest(v) > a.wall - 80 && a.scene !== 'free';
    if (near) {
      // Light falls in through every hole.
      HOLES.forEach(([u], i) => { const o = holeAt(a, i); if (o <= 0) return; const x = u * a.half, [px, py] = project(v, a.mid + x, a.at(x)), l = 560 * S, dx = -u * 130 * S, w = 26 * o * S; c.save(); c.globalAlpha = 0.42 * o * (0.85 + 0.15 * Math.sin(v.t * 3 + i)); c.transform(w * 3.4 / 50, 0, dx / 200, l / 200, px + dx / 2, py + l / 2); sprite(c, 'l11beam', 100, 200, 0, (_p, x) => { const g = x.createLinearGradient(0, -100, 0, 100); g.addColorStop(0, 'rgba(255,246,207,1)'); g.addColorStop(1, 'rgba(255,246,207,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(-15, -100); x.lineTo(15, -100); x.lineTo(50, 100); x.lineTo(-50, 100); x.fill(); }); c.restore(); }); c.globalAlpha = 1;
      // Strength goes, and the colours with it.
      const out = race.lost ? race.t - race.lost.t : 0, e = 1 - a.energy, pale = race.lost ? 0.8 : clamp((e - 0.35) * 1.25); if (pale > 0.02) { c.save(); c.globalCompositeOperation = 'saturation'; c.globalAlpha = pale * 0.85; c.fillStyle = '#808080'; c.fillRect(-30, -30, v.W + 60, v.H + 60); c.restore(); }
      const dark = race.lost ? 0.35 : e * e * 0.35; if (dark > 0.02) { c.globalAlpha = dark; c.fillStyle = '#190b2e'; c.fillRect(-30, -30, v.W + 60, v.H + 60); c.globalAlpha = 1; }
      if (a.brawl || race.lost) { const beat = Math.max(0, 1 - (v.t - m.beat) * 2.6); c.save(); c.globalAlpha = clamp(0.3 + 0.6 * e + 0.2 * beat); c.translate(v.W / 2, v.H / 2); c.scale(v.W / 100, v.H / 200); sprite(c, 'l11edge', 100, 200, 0, (_p, x) => { x.scale(1, 2); const g = x.createRadialGradient(0, 0, 36, 0, 0, 73); g.addColorStop(0, 'rgba(20,6,34,0)'); g.addColorStop(1, 'rgba(20,6,34,.96)'); x.fillStyle = g; x.fillRect(-50, -50, 100, 100); }); c.restore(); }
    }
    m.voice = m.voice.filter((q) => v.t - q.t < 2.1); for (const q of m.voice) { const [x, y] = project(v, q.r.x, q.r.y); bubble(c, v, x, race.lost ? y + 74 * S : y - (52 * S + 14), q.s, v.t - q.t, 2.1, !!race.lost); }
    // A piece of it was kept for later.
    if (a.scene === 'free' && race.duel.on && m.hid) {
      const L = race.level, me = race.me, R = EGG_OUT - me.dig * (EGG_OUT - EGG_IN) - 26, push = me.brake > 0 ? -6 : 14 + Math.min(24, me.rate * 3), pts: P[] = []; for (let i = 0; i <= 32; i++) { const q = i / 16 - 1, u = q * 0.86, d = (u - me.turn) / 0.17, r = R + 12 - push * Math.exp(-d * d) + 6 * Math.sin(v.t * 10 + i * 0.7) * (1 - q * q); pts.push(project(v, L.cx(L.len) + Math.sin(u) * r, L.len + EGG_OUT - Math.cos(u) * r)); }
      c.lineCap = c.lineJoin = 'round'; for (const [w, col, al] of [[42, INK, 1], [32, MINT, 0.94], [8, '#fff', 0.85]] as const) { c.globalAlpha = al; c.strokeStyle = col; c.lineWidth = w * S; c.beginPath(); trace(c, w === 8 ? pts.slice(5, 12) : pts); c.stroke(); } c.globalAlpha = 1;
      for (const q of [pts[0], pts[32]]) { c.save(); c.translate(q[0], q[1]); c.scale(S, S); sprite(c, 'l11knob', 90, 90, v.boil, (p) => { p.blob(0, 0, 32, 32, { f: '#ffb52e', lw: 5 }); p.blob(-9, -10, 8, 6, { f: '#fff3b0', s: false }); }); c.restore(); }
    }
    // Scraps of latex, and rings of air.
    if (m.pop === -2) m.pop = v.t; const age = m.pop < 0 ? 9 : v.t - m.pop; if (age < 2) { const [x, y] = project(v, a.mid, a.wall + DOME), q = age / 2; c.lineCap = 'round'; for (const d of [0, 0.1, 0.24]) { const f = clamp((age - d) * 1.5); if (f <= 0 || f >= 1) continue; c.globalAlpha = 1 - f; c.strokeStyle = d ? '#fff' : '#ffe45c'; c.lineWidth = 46 * (1 - f) * S; c.beginPath(); c.arc(x, y, (80 + 1250 * f) * S, 0, 7); c.stroke(); } c.globalAlpha = 1;
      for (let i = 0; i < 16; i++) { const an = n2(i, 31) * 6.283, sp = 330 + 620 * n2(i, 32), r = sp * (1 - Math.exp(-2.6 * age)), z = (0.7 + 0.9 * n2(i, 33)) * (1 - q * 0.4) * Math.max(S, 0.5); c.save(); c.globalAlpha = clamp((1 - q) * 3); c.translate(v.W / 2 + Math.cos(an) * r * 0.8 * (v.W / 390), v.H * 0.4 + Math.sin(an) * r * (v.W / 390) + 260 * age * age); c.rotate(an + age * (4 + 9 * n2(i, 34)) * (i % 2 ? 1 : -1)); c.scale(z, z); sprite(c, 'l11scrap' + (i % 3), 130, 110, v.boil, (p) => { p.shape(([[[-44, -10], [-12, -34], [38, -20], [46, 12], [8, 30], [-34, 20]], [[-40, 14], [-26, -26], [10, -14], [44, -30], [34, 22], [-6, 14]], [[-20, -36], [22, -28], [14, 4], [30, 36], [-14, 30], [-32, 0]]] as P[][])[i % 3], { f: MINT, lw: 5 }); p.line([[-18, -8], [2, -14], [18, -8]], 6, '#fff'); }); c.restore(); } }
  },
  camera(race, q, dt) {
    const a = act(race); if (!a || a.scene === 'free' || a.scene === 'road') return false; const m = memo(race), b = a.body(race.me), k = (s: number) => 1 - Math.exp(-s * dt), w = m.W / 400, z = 0.6, S = w * z, low = 0.62;
    if (race.lost) { const slow = k(1.1); q.x += (race.me.x - q.x) * k(2); q.z += (1.02 - q.z) * slow; q.low += (0.5 - q.low) * k(1); q.y += (race.me.y - 24 - q.y) * k(1.1); return true; } // closer and closer, without a word
    // The dome sits right under the words, whatever the height of the screen; the camera only follows part of the stretch.
    const want = a.wall + DOME - (m.H * low - (Math.max(m.H * 0.232, 12 + 178 * w) + 160 * w)) / S, fast = a.scene === 'shock'; q.x += (a.mid - q.x) * k(5); q.z += (z - q.z) * k(4); q.low += (low - q.low) * k(4); q.y += (want + b.o * (fast ? 0.42 : 0.3) - q.y) * k(fast ? 6 : 7); return true;
  },
  quiet: (race) => !!act(race)?.brawl || !!race.lost,
  hud(b, race, stage) {
    const a = act(race); if (!a) return; const m = memo(race), age = race.t - a.since; if (m.bang === -2) m.bang = b.t; if (m.bang >= 0) boom(b, b.t - m.bang);
    if (a.scene === 'hush') alarm(b, age - 1.35, false, tr('LA CAPOTE', 'THE CONDOM'), tr('Personne n’est jamais ressorti d’ici.', 'Nobody has ever made it out of here.'));
    if (a.scene === 'fight' || a.scene === 'hush' && age > 3.6) fight(b, race, stage, a);
  },
  // ---- how it ends
  cover(b, race, age, how, stage) {
    const { c, W, H, k } = b; if (how === 'won') { b.text(ordinal(race.me.rank), 16 * k, b.top + 26 * k, 44 * k, { a: 'left', f: race.me.rank <= (stage.podium || 99) ? '#ffe45c' : '#ff8fa3' }); standings(b, race); if (stage.banner) b.text(stage.banner, W / 2, H * 0.31, 46 * k, { f: '#ffe45c', w: W - 40 }); return; }
    const night = ease((age - 4.7) / 1.5); c.globalAlpha = night; c.fillStyle = '#0c0618'; c.fillRect(0, 0, W, H); c.globalAlpha = ease((age - 5.4) / 1.1) * (1 - ease((age - 8.5) / 0.6) * 0.4); c.font = `700 ${23 * k}px ${BODY}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#efe7ff'; const l = bi(PHRASES[memo(race).phrase]).split(/(?<=[.]) /).flatMap((s) => lines(c, s, 320 * k)); l.forEach((s, i) => c.fillText(s, W / 2, H * 0.46 + (i - (l.length - 1) / 2) * 34 * k)); c.globalAlpha = 1;
  },
  lost: 9,
  grief: { n: ['Ici s’arrête le voyage', 'Here the journey ends'], d: [['Tout ce chemin appris par cœur, et personne pour le raconter.', 'All that way learned by heart, and nobody to tell.'], ['La lumière était juste là, de l’autre côté.', 'The light was right there, on the other side.'], ['À trois centièmes de millimètre près.', 'Three hundredths of a millimetre short.'], ['Tous ensemble, jusqu’au bout.', 'All together, to the very end.']] },
  // ---- what happens
  event(e, stage) {
    const race = stage.race!, a = act(race); if (!a) return false; const m = memo(race), me = race.me, mine = e.r === me, rivals = a.crew.filter((r) => r !== me), any = () => rivals[Math.floor(Math.random() * rivals.length)];
    switch (e.k) {
      case 'mood': { const z = race.stunts?.moods[e.a ?? 0], L = race.level; if (z?.look?.id === 's10.rub') { L.world.look = z.look; enterWorld(z.look.id); stage.flashIt('#1a0a26', 0.75); snd.rim(); audio.egg('urchin'); return true; } if (z?.look?.id === 's10.out') { L.world.look = z.look; enterWorld(z.look.id); return true; } return false; }
      case 'stroke': if (mine && a.scene === 'road' && me.y > a.rim) snd.echo(); return false;
      case 'mine:bump': snd.bump(); stage.burst(e.x, e.y + 26, 5, ['#fff', MINT], 200, 5); return true;
      case 'mine:shock': snd.sink(); stage.shake = 16; audio.fade(1.2); stage.burst(me.x, me.y + 30, 18, ['#fff', MINT], 420, 7); return true;
      case 'mine:peak': stage.shake = 9; return true;
      case 'mine:hush': snd.twang(); stage.shake = 26; stage.flashIt('#fff', 0.55); audio.fade(0.08); stage.burst(me.x, me.y + 30, 26, ['#fff', MINT, '#ffe45c'], 640, 8, 1); m.voice = []; m.talk = 1.5; return true;
      case 'mine:fight': audio.boss(); cry(tr('TOUS ENSEMBLE !', 'ALL TOGETHER!'), '#8ee06a'); m.next = 0; speak(rivals[0], TOGETHER[0]); return true;
      case 'mine:push': snd.push(e.a ?? 0); stage.shake = Math.max(stage.shake, 1.5 + Math.min(4, (e.a ?? 0) * 0.35)); if (Math.random() < 0.5) stage.burst(me.x, me.y + 28, 1, [PALE, '#fff'], 220, 5); return true;
      case 'mine:ram': { const p = e.a ?? 0; snd.ram(p); stage.shake = Math.max(stage.shake, 8 + 16 * p); stage.burst(me.x, me.y + 30, 8 + Math.round(18 * p), ['#fff', MINT, '#ffe45c'], 380 + 260 * p, 7, 1); return true; }
      case 'mine:phase': { const n = e.a ?? 1; snd.tear(n); stage.shake = 24; stage.flashIt(n > 1 ? '#fff6cf' : MINT, 0.7); stage.burst(me.x, me.y + 40, 34, [MINT, '#fff', '#ff7aa8'], 640, 9, 3); cry(n > 1 ? tr('ÇA PERCE !', 'IT’S TEARING!') : tr('LA COUTURE CRAQUE !', 'THE SEAM IS GOING!'), n > 1 ? '#ffe45c' : MINT); speak(any(), n > 1 ? TOGETHER[4] : TOGETHER[3]); return true; }
      case 'mine:last': snd.creak(); stage.shake = 10; stage.flashIt('#ffe45c', 0.35); speak(any(), ['Une dernière fois, tous ensemble !', 'One last time, all together!']); return true;
      case 'mine:free': m.pop = m.bang = -2; snd.bang(); stage.shake = 34; stage.flashIt('#fff', 1); audio.fade(0.05); audio.egg('guard'); audio.boss(); for (let i = 0; i < 40; i++) stage.confetti(); stage.burst(me.x, me.y + 60, 60, [MINT, '#fff', '#ffe45c', '#ff7aa8'], 900, 11, 3); m.voice = []; try { if (audio.prefs.haptics) navigator.vibrate?.([120, 40, 60, 30, 160]); } catch { /* not supported */ } return true;
      case 'mine:lost': case 'gameover': if (!m.gone) { m.gone = true; audio.fade(3.2); m.voice = []; m.beat = m.t; m.next = 0.5; } return true;
      case 'stretch': audio.fx.stretch(); return true;
      case 'transe': return a.scene === 'free' && race.t - a.since < 3;
      case 'land': if (mine && a.scene === 'free' && race.t - a.since < 5) { audio.fx.land(2); stage.shake = 18; stage.burst(me.x, me.y, 40, ['#fff', '#ffe45c', '#ff4fa0'], 620, 8, 1); return true; } return false;
      case 'stunned': return mine && a.scene !== 'road' && a.scene !== 'free';
      case 'reverse': if (mine && a.brawl) { snd.creak(); return true; } return false;
      case 'bosswarn': if (mine && a.scene === 'free' && race.duel.combo.length === 5 && race.duel.heat === 2 && race.duel.combo[0].m === 'charge') { if (!e.a) { m.hid = true; snd.creak(); stage.say(tr('Il avait gardé un bout de capote !', 'It had kept a piece of the condom!'), true); } } else if (m.hid) m.hid = false; return false;
      case 'bosslose': if (!mine) return a.brawl; if (m.hid) m.hid = false; if (!a.brawl) return false; snd.slap(); audio.fx.hit(0.4); stage.shake = 20; stage.flashIt('#ff4f6d', 0.5); stage.burst(me.x, me.y + 20, 20, [MINT, '#fff'], 480, 8); cry(e.s === 'back' ? tr('CLAC !', 'SNAP!') : e.s === 'goL' || e.s === 'goR' ? tr('PAF, LE PLI !', 'SLAPPED!') : tr('ELLE TIENT BON !', 'IT HOLDS!'), '#ff8fa3'); return true;
      case 'bossact': if (mine && a.brawl) { if (e.s === 'back' || e.s === 'goL' || e.s === 'goR') { snd.slap(); stage.shake = 13; } return true; } return false;
      case 'bossstep': case 'bosswin': if (!mine) return a.brawl; if (a.brawl) m.known[e.s as MoveKind] = (m.known[e.s as MoveKind] ?? 0) + 1; if (e.k === 'bosswin' && m.hid) { m.hid = false; snd.bang(); stage.shake = 26; stage.flashIt('#fff', 0.7); stage.burst(me.x, race.level.len, 40, [MINT, '#fff'], 700, 9, 3); stage.pop(tr('REPOP !', 'POP AGAIN!'), MINT, true); return true; } if (!a.brawl) return false;
        if (e.k === 'bosswin') { const n = e.a ?? 1; audio.fx.bosswin(); stage.shake = Math.max(stage.shake, 14); stage.flashIt('#fff', 0.35); stage.burst(me.x, me.y + 20, 22, ['#8ee06a', '#ffe45c', '#fff'], 520, 8, 1); if (!a.last && (!M.cry || m.t - M.cry.t > 0.2)) cry(n > 1 ? tr(`ENCHAÎNÉ ×${n} !`, `COMBO ×${n}!`) : tr('BÉLIER !', 'BATTERING RAM!'), '#8ee06a'); return true; }
        audio.fx.step(e.a ?? 1); if (e.s === 'back' || e.s === 'goL' || e.s === 'goR') audio.fx.whoosh(); stage.burst(me.x, me.y, 12, ['#8ee06a', '#fff'], 340, 6, 1); return true;
      case 'finish': return false;
    }
    return e.k.startsWith('mine:');
  },
  tick(race, stage, dt) {
    const a = act(race); if (!a) return; const m = memo(race); if (a.brawl) { stage.say('', true); audio.siege(a.scene === 'fight' ? a.phase : -1, race.me.rate, false); }
    if (a.scene === 'hush' || a.scene === 'fight') {
      if ((m.next -= dt) <= 0 && (a.scene === 'fight' || race.t - a.since > 0.7)) { m.next = 0.5 + 1 * (1 - a.energy) ** 1.4; m.beat = m.t; snd.heart(a.scene === 'hush' ? 0.9 : 0.55 + 0.55 * (1 - a.energy)); }
      if ((m.talk -= dt) <= 0) { m.talk = 2.4 + 1.6 * Math.random(); const l = a.crew.filter((r) => r !== race.me && r.stun <= 0), r = l[Math.floor(Math.random() * l.length)]; if (a.scene === 'hush') speak(r, race.t - a.since < 3 ? ['Euh…', 'Er…'] : TOGETHER[0]); else { const q = a.energy < 0.4 ? TIRED : TOGETHER; speak(r, q[Math.floor(Math.random() * q.length)]); } }
    }
    if (a.scene === 'free' && !m.free && m.pop >= 0 && m.t - m.pop > 1.15) { m.free = true; stage.pop(tr('LIBRES !', 'FREE!'), '#ffe45c', true); }
    if (a.scene === 'lost' && race.lost) {
      const age = race.t - race.lost.t; for (const r of race.racers) if (a.asleep(r) && !m.slept.has(r)) { m.slept.add(r); r.skin = { ...r.skin, pack: shutEyes(r.skin.pack) }; }
      if ((m.next -= dt) <= 0 && age < 4.6) { m.next = 1 + age * 0.32; m.beat = m.t; snd.heart(0.7 - age * 0.11); }
      const l = a.crew.filter((r) => r !== race.me); DYING.forEach((s, i) => { if (m.quietT <= i && age > [0.4, 1.5, 2.6][i]) { m.quietT = i + 1; const r = l.filter((q) => a.restAt(q) > age)[0] ?? l[l.length - 1]; m.voice = []; speak(r, s); } }); if (m.low === 0 && age > 3.4) { m.low = 1; snd.lullaby(); }
    }
  },
};
