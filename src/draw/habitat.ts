// The place a creature poses in: one of the twelve worlds or the five circuits, seen from the side.
import { HOMES } from '../../shared/beast';
import { n2 } from '../../shared/rng';
import { LOOKS } from '../world';
import { dots, Pen, type C2, type P } from './ink';
import { SCENERY } from './themes';

export const homeLook = (home: number) => LOOKS[Math.floor((home % HOMES) / 2)][home % 2];
/** Fills a w x h rectangle. `floor` is the height of the ground, from the top. */
export function habitat(c: C2, w: number, h: number, home: number, floor = h * 0.8) {
  const b = homeLook(home), art = SCENERY[Math.floor((home % HOMES) / 2)], k = Math.min(w / 360, h / 420) * 1.05, n = (i: number, j: number) => n2(home * 37 + i, j), s = `${home}`.length;
  c.save(); c.beginPath(); c.rect(0, 0, w, h); c.clip(); c.fillStyle = b.bg; c.fillRect(0, 0, w, h);
  c.save(); c.scale(k * 1.2, k * 1.2); c.fillStyle = dots(b.bg2, 2.3, 9); c.fillRect(0, 0, w / k, h / k); c.restore();
  // Silhouettes standing in the distance, taller towards the sides
  for (let i = 0; i < 7; i++) {
    const side = i % 2 ? 1 : -1, x = w / 2 + side * (0.12 + 0.14 * Math.floor(i / 2) + n(i, 1) * 0.06) * w, z = (1.15 + n(i, 2) * 0.7) * k, kind = Math.floor(n(i, 3) * art.deco.length);
    c.save(); c.translate(x, floor - (62 + n(i, 4) * 60) * z - (6 - i) * 9 * k); c.scale(z, z); art.deco[kind](new Pen(c, 9 + i + s, 0), b.deco, b.deco2); c.restore();
  }
  // Someone always peeks from behind the ground
  for (const [i, x] of [[0, 0.1], [1, 0.9]] as const) { if (n(i, 8) < 0.25) continue; c.save(); c.translate(w * x, floor - 9 * k); c.scale(k * 1.15, k * 1.15); art.locals[Math.floor(n(i, 9) * art.locals.length)](new Pen(c, 21 + i, 0)); c.restore(); }
  const p = new Pen(c, 7, 0), top: P[] = []; for (let x = -20; x <= w + 20; x += 12) top.push([x, floor - art.wave(x / k + home * 90) * 0.55 * k]);
  const g = p.shape([[-300, h + 260], [-130, (h + floor) / 2], [-40, floor], ...top, [w + 40, floor], [w + 130, (h + floor) / 2], [w + 300, h + 260]], { f: b.wall, lw: 4 * k, off: 0 });
  p.clip(g, () => { c.save(); c.scale(k * 1.2, k * 1.2); c.fillStyle = dots(b.wall2, 2.2, 8); c.fillRect(0, 0, w / k, h / k); c.restore(); p.line(top.map(([x, y]) => [x, y + 9 * k] as P), 5 * k, b.accent); for (let i = 0; i < 5 * Math.max(1, Math.round((h - floor) / (150 * k))); i++) { c.save(); c.translate(w * (0.08 + (i % 5) * 0.21), floor + (44 + n(i, 12) * 60 + Math.floor(i / 5) * 140) * k); c.scale(k * 0.9, k * 0.9); art.litter[i % art.litter.length](new Pen(c, 40 + i, 0), b.wall2, b.accent); c.restore(); } });
  c.restore();
}
