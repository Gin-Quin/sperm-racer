// Inside the pool: three months of training, from the first roll call to the diploma.
import { n2 } from '../../shared/rng';
import { TINTS } from '../beast/kit';
import { tr } from '../i18n';
import { DISPLAY, dots, INK, Pen, sprite, type P } from '../draw/ink';
import { at, backdrop, clamp, ease, guy, lerp, PINK, pop, recruit, shake, span, tad, youngster, type Guy, type Shot, type Wear } from './cast';
import { M } from './marks';
import { goo, veil } from './valley';

const { sin, cos, PI, max, min, abs, floor } = Math;
const LILAC = '#d6c3f2', LILAC2 = '#c3abe8', DEEP = '#a98bd8', ACCENT = '#ffb3c8';
const words = (f: Shot, s: string, x: number, y: number, px: number, fill = '#fff', lw = px * 0.2) => { const c = f.c; c.font = `${px}px ${DISPLAY}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; if (lw) { c.lineWidth = lw; c.strokeStyle = INK; c.strokeText(s, x, y); } c.fillStyle = fill; c.fillText(s, x, y); };
const shade = (f: Shot, x: number, y: number, r: number) => { f.c.fillStyle = 'rgba(70,40,120,.2)'; f.c.beginPath(); f.c.ellipse(x, y, r, r * 0.15, 0, 0, 7); f.c.fill(); };
/** Somebody standing at (x, y), on a curled tail. */
const put = (f: Shot, x: number, y: number, s: number, o: Guy, rot = 0, turn = 1) => { shade(f, x + 20 * s * turn, y, 64 * s); f.c.save(); f.c.translate(x, y); f.c.rotate(rot); f.c.scale(s * turn, s); f.c.translate(0, -116); const p = new Pen(f.c, 3 + (o.col ?? 0), f.boil); p.lk = min(2.2, max(1, 0.75 * s ** -0.5)); guy(p, o, f.t + (o.col ?? 0)); f.c.restore(); };
const TONE = (i: number) => TINTS[i].a;
/** Milky air with a floor. */
function hall(f: Shot, fl: number, a = '#fffaf0', b = '#f0e2fa') {
  const { c, H, t } = f, p = new Pen(c, 8, f.boil);
  backdrop(f, `hall${fl}${a}`, (z) => { const c = z.c, p = new Pen(c, 8, 0), g = c.createLinearGradient(0, -H, 0, fl); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(-500, -H - 140, 1000, H * 2 + 280); c.fillStyle = dots('rgba(205,180,236,.35)', 2, 10); c.fillRect(-500, -H - 140, 1000, H * 2 + 280);
    p.shape([[-600, fl + 8], [-200, fl - 4], [-60, fl + 4], [80, fl - 3], [220, fl + 5], [600, fl], [600, H + 300], [-600, H + 300]], { f: LILAC, lw: 3.8 }); c.fillStyle = dots(LILAC2, 2.4, 10); c.fillRect(-500, fl + 9, 1000, H - fl + 160); p.line([[-600, fl + 18], [-200, fl + 7], [-60, fl + 15], [80, fl + 8], [220, fl + 16], [600, fl + 10]], 5, ACCENT); });
  for (let i = 0; i < 9; i++) { const u = (t * 0.07 + n2(i, 71)) % 1; p.blob((n2(i, 72) - 0.5) * 420, lerp(fl - 24, -H, u), 5 + n2(i, 73) * 13, 5 + n2(i, 73) * 13, { f: '#fff', s: '#d8c6ee', lw: 2, a: 0.7 }); }
}
function flag(p: Pen, x: number, y: number, h: number, col: string, t: number) { p.line([[x, y], [x, y - h]], 4.4); p.shape([[x, y - h], [x + 20, y - h + 5 + sin(t * 5) * 3], [x + 42, y - h + 1 + sin(t * 5 + 1) * 5], [x + 40, y - h + 25 + sin(t * 5 + 1) * 5], [x + 20, y - h + 28 + sin(t * 5) * 3], [x, y - h + 25]], { f: col, lw: 3.2 }); }
/** A target that looks like somebody we know. */
const eggOf = (p: Pen, x: number, y: number, r: number, face = true) => { p.blob(x, y, r, r, { f: '#ffe08a', dots: '#ffc04a', dr: 1.4, lw: 3.4 }); if (face) { for (const s of [-1, 1]) p.dot(x + s * r * 0.32, y - r * 0.05, r * 0.1); p.line([[x - r * 0.2, y + r * 0.34], [x, y + r * 0.26], [x + r * 0.2, y + r * 0.34]], 3); } };

// ------------------------------------------------------------------ the way down
/** A ledge growing out of one side. */
function ledge(f: Shot, y: number, side: number, w: number) { const p = new Pen(f.c, 40 + y, f.boil), X = (x: number) => side * (230 - x); const pts: P[] = [[X(-80), y - 12], [X(w * 0.4), y - 4], [X(w * 0.8), y + 3], [X(w), y + 13], [X(w * 0.86), y + 36], [X(w * 0.5), y + 58], [X(w * 0.15), y + 96], [X(-80), y + 140]]; const e = p.shape(pts, { f: LILAC, lw: 3.8, off: 0 }); p.clip(e, () => { f.c.fillStyle = dots(LILAC2, 2.4, 10); f.c.fillRect(-300, y - 20, 600, 170); p.line([[X(-80), y - 1], [X(w * 0.4), y + 8], [X(w * 0.8), y + 14], [X(w), y + 24]], 5, ACCENT); }); }
/** A squad crossing the pool behind its coach. */
function squad(f: Shot, y: number, dir: number, n: number, t0: number) { for (let i = 0; i < n; i++) { const x = dir * (-280 + ((f.t - t0) * 95 - i * 42)), z = y + sin(f.t * 2 + i * 0.7) * 9; if (abs(x) > 260) continue; at(f.c, x, z, i ? 0.72 : 1.05, dir * PI / 2 + sin(f.t * 3 + i) * 0.08, () => tad(f.c, i ? i + 2 : 7, f.t * 15 + i)); } }
export function descent(f: Shot) {
  const { c, t, H } = f, y = lerp(-470, 1010, ease(span(t, M.pool - 1.35, M.count - 0.25))), seen = span(t, M.pool - 1.1, M.pool + 0.3); goo(f, t * 0.42); const p = new Pen(c, 22, f.boil);
  c.save(); c.globalAlpha = seen; c.translate(0, -y);
  squad(f, -210, 1, 6, M.pool - 2.4); squad(f, 330, -1, 7, M.pool - 0.2); squad(f, 775, 1, 7, M.pool + 1);
  // Jumping through hoops, under a stopwatch.
  ledge(f, 80, -1, 290); for (const [x, k] of [[-90, 0], [-4, 1]] as const) { p.line([[x, 78], [x, 34]], 5); p.blob(x, 4, 17, 34, { s: k ? '#ff8f5a' : '#5fc3f0', lw: 8 }); p.blob(x, 4, 22, 39, { lw: 2.6 }); }
  for (let i = 0; i < 3; i++) { const u = (t * 0.5 + i / 3) % 1, x = lerp(-152, 66, u); at(c, x, 26 - abs(sin(u * PI * 2.6)) * 40, 0.27, cos(u * PI * 5.2) * -0.3 + 0.5, () => { p.lk = 1.6; guy(p, { col: [0, 7, 3][i], face: 'effort', tail: 'swim', phase: t * 16 + i, drive: 0.5 }, t); p.lk = 1; }); }
  put(f, -160, 84, 0.5, { col: 6, face: 'stern', look: [1, 0], wear: ['beard', 'specs'] });
  // Weights.
  ledge(f, 330, 1, 300); const lift = 0.5 + 0.5 * sin(t * 3.4); for (const [x, col, k] of [[-16, PINK, 0], [68, 3, 1]] as const) { const q = k ? 1 - lift : lift, hy = -62 - q * 86; put(f, x, 334, 0.42, { col, face: 'effort', sweat: true, arms: [[[-50, -4], [-66, hy * 0.5], [-52, hy]], [[50, -4], [66, hy * 0.5], [52, hy]]] }); at(c, x, 334 + (hy - 116) * 0.42, 0.42, 0, () => { p.line([[-96, 0], [96, 0]], 9); for (const s of [-1, 1]) p.blob(s * 98, 0, 20, 34, { f: '#5a4a8c', lw: 5 }); }); }
  put(f, 154, 332, 0.6, { col: 8, face: 'shout', look: [-1, 0], wear: ['cap', 'tache', 'whistle'] }, 0, -1);
  // The theory lesson.
  ledge(f, 590, -1, 300); at(c, -66, 498, 1, 0, () => { p.line([[-44, 40], [-54, 92]], 5); p.line([[44, 40], [54, 92]], 5); p.poly([[-68, -52], [68, -54], [69, 44], [-67, 46]], { f: '#2f5a4a', lw: 5 }); p.jit = 0.4; p.blob(26, -18, 21, 21, { s: '#fff', lw: 3 }); p.line([[-48, 26], [-34, 14], [-22, 22], [-8, 8], [3, -3]], 3, '#fff'); p.line([[-6, -5], [4, -4], [3, 6]], 3, '#fff'); c.fillStyle = '#ffe08a'; c.font = `13px ${DISPLAY}`; c.textAlign = 'center'; c.fillText(tr('LE BUT', 'THE GOAL'), 26, 24); p.jit = 0.7; });
  put(f, -160, 594, 0.52, { col: 12, face: 'stern', look: [1, 0], wear: ['specs', 'grad'], arms: [[[50, 0], [78, -20], [116, -46]]] }); for (const [x, col, face] of [[-34, 9, 'calm'], [8, 1, 'gasp'], [46, 5, 'smile']] as const) put(f, x, 600, 0.3, { col, face, look: [-0.8, -0.6] });
  // Boxing.
  ledge(f, 850, 1, 290); const hit = max(0, sin(t * 9)); p.line([[8, 640], [8 + hit * -12, 742]], 4); eggOf(p, 8 - hit * 16, 776, 36); put(f, 86, 856, 0.52, { col: PINK, face: 'effort', wear: ['band'], look: [-1, 0], arms: [[[-46, 6], [-74, 0], [-86 - hit * 44, -22]], [[-40, 18], [-66, 24], [-92 - max(0, -sin(t * 9)) * 40, 2]]] }); put(f, 164, 854, 0.46, { col: 6, face: 'stern', wear: ['cap', 'beard'], look: [-1, 0] });
  c.restore(); veil(f, '#fff6e6', 1 - span(t, M.pool - 1.4, M.pool - 0.9)); veil(f, '#fff6e6', span(t, M.count - 0.5, M.count - 0.2));
}

// ------------------------------------------------------------------ the line
/** Who stands in place `i` of row `r`. It never depends on how far they are: nobody may change face or colour while the camera backs away. */
const place = (i: number, r: number) => (((i + floor(n2(r + 9, 41) * RANK)) % RANK) + RANK) % RANK, who = (slot: number) => slot * 13;
/** A whole rank in one drawing, for those far away: the very same ones, only finer or coarser. */
export const RANK = 40, rank = (c: Shot['c'], fine: boolean) => sprite(c, `@rank${fine}`, RANK * GAP * 128, 250, 0, (p) => { for (let j = 0; j < RANK; j++) at(p.c, (j - (RANK - 1) / 2) * GAP * 128, 0, 1, 0, () => youngster(p.c, who(j), 0)); }, fine ? 0.15 : 0.06);
/** Rows, from the first one to the horizon, and how far apart everybody stands. */
const LANES = 58, GAP = 1.05, DEPTH = 2.7, FOG = 35;
export function line(f: Shot) {
  const { c, t, H } = f, s = t - M.count + 0.3, slide = ease(span(s, 0.4, 3.6)), up = ease(span(s, 2.6, 7.6)), hor = lerp(-H * 0.02, -H * 0.5, up);
  // The camera walks along the first ones, then backs away and climbs.
  const cx = lerp(-3.2, 7, slide) * (1 - up), cy = lerp(0.62, 15, up * up * 0.55 + up * 0.45), cz = lerp(-2.15, -11.5, up), F = 330;
  backdrop(f, 'flat1', (b) => { const c = b.c, g = c.createLinearGradient(0, -H, 0, hor + 40); g.addColorStop(0, '#fffaf0'); g.addColorStop(1, '#eadcf8'); c.fillStyle = g; c.fillRect(-300, -H - 140, 600, H * 2 + 280); c.fillStyle = dots('rgba(205,180,236,.35)', 2, 10); c.fillRect(-300, -H - 140, 600, H * 2 + 280); });
  c.fillStyle = LILAC; c.fillRect(-300, hor, 600, H * 2); const haze = c.createLinearGradient(0, hor, 0, hor + 170); haze.addColorStop(0, '#f6ecfd'); haze.addColorStop(1, 'rgba(214,195,242,0)'); c.fillStyle = haze; c.fillRect(-300, hor, 600, 170);
  const p = new Pen(c, 9, 0); p.line([[-300, hor], [300, hor]], 3, DEEP);
  // A lane painted on the floor under each row.
  for (let r = LANES; r >= -3; r--) { const z = r * DEPTH - cz, y = hor + ((cy + 0.95) * F) / z; if (z < 0.4 || y > H + 60) continue; c.globalAlpha = min(1, 26 / z); c.fillStyle = r % 2 ? '#e4d6f7' : ACCENT; const th = (F * 0.5) / z * min(1, cy / 4 + 0.12); c.fillRect(-300, y - th * 0.4, 600, th * 0.5); c.globalAlpha = 1; }
  for (let r = LANES; r >= -3; r--) {
    const z = r * DEPTH - cz; if (z < 0.5) continue;
    // The air between these rows and those behind: they fade little by little, and never all at once. Three rows at a time: fainter veils would add up to a wrong colour.
    if (z > FOG && r < LANES && r % 3 === 0) { c.globalAlpha = 1 - Math.exp(-min(DEPTH * 3, z - FOG) / 45); c.fillStyle = '#f6ecfd'; c.fillRect(-300, hor, 600, ((cy + 0.95) * F) / (z + DEPTH)); c.globalAlpha = 1; }
    const k = F / z, y = hor + cy * k, half = 215 / k + 1, size = k / 128;
    // Far away, a whole rank at a time.
    if (size < 0.1) { const w = RANK * GAP * k, first = (-place(0, r) * GAP + ((RANK - 1) / 2) * GAP - cx) * k; for (let x = first - Math.ceil((first + 240 + w / 2) / w) * w; x < 240 + w / 2; x += w) at(c, x, y, size, 0, () => rank(c, size > 0.04)); continue; }
    const jump = 0.16 * k * span(size, 0.1, 0.2);
    for (let i = floor((cx - half) / GAP); i <= (cx + half) / GAP; i++) { const x = (i * GAP - cx) * k, hop = max(0, sin(t * 7 - i * 0.55 - r * 1.7)) ** 6 * jump; if (abs(x) > 250 || y - 90 * size > H + 40) continue; at(c, x, y - hop, size, 0, () => recruit(c, who(place(i, r)), f.boil + (i & 1), size)); }
  }
  // Roll call: the one who inspects them all has only just begun.
  if (up < 0.6) { const z = -0.75 - cz, k = F / z, x = (lerp(-4.6, 6.6, span(s, 0, 4)) - cx) * k; if (z > 0.3) at(c, x, hor + (cy - 0.05) * k, k / 128, sin(t * 8) * 0.04, () => guy(new Pen(c, 77, f.boil), { col: 6, face: 'stern', look: [0.6, -0.3], wear: ['cap', 'tache', 'whistle'] }, t)); }
  veil(f, '#fff6e6', 1 - span(s, 0.05, 0.4));
}

// ------------------------------------------------------------------ drill
/** Push-ups, seen from the side. `u`: 0 is up, 1 is flat on the floor. */
function pushUp(f: Shot, x: number, y: number, s: number, u: number, o: Guy) {
  const { c, t } = f, by = -62 - 50 * (1 - u), p = new Pen(c, 5 + (o.col ?? 0), f.boil); shade(f, x + 60 * s, y, 130 * s); c.save(); c.translate(x, y); c.scale(s, s); p.lk = min(1.8, max(1, 0.8 * s ** -0.4));
  const tail: P[] = [[30, by + 14], [80, by * 0.72 + 10], [130, by * 0.4], [176, -10], [206, -6], [222, -22 - sin(t * 7) * 6]]; const col = o.col ?? PINK, body = (side: number) => p.limb([[side * 24, by + 30], [side * 24 - 26 - 22 * u, by * 0.5 + 8], [side * 26 - 6, -5]], 12, TONE(col), 3.4);
  p.ribbon(tail, (k) => 27 * (1 - k) ** 0.8 + 5, { f: TONE(col), lw: 4 }); body(1); c.save(); c.translate(0, by); c.rotate(-0.1 + u * 0.06); guy(p, { ...o, tail: 'none' }, t); c.restore(); body(-1); c.restore();
}
/** Words to grow up by. */
function banner(f: Shot, p: Pen, a: string, b: string) { const y = -f.H * 0.42, w = sin(f.t * 1.6) * 3; for (const q of [-1, 1]) p.line([[q * 146, y - 44], [q * 170, -f.H - 60]], 4); p.shape([[-162, y - 52], [0, y - 44 + w], [162, y - 52], [160, y + 48], [0, y + 60 + w], [-160, y + 48]], { f: '#ff5d6c', dots: '#ea4659', dr: 2, lw: 4.4 }); words(f, a, 0, y - 2.8 + w, 44, '#fff', 0); words(f, b, 0, y + 31.2 + w, 21, '#ffe45c', 0); }
export function pushUps(f: Shot) {
  const { c, t, s } = f, fl = 120, z = lerp(1.1, 1, ease(span(s, 0, 2.5))), down = t > M.raw + 2.45, u = down ? 1 : 0.5 - 0.5 * cos(t * 7.5 - 1); c.save(); c.translate(0, -34); c.scale(z * 1.08, z * 1.08); hall(f, fl - 70); const p = new Pen(c, 14, f.boil); banner(f, p, tr('FRÉTILLE', 'WIGGLE'), tr('OU RENTRE CHEZ TOI', 'OR GO HOME')); flag(p, -170, fl - 66, 120, '#ff8f5a', t); flag(p, 150, fl - 66, 150, '#5fc3f0', t + 1);
  for (let i = 0; i < 4; i++) pushUp(f, -165 + i * 104, fl - 20, 0.3, 0.5 - 0.5 * cos(t * 7.5 + 0.4), { col: [0, 7, 3, 9][i], face: 'effort', sweat: i === 2 });
  // Ours gives everything it has, which is four.
  const bump = down ? Math.exp(-(t - M.raw - 2.45) * 7) * 7 : 0; shake(f, bump); pushUp(f, -66, 268, 1.08, u, { col: PINK, face: down ? 'dizzy' : 'effort', sweat: true });
  const tap = max(0, sin(t * 7.5 - 1)) * 5; put(f, 104, 252 - tap * 0.5, 1.22, { col: 6, face: down ? 'stern' : 'shout', look: [-1, 0.9], wear: ['cap', 'tache', 'whistle'], arms: [[[-50, 10], [-84, 24], [-70, 52]], [[50, 10], [82, 28], [56, 52]]] }); if (!down && sin(t * 7.5 - 1) > 0.2) for (const a of [-0.5, 0, 0.5]) p.line([[30 - cos(a) * 12, 118 + sin(a) * 20], [30 - cos(a) * 34, 118 + sin(a) * 44]], 5, '#ff5d6c');
  c.restore();
}

/** Three months in three pictures: the course, the calendar, and those who run the place. */
export function drill(f: Shot) { if (f.t < M.pages) course(f); else if (f.t < M.stern - 0.05) calendar(f); else stern(f); }
function course(f: Shot) {
  const { c, t } = f, s = t - M.drill + 0.5, x0 = s * 330, fl = 96, p = new Pen(c, 15, f.boil); c.save(); c.scale(1.22, 1.22); c.translate(0, -26); hall(f, fl); eggOf(p, 140 - s * 26, -118, 62); p.line([[140 - s * 26, -56], [140 - s * 26, fl]], 6);
  for (let i = 0; i < 7; i++) { const x = ((i * 150 - x0 * 0.35 + 9000) % 1050) - 420; flag(p, x, fl + 2, 90 + (i % 3) * 26, ['#ff8f5a', '#5fc3f0', '#ffc93c', '#ff7aa8'][i % 4], t + i); }
  const every = 260, jumpAt = (x: number) => { const d = ((x % every) + every) % every, u = (d - every / 2) / 92; return abs(u) < 1 ? (1 - u * u) * 104 : 0; };
  for (let i = -1; i < 4; i++) { const k = floor(x0 / every) + i, x = k * every + every / 2 - x0 - 40; if (abs(x) > 300) continue; if (k % 2) { for (const y of [fl + 66, fl + 34, fl + 4]) p.limb([[x - 34, y], [x + 34, y - 2]], 12, y === fl + 34 ? '#fff' : '#ff5d6c', 3); for (const q of [-34, 34]) p.line([[x + q, fl + 84], [x + q, fl - 10]], 6); } else { p.shape([[x - 60, fl + 84], [x - 30, fl + 70], [x, fl + 76], [x + 32, fl + 69], [x + 60, fl + 84], [x, fl + 98]], { f: '#7fcf5a', lw: 3.6 }); for (let j = 0; j < 3; j++) p.blob(x - 28 + j * 28, fl + 72 - abs(sin(t * 4 + j)) * 13, 6, 6, { f: '#c5f29a', lw: 2.4 }); } }
  for (const [dx, col, sc, i] of [[-150, 3, 0.62, 2], [112, 7, 0.62, 1], [-22, PINK, 0.86, 0]] as const) { const j = jumpAt(x0 + dx + 40) * (i ? 0.92 : 1), up = jumpAt(x0 + dx + 62) - jumpAt(x0 + dx + 18); shade(f, dx, fl + 90, 50 * sc); at(c, dx, fl + 62 - j - 46 * sc, sc, 1.05 - clamp(up / 90, -1, 1) * 0.55, () => { c.save(); guy(p, { col, tail: 'swim', phase: t * 20 + i, drive: 0.7, face: 'calm' }, t); c.restore(); }); at(c, dx, fl + 62 - j - 46 * sc, sc, 0, () => { guy(p, { col, tail: 'none', face: j > 30 ? 'gasp' : 'effort', look: [0.9, 0], wear: i ? [] : ['band'], sweat: !i }, t); }); }
  for (let i = 0; i < 7; i++) { const y = -180 + i * 46, x = 260 - ((t * 900 + i * 173) % 620); p.line([[x, y], [x + 70, y]], 3.4, '#fff'); } c.restore();
}
/** How far into the ninety days, from 0 to 1. */
export const dayAt = (t: number) => { const u = span(t, M.pages + 0.3, M.months); return u * u * (1.6 - 0.6 * u); };
function calendar(f: Shot) {
  // The first days are long, then they fly, and the last one falls on "mois".
  const { c, t } = f, s = t - M.pages, u = dayAt(t), day = 1 + floor(u * 89), fly = sin(span(t, M.pages + 0.2, M.months + 0.1) * PI), last = pop(span(t, M.months, M.months + 0.3)), p = new Pen(c, 3, f.boil); hall(f, 150, '#ffe9f0', '#ffd3e0'); shake(f, 1.2 * fly); c.save(); c.translate(0, -50);
  if (day > 1 && day < 90) for (let i = 0; i < 9; i++) { const q = (s * 1.5 + i / 9) % 1, a = -0.9 + n2(i, 5) * 1.8; at(c, sin(a) * 260 * q, -30 - 210 * q * cos(a) + 330 * q * q, 0.9 - q * 0.3, a * q * 5, () => { c.globalAlpha = 1 - q; p.poly([[-92, -84], [92, -84], [92, 84], [-92, 84]], { f: '#fff', lw: 4 }); words(f, String(1 + ((day + i * 7) % 90)), 0, 10, 80, '#cdbbe4', 0); c.globalAlpha = 1; }); }
  at(c, 0, -30, 1.25 + sin(s * 40) * 0.012 * fly + (day === 90 ? 0.12 * sin(clamp(last) * PI) : 0), sin(s * 30) * 0.02 * fly, () => { p.poly([[-92, -92], [92, -94], [94, 88], [-91, 90]], { f: '#fff', lw: 5 }); p.poly([[-92, -92], [92, -94], [92, -56], [-92, -54]], { f: '#ff5d6c', lw: 5 }); for (const x of [-48, 48]) p.limb([[x, -106], [x, -80]], 7, '#c3cad8', 2.8); words(f, tr('JOUR', 'DAY'), 0, -73, 27, '#fff', 0); words(f, String(day), 0, 22, 104, '#41346b', 0); if (day === 90) { p.jit = 0; p.blob(0, 18, 84 * last, 52 * last, { s: '#ff5d6c', lw: 7, rot: -0.08 }); p.jit = 0.7; } });
  c.restore(); const grow = 0.5 + u * 0.55; put(f, 0, 296, grow, { col: PINK, face: day === 90 ? 'proud' : 'effort', wear: u > 0.45 ? ['band'] : [], sweat: day < 90, arms: [[[-50, 0], [-80, -20], [-66, -56]], [[50, 0], [80, -20], [66, -56]]] });
}
function stern(f: Shot) {
  const { c, t, H } = f, s = t - M.stern + 0.05, up = ease(span(s, 0, 1.7)), p = new Pen(c, 6, f.boil), yell = t > M.stern + 1.25; backdrop(f, 'flat2', (b) => { const c = b.c, g = c.createLinearGradient(0, -H, 0, H); g.addColorStop(0, '#5a3f94'); g.addColorStop(1, '#ff8f7a'); c.fillStyle = g; c.fillRect(-300, -H - 140, 600, H * 2 + 280); c.fillStyle = dots('rgba(255,220,160,.22)', 2.4, 10); c.fillRect(-300, -H - 140, 600, H * 2 + 280); });
  c.save(); c.globalAlpha = 0.22; c.fillStyle = '#ffe9a8'; c.beginPath(); for (let i = 0; i < 12; i++) { const a = t * 0.1 + (i / 12) * PI * 2; c.moveTo(0, 60); c.lineTo(cos(a) * 900, 60 + sin(a) * 900); c.lineTo(cos(a + 0.26) * 900, 60 + sin(a + 0.26) * 900); } c.fill(); c.restore(); if (yell) shake(f, 4 * Math.exp(-(t - M.stern - 1.25) * 1.4)); c.save(); c.translate(0, lerp(-110, 40, up)); c.scale(1.12, 1.12);
  const who: [number, number, number, number, Wear[]][] = [[-118, 40, 1.05, 8, ['beard', 'brows']], [120, 34, 1.05, 12, ['specs', 'tache', 'medal']], [0, 104, 1.5, 6, ['cap', 'tache', 'whistle']]]; for (const [i, [x, y, k, col, wear]] of who.entries()) at(c, x, y + sin(t * 2 + i) * 2, k, 0, () => { guy(p, { col, face: yell && i === 2 ? 'shout' : 'stern', look: [0, 0.7], wear, arms: i === 2 ? [] : undefined, tail: 'swim', phase: t * 2, drive: 0.1 }, t); });
  c.restore(); if (yell) { at(c, 0, -190, pop(span(t, M.stern + 1.25, M.stern + 1.5)) * (1 + sin(t * 50) * 0.02), -0.07, () => words(f, tr('PLUS VITE !', 'FASTER!'), 0, 0, 58, '#ffe45c')); }
}

// ------------------------------------------------------------------ the rite
export function samurai(f: Shot) {
  const { c, t, H, s } = f, p = new Pen(c, 19, f.boil), z = lerp(1, 1.14, ease(span(s, 0, 4.4))), bow = ease(span(t, M.samurai + 0.5, M.samurai + 1.5)) - ease(span(t, M.samurai + 3.1, M.samurai + 3.9)) * 0.75; c.save(); c.scale(z, z);
  backdrop(f, 'flat3', (b) => { const c = b.c, g = c.createLinearGradient(0, -H, 0, 150); g.addColorStop(0, '#ffcf9a'); g.addColorStop(1, '#ff9a86'); c.fillStyle = g; c.fillRect(-300, -H - 140, 600, H * 2 + 280); c.fillStyle = dots('rgba(255,240,200,.3)', 2.2, 10); c.fillRect(-300, -H - 140, 600, H * 2 + 280); });
  p.blob(0, -84, 128, 128, { f: '#e8364f', dots: '#d3243f', dr: 2.2, lw: 4, n: 16, w: 0.01 });
  // Paper walls, and a scroll that tells what all this is for.
  for (const q of [-1, 1]) { p.poly([[q * 300, -H - 30], [q * 136, -H - 30], [q * 136, 150], [q * 300, 150]], { f: '#fff3df', lw: 4.4 }); for (let i = 0; i < 7; i++) p.line([[q * 136, -H + i * 92], [q * 300, -H + i * 92]], 4, '#8a5a3c'); p.line([[q * 168, -H - 30], [q * 168, 150]], 4, '#8a5a3c'); p.line([[q * 136, -H - 30], [q * 136, 150]], 8, '#6b3f2a'); }
  at(c, 0, -122, 1, 0, () => { p.poly([[-34, -78], [34, -78], [34, 74], [-34, 74]], { f: '#fff6e6', lw: 3.6 }); for (const y of [-80, 76]) p.limb([[-42, y], [42, y]], 7, '#8a5a3c', 2.8); for (let i = 0; i < 9; i++) { const a = i * 0.78 + t * 0.9, y = -60 + i * 15; p.line([[sin(a) * 19, y], [-sin(a) * 19, y]], 2.6, ['#ff5d6c', '#4aa8ff', '#ffc93c', '#4fd08a'][i % 4]); p.dot(sin(a) * 19, y, 4.4); p.dot(-sin(a) * 19, y, 4.4); } });
  p.poly([[-400, 150], [400, 150], [600, H + 100], [-600, H + 100]], { f: '#d9a468', lw: 4.4 }); for (let i = -4; i <= 4; i++) p.line([[i * 62, 150], [i * 130, H + 60]], 2.6, '#b9834a');
  for (const q of [-1, 1]) at(c, q * 158, 190, 1, 0, () => { p.limb([[0, 0], [0, -40]], 13, '#fff3df', 3); const w = sin(t * 13 + q) * 2; p.shape([[0, -76], [8, -58 + w], [6, -46], [0, -43], [-6, -46], [-8, -58 - w]], { f: '#ffc93c', lw: 2.8 }); });
  // The master, whose sword is not for show, and the pupil, who bows very low.
  shade(f, 74, 236, 90); p.blob(74, 232, 78, 17, { f: '#a06cf0', dots: '#8a55dc', lw: 4 }); at(c, 74, 142 + sin(t * 1.6) * 2, 1.12, -0.02, () => guy(p, { col: 8, face: 'asleep', tail: 'none', wear: ['beard', 'brows', 'topknot'], arms: [] }, t));
  const up = ease(span(t, M.samurai + 1.7, M.samurai + 2.5)); at(c, 12 - up * 22, 176 - up * 44, 1, -0.32 * up - 0.06, () => { p.limb([[62, 26 + up * 26], [34, 14 + up * 14], [4, 0]], 12, TONE(8), 3.4); p.shape([[-8, -5], [-70, -13], [-134, -8], [-150, 0], [-134, 1], [-70, -2], [-8, 6]], { f: '#e9eef8', lw: 3.4 }); p.limb([[-10, -9], [-10, 9]], 5, '#ffc93c', 2.6); p.limb([[-6, 0], [30, 0]], 8, '#41346b', 2.8); const gl = span(t, M.samurai + 2.35, M.samurai + 2.85); if (gl > 0 && gl < 1) p.star(-120, -6, 34 * sin(gl * PI), { f: '#fff', s: false, n: 4, in: 0.14 }); });
  shade(f, -86, 258, 74); c.save(); c.translate(-96, 256); c.rotate(bow * 0.62); c.scale(0.86, 0.86); c.translate(0, -116 + bow * 26); guy(p, { col: PINK, face: bow > 0.4 ? 'asleep' : 'proud', look: [0.8, 0.2 + bow * 0.5], wear: ['band'], arms: [[[-42, 20], [-26, 46], [4, 40]], [[44, 18], [36, 46], [8, 40]]] }, t); c.restore();
  for (let i = 0; i < 16; i++) { const u = (t * 0.16 + n2(i, 31)) % 1, x = lerp(220, -240, u) + n2(i, 32) * 160 - 60, y = lerp(-H, 330, u) + sin(t * 2 + i) * 14; p.shape([[x - 7, y], [x, y - 4], [x + 8, y + 1], [x, y + 5]], { f: i % 2 ? '#ffb7cf' : '#ffd6e4', lw: 2, a: 0.95 }); }
  c.restore();
}

// ------------------------------------------------------------------ the diploma
export function diploma(f: Shot) {
  const { c, t, H, s } = f, p = new Pen(c, 23, f.boil), near = ease(span(t, M.ripe + 3.4, M.ready - 0.05)), z = lerp(1, 1.5, near), up = pop(span(t, M.ripe - 0.1, M.ripe + 0.5)), cheer = span(t, M.ripe + 0.5, M.ripe + 1); c.save(); c.scale(z, z); c.translate(0, near * 24);
  backdrop(f, 'flat4', (b) => { const c = b.c, g = c.createLinearGradient(0, -H, 0, 160); g.addColorStop(0, '#4a3490'); g.addColorStop(1, '#a06cf0'); c.fillStyle = g; c.fillRect(-300, -H - 140, 600, H * 2 + 280); c.fillStyle = dots('rgba(255,255,255,.12)', 2.2, 10); c.fillRect(-300, -H - 140, 600, H * 2 + 280); });
  c.save(); c.globalAlpha = 0.25; c.fillStyle = '#ffe9a8'; for (const q of [-1, 1]) { const a = q * 0.35 + sin(t * 1.4 + q) * 0.12; c.beginPath(); c.moveTo(q * 170, -H - 20); c.lineTo(q * 170 - sin(a) * 700 - 90, 200); c.lineTo(q * 170 - sin(a) * 700 + 90, 200); c.fill(); } c.restore();
  for (const q of [-1, 1]) for (let i = 0; i < 3; i++) p.shape([[q * 300, -H - 40], [q * (150 - i * -26), -H - 40], [q * (146 + i * 26) + sin(t + i) * 3, 0], [q * (156 + i * 26), 170], [q * 300, 170]], { f: i % 2 ? '#e8364f' : '#ff5d6c', lw: 4 });
  // Banner, and the professors who no longer hide their feelings.
  at(c, 0, -205, 1, 0, () => { p.shape([[-138, -30], [0, -16], [138, -30], [142, 18], [0, 32], [-142, 18]], { f: '#ffc93c', lw: 4.4 }); words(f, tr('PROMO 90 JOURS', '90-DAY GRADUATES'), 0, 8, 24, '#41346b', 0); });
  p.shape([[-300, 140], [0, 128], [300, 140], [300, H + 100], [-300, H + 100]], { f: '#c98a5a', dots: '#b5764a', dr: 2.2, lw: 4.4 });
  put(f, -122, 156, 0.7, { col: 6, face: 'bliss', wear: ['cap', 'tache'], sweat: true, look: [0.7, -0.2] }); put(f, 124, 156, 0.7, { col: 8, face: 'bliss', wear: ['beard', 'brows'], look: [-0.7, -0.2] }, 0, -1);
  p.poly([[-62, 118], [62, 118], [70, 176], [-70, 176]], { f: '#ffc93c', lw: 4.4 }); const jump = near ? 0 : abs(sin(t * 5)) * 16 * cheer; at(c, 0, 120 - jump, 1.02 * up, 0, () => { c.translate(0, -116); guy(p, { col: PINK, face: 'proud', wear: ['grad', 'medal'], arms: [[[-48, 4], [-82, -16], [-88, -58]], [[48, 4], [82, -16], [90, -56]]] }, t); at(c, 94, -66, 1, 0.5, () => { p.limb([[-26, 0], [26, 0]], 15, '#fff6e6', 3.4); p.limb([[0, -8], [0, 8]], 5, '#e8364f', 2.4); }); });
  // The crowd, and its hats.
  for (let i = 0; i < 9; i++) { const u = (t * 0.55 + n2(i, 41)) % 1, x = (i - 4) * 48; if (cheer > 0.1) at(c, x + sin(i * 9) * 16, 200 - sin(u * PI) * (250 + n2(i, 42) * 90), 0.36, u * 9 + i, () => { p.poly([[-68, 0], [0, -26], [68, 0], [0, 26]], { f: '#41346b', lw: 5 }); p.dot(0, 0, 6, '#ffc93c'); }); }
  for (let r = 0; r < 3; r++) for (let i = 0; i < 6 - (r & 1); i++) { const k = 0.6 + r * 0.14, x = (i - (5 - (r & 1)) / 2) * 84, y = 268 + r * 62, h = abs(sin(t * 6 + i * 1.3 + r)) * 22 * cheer; at(c, x, y - h, k, sin(t * 6 + i) * 0.06, () => guy(p, { col: [0, 7, 3, 9, 1, 5, 12, 6][(i * 3 + r * 2) % 8], tail: 'none', face: (i + r) % 3 ? 'smile' : 'stars', look: [-x / 260, -0.9], wear: (i * 5 + r) % 4 === 0 ? ['cap'] : (i + r) % 4 === 1 ? ['grad'] : [], arms: [[[-48, 0], [-74, -30], [-64, -78]], [[48, 0], [74, -30], [64, -78]]] }, t)); }
  if (cheer > 0) for (let i = 0; i < 46; i++) { const u = (t * 0.34 + n2(i, 51)) % 1; at(c, (n2(i, 52) - 0.5) * 420 + sin(t * 2 + i) * 14, lerp(-H - 10, H, u), 1, t * 4 + i, () => { c.fillStyle = ['#ff5d6c', '#4aa8ff', '#ffc93c', '#4fd08a', '#fff'][i % 5]; c.fillRect(-5, -2.6 * abs(cos(t * 6 + i)) - 1, 10, 5.2 * abs(cos(t * 6 + i)) + 2); }); }
  c.restore(); veil(f, '#fff', 1 - span(s, 0, 0.35));
}
/** Straight into the lens, perfectly innocent, up to the word that is not. */
export function sly(f: Shot) {
  const { c, t, H, s } = f, p = new Pen(c, 23, f.boil), z = lerp(1.9, 3.1, ease(span(s, 0, 1.9))) + 0.25 * pop(span(t, M.sly, M.sly + 0.3)), knows = t > M.sly; backdrop(f, 'flat5', (b) => { const c = b.c, g = c.createRadialGradient(0, 0, 20, 0, 0, H); g.addColorStop(0, '#ff9ec4'); g.addColorStop(1, '#a03f8f'); c.fillStyle = g; c.fillRect(-300, -H - 140, 600, H * 2 + 280); c.fillStyle = dots('rgba(255,255,255,.16)', 2.4, 10); c.fillRect(-300, -H - 140, 600, H * 2 + 280); });
  c.save(); c.globalAlpha = 0.2; c.fillStyle = '#fff'; c.beginPath(); for (let i = 0; i < 14; i++) { const a = t * 0.3 + (i / 14) * PI * 2; c.moveTo(0, 0); c.lineTo(cos(a) * 900, sin(a) * 900); c.lineTo(cos(a + 0.2) * 900, sin(a + 0.2) * 900); } c.fill(); c.restore();
  at(c, 0, lerp(30, 24, s), z, -0.08 * ease(span(t, M.sly, M.sly + 0.35)), () => { guy(p, { col: PINK, face: knows ? 'sly' : 'calm', tail: 'none', wear: ['grad'], blush: knows, look: [0, 0] }, 1); });
  veil(f, '#fff6e6', span(t, M.love - 1.05, M.love - 0.78));
}
