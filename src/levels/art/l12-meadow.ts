// Level 12, the last picture: a splat, and a tiny puddle in the green zone. How far, and which place, is all there is to say. What comes next is up to `ending` in `ui/ending.ts`, which the owner is writing.
// Sizes are in units of the final picture (400 across the screen). Whatever is close to the puddle has its own scale, so that ink stays ink at any distance.
import { n2 } from '../../../shared/rng';
import * as audio from '../../audio';
import type { Board } from '../../draw/siege';
import { Pen, type C2, type P } from '../../draw/ink';
import { drawSwimmer } from '../../draw/swimmer';
import { ordinal, tr } from '../../i18n';
import type { Race, Racer } from '../../race';
import { board } from '../l12';
import { bell, bloom, tuft, clamp, ease, GRASS, lerp, pad, span } from './l12-flight';

const { min, max, abs, sin, cos, exp, log, PI, floor } = Math;
/** How long it lasts, in seconds, and how close it is: the scale that turns a puddle into something to look at. */
export const SHOW = 4; const CLOSE = 330;
const MILK = { f: '#fffaf0', s: '#cdbbe4' };
/** A breath of movement, so that the picture stays alive. */
const zoom = (age: number) => CLOSE * (1 - 0.14 * ease(span(age, 0.3, SHOW)));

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
  c.fillStyle = GRASS; c.fillRect(-230, -hh - 40, 460, hh * 2 + 80);
  // Lighter and darker greens.
  for (let i = 0; i < 64; i++) { const r = exp(lerp(log(0.09), log(240), i / 64)), s = r * Z; if (s < 14 || s > 1500) continue; const a = i * 2.39996, X = ax + cos(a) * s, Y = ay + sin(a) * s * 0.62, q = s * 0.21; c.globalAlpha = 0.5 * clamp((s - 14) / 50) * clamp((1500 - s) / 500); c.fillStyle = i % 2 ? '#6dbf6c' : '#9ade8e'; c.beginPath(); c.ellipse(X, Y, q * 1.6, q * 0.6, 0, 0, 7); c.fill(); } c.globalAlpha = 1;
  // ---- around the puddle, from the back to the front: the same grass as seen from up there, only much closer
  const grow = (i: number, x: number, y: number, size: number) => stand(x, y, size, () => { c.rotate(sin(t * 1.2 + i * 1.7) * 0.04); if (n2(i, 58) < 0.17) bloom(c, i); else tuft(c, i); });
  for (let j = 0; j < 7; j++) for (let i = 0; i < 7; i++) { const n = j * 7 + i, d = 1.32 - j * 0.16; grow(n, (i - 3) * 0.27 + (n2(n, 53) - 0.5) * 0.2, -d + (n2(n, 54) - 0.5) * 0.07, 0.24 + j * 0.035 + n2(n, 55) * 0.1); }
  // The others come down one after the other, on the side where they landed: further on to the right, shorter to the left.
  { all(race).forEach(({ r, d }, i) => { const s = age - 0.7 - i * 0.42; if (s < 0) return; const x = (d > race.flown ? 1 : -1) * (0.27 + 0.075 * i), y = (i % 2 ? 0.17 : -0.15) - 0.02 * i; stand(x, y, 0.15, () => puddle(c, r, s, t + i, boil, false)); }); stand(0, 0, 0.27, () => puddle(c, me, age, t, boil, true)); }
  for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) { const n = 60 + j * 6 + i; grow(n, (i - 2.5) * 0.31 + (n2(n, 53) - 0.5) * 0.2, 0.62 + j * 0.24 + (n2(n, 54) - 0.5) * 0.08, 0.4 + j * 0.12 + n2(n, 55) * 0.12); }
  // Splat: everything white, then it runs off.
  if (age < 0.62) { const u = ease(span(age, 0.1, 0.6)), p = new Pen(c, 5, 0), R = hh * 1.35; c.globalAlpha = 1; if (age < 0.1) { c.fillStyle = MILK.f; c.fillRect(-230, -hh - 40, 460, hh * 2 + 80); } else p.shape(Array.from({ length: 22 }, (_, i) => { const a = (i / 22) * PI * 2, q = (i % 2 ? 1 : 0.62 + n2(i, 12) * 0.2) * R * (1 - u); return [ax + cos(a) * q, ay + sin(a) * q] as P; }), { ...MILK, lw: 5 }); }
  c.restore();
  // Whoever got here deserves to be told which place it was, then to be left alone with the view.
  const say = span(age, 0.5, 0.68) * (1 - span(age, 2.9, 3.4)); if (say > 0) { const z = 1 + max(0, 0.9 - age) * 1.3; c.globalAlpha = say; b.text(tr(`${ordinal(me.rank)} !`, `${ordinal(me.rank)}!`), W / 2, H * 0.2, 84 * k * z, { f: me.rank <= 3 ? '#ffe45c' : '#fff' }); b.text(`${Math.round(race.flown)} m`, W / 2, H * 0.2 + 70 * k, 46 * k, { f: best(race) ? '#ffe45c' : '#ffd0ec' }); b.text(best(race) ? tr('SPLAT ! Ton plus beau vol.', 'SPLAT! Your finest flight.') : me.rank <= 3 ? tr('SPLAT ! Et sur le podium.', 'SPLAT! And on the podium.') : tr(`SPLAT ! À ${max(1, Math.round(race.short))} m du podium.`, `SPLAT! ${max(1, Math.round(race.short))} m short of the podium.`), W / 2, H * 0.2 + 108 * k, 21 * k, { w: W - 40 * k }); c.globalAlpha = 1; }
}
/** The five who landed closest. */
const all = (race: Race) => (board.get(race) ?? []).filter((q) => q.r !== race.me).sort((p, q) => abs(p.d - race.flown) - abs(q.d - race.flown)).slice(0, 5);
const best = (race: Race) => race.farthest > 60 && race.flown > race.farthest;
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
  const age = race.t - race.me.fin!; if (heard !== race) { heard = race; next = down = 0; } while (next < TUNE.length && age >= TUNE[next][0]) TUNE[next++][1]();
  if (down < all(race).length && age >= 0.7 + down * 0.42) { const S = audio.studio(), q = 1 - down * 0.14; down++; S?.tone(300, 0.14, { to: 90, g: 0.4 * q }); S?.noise(0.13, 1300, { to: 300, g: 0.35 * q }); }
}

