// The opening film: shown once to whoever arrives, and again from the settings.
import '../intro/intro.css';
import { packBody, unpackBody, type Egg } from '../../shared/beast';
import * as audio from '../audio';
import { keepAwake, screen, show, stage, ui } from '../app';
import { plainEgg } from '../beast/draw';
import { frameOf } from '../beast/view';
import { h } from '../dom';
import { tr } from '../i18n';
import { draw, lasts, prepare, shotName, strike, type Page } from '../intro/film';
import { EGG, END } from '../intro/marks';
import { Sound } from '../intro/score';
import { newSeed } from '../store';

export interface Film { /** The creature to hatch in the last shot. */ egg?: Egg; /** Opens the screen that comes after. */ next(): void; /** Over, or skipped. */ done(): void }
/** The longest the film waits for its recordings, behind a black screen. */
const PATIENCE = 6000;

/** The canvas of the film, as sharp as the phone can follow. */
function reel(pack?: string) {
  const cv = h('canvas', null), c = cv.getContext('2d')!; let q = 1, slow = 0;
  const page: Page = { W: 1, H: 1, still: matchMedia('(prefers-reduced-motion: reduce)').matches, low: 0, hatch: pack ? { pack, x: 0, y: -60, s: 1 } : null };
  const size = () => { const d = Math.min(2, window.devicePixelRatio || 1) * q, w = Math.round(ui.clientWidth * d), hh = Math.round(ui.clientHeight * d); if (w === page.W && hh === page.H) return; cv.width = page.W = w; cv.height = page.H = hh; page.low = stage.safeBot * 400 / ui.clientWidth; };
  /** A slow phone gets fewer pixels, not fewer pictures. */
  const pace = (took: number) => { if (took > 0.03 && took < 1) slow += took > 0.06 ? 4 : 1; else slow = Math.max(0, slow - 0.5); if (slow > 24 && q > 0.55) { q *= 0.8; slow = 0; } };
  return { cv, page, show(t: number) { size(); draw(c, t, page); }, pace };
}
/** Heavy drawings, a few at a time. */
async function props() { const x = document.createElement('canvas').getContext('2d')!; let from = performance.now(); for (const _ of prepare(x)) if (performance.now() - from > 10) { await new Promise((r) => setTimeout(r)); from = performance.now(); } }
const ready = (sound: Sound) => Promise.all([props(), Promise.race([sound.load(), new Promise((r) => setTimeout(r, PATIENCE))])]);

/** To be called as soon as the film is likely to be shown: its recordings travel while the title is on. */
export const rewind = () => void new Sound().load();
export function film(o: Film) {
  const r = reel(o.egg && packBody({ ...o.egg, layers: [] })), { cv, page } = r, sound = new Sound(); let t = 0, last = 0, on = false, over = false, landed = false;
  const box = h('div', { class: 'cinema' }, cv, h('button', { type: 'button', class: 'skip', onclick: () => { audio.unlock(); end(); } }, tr('Passer', 'Skip')));
  const end = () => { if (over) return; over = true; sound.stop(); void keepAwake(false); if (!landed) o.next(); box.remove(); strike(); o.done(); };
  /** The next screen opens under the film, which takes the creature to its place in it, then fades. */
  const land = () => {
    landed = true; o.next(); ui.append(box); box.querySelector('.skip')?.remove(); const w = ui.querySelector<HTMLCanvasElement>('.window canvas'); if (!w || !page.hatch) return;
    const r = w.getBoundingClientRect(), u = ui.getBoundingClientRect(), k = u.width / 400, f = frameOf(unpackBody(page.hatch.pack), r.width, r.height, { pad: 14, floor: r.height * 0.8 }); Object.assign(page.hatch, { x: (r.left - u.left + f.x - u.width / 2) / k, y: (r.top - u.top + f.y - u.height / 2) / k, s: f.s / k });
  };
  const step = (ts: number) => {
    if (over) return; if (!box.isConnected) { over = true; sound.stop(); strike(); return; } requestAnimationFrame(step); const took = last ? (ts - last) / 1000 : 0, dt = Math.min(0.1, took); last = ts; if (!on) return;
    t = sound.sync(t + dt); if (page.hatch && !landed && t > EGG - 0.4) land(); if (t >= lasts(page.hatch)) return end();
    if (landed && t > END - 0.45) { box.classList.add('fades'); cv.style.opacity = String(Math.max(0, (END - t) / 0.45)); }
    r.show(t); r.pace(took);
  };
  audio.play(null); show(screen('solid')); ui.append(box); void keepAwake(true); requestAnimationFrame(step); void ready(sound).then(() => { on = true; });
}

const clock = (t: number) => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`;
/** The page behind /?intro : the film over and over, with a clock and the name of the shot, to talk about it. /?intro=36 starts at that second. */
export function review(ask: URLSearchParams) {
  const pack = () => packBody({ ...plainEgg(newSeed()), layers: [] }), r = reel(pack()), long = lasts(r.page.hatch); let t = Math.min(long - 0.1, Math.max(0, Number(ask.get('intro')) || 0)), last = 0, on = false, play = true, busy = false, seen = -1, sound = new Sound();
  /** The sound starts over, from where the picture is, once its recordings are there. */
  const cut = () => { sound.stop(); const s = sound = new Sound(); busy = true; void s.load().then(() => { if (s === sound) busy = false; }); }, label = h('b', null, ''), bar = h('input', { type: 'range', min: '0', max: String(long), step: '0.1', 'aria-label': 'Moment du film' }), key = h('button', { type: 'button', class: 'key' }, '❚❚');
  const run = (go: boolean) => { audio.unlock(); if (go === play) return; play = go; cut(); key.textContent = go ? '❚❚' : '▶'; key.setAttribute('aria-label', go ? 'Pause' : 'Lecture'); }, go = (to: number) => { t = Math.min(long - 0.1, Math.max(0, to)); seen = -1; cut(); };
  key.setAttribute('aria-label', 'Pause'); key.addEventListener('click', () => run(!play)); r.cv.addEventListener('click', () => { if (audio.awake()) run(!play); else audio.unlock(); }); bar.addEventListener('input', () => go(Number(bar.value)));
  const hint = h('div', { class: 'hint' }, 'Touche l’image pour le son'), box = h('div', { class: 'cinema review' }, r.cv, h('div', { class: 'deck' }, h('div', { class: 'row' }, key, h('div', { class: 'grow' }, label, bar)), hint));
  window.addEventListener('keydown', (e) => { if (e.key === ' ') { e.preventDefault(); run(!play); } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); go(t + (e.key === 'ArrowLeft' ? -2 : 2)); } });
  const step = (ts: number) => {
    requestAnimationFrame(step); const took = last ? (ts - last) / 1000 : 0; last = ts; if (!on) return; hint.hidden = !!audio.awake(); if (play && !busy) t = sound.sync(t + Math.min(0.1, took));
    if (t >= long) { t = 0; cut(); r.page.hatch!.pack = pack(); }
    if (play || t !== seen) {
      r.show(t); seen = t; if (play) r.pace(took);
      label.textContent = `${clock(t)}  ·  ${busy ? 'Chargement…' : shotName(t)}`; bar.value = String(t);
    }
  };
  show(screen('solid')); ui.append(box); void keepAwake(true); requestAnimationFrame(step); void ready(sound).then(() => { on = true; });
}
