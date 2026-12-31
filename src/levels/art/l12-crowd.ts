// The other swimmers in the last shot. Locations are relative to the hero's
// splash, so the entire crowd sticks to the cheek as the camera rolls.
import { n2 } from '../../../shared/rng';
import { INK, Pen, sprite, type P } from '../../draw/ink';
import { tr } from '../../i18n';
import { at, clamp, ease, guy, pop, span, type Face, type Shot } from '../../intro/cast';
import type { Racer } from '../../race';
import { balloon, balloonScale, height, puddle, splash } from './l12-landing';

const { sin, cos, exp } = Math;
const colours = [12, 2, 15, 11, 6, 17, 1, 26];

// Stagger the remarks in different parts of the frame. The first swimmers
// get a little space, then more and more of them talk over one another.
export const voices = [
  { x: -158, y: -56, hit: 6.96, from: 7.55, to: 9.55, w: 86, say: () => [tr("Où est l'ovule ?", 'Where’s the Egg?')] },
  { x: 158, y: 242, hit: 7.56, from: 8.22, to: 10.5, w: 83, say: () => [tr("Qu'est-ce qui", 'What’s'), tr('se passe ?', 'going on?')] },
  { x: 154, y: -160, hit: 8.14, from: 8.82, to: 10.81, w: 72, say: () => [tr('On est où ?', 'Where are we?')] },
  { x: -174, y: 308, hit: 8.98, from: 9.74, to: 12.21, w: 86, say: () => [tr("C'était prévu", 'Was that'), tr('ça ?', 'the plan?')] },
  { x: -199, y: -215, hit: 9.42, from: 10.3, to: 12.57, w: 82, say: () => [tr("C'est quoi", 'What is'), tr('cet endroit ?', 'this place?')] },
  { x: 225, y: -25, hit: 10.55, from: 11.23, to: 13.37, w: 76, say: () => [tr('Hé ! Poussez', 'Hey! Stop'), tr('pas !', 'pushing!')] },
  { x: 128, y: 391, hit: 10.91, from: 11.9, to: 14.24, w: 86, say: () => [tr("Où est l'ovule ?", 'Where’s the Egg?')] },
  { x: -248, y: 186, hit: 12.02, from: 12.62, to: 14.42, w: 46, say: () => [tr('Aïe !', 'Ow!')] },
  { x: -86, y: -299, hit: 11.93, from: 12.87, to: 14.76, w: 58, say: () => [tr('Par ici !', 'This way!')] },
  { x: 226, y: -245, hit: 12.77, from: 13.56, to: 15.08, w: 67, say: () => [tr('Par où ?!', 'Which way?!')] },
];

interface Arrival { x: number; y: number; hit: number }
export const arrivals: Arrival[] = [...voices];
// A few tightly packed groups and some strays, with two smaller splashes
// further along the cheek. Use the same positions on replay and on seeking.
const flecks = [[795, -615, 0.51, 0.74], [-429, 818, 0.39, -0.65]];
function scatter(x0: number, y0: number, w: number, h: number, count: number, first: number, duration: number) {
  const seed = arrivals.length;
  for (let j = 0; j < count * 30 && arrivals.length < seed + count; j++) {
    const x = x0 + (n2(j, seed) * 2 - 1) * w, y = y0 + (n2(j, seed + 99) * 2 - 1) * h;
    if (Math.hypot(x, y + 20) < 121 || arrivals.some((a, i) => Math.hypot(a.x - x, a.y - y) < (i < voices.length ? 99 : 74))) continue;
    arrivals.push({ x, y, hit: first + duration * n2(j, seed + 202) });
  }
}
scatter(-25, 30, 246, 245, 9, 8.25, 4.5);
scatter(160, -295, 243, 145, 10, 9.16, 5.2);
scatter(-341, -140, 136, 204, 7, 10.02, 5.8);
scatter(363, 139, 173, 127, 6, 11.47, 4.7);
scatter(-89, 396, 206, 132, 9, 10.85, 6.5);
for (const [x, y, z] of flecks) scatter(x, y, 350 * z, 274 * z, Math.round(14 * z), 14.8, 3.64);

/** At a distance the individual splashes read as one translucent mark. */
function stain(p: Pen, opacity: number) {
  const points: P[] = [[-570, -85], [-508, -330], [-240, -340], [-130, -533], [108, -552],
    [200, -390], [467, -334], [422, -149], [641, 41], [545, 261], [350, 234], [322, 503],
    [121, 439], [28, 592], [-209, 521], [-266, 300], [-520, 325], [-433, 159], [-658, 62]];
  p.shape(points, { f: '#fff', s: '#edeafa', lw: 16, a: opacity * 0.68 });
  p.line([[-410, -217], [-370, -290], [-263, -282]], 32, 'rgba(255,255,255,' + opacity * 0.87 + ')');
  for (const [x, y, r] of [[-607, -258, 46], [481, 336, 58], [325, 534, 31], [558, -246, 36]]) {
    p.blob(x, y, r, r * 0.8, { f: '#fff', s: false, a: opacity * 0.68 });
  }
}

/** Fall from above the frame, accelerating until the head hits the cheek.
 * The crest hides the tail as it follows the head through the surface. */
const APPROACH = 0.64;
function incoming(f: Shot, p: Pen, i: number, age: number, distance: number) {
  const { c, t, still } = f, u = clamp(-age / APPROACH);
  const drift = still ? 0 : (n2(i, 230) - 0.5) * Math.min(430, distance * 0.7);
  const travel = u * (1.4 - 0.4 * u), x = drift * travel, y = -distance * travel;
  const z = 0.34 + u * (still ? 0.1 : 0.38);
  if (still) c.globalAlpha *= ease(span(u, 1, 0.5));
  if (u) p.blob(x * 0.35, -30 * u, 22 - 7 * u, 11 - 4 * u, { f: INK, a: 0.31 * (1 - u), s: false });
  c.save();
  if (age >= 0) { c.beginPath(); c.rect(-90, -145, 180, 145); c.clip(); }
  const squash = 0.36 * sin(Math.PI * span(age, 0, 0.15));
  c.translate(x, y - 61 * z + Math.max(0, age) * 620);
  c.scale(z * (1 + squash), z * (1 - squash));
  c.rotate(Math.atan2(drift, distance));
  if (!still && u) for (const d of [-1, 1]) {
    p.line([[d * 48, 42], [d * 76, 10], [d * 71, -72], [d * 75, -181 - 42 * sin(39 * t + i)]], 5, '#ffffffcc');
  }
  guy(p, { col: colours[i % colours.length], face: 'effort', tail: 'dive', phase: t * 32 + i, drive: 0.94 }, t);
  c.restore();
}

/** A puddle spreads on impact. The swimmer bounces up through it, looking
 * around for the others. Only the speakers need individual facial animation. */
function landed(f: Shot, p: Pen, i: number, age: number) {
  const { c, t, boil } = f, seed = i % colours.length, voice = voices[i];
  const grow = 1 + 0.52 * exp(-age * 6) * cos(age * 20);
  p.blob(4, 0, 58 * grow, 16, { f: '#fffaf0', s: '#ab91ce', off: 0, lw: 2, a: 0.86 });
  if (age < 0.92) at(c, 0, 0, 0.66, 0, () => splash(p, age, voice ? 12 : 6));
  if (age < 0.36) return;
  const up = pop(span(age, 0.36, 0.68)), talking = voice && t > voice.from && t < voice.to;
  const bob = 3 * sin(4 * t + i * 7) + (talking ? 6 * Math.abs(sin(13 * t)) : 0);
  c.save();
  c.beginPath(); c.rect(-98, -138, 196, 146); c.clip();
  c.translate(0, 34 - up * (34 + (voice ? 48 : 40) + bob));
  c.rotate(0.24 * sin(t * 3 + i) + 0.2 * (n2(i, 42) - 0.5));
  if (voice) {
    const face: Face = talking ? (i % 3 === 1 ? 'shout' : 'gasp') : i % 4 === 1 ? 'worried' : i % 4 === 3 ? 'dizzy' : 'gasp';
    c.scale(0.44, 0.44);
    guy(p, { col: colours[seed], face, look: [sin(2 * t + 5 * i), -0.4], tail: 'stand' }, t + i);
  } else {
    sprite(c, '@lost' + seed, 94, 108, (boil + i) % 3, (pen, ctx) => {
      ctx.scale(0.37, 0.37);
      guy(pen, { col: colours[seed], face: seed % 2 ? 'worried' : 'gasp', tail: 'stand' }, seed);
    });
  }
  c.restore();
}

export function gathering(f: Shot, r: Racer, scale: number, angle: number) {
  const { c, t } = f, merge = ease(span(scale, 0.31, 0.12));
  if (merge > 0) {
    const p = new Pen(c, 12, 0, INK, 0);
    stain(p, merge);
    for (const [x, y, z, turn] of flecks) at(c, x, y, z, turn, () => stain(p, merge));
  }
  if (merge >= 1) return;
  c.save(); c.globalAlpha *= 1 - merge;
  puddle(f, r);
  for (const [i, { x, y, hit }] of arrivals.entries()) {
    const age = t - hit;
    if (age < -APPROACH) continue;
    const size = i < voices.length ? 1 : 0.75 + 0.45 * n2(i, 137);
    const base = y + (i < voices.length ? 48 : 40) * size;
    at(c, x, base, size, 0, () => {
      const p = new Pen(c, i + 71, f.boil);
      if (age < 0.21) {
        // Gravity stays vertical on screen while the cheek rolls beneath us.
        const top = (f.H + height(f.H) + 110) / scale;
        const distance = (top + x * sin(angle) + base * cos(angle)) / size;
        c.save(); c.rotate(-angle);
        incoming(f, p, i, age, f.still ? 180 : Math.max(210, distance));
        c.restore();
      }
      if (age >= 0) landed(f, p, i, age);
    });
  }
  c.restore();
  // Anchor the point to the speaker, but keep the type upright and phone-sized.
  for (const { x, y, from, to, w, say } of voices) {
    if (t <= from || t >= to) continue;
    const dx = (x * cos(angle) - y * sin(angle)) * scale;
    const shift = clamp(dx, w - 178, 178 - w) - dx;
    at(c, x, y, balloonScale(t, from, to) / scale, -angle, () => {
      c.translate(0, -43 * scale); balloon(f, say(), w, 18, shift);
    });
  }
}
