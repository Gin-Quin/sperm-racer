// One continuous shot from the landing spot to the clearing from the opening film.
import { groundOf } from '../beast/draw';
import { Pen } from '../draw/ink';
import { heartShape } from '../draw/things';
import { getLang, type Bi } from '../i18n';
import { gathering } from '../levels/art/l12-crowd';
import { contact, DETAIL, height, questions, ZOOM } from '../levels/art/l12-landing';
import type { Racer } from '../race';
import { at, ease, pop, span, type Face, type Shot } from './cast';
import { hearts, iris, lakeside, lakesideForeground, lover, partner, veil } from './valley';

export interface Finish { me: Racer; metres: number }
export const LENGTH = 58;
const PULLBACK = 7, REVEAL = 44, WIDE = 50;
export const narration: [number, number, Bi][] = [
  [15.3, 19.17, ['Contemplant pour la première fois le grand ciel bleu', 'As they gazed up at the vast blue sky']],
  [19.17, 22.82, ['qui se découpait devant leurs yeux ébahis,', 'stretching out before their astonished eyes for the very first time,']],
  [24.19, 29.93, ["nos spermatozoïdes comprenaient que leur grande mission d'apporter la vie", 'our little swimmers realised that their great mission to bring new life into the world…']],
  [31.15, 34.98, ['avait subi un léger contretemps.', '…had hit a slight snag.']],
];
// Only the two alternate readings have a pause after "bleu".
const alternate = narration.slice();
alternate[1] = [19.62, 23.31, narration[1][2]];
const english = narration.slice();
english[1] = [19.17, 23.55, narration[1][2]];
english[3] = [31.15, 33.25, narration[3][2]];
export const narrationFor = (take?: number) => take === 1 || take === 2 ? alternate :
  take === undefined && getLang() === 'en' ? english : narration;

export function closing(f: Shot, finish: Finish) {
  const { c, H, t, still } = f, [x, y] = contact(finish.metres);
  // Interpolate the logarithm of the scale. The fractional pullback speeds
  // up gently, then settles into a hold on the two partners.
  const u = span(t, PULLBACK, WIDE);
  const out = 0.8 * u + 0.2 * u ** 2 + 1.2 * u ** 12 * (1 - u);
  const zoom = ZOOM ** (1 - out);
  const angle = still ? 0 : -0.34 * Math.sin(Math.PI * ease(span(t, PULLBACK, REVEAL)));
  const faceIn = ease(span(zoom, 10, 4)), pan = ease(span(zoom, 4.4, 1));
  const meet = ease(span(t, REVEAL, 49)), bob = Math.sin(t * 2.8) * 1.8 * pan;
  const left = -95 + 13 * meet, feet = 236, bottom = groundOf(partner(0));
  // First follow the landing spot, then frame the face and finally the pair.
  c.save();
  c.translate(left * pan, height(H) * (1 - faceIn) + 28 * pan);
  c.rotate(angle); c.scale(zoom, zoom);
  c.translate(-left - x * (1 - faceIn), bottom - feet - y * (1 - faceIn));
  if (zoom < 26) {
    lakeside(f, 0);
    for (const q of [-1, 1]) {
      c.fillStyle = 'rgba(32,18,63,.2)'; c.beginPath(); c.ellipse(q * left, feet, 66, 10, 0, 0, 7); c.fill();
    }
  }
  // From the first close-up, the blue partner keeps smiling through the pullback.
  const blue: Face = t < 33 ? 'gasp' : t < 36.5 ? 'smile' : t < 39 ? 'bliss'
    : t < 42.4 ? 'smile' : t < REVEAL ? 'bliss' : t < 46 ? 'smile' : t < 49.5 ? 'bliss' : 'stars';
  const orange: Face = t < 46 ? 'gasp' : t < 49.5 ? 'bliss' : t < 52.3 ? 'gasp' : 'stars';
  const lean = 0.09 * meet;
  // Anchor the splash to the drawing even as the couple leans together.
  c.save(); c.translate(left, feet + bob); c.rotate(lean);
  lover(f, 0, 0, 0, 1, 1, blue, 0, zoom);
  const crush = ease(span(t, 41, 41.8)) * (1 - ease(span(t, REVEAL, 46.5)));
  if (crush) at(c, 12, -bottom - 73, 0.48, 0, () => hearts(f, 3, crush, 0));
  at(c, x, y - bottom, 1 / DETAIL, 0, () => gathering(f, finish.me, zoom / DETAIL, angle));
  c.restore();
  if (zoom < 10) lover(f, 1, -left, feet - bob, 1, -1, orange, -lean, zoom);
  if (meet) hearts(f, 8, meet, 86);
  if (t > 52.3) at(c, 0, 51, pop(span(t, 52.3, 53.1)) * (1 + 0.055 * Math.sin(t * 7)), 0,
    () => heartShape(new Pen(c, 34, f.boil), 29, '#ff4f7f', 4));
  if (zoom < 26) lakesideForeground(f);
  c.restore();
  questions(f);
  iris(f, 1 - ease(span(t, 55.65, 57.3)), '#ff5d8f');
  veil(f, '#05030c', span(t, 57.25, LENGTH));
}
