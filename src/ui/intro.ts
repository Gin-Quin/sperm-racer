// The opening film: shown once to whoever arrives, and again from the settings.
import '../intro/intro.css';
import { packBody, unpackBody, type Egg } from '../../shared/beast';
import * as audio from '../audio';
import { keepAwake, screen, show, stage, ui } from '../app';
import { frameOf } from '../beast/view';
import { h } from '../dom';
import { tr } from '../i18n';
import { draw, lasts, prepare, strike, type Page } from '../intro/film';
import { EGG, END } from '../intro/marks';
import { Sound } from '../intro/score';

export interface Film { /** The creature to hatch in the last shot. */ egg?: Egg; /** Opens the screen that comes after. */ next(): void; /** Over, or skipped. */ done(): void }
/** The longest the film waits for its recordings, behind a black screen. */
const PATIENCE = 6000;

export function film(o: Film) {
  const cv = h('canvas', null), c = cv.getContext('2d')!, sound = new Sound(), pack = o.egg && packBody({ ...o.egg, layers: [] });
  const page: Page = { W: 1, H: 1, still: matchMedia('(prefers-reduced-motion: reduce)').matches, low: 0, hatch: pack ? { pack, x: 0, y: -60, s: 1 } : null };
  let t = 0, last = 0, ready = false, over = false, landed = false, q = 1, slow = 0;
  const box = h('div', { class: 'cinema' }, cv, h('button', { type: 'button', class: 'skip', onclick: () => { audio.unlock(); end(); } }, tr('Passer', 'Skip')));
  const size = () => { const d = Math.min(2, window.devicePixelRatio || 1) * q, w = Math.round(ui.clientWidth * d), hh = Math.round(ui.clientHeight * d); if (w === page.W && hh === page.H) return; cv.width = page.W = w; cv.height = page.H = hh; page.low = stage.safeBot * 400 / ui.clientWidth; };
  const end = () => { if (over) return; over = true; sound.stop(); void keepAwake(false); if (!landed) o.next(); box.remove(); strike(); o.done(); };
  /** The next screen opens under the film, which takes the creature to its place in it, then fades. */
  const land = () => {
    landed = true; o.next(); ui.append(box); box.querySelector('.skip')?.remove(); const w = ui.querySelector<HTMLCanvasElement>('.window canvas'); if (!w || !page.hatch) return;
    const r = w.getBoundingClientRect(), u = ui.getBoundingClientRect(), k = u.width / 400, f = frameOf(unpackBody(page.hatch.pack), r.width, r.height, 14, r.height * 0.8); Object.assign(page.hatch, { x: (r.left - u.left + f.x - u.width / 2) / k, y: (r.top - u.top + f.y - u.height / 2) / k, s: f.s / k });
  };
  const step = (ts: number) => {
    if (over) return; if (!box.isConnected) { over = true; sound.stop(); strike(); return; } requestAnimationFrame(step); const took = last ? (ts - last) / 1000 : 0, dt = Math.min(0.1, took); last = ts; if (!ready) return; size();
    t = sound.sync(t + dt); if (page.hatch && !landed && t > EGG - 0.4) land(); if (t >= lasts(page.hatch)) return end();
    if (landed && t > END - 0.45) { box.classList.add('fades'); cv.style.opacity = String(Math.max(0, (END - t) / 0.45)); }
    draw(c, t, page); if (took > 0.03 && took < 1) slow += took > 0.06 ? 4 : 1; else slow = Math.max(0, slow - 0.5); if (slow > 24 && q > 0.55) { q *= 0.8; slow = 0; } // a slow phone gets fewer pixels, not fewer pictures
  };
  audio.play(null); show(screen('solid')); ui.append(box); void keepAwake(true); size(); requestAnimationFrame(step);
  const props = (async () => { const x = document.createElement('canvas').getContext('2d')!; let from = performance.now(); for (const _ of prepare(x)) if (performance.now() - from > 10) { await new Promise((r) => setTimeout(r)); from = performance.now(); } })();
  void Promise.all([props, Promise.race([sound.load(), new Promise((r) => setTimeout(r, PATIENCE))])]).then(() => { ready = true; });
}
