// The last frame of the jump and the first frame of the film share this camera.
// Positions are in the blue partner's local coordinates, in the original drawing.
import { n2 } from '../../../shared/rng';
import { partOf } from '../../beast/parts';
import { drawSperm, spermExtent, TRACK } from '../../beast/sperm';
import { BODY, INK, Pen, type C2, type P } from '../../draw/ink';
import { bodyOf } from '../../draw/swimmer';
import { tr } from '../../i18n';
import { at, ease, gazeOn, lerp, pop, span, type Face, type Shot } from '../../intro/cast';
import type { Racer } from '../../race';

const { min, max, sin, cos, exp, PI } = Math;
// Artwork is in 52 units per unit on the cheek. Pull the camera back a little at contact.
export const DETAIL = 52, ZOOM = 43;
export const NOSE = 18;
export function contact(metres: number): P {
  const d = span(metres, 550, 1700);
  return [32 - 7 * d, 21 + 3.5 * d];
}
export const height = (H: number) => min(28, H * 0.07);
const SPEAK = 1.26, AGAIN = 4.12;
const MILK = { f: '#fffaf0', s: '#ab91ce', off: 0 };
const smooth = (t: number, a: number, b: number) => ease(span(t, a, b));

// The racing head keeps its costume and mutations. Let the wind change its expression.
const racers = new WeakMap<Racer, ReturnType<typeof bodyOf>>();
function actor(r: Racer) {
  let b = racers.get(r);
  if (!b) {
    const body = bodyOf(r.skin.pack);
    b = { ...body, layers: body.layers.filter((l) => !['eyes', 'mouth'].includes(partOf(l.p).cat)) };
    racers.set(r, b);
  }
  return b;
}

const SHOUT = 2.1, BREATH = 4.12;

/** Wind in the eyes, a rallying cry, then a look at the rapidly approaching ground. */
function grit(p: Pen, gust: number, t: number, left: number) {
  const talking = t > SHOUT && t < BREATH;
  const squeeze = left < 0.56 || t < 0.68 || (t > 1.53 && t < 2.04) ||
    (t > 3.42 && t < 3.91) || (left > 1.45 && t > 4.4 && (t - 4.4) % 1.85 < 0.6);
  const startled = !squeeze && (left < 1.45 || t < 1.53);
  for (const d of [-1, 1]) {
    const x = d * 21;
    if (squeeze) {
      p.paint(p.edges([[d * 32, -25], [d * 9, -11], [d * 32, 1]], false), { lw: 7 });
    } else if (startled || talking) {
      p.blob(x, -12, 15, startled ? 19 : 14, { f: '#fff', lw: 4, off: 0 });
      p.dot(x - 3 * d, -12 + (startled ? 6 : -2), startled ? 5 : 7);
      if (talking) p.line([[d * 6, -23], [x, -27], [d * 34, -35]], 5);
    } else {
      p.shape([[d * 4, -10], [d * 38, -25], [d * 33, 1], [d * 16, 5]], { f: '#fff', lw: 4, off: 0 });
      p.dot(d * 17, -8, 5.6);
      p.line([[d * 5, -12], [x, -18], [d * 40, -30 - 4 * gust]], 6);
    }
    p.line([[d * 33, 5], [d * 41, 12], [d * 42, 18 + gust * 6]], 3.5, '#ab365b');
    p.line([[d * 40, 2], [d * 47, 10]], 2.8, '#ab365b');
  }
  if (talking || startled) {
    const h = talking ? 11 + 5 * sin((t - SHOUT) * 17) : 14;
    p.blob(0, 11 + h, talking ? 20 : 10, h, { f: '#832342', lw: 4, off: 0 });
    if (talking) p.blob(0, 11 + h * 1.43, 10, h * 0.28, { f: '#ff91a9', s: false, off: 0 });
    return;
  }
  p.shape([[-20, 18], [-12, 12], [3, 10], [18, 14], [21, 28 + 3 * gust], [0, 25], [-21, 30]], { f: '#fff', lw: 4, off: 0 });
  for (const x of [-10, 0, 10]) p.line([[x, 14], [x + 1, 25]], 2.3);
}

export function diving(c: C2, r: Racer, boil: number, phase: number, gust: number, drive: number, t = 0, left = 0) {
  c.save();
  c.scale(TRACK * (1 + 0.06 * gust), TRACK * (1 - 0.06 * gust));
  drawSperm(c, actor(r), r.genome, { t: phase / 24, boil, bare: true, calm: true, face: (p) => grit(p, gust, t, left) },
    { phase, drive, lean: 0, long: 1.14 });
  c.restore();
}

/** The wave curls up and breaks into drops, each with its own flight time. */
export function splash(p: Pen, s: number, drops = 18) {
  const c = p.c, u = span(s, 0, 0.54), radius = 30 + 165 * (1 - (1 - u) ** 2);
  if (u < 1) {
    c.globalAlpha = 1 - u; c.strokeStyle = '#faffc9'; c.lineWidth = 9 - 8 * u;
    c.beginPath(); c.ellipse(0, 0, radius, radius * 0.29, 0, 0, 7); c.stroke(); c.globalAlpha = 1;
    const crest: P[] = [], high = 18 * (1 - u) + 104 * sin(PI * Math.sqrt(u));
    for (let i = -6; i <= 6; i++) {
      const x = i / 6, w = x * (64 + 108 * u);
      if (i % 2) crest.push([w * 0.7, -high * 0.08]);
      else {
        const y = -high * (0.62 + n2(i, 14) * 0.64);
        crest.push([w - 9, y + 6], [w, y - 4], [w + 9, y + 6]);
      }
    }
    c.globalAlpha = 1 - smooth(u, 0.67, 1);
    p.shape([[-60, 7], ...crest, [60, 7], [0, 14]], { ...MILK, lw: 3 });
    c.globalAlpha = 1;
  }
  for (let i = 0; i < drops; i++) {
    const v = s / (0.45 + n2(i, 9) * 0.46); if (v >= 1) continue;
    const x = (i % 2 ? 1 : -1) * (75 + n2(i, 28) * 134) * Math.sqrt(v);
    const y = (30 - 44 * n2(i, 36)) * v - (160 + n2(i, 16) * 530) * v * (1 - v);
    const r = (4 + n2(i, 38) * 5) * (1 - v * v);
    p.blob(x, y, r, r * 1.58, { ...MILK, lw: 2, rot: (i % 2 ? 1 : -1) * (1.9 * v - 0.8) });
  }
}

/** Keep the tallest hats clear of the speech bubble. */
const sizes = new WeakMap<Racer, number>();
function sizeOf(r: Racer) {
  let z = sizes.get(r);
  if (!z) {
    const [left, top, right] = spermExtent(bodyOf(r.skin.pack), r.genome, true);
    z = min(1.9, 64 / (-top * TRACK), 77 / (max(-left, right) * TRACK));
    sizes.set(r, z);
  }
  return z;
}

/** Head out of the puddle. The racing skin, including whatever the player gave it, stays on. */
export function puddle({ c, t, boil }: Shot, r: Racer) {
  const s = t;
  // The head hits first. The tail keeps moving through the point of impact.
  if (s < 0.24) {
    const u = s / 0.24;
    c.save(); c.beginPath(); c.rect(-130, 0, 260, 210); c.clip();
    c.translate(0, NOSE - 128 * u);
    c.scale(1 + 0.36 * sin(PI * u), 1 - 0.35 * sin(PI * u));
    diving(c, r, boil, r.phase + 32 * s, 0, 0.54); c.restore();
  }
  const p = new Pen(c, 40 + r.id.length, boil, INK, 0.4), grow = 1 + 0.5 * exp(-s * 5) * cos(s * 19);
  c.fillStyle = '#20123f26'; c.beginPath(); c.ellipse(4, 6, 73 * grow, 22, 0, 0, 7); c.fill();
  p.shape(Array.from({ length: 16 }, (_, i): P => {
    const a = i * PI / 8, q = 0.82 + n2(i, 31 + r.id.length) * 0.42;
    return [cos(a) * 74 * q * grow, sin(a) * 23 * q * (2 - grow)];
  }), { ...MILK, lw: 3.3 });
  for (const [x, y, q] of [[-94, 9, 7], [89, -12, 6], [101, 2, 4], [-74, 17, 3]]) {
    p.blob(x * min(1, s * 3), y, q, q * 0.62, { ...MILK, lw: 2.2 });
  }
  const up = smooth(s, 0.48, 0.84);
  if (up > 0) {
    const glance = -0.29 * smooth(s, 0.82, 1.2) + 0.56 * smooth(s, 1.69, 2.15) - 0.37 * smooth(s, 2.68, 3.1);
    const droop = smooth(s, AGAIN, AGAIN + 1.2) * (1 - smooth(s, 6.5, 8.3));
    const look = (glance + 0.24 * droop) * (1 - smooth(s, 6.7, 8.5));
    const accent = sin(PI * span(s, SPEAK, SPEAK + 0.44)) + sin(PI * span(s, AGAIN, AGAIN + 0.4));
    const bob = 8 * sin(PI * up) + 2 * sin(t * 3) + 5 * accent - 12 * droop;
    c.save(); c.beginPath(); c.rect(-100, -180, 200, 182); c.clip();
    const z = sizeOf(r);
    c.translate(12 * look, lerp(72, -19 * z, up) - bob); c.rotate(look);
    c.scale(z * (1 - 0.045 * accent), z * (1 + 0.065 * accent));
    const face: Face = t < AGAIN ? 'gasp' : t < 6.85 ? 'worried' : 'gasp';
    c.scale(TRACK, TRACK);
    drawSperm(c, actor(r), r.genome, {
      t, boil, bare: true, calm: true,
      face: (pen) => gazeOn(pen, face, t, [t < 7 ? glance * 3 : sin(t * 1.8) * 0.7, t < 7 ? droop * 0.6 : -0.85]),
    }, { phase: t * 4, drive: 0.2, lean: 0 });
    c.restore();
    p.shape([[-52, 2], [-23, -5], [0, 1], [21, -6], [52, 2], [33, 12], [-30, 12]], { ...MILK, s: false });
    p.line([[-45, 2], [-23, -5], [0, 1], [21, -6], [45, 2]], 2.5, MILK.s);
  }
  if (s < 0.92) splash(p, s);
}

/** The origin is the tip of the balloon. Slide its body in from the screen edge. */
export function balloon({ c, boil }: Pick<Shot, 'c' | 'boil'>, lines: string[], w: number, size: number, shift = 0) {
  const h = size * (lines.length === 2 ? 1.88 : 1.36), p = new Pen(c, 97, boil);
  c.translate(shift, -h - size * 1.25);
  const tip = -shift, root = tip * 0.65;
  const bubble = p.curve([[-w, -h + 8], [-w * 0.65, -h - 4], [w * 0.55, -h - 3], [w, -h + 6], [w, h - 8],
    [w * 0.73, h], [root + 14, h], [tip, h + size * 1.62], [root - 9, h], [-w * 0.7, h], [-w - 4, h - 7]], true);
  c.translate(2, 4); p.paint(bubble, { f: INK, s: false }); c.translate(-2, -4);
  p.paint(bubble, { f: '#fff6e6', lw: size * 0.15, off: 0 });
  c.font = `800 ${size}px ${BODY}`; c.fillStyle = INK; c.textAlign = 'center'; c.textBaseline = 'middle';
  lines.forEach((s, i) => c.fillText(s, 0, 1 + (i - (lines.length - 1) / 2) * size * 1.25, 2 * w - 20));
}

const where = () => tr("Où est l'ovule ?", 'Where’s the Egg?');
export const balloonScale = (t: number, from: number, to: number) => pop(span(t, from, from + 0.32)) * smooth(to - t, 0, 0.16);

export function rally(c: C2, boil: number, t: number, H: number, x: number, y: number) {
  if (t <= SHOUT || t >= BREATH) return;
  const size = Math.min(1, H / 370);
  at(c, x, y - 51, size * balloonScale(t, SHOUT, BREATH), -0.045, () => {
    balloon({ c, boil }, [tr('Je peux le faire !', 'I can do it!')], 122, 23);
  });
}

export function questions(f: Shot) {
  const { c, t, H } = f, second = t >= AGAIN;
  const from = second ? AGAIN : SPEAK, to = second ? 6.63 : 3.88;
  if (t <= from || t >= to) return;
  const tip = height(H) - 105 * ZOOM / DETAIL + (second ? 10 : 0);
  at(c, 0, tip, balloonScale(t, from, to), second ? 0.04 : -0.035, () => {
    if (second) balloon(f, [tr("J'ai échoué ?", 'Did I fail?')], 110, 27);
    else balloon(f, [tr('Mais...', 'But...'), where()], 146, 27);
  });
}
