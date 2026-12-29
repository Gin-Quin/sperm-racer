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
import velours from '../intro/gouttes/01-velours.mp3';
import ventouse from '../intro/gouttes/02-ventouse.mp3';
import flan from '../intro/gouttes/03-flan.mp3';
import gouffre from '../intro/gouttes/04-gouffre.mp3';
import fil from '../intro/gouttes/05-fil-de-glu.mp3';
import source from '../intro/gouttes/06-source.mp3';
import sirop from '../intro/gouttes/07-sirop.mp3';
import bulle from '../intro/gouttes/08-bulle.mp3';
import creme from '../intro/gouttes/09-creme.mp3';
import perle from '../intro/gouttes/10-perle.mp3';
import { EGG, END, LIGHT } from '../intro/marks';
import { ENDS, MIX, RUN, Sound, TUNES, warm, type Mix } from '../intro/score';
import { PLOP } from '../intro/valley';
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
const drops = [
  { name: 'Original', url: undefined },
  { url: velours, name: 'Velours' }, { url: ventouse, name: 'Ventouse' }, { url: flan, name: 'Flan' },
  { url: gouffre, name: 'Gouffre' }, { url: fil, name: 'Fil de glu' },
  { url: source, name: 'Source' }, { url: sirop, name: 'Sirop' }, { url: bulle, name: 'Bulle' },
  { url: creme, name: 'Crème' }, { url: perle, name: 'Perle' },
];
/** The page behind /?intro : the film over and over, with a clock and the name of the shot, to talk about it, and its tunes to compare. /?intro=36 starts at that second, &son=2 with the second tune, &course=1 with the tune of the race, &fin=3 with the third end. */
export function review(ask: URLSearchParams) {
  const place = (name: string, list: unknown[], or: number) => (list[Number(ask.get(name)) - 1] ? Number(ask.get(name)) - 1 : or);
  const audition = ask.has('goutte'), mix: Mix = { tune: place('son', TUNES, MIX.tune), end: place('fin', ENDS, MIX.end), race: ask.has('course') ? ask.get('course') !== '0' : MIX.race };
  // "ploc" chooses the take for the whole film. "goutte" loops just the first shot.
  const plocId = ask.get(audition ? 'goutte' : 'ploc');
  mix.drop = !audition && plocId === '0' ? undefined : drops[Number(plocId)]?.url ?? MIX.drop;
  if (audition) { mix.solo = ask.get('solo') === '1'; mix.race = false; }
  const take = () => drops.findIndex((d) => d.url === mix.drop);
  const start = () => PLOP - (mix.solo ? 0.5 : 1.3), from = audition ? start() : Number(ask.get('intro'));
  const pack = () => packBody({ ...plainEgg(newSeed()), layers: [] }), r = reel(pack()), long = audition ? PLOP + 5 : lasts(r.page.hatch); let t = Math.min(long - 0.1, Math.max(0, from || 0)), last = 0, on = false, play = true, busy = false, seen = -1, sound = new Sound({ ...mix });
  /** The sound starts over, from where the picture is, once its recordings are there. */
  const cut = () => { sound.stop(); const s = sound = new Sound({ ...mix }); busy = true; void s.load().then(() => { if (s === sound) busy = false; }); }, label = h('b', null, ''), bar = h('input', { type: 'range', min: '0', max: String(long), step: '0.1', 'aria-label': 'Moment du film' }), key = h('button', { type: 'button', class: 'key' }, '❚❚');
  const run = (go: boolean) => { audio.unlock(); if (go === play) return; play = go; cut(); key.textContent = go ? '❚❚' : '▶'; key.setAttribute('aria-label', go ? 'Pause' : 'Lecture'); }, go = (to: number) => { t = Math.min(long - 0.1, Math.max(0, to)); seen = -1; cut(); };
  key.setAttribute('aria-label', 'Pause'); key.addEventListener('click', () => run(!play)); r.cv.addEventListener('click', () => { if (audio.awake()) run(!play); else audio.unlock(); }); bar.addEventListener('input', () => go(Number(bar.value)));
  const pick = (name: string, on: () => boolean, choose: () => void) => { const b = h('button', { type: 'button', class: 'pick', onclick: () => { audio.unlock(); choose(); } }, name); marks.push(() => b.setAttribute('aria-pressed', String(on()))); return b; }, marks: (() => void)[] = [];
  const rows = [h('div', { class: 'row' }), h('div', { class: 'row' }), h('div', { class: 'row' })];
  const set = (o: Partial<Mix>) => {
    Object.assign(mix, o); for (const m of marks) m();
    const q = new URLSearchParams(location.search);
    // What was just chosen is heard at once: the film goes where it plays, unless it is already there.
    const to = audition || 'drop' in o || ('tune' in o && t > (mix.race ? RUN : LIGHT)) ? start() : 'end' in o ? LIGHT - 3 : null;
    if (audition) {
      q.set('goutte', String(take())); q.set('solo', mix.solo ? '1' : '0');
    } else {
      q.set('son', String(mix.tune + 1)); q.set('course', mix.race ? '1' : '0'); q.set('fin', String(mix.end + 1)); q.set('ploc', String(take()));
      if (to !== null) q.set('intro', '');
    }
    history.replaceState(null, '', `?${q}`);
    if (to !== null) t = to;
    if (play) cut(); else run(true);
  };
  const takes = h('div', { class: 'picks takes drops', role: 'group', 'aria-label': 'Ploc' });
  drops.forEach(({ url, name }, i) => {
    if (audition && !i) return;
    const button = pick(String(i), () => mix.drop === url, () => set({ drop: url }));
    button.title = name; takes.append(button);
  });
  if (audition) {
    rows[0].append(takes, pick('Isoler', () => !!mix.solo, () => set({ solo: !mix.solo })));
  } else {
    const list = (label: string, l: unknown[], what: 'tune' | 'end') => h('div', { class: 'picks takes', role: 'group', 'aria-label': label }, l.map((_, i) => pick(String(i + 1), () => mix[what] === i, () => set({ [what]: i }))));
    const runs = h('div', { class: 'picks', role: 'group', 'aria-label': 'Musique pendant la course' }, pick('Course', () => mix.race, () => set({ race: true })), pick('Même son', () => !mix.race, () => set({ race: false })));
    const name = h('span', { 'aria-live': 'polite' });
    marks.push(() => { name.textContent = drops[take()].name; });
    rows[0].append(h('i', null, 'Son'), list('Son', TUNES, 'tune')); rows[1].append(h('i', null, 'Départ'), runs, h('i', null, 'Fin'), list('Fin', ENDS, 'end')); rows[2].append(h('div', { class: 'ploc' }, h('i', null, 'Ploc'), name), takes);
  }
  for (const m of marks) m();
  const hint = h('div', { class: 'hint' }, 'Touche l’image pour le son'), box = h('div', { class: 'cinema review' }, r.cv, h('div', { class: 'deck' }, h('div', { class: 'row' }, key, h('div', { class: 'grow' }, label, bar)), audition ? rows[0] : rows, hint));
  window.addEventListener('keydown', (e) => { if (e.key === ' ') { e.preventDefault(); run(!play); } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); go(t + (e.key === 'ArrowLeft' ? -2 : 2)); } });
  const step = (ts: number) => {
    requestAnimationFrame(step); const took = last ? (ts - last) / 1000 : 0; last = ts; if (!on) return; hint.hidden = !!audio.awake(); if (play && !busy && (!audition || hint.hidden)) t = sound.sync(t + Math.min(0.1, took));
    if (t >= long) { t = audition ? start() : 0; cut(); if (!audition) r.page.hatch!.pack = pack(); }
    if (play || t !== seen) {
      r.show(t); seen = t; if (play) r.pace(took);
      const name = busy ? 'Chargement…' : audition ? `${take()}. ${drops[take()].name}` : shotName(t);
      label.textContent = `${clock(t)}  ·  ${name}`; bar.value = String(t);
    }
  };
  show(screen('solid')); ui.append(box); void keepAwake(true); requestAnimationFrame(step); void ready(sound).then(() => { on = true; if (!audition) void warm(); });
}
