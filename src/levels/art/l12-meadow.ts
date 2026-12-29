// Level 12, the very last picture: a splat, a tiny puddle at the foot of a daisy, and a single step back, from a tenth of a millimetre to the whole meadow. Josiane is lying there, a long way from the puddle, looking at the sky.
// Sizes are in units of the final picture (400 across the screen). Whatever is close to the puddle has its own scale, so that ink stays ink at any distance.
import { n2 } from '../../../shared/rng';
import * as audio from '../../audio';
import type { Board } from '../../draw/siege';
import { dots, Pen, sprite, type C2, type P } from '../../draw/ink';
import { drawSwimmer } from '../../draw/swimmer';
import { gazeOn } from '../../intro/cast';
import { ordinal, tr } from '../../i18n';
import type { Race, Racer } from '../../race';
import { bell, butterfly, clamp, ease, GRASS, josiane, lerp, LYING, pad, prepare as sky, sheet, span } from './l12-flight';

const { min, max, abs, sin, cos, exp, log, PI, floor } = Math;
/** How long all of it lasts, in seconds; when the step back begins and ends; how close it starts. */
export const SHOW = 11.4; const BACK = 0.75, STILL = 8.1, CLOSE = 620;
/** Where the puddle is in the final picture, the height as a share of half the screen. */
const PX = 122, PY = 0.7;
const MILK = { f: '#fffaf0', s: '#cdbbe4' };
/** How close we are, `age` seconds after the splat. One movement, slow to start and slow to stop. */
const zoom = (age: number) => { const u = span(age, BACK, STILL), e = lerp(ease(u), u, 0.45 * sin(PI * clamp(u * 1.15))); return exp(log(CLOSE) * (1 - e)); };

// ------------------------------------------------------------------ what stands around
function far(H: number) {
  const h = H + 120; return sheet(`meadow${Math.round(H)}`, 540 * 2, Math.ceil(h * 2) * 2, (c) => {
    c.scale(2, 2); c.translate(270, h); const p = new Pen(c, 12, 0), HOR = -58, g = c.createLinearGradient(0, -H, 0, HOR); g.addColorStop(0, '#63c5f2'); g.addColorStop(0.6, '#a9e4f5'); g.addColorStop(1, '#fff0c4'); c.fillStyle = g; c.fillRect(-300, -h, 600, h + HOR + 60); c.fillStyle = dots('rgba(255,255,255,.35)', 1.8, 9); c.fillRect(-300, -h, 600, h + HOR);
    p.shape([[-1000, 40], [-260, HOR - 26], [-150, HOR - 40], [-30, HOR - 6], [70, HOR - 48], [180, HOR - 30], [1000, 30], [1000, 200], [-1000, 200]], { f: '#a6dba0', dots: '#8fcf8c', dr: 2, lw: 3.4 });
    for (const [x, y, s, f, d] of [[132, HOR + 2, 0.72, '#ff9ec4', '#ff7fb0'], [182, HOR + 10, 0.95, '#ffc06a', '#ffa648'], [-176, HOR + 6, 0.8, '#ff9ec4', '#ff7fb0']] as const) { c.save(); c.translate(x, y); c.scale(s, s); p.ribbon([[0, 0], [3, -40], [0, -78]], (u) => 15 * (1 - u * 0.45), { f: '#b98ad0', lw: 3 }); p.blob(0, -106, 56, 50, { f, dots: d, dr: 2, lw: 3.4, n: 12, w: 0.07 }); p.blob(-22, -126, 11, 7, { f: '#fff', s: false, a: 0.7, rot: -0.5 }); c.restore(); }
    p.shape([[-1000, 30], [-220, -12], [-90, 4], [60, -8], [220, 6], [1000, 30], [1000, h + 200], [-1000, h + 200]], { f: GRASS, lw: 3.6 }); c.fillStyle = dots('#6dbf6c', 2, 9); c.fillRect(-1000, 26, 2000, h);
    for (let i = 0; i < 30; i++) { const x = (n2(i, 5) - 0.5) * 460, y = 34 + n2(i, 6) * (H - 30), s = 0.5 + y / 420; if (Math.hypot(x - PX, y - H * PY) < 92) continue; /* drawn on its own, from much closer */ c.save(); c.translate(x, y); c.scale(s, s); if (i % 3) p.line([[-6, 0], [-4, -9], [0, 0], [2, -12], [6, 0]], 2.4, '#4f9d55'); else { const q = ['#fff', '#ffc93c', '#ff9ec4'][floor((i % 9) / 3)]; for (let j = 0; j < 5; j++) p.dot(cos(j * 1.257) * 4.6, -8 + sin(j * 1.257) * 4.6, 3.3, q); p.dot(0, -8, 2.6, '#ff8f3a'); } c.restore(); }
  });
}
/** The daisy, 100 units tall, its foot at (0, 0). */
function daisy(c: C2, t: number, lw: number) {
  const p = new Pen(c, 8, 0), s = sin(t * 1.1) * 1.6; p.jit = 0.1;
  for (const [a, l] of [[-0.9, 26], [0.75, 30], [-0.3, 20], [1.25, 22]] as const) p.shape([[0, 1], [sin(a) * l * 0.45 - 4, -cos(a) * l * 0.62 + 1], [sin(a) * l, -cos(a) * l * 0.8], [sin(a) * l * 0.55 + 4, -cos(a) * l * 0.34]], { f: '#4fb56a', s: '#2b6b48', lw });
  p.ribbon([[0, 0], [-1.5, -28], [2, -54], [5 + s, -80]], () => 4.6, { f: '#57bf72', s: '#2b6b48', lw }); c.save(); c.translate(5 + s, -82); c.rotate(0.12 + s * 0.02); c.scale(1, 0.86);
  for (let i = 0; i < 14; i++) { const a = (i / 14) * PI * 2 + 0.1; p.blob(cos(a) * 16, sin(a) * 16, 9.4, 4.6, { f: i % 2 ? '#fff' : '#fbf4ff', lw: lw * 0.85, rot: a }); } p.blob(0, 0, 8.6, 8.6, { f: '#ffc93c', dots: '#f09c22', dr: 1, lw }); c.restore();
}
/** A blade of grass, 100 units tall. */
const blade = (c: C2, i: number, w: number, bend: number, f: string, lw: number) => { const p = new Pen(c, i, 0); p.jit = 0; p.ribbon([[0, 4], [bend * 0.08, -28], [bend * 0.4, -66], [bend, -100]], (u) => w * (1 - u) ** 0.7 + 0.3, { f, s: '#2b6b48', lw }); p.line([[0, 0], [bend * 0.1, -28], [bend * 0.38, -62], [bend * 0.8, -88]], w * 0.09, 'rgba(255,255,255,.35)'); };
/** An ant on an errand, 100 units long, going right. */
function ant(p: Pen, t: number) {
  for (const s of [0, 1]) for (let i = 0; i < 3; i++) { const g = t * 16 + i * 2.1 + s * PI, x = -10 + i * 12; p.line([[x, -14], [x - 9 + i * 8 + cos(g) * 5, -22 - s * 3], [x - 14 + i * 13 + cos(g) * 9, min(0, -max(0, sin(g)) * 7)]], 3.6, s ? '#7c3a24' : '#5a2616'); }
  p.blob(-31, -20, 19, 13, { f: '#a8482c', dots: '#8b3820', lw: 3 }); p.blob(-4, -18, 11, 8, { f: '#b9553a', lw: 3 }); p.blob(20, -23, 14, 12.5, { f: '#b9553a', lw: 3 });
  for (const d of [0, 6]) p.line([[24 + d, -34], [30 + d, -46], [39 + d + sin(t * 9 + d) * 2, -48]], 2.6); for (const x of [19, 28]) { p.blob(x, -26, 4.4, 5, { f: '#fff', lw: 1.8 }); p.dot(x + 1.6, -25, 2); } p.line([[20, -16], [25, -14], [30, -17]], 2.4);
  p.poly([[-6, -36], [20, -40], [24, -58], [0, -62], [-12, -50]], { f: '#ffe9b8', lw: 3 }); p.dot(4, -50, 1.8, '#e2bd74'); p.dot(13, -46, 1.8, '#e2bd74'); p.line([[2, -36], [8, -28]], 3, '#5a2616'); // a crumb: somebody has had a picnic here
}
/** Head out of the puddle, 100 units being about its width. `s`: seconds since it landed. */
function puddle(c: C2, r: Racer, s: number, t: number, boil: number, me: boolean) {
  const p = new Pen(c, 40 + r.id.length, boil, undefined, 0.4), grow = 1 + 0.5 * exp(-s * 5) * cos(s * 19), pts = (k: number): P[] => Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * PI * 2, q = 1 + (n2(i, 31 + r.id.length) - 0.5) * 0.34; return [cos(a) * 56 * k * q * grow, sin(a) * 17 * k * q * (2 - grow)] as P; });
  c.fillStyle = 'rgba(32,18,63,.16)'; c.beginPath(); c.ellipse(4, 6, 62 * grow, 19, 0, 0, 7); c.fill(); p.shape(pts(1), { ...MILK, lw: 3.4 }); for (const [x, y, q] of [[-74, 9, 6], [70, -9, 5], [82, 12, 3.4]] as const) p.blob(x * min(1, s * 4), y, q, q * 0.6, { ...MILK, lw: 2.4 });
  const up = ease(span(s, 0.5, 0.95)) * (1 + 0.12 * sin(span(s, 0.95, 1.5) * PI * 3) * (1 - span(s, 0.95, 1.5))), o = (s * 0.8) % 1; if (s > 0.9) { c.globalAlpha *= 1; p.line(Array.from({ length: 9 }, (_, i) => [cos((i / 8) * PI * 2) * (22 + 26 * o), sin((i / 8) * PI * 2) * (6 + 8 * o)] as P), 2 * (1 - o) + 0.2, '#d9c9ea'); }
  if (up > 0.02) { c.save(); c.beginPath(); c.rect(-90, -160, 180, 163); c.clip(); c.translate(0, 30 - 42 * up); c.rotate(sin(t * 3) * 0.1); c.scale(1.5, 1.5); drawSwimmer(c, { skin: r.skin, genome: r.genome, phase: t * 4, drive: 0.2, mood: 'happy', t, boil, star: me }); c.restore(); p.shape([[-40, 1], [-16, -4], [0, -1], [17, -4], [40, 1], [26, 9], [0, 12], [-26, 9]], { f: MILK.f, s: false }); p.line([[-34, 2], [-14, -3], [0, 0], [15, -3], [34, 2]], 2.4, MILK.s); }
  if (s > 0.8 && s < 6) for (let i = 0; i < 4; i++) { const a = t * 3.4 + (i / 4) * PI * 2; p.star(cos(a) * 42, -62 + sin(a) * 10, 8 + sin(a) * 2, { f: '#ffc93c', lw: 2.4, rot: a }); }
  if (s < 0.75) for (let i = 0; i < 12; i++) { const u = s / (0.45 + n2(i, 9) * 0.3); if (u > 1) continue; const a = -PI / 2 + (i - 5.5) * 0.24; p.blob(cos(a) * 150 * u, sin(a) * 170 * u + 190 * u * u, 9 * (1 - u * 0.6), 11 * (1 - u * 0.6), { ...MILK, lw: 2.6 }); }
}

export function landing(b: Board, race: Race, age: number) {
  const { c, W, H, k, t, boil } = b, hh = H / 2 / k, Z = zoom(age), me = race.me, px = PX, py = hh * PY, g = Z ** -0.55, ax = lerp(-6, px, g), ay = lerp(46, py, g), J = { x: -34, y: min(110, hh * 0.36 - 69) };
  c.save(); c.translate(W / 2, H / 2); c.scale(k, k); const jolt = exp(-age * 9) * sin(age * 70) * 14; c.translate(0, jolt);
  /** Something that stands at (x, y) from the puddle; `size`: how many units of the final picture 100 of its own are worth. */
  const stand = (x: number, y: number, size: number, f: () => void, rot = 0) => { const s = (size * Z) / 100, X = ax + x * Z, Y = ay + y * Z; if (s < 0.012 || X < -200 - 160 * s || X > 200 + 160 * s || Y < -hh - 60 * s || Y - 130 * s > hh) return; c.save(); c.translate(X, Y); c.scale(s, s); if (rot) c.rotate(rot); f(); c.restore(); };
  /** Ink of the same weight on the screen, or thinner, whatever the size of the thing. */
  const ink = (size: number, most = 5) => min(3.2, (most * 100) / (size * Z));
  if (Z > 26) { c.fillStyle = GRASS; c.fillRect(-230, -hh - 40, 460, hh * 2 + 80); }
  else { const h = hh + 120; c.save(); c.translate(ax, ay); c.scale(Z, Z); c.translate(-px, -py); c.drawImage(far(hh), -270, -h, 540, h * 2); c.restore(); }
  // Lighter and darker greens at every scale: it opens up without ever stopping.
  for (let i = 0; i < 64; i++) { const r = exp(lerp(log(0.09), log(240), i / 64)), s = r * Z; if (s < 14 || s > 1500) continue; const a = i * 2.39996, X = ax + cos(a) * s, Y = ay + sin(a) * s * 0.62, q = s * 0.21; if (Y / Z < 18 / Z - py + 12 && Z < 26) continue; c.globalAlpha = 0.5 * clamp((s - 14) / 50) * clamp((1500 - s) / 500) * (Z < 3 ? (Z - 1) / 2 : 1); c.fillStyle = i % 2 ? '#6dbf6c' : '#9ade8e'; c.beginPath(); c.ellipse(X, Y, q * 1.6, q * 0.6, 0, 0, 7); c.fill(); } c.globalAlpha = 1;
  if (Z < 14) heavens(c, hh, Z, ax, ay, px, py, t);
  if (Z < 9) { // Josiane, on her own, with all the time in the world
    c.save(); c.translate(ax + (J.x - px) * Z, ay + (J.y - py) * Z); c.scale(Z, Z); c.fillStyle = 'rgba(32,18,63,.2)'; c.beginPath(); c.ellipse(6, 98, 150, 22, 0, 0, 7); c.fill(); for (let i = 0; i < 9; i++) { c.save(); c.translate(-140 + i * 36, 84 - (i % 3) * 5); c.scale(1.7, 1.7); new Pen(c, i, 0).line([[-6, 0], [-4, -10], [0, 0], [2, -14], [6, 0]], 2.4, '#4f9d55'); c.restore(); }
    const breath = sin(t * 1.9) * 0.018; c.scale(1 + breath, 1 - breath); c.rotate(LYING); c.scale(1.3, 1.3); josiane(c, t, age > SHOW - 1.5 ? 'bliss' : age > SHOW - 3 ? 'smile' : 'calm', 6); c.restore();
    for (let i = 0; i < 20; i++) { const x = J.x - 150 + i * 14 + n2(i, 41) * 14, y = J.y + 104 + n2(i, 42) * 26, q = 0.26 + n2(i, 43) * 0.24; c.save(); c.translate(ax + (x - px) * Z, ay + (y - py) * Z); c.scale(q * Z, q * Z); c.rotate(sin(t * 1.3 + i) * 0.04 + (n2(i, 44) - 0.5) * 0.3); bunch(c, i * 4 + (i % 3) * 2, t, 5); c.restore(); }
    // The butterfly takes its time as well, and ends up on the best seat of the meadow.
    const u = ease(span(age, 6.2, SHOW - 2.7)), bx = lerp(190, J.x - 6, u) + sin(age * 2.6) * 34 * (1 - u), byy = lerp(-150, J.y - 74, u) + cos(age * 3.3) * 26 * (1 - u); c.save(); c.translate(ax + (bx - px) * Z, ay + (byy - py) * Z); c.scale(0.78 * Z, 0.78 * Z); c.rotate(sin(age * 2) * 0.2); butterfly(c, u >= 1 ? t * 0.16 : t); c.restore();
  }
  // ---- around the puddle, from the back to the front
  const greens = ['#4f9d55', '#3f9a5c', '#57bf72', '#5fb560'];
  if (Z < 60) for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 7 + i * 2.3, y = sin(a) * r * 0.55; if (y < 0) stand(cos(a) * r, y, 7 + (i % 4) * 2, () => bunch(c, i, t, ink(9)), sin(t + i) * 0.03); }
  const row = (front: boolean) => { for (let i = 0; i < (front ? 12 : 16); i++) { const s = i % 2 ? 1 : -1, n = floor(i / 2), size = 7 + n2(i, front ? 56 : 53) * 10 + n * 0.5, w = 8 + n2(i, 54) * 3, half = (size * w) / 200, x = front ? s * (1.25 * 1.45 ** n + half) : s * (0.3 * 1.75 ** n) + (i ? 0 : 0.1), y = front ? 0.4 + 0.5 * n * (0.7 + n2(i, 52)) : -0.13 - 0.22 * n * (0.8 + n2(i, 52)); stand(x, y, size, () => blade(c, i, w, s * (12 + n2(i, 55) * 34) + sin(t * 1.2 + i) * 1.4, greens[(i + (front ? 0 : 2)) % 4], ink(size))); } };
  row(false); stand(-3.4, -0.75, 46, () => daisy(c, t, ink(46)));
  if (Z > 34) for (let i = 0; i < 15; i++) { const a = i * 2.399 + 0.5, r = 0.2 + i * 0.075, q = 0.035 + n2(i, 57) * 0.075; if (abs(cos(a) * r) < 0.13 && abs(sin(a) * r) < 0.09) continue; stand(cos(a) * r, sin(a) * r * 0.62, q * 2, () => { const p = new Pen(c, i, 0); if (i % 5 === 2) p.blob(0, -22, 50, 36, { f: '#f3e2bd', dots: '#dcc18c', lw: ink(q * 2) * 2.4 }); else p.blob(0, -26, 48, 42, { f: ['#5fb560', '#8fd98a', '#4f9d55'][i % 3], lw: ink(q * 2) * 2.4 }); p.blob(-16, -40, 12, 7, { f: '#fff', s: false, a: 0.45, rot: -0.4 }); }); }
  // The others keep coming down, one after the other.
  if (Z > 8) { let i = 0; for (const r of race.racers) { if (r === me || r.fin === null) continue; i++; const s = race.t - r.fin; if (s < 0) continue; const a = i * 2.2 + 0.4, d = 0.2 + i * 0.07; stand(cos(a) * d, sin(a) * d * 0.55 + (sin(a) > 0 ? 0.05 : -0.05), 0.085, () => puddle(c, r, s, t + i, boil, false)); } stand(0, 0, 0.16, () => puddle(c, me, age, t, boil, true)); }
  // A drop of dew, and an ant that has seen worse.
  stand(1.06, -0.9, 0.5, () => { const p = new Pen(c, 3, 0); p.blob(0, 0, 46, 52, { f: '#d8f5ff', s: '#5fb6dc', lw: ink(0.5) * 1.6, a: 0.92 }); p.blob(-16, -20, 11, 15, { f: '#fff', s: false, rot: 0.5 }); });
  if (age > 1.2 && age < 6.4) stand((age - 2.95) * 3.7, 0.95, 3.5, () => { const p = new Pen(c, 77, boil); ant(p, age); });
  row(true);
  if (Z < 60) for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 7 + i * 2.3, y = sin(a) * r * 0.55; if (y >= 0) stand(cos(a) * r, y, 7 + (i % 4) * 2, () => bunch(c, i, t, ink(9)), sin(t + i) * 0.03); }
  // Splat: everything white, then it runs off.
  if (age < 0.62) { const u = ease(span(age, 0.1, 0.6)), p = new Pen(c, 5, 0), R = hh * 1.35; c.globalAlpha = 1; if (age < 0.1) { c.fillStyle = MILK.f; c.fillRect(-230, -hh - 40, 460, hh * 2 + 80); } else p.shape(Array.from({ length: 22 }, (_, i) => { const a = (i / 22) * PI * 2, q = (i % 2 ? 1 : 0.62 + n2(i, 12) * 0.2) * R * (1 - u); return [ax + cos(a) * q, ay + sin(a) * q] as P; }), { ...MILK, lw: 5 }); }
  c.restore();
  // Whoever got here deserves to be told which place it was, then to be left alone with the view.
  const say = span(age, 0.5, 0.68) * (1 - span(age, 2.9, 3.4)); if (say > 0) { const z = 1 + max(0, 0.9 - age) * 1.3; c.globalAlpha = say; b.text(tr(`${ordinal(me.rank)} !`, `${ordinal(me.rank)}!`), W / 2, H * 0.2, 84 * k * z, { f: me.rank <= 3 ? '#ffe45c' : '#fff' }); b.text(me.rank <= 3 ? tr('SPLAT ! Et sur le podium.', 'SPLAT! And on the podium.') : tr('SPLAT ! Mais avec panache.', 'SPLAT! But with style.'), W / 2, H * 0.2 + 66 * k, 21 * k, { w: W - 40 * k }); c.globalAlpha = 1; }
  const here = ease(span(age, STILL + 0.5, STILL + 0.95)); if (here > 0) { const x = W / 2 + px * k, y = H / 2 + py * k, by = abs(sin(t * 3)) * 5 * k; c.save(); c.globalAlpha = here; c.translate(x, y + 13 * k + by); c.lineJoin = c.lineCap = 'round'; for (const [w, col] of [[8, '#20123f'], [4, '#fff']] as const) { c.strokeStyle = col; c.lineWidth = w * k; c.beginPath(); c.moveTo(0, 25 * k); c.lineTo(0, 0); c.moveTo(-8 * k, 9 * k); c.lineTo(0, 0); c.lineTo(8 * k, 9 * k); c.stroke(); } c.restore(); c.globalAlpha = here; b.text(tr('Tu es ici', 'You are here'), min(x, W - 60 * k), y + 54 * k, 21 * k, { f: '#fff' }); c.globalAlpha = 1; }
}
/** Sun and clouds, above the meadow only. */
function heavens(c: C2, hh: number, Z: number, ax: number, ay: number, px: number, py: number, t: number) {
  c.save(); c.translate(ax, ay); c.scale(Z, Z); c.translate(-px, -py); const p = new Pen(c, 12, floor(t * 7) % 3); c.save(); c.beginPath(); c.rect(-400, -hh * 3, 800, hh * 3 - 100); c.clip();
  c.save(); c.translate(108, -hh * 0.66); c.globalAlpha = 0.3; c.fillStyle = '#fff6c0'; c.beginPath(); for (let i = 0; i < 12; i++) { const a = t * 0.06 + (i / 12) * PI * 2; c.moveTo(0, 0); c.lineTo(cos(a) * 520, sin(a) * 520); c.lineTo(cos(a + 0.22) * 520, sin(a + 0.22) * 520); } c.fill(); c.globalAlpha = 1; p.blob(0, 0, 47, 47, { f: '#ffd84a', dots: '#ffb93a', dr: 1.8, lw: 3.6, w: 0.015 }); c.translate(0, 4); c.scale(0.62, 0.62); gazeOn(p, 'bliss', t); c.restore();
  for (const [i, [x, y, s]] of ([[-130, -0.82, 1], [30, -0.92, 0.7], [-50, -0.5, 0.8]] as const).entries()) { const X = ((x + t * (3 + i) + 320) % 640) - 320; c.save(); c.translate(X, y * hh); c.scale(s, s); p.shape([[-52, 12], [-46, -10], [-22, -12], [-8, -30], [18, -24], [28, -10], [52, -8], [54, 12], [0, 16]], { f: '#fff', lw: 3 }); c.restore(); }
  c.restore(); c.restore();
}
/** A tuft, or a small flower, 100 units tall. */
function bunch(c: C2, i: number, t: number, lw: number) {
  void t; const p = new Pen(c, i, 0); p.jit = 0; if (i % 4 === 1) { p.line([[0, 0], [3, -34], [0, -62]], 6, '#3f9a5c'); const f = ['#ffc93c', '#ff9ec4', '#fff'][i % 3]; for (let j = 0; j < 6; j++) p.blob(cos(j * 1.047) * 19, -72 + sin(j * 1.047) * 17, 13, 12, { f, lw }); p.blob(0, -72, 10, 9, { f: '#ff8f3a', lw }); return; }
  for (let j = 0; j < 5; j++) { const x = (j - 2) * 17; p.shape([[x * 0.5 - 7, 2], [x * 0.9 - 5, -44], [x * 1.7, -78 - (j % 2) * 24], [x * 0.9 + 6, -42], [x * 0.5 + 7, 2]], { f: ['#4f9d55', '#3f9a5c', '#57bf72'][(i + j) % 3], s: '#2b6b48', lw }); }
}

// ------------------------------------------------------------------ sounds
const chirp = (late: number, f = 2900) => { const S = audio.studio(); if (!S) return; for (const [d, a, b] of [[0, 1, 1.24], [0.11, 1.2, 0.95], [0.21, 1.05, 1.34]] as const) S.tone(f * a, 0.085, { to: f * b, g: 0.045, at: S.ac.currentTime + late + d }); };
const TUNE: [number, () => void][] = [
  [0, () => { const S = audio.studio(); if (audio.prefs.haptics) try { navigator.vibrate?.([80, 20, 40]); } catch { /* not supported */ } if (!S) return; S.noise(0.42, 1500, { to: 190, g: 1, q: 0.6 }); S.tone(190, 0.36, { to: 38, g: 0.95 }); S.tone(520, 0.16, { type: 'triangle', to: 130, g: 0.3 }); for (let i = 0; i < 6; i++) S.tone(420 + 90 * ((i * 5) % 7), 0.07, { to: 900 + 60 * i, g: 0.12, at: S.ac.currentTime + 0.24 + i * 0.075 + (i % 2) * 0.03 }); }],
  [0.78, () => { const S = audio.studio(); S?.tone(330, 0.13, { type: 'triangle', to: 820, g: 0.24 }); }], [1.2, () => chirp(0)],
  // A music box, slower than the picture: the wider it gets, the lower the bass.
  ...([[1.5, 86], [1.92, 85], [2.34, 81], [3.18, 78], [3.6, 81], [4.02, 83], [4.44, 81], [5.28, 74], [5.7, 76], [6.12, 78], [6.54, 81], [6.96, 83], [7.38, 85]] as const).map(([a, m]) => [a, () => bell(m, 0.2, 0, 1.1)] as [number, () => void]),
  ...[1.95, 2.07, 2.19, 2.31, 2.43, 2.55, 2.67, 2.79, 2.91, 3.03, 3.15, 3.27, 3.39].map((a, i) => [a, () => { const S = audio.studio(); S?.tone(i % 2 ? 210 : 260, 0.05, { type: 'triangle', to: 160, g: 0.1 }); }] as [number, () => void]),
  [1.6, () => pad([50, 57, 62], 3.2, 0.03, 900)], [3.7, () => chirp(0, 3300)], [4.4, () => pad([43, 50, 59, 62], 2.6, 0.04, 1200)], [6.4, () => pad([45, 52, 57, 64, 67], 1.9, 0.046, 1600)], [5.9, () => chirp(0, 2600)],
  [7.9, () => { pad([38, 50, 57, 62, 66, 69, 74], 3.9, 0.07, 2600); [74, 78, 81, 86, 90].forEach((m, i) => bell(m, 0.16, i * 0.11, 1.9)); }], [8.8, () => { [93, 97, 98].forEach((m, i) => bell(m, 0.07, i * 0.09, 0.8)); }], [9.5, () => chirp(0)], [10.1, () => bell(86, 0.14, 0, 2)],
];
TUNE.sort((a, b) => a[0] - b[0]);
let heard: Race | null = null, next = 0, down = 0;
export function landingSound(race: Race) {
  const age = race.t - race.me.fin!; if (heard !== race) { heard = race; next = 0; down = race.racers.filter((r) => r.fin !== null).length; } while (next < TUNE.length && age >= TUNE[next][0]) TUNE[next++][1]();
  const n = race.racers.filter((r) => r.fin !== null).length; if (n > down && age < 5) { const S = audio.studio(), q = 1 - age / 6; S?.tone(300, 0.14, { to: 90, g: 0.4 * q }); S?.noise(0.13, 1300, { to: 300, g: 0.35 * q }); } down = n;
}
/** Painted while the race has not started yet. */
export function prepare(H: number) { sky(); far(H); }
