// The opening film, shot after shot. Nothing is recorded but the voice: it is all drawn on the spot, like the game.
import { newFrame } from '../draw/ink';
import { BODY, INK, type C2 } from '../draw/ink';
import { bi } from '../i18n';
import { creature, recruit, tad, type Shot } from './cast';
import { descent, diploma, drill, line, pushUps, rank, samurai, sly } from './camp';
import { heir, HEIR, logo, silhouette, you, type Hatch } from './finale';
import { END, LINES, LOGO, M, SHOW } from './marks';
import { crowd, drone, fight, start, tails } from './rush';
import { drop, intoLake, love, spent } from './valley';

type Draw = (f: Shot, h: Hatch | null) => void;
/** From when each shot is on, until the next one, and its name on the review page. */
const SHOTS: [number, Draw, string][] = [
  [0, drop, 'La goutte'], [M.all - 0.45, intoLake, 'La vallée et le lac'], [M.pool - 1.35, descent, 'La piscine'], [M.count - 0.2, line, 'La rangée'], [M.raw - 0.3, pushUps, 'Les pompes'], [M.drill - 0.6, drill, 'La formation'], [M.samurai - 0.35, samurai, 'Le samouraï'], [M.ripe - 0.4, diploma, 'Le diplôme'], [M.ready - 0.1, sly, 'Le regard'],
  [M.love - 0.76, love, 'La rencontre'], [M.go - 0.24, start, 'Le départ'], [M.done - 0.25, spent, 'KO'], [M.fight - 0.2, fight, 'La course'], [M.egg - 0.3, fight, 'L’Ovule'], [M.crowd - 0.15, crowd, 'La marée'], [M.wiggle - 0.2, tails, 'Les flagelles'], [M.drone - 0.15, drone, 'Le drone'], [M.stage - 0.1, heir, 'L’espèce'], [SHOW, you, 'Le podium'], [LOGO - 0.1, logo, 'Le logo et l’œuf'],
];
const shotAt = (t: number) => { let i = SHOTS.length - 1; while (i && t < SHOTS[i][0]) i--; return i; };
export const shotName = (t: number) => `${shotAt(t) + 1}. ${SHOTS[shotAt(t)][2]}`;
/** The heavy drawings, made a few at a time before the film starts. */
export function* prepare(c: C2): Generator<void> { for (let b = 0; b < 3; b++) { creature(c, 'heir', HEIR(), b, 1); yield; } silhouette(c); yield; for (const fine of [true, false]) { rank(c, fine); yield; } for (let i = 0; i < 40; i++) { for (const size of [0.2, 0.4]) recruit(c, i, i % 3, size); if (i % 4 === 3) yield; } for (let k = 0; k < 8; k++) { for (let n = 0; n < 8; n++) tad(c, k, (n / 8) * 6.2832 + 0.01); yield; } }

export { strike } from './cast';
export interface Page { /** Pixels of the canvas. */ W: number; H: number; still: boolean; /** Room kept at the bottom of the phone, in units. */ low: number; hatch: Hatch | null }
export const lasts = (h: Hatch | null) => (h ? END : LOGO + 2.6);
/** Draws the picture of the moment `t`. */
export function draw(c: C2, t: number, o: Page) {
  newFrame(); const i = shotAt(t);
  const k = o.W / 400, H = o.H / k / 2; c.setTransform(k, 0, 0, k, o.W / 2, o.H / 2); c.globalAlpha = 1; c.save(); SHOTS[i][1]({ c, t, s: t - SHOTS[i][0], H, boil: Math.floor(t * 7) % 3, still: o.still }, o.hatch); c.restore(); subtitle(c, t, H - o.low);
}
function subtitle(c: C2, t: number, low: number) {
  const l = LINES.find(([a, b]) => t >= a && t < b); if (!l) return; c.font = `800 19px ${BODY}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  const cut = (max: number) => { const out: string[] = []; let row = ''; for (const w of bi(l[2]).split(' ')) { const n = row ? row + ' ' + w : w; if (row && c.measureText(n).width > max) { out.push(row); row = w; } else row = n; } out.push(row); return out; };
  let rows = cut(345); for (let w = 325; w > 120; w -= 20) { const r = cut(w); if (r.length > rows.length) break; rows = r; } // no word left alone on its line
  c.globalAlpha = Math.min(1, (t - l[0]) * 8, (l[1] - t) * 8); for (const [i, s] of rows.entries()) { const y = low - 34 - (rows.length - 1 - i) * 25; c.lineWidth = 6.5; c.strokeStyle = INK; c.strokeText(s, 0, y); c.fillStyle = '#fff'; c.fillText(s, 0, y); } c.globalAlpha = 1;
}
