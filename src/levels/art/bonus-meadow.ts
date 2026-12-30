// The bonus race, the last picture: a splat, and a tiny puddle in the green zone. What comes next is up to `ending` in `ui/ending.ts`, which the owner is writing.
// Sizes are in units of the final picture (400 across the screen). Whatever is close to the puddle has its own scale, so that ink stays ink at any distance.
import { n2 } from '../../../shared/rng';
import * as audio from '../../audio';
import type { Board } from '../../draw/siege';
import { Pen, type C2, type P } from '../../draw/ink';
import { drawSwimmer } from '../../draw/swimmer';
import { ordinal, tr } from '../../i18n';
import type { Race, Racer } from '../../race';
import { bell, clamp, ease, GRASS, lerp, pad, span } from './bonus-flight';

const { min, max, abs, sin, cos, exp, log, PI, floor } = Math;
/** How long it lasts, in seconds, and how close it is: the scale that turns a puddle into something to look at. */
export const SHOW = 4; const CLOSE = 620;
const MILK = { f: '#fffaf0', s: '#cdbbe4' };
/** A breath of movement, so that the picture stays alive. */
const zoom = (age: number) => CLOSE * (1 - 0.14 * ease(span(age, 0.3, SHOW)));

// ------------------------------------------------------------------ what stands around
/** The daisy, 100 units tall, its foot at (0, 0). */
function daisy(c: C2, t: number, lw: number) {
  const p = new Pen(c, 8, 0), s = sin(t * 1.1) * 1.6; p.jit = 0.1;
  for (const [a, l] of [[-0.9, 26], [0.75, 30], [-0.3, 20], [1.25, 22]] as const) p.shape([[0, 1], [sin(a) * l * 0.45 - 4, -cos(a) * l * 0.62 + 1], [sin(a) * l, -cos(a) * l * 0.8], [sin(a) * l * 0.55 + 4, -cos(a) * l * 0.34]], { f: '#4fb56a', s: '#2b6b48', lw });
  p.ribbon([[0, 0], [-1.5, -28], [2, -54], [5 + s, -80]], () => 4.6, { f: '#57bf72', s: '#2b6b48', lw }); c.save(); c.translate(5 + s, -82); c.rotate(0.12 + s * 0.02); c.scale(1, 0.86);
  for (let i = 0; i < 14; i++) { const a = (i / 14) * PI * 2 + 0.1; p.blob(cos(a) * 16, sin(a) * 16, 9.4, 4.6, { f: i % 2 ? '#fff' : '#fbf4ff', lw: lw * 0.85, rot: a }); } p.blob(0, 0, 8.6, 8.6, { f: '#ffc93c', dots: '#f09c22', dr: 1, lw }); c.restore();
}
/** A blade of grass, 100 units tall. */
const blade = (c: C2, i: number, w: number, bend: number, f: string, lw: number) => { const p = new Pen(c, i, 0); p.jit = 0; p.ribbon([[0, 4], [bend * 0.08, -28], [bend * 0.4, -66], [bend, -100]], (u) => w * (1 - u) ** 0.7 + 0.3, { f, s: '#2b6b48', lw }); p.line([[0, 0], [bend * 0.1, -28], [bend * 0.38, -62], [bend * 0.8, -88]], w * 0.09, 'rgba(255,255,255,.35)'); };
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
  const { c, W, H, k, t, boil } = b, hh = H / 2 / k, Z = zoom(age), me = race.me, ax = -6, ay = 46;
  c.save(); c.translate(W / 2, H / 2); c.scale(k, k); const jolt = exp(-age * 9) * sin(age * 70) * 14; c.translate(0, jolt);
  /** Something that stands at (x, y) from the puddle; `size`: how many units of the final picture 100 of its own are worth. */
  const stand = (x: number, y: number, size: number, f: () => void, rot = 0) => { const s = (size * Z) / 100, X = ax + x * Z, Y = ay + y * Z; if (s < 0.012 || X < -200 - 160 * s || X > 200 + 160 * s || Y < -hh - 60 * s || Y - 130 * s > hh) return; c.save(); c.translate(X, Y); c.scale(s, s); if (rot) c.rotate(rot); f(); c.restore(); };
  /** Ink of the same weight on the screen, or thinner, whatever the size of the thing. */
  const ink = (size: number, most = 5) => min(3.2, (most * 100) / (size * Z));
  c.fillStyle = GRASS; c.fillRect(-230, -hh - 40, 460, hh * 2 + 80);
  // Lighter and darker greens.
  for (let i = 0; i < 64; i++) { const r = exp(lerp(log(0.09), log(240), i / 64)), s = r * Z; if (s < 14 || s > 1500) continue; const a = i * 2.39996, X = ax + cos(a) * s, Y = ay + sin(a) * s * 0.62, q = s * 0.21; c.globalAlpha = 0.5 * clamp((s - 14) / 50) * clamp((1500 - s) / 500); c.fillStyle = i % 2 ? '#6dbf6c' : '#9ade8e'; c.beginPath(); c.ellipse(X, Y, q * 1.6, q * 0.6, 0, 0, 7); c.fill(); } c.globalAlpha = 1;
  // ---- around the puddle, from the back to the front
  const greens = ['#4f9d55', '#3f9a5c', '#57bf72', '#5fb560'];
  const row = (front: boolean) => { for (let i = 0; i < (front ? 12 : 16); i++) { const s = i % 2 ? 1 : -1, n = floor(i / 2), size = 7 + n2(i, front ? 56 : 53) * 10 + n * 0.5, w = 8 + n2(i, 54) * 3, half = (size * w) / 200, x = front ? s * (1.25 * 1.45 ** n + half) : s * (0.3 * 1.75 ** n) + (i ? 0 : 0.1), y = front ? 0.4 + 0.5 * n * (0.7 + n2(i, 52)) : -0.13 - 0.22 * n * (0.8 + n2(i, 52)); stand(x, y, size, () => blade(c, i, w, s * (12 + n2(i, 55) * 34) + sin(t * 1.2 + i) * 1.4, greens[(i + (front ? 0 : 2)) % 4], ink(size))); } };
  row(false); stand(-3.4, -0.75, 46, () => daisy(c, t, ink(46)));
  for (let i = 0; i < 15; i++) { const a = i * 2.399 + 0.5, r = 0.2 + i * 0.075, q = 0.035 + n2(i, 57) * 0.075; if (abs(cos(a) * r) < 0.13 && abs(sin(a) * r) < 0.09) continue; stand(cos(a) * r, sin(a) * r * 0.62, q * 2, () => { const p = new Pen(c, i, 0); if (i % 5 === 2) p.blob(0, -22, 50, 36, { f: '#f3e2bd', dots: '#dcc18c', lw: ink(q * 2) * 2.4 }); else p.blob(0, -26, 48, 42, { f: ['#5fb560', '#8fd98a', '#4f9d55'][i % 3], lw: ink(q * 2) * 2.4 }); p.blob(-16, -40, 12, 7, { f: '#fff', s: false, a: 0.45, rot: -0.4 }); }); }
  // The others keep coming down, one after the other.
  { let i = 0; for (const r of race.racers) { if (r === me || r.fin === null) continue; i++; const s = race.t - r.fin; if (s < 0) continue; const a = i * 2.2 + 0.4, d = 0.2 + i * 0.07; stand(cos(a) * d, sin(a) * d * 0.55 + (sin(a) > 0 ? 0.05 : -0.05), 0.085, () => puddle(c, r, s, t + i, boil, false)); } stand(0, 0, 0.16, () => puddle(c, me, age, t, boil, true)); }
  // A drop of dew.
  stand(1.06, -0.9, 0.5, () => { const p = new Pen(c, 3, 0); p.blob(0, 0, 46, 52, { f: '#d8f5ff', s: '#5fb6dc', lw: ink(0.5) * 1.6, a: 0.92 }); p.blob(-16, -20, 11, 15, { f: '#fff', s: false, rot: 0.5 }); });
  row(true);
  // Splat: everything white, then it runs off.
  if (age < 0.62) { const u = ease(span(age, 0.1, 0.6)), p = new Pen(c, 5, 0), R = hh * 1.35; c.globalAlpha = 1; if (age < 0.1) { c.fillStyle = MILK.f; c.fillRect(-230, -hh - 40, 460, hh * 2 + 80); } else p.shape(Array.from({ length: 22 }, (_, i) => { const a = (i / 22) * PI * 2, q = (i % 2 ? 1 : 0.62 + n2(i, 12) * 0.2) * R * (1 - u); return [ax + cos(a) * q, ay + sin(a) * q] as P; }), { ...MILK, lw: 5 }); }
  c.restore();
  // Whoever got here deserves to be told which place it was, then to be left alone with the view.
  const say = span(age, 0.5, 0.68) * (1 - span(age, 2.9, 3.4)); if (say > 0) { const z = 1 + max(0, 0.9 - age) * 1.3; c.globalAlpha = say; b.text(tr(`${ordinal(me.rank)} !`, `${ordinal(me.rank)}!`), W / 2, H * 0.2, 84 * k * z, { f: me.rank <= 3 ? '#ffe45c' : '#fff' }); b.text(me.rank <= 3 ? tr('SPLAT ! Et sur le podium.', 'SPLAT! And on the podium.') : tr('SPLAT ! Mais avec panache.', 'SPLAT! But with style.'), W / 2, H * 0.2 + 66 * k, 21 * k, { w: W - 40 * k }); c.globalAlpha = 1; }
}
// ------------------------------------------------------------------ sounds
const chirp = (late: number, f = 2900) => { const S = audio.studio(); if (!S) return; for (const [d, a, b] of [[0, 1, 1.24], [0.11, 1.2, 0.95], [0.21, 1.05, 1.34]] as const) S.tone(f * a, 0.085, { to: f * b, g: 0.045, at: S.ac.currentTime + late + d }); };
const TUNE: [number, () => void][] = [
  [0, () => { const S = audio.studio(); if (audio.prefs.haptics) try { navigator.vibrate?.([80, 20, 40]); } catch { /* not supported */ } if (!S) return; S.noise(0.42, 1500, { to: 190, g: 1, q: 0.6 }); S.tone(190, 0.36, { to: 38, g: 0.95 }); S.tone(520, 0.16, { type: 'triangle', to: 130, g: 0.3 }); for (let i = 0; i < 6; i++) S.tone(420 + 90 * ((i * 5) % 7), 0.07, { to: 900 + 60 * i, g: 0.12, at: S.ac.currentTime + 0.24 + i * 0.075 + (i % 2) * 0.03 }); }],
  [0.78, () => { const S = audio.studio(); S?.tone(330, 0.13, { type: 'triangle', to: 820, g: 0.24 }); }], [1.2, () => chirp(0)],
  // A music box, for as long as it takes to get one's breath back.
  ...([[1.5, 86], [1.92, 85], [2.34, 81], [3.18, 78]] as const).map(([a, m]) => [a, () => bell(m, 0.2, 0, 1.1)] as [number, () => void]), [1.6, () => pad([50, 57, 62], 3.2, 0.03, 900)], [3.4, () => chirp(0, 3300)],
];
TUNE.sort((a, b) => a[0] - b[0]);
let heard: Race | null = null, next = 0, down = 0;
export function landingSound(race: Race) {
  const age = race.t - race.me.fin!; if (heard !== race) { heard = race; next = 0; down = race.racers.filter((r) => r.fin !== null).length; } while (next < TUNE.length && age >= TUNE[next][0]) TUNE[next++][1]();
  const n = race.racers.filter((r) => r.fin !== null).length; if (n > down && age < 5) { const S = audio.studio(), q = 1 - age / 6; S?.tone(300, 0.14, { to: 90, g: 0.4 * q }); S?.noise(0.13, 1300, { to: 300, g: 0.35 * q }); } down = n;
}

