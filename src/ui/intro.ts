// The player and review controls shared by both films.
import '../intro/intro.css';
import { packBody, unpackBody, type Egg } from '../../shared/beast';
import * as audio from '../audio';
import { keepAwake, screen, show, stage, ui } from '../app';
import { plainEgg } from '../beast/draw';
import { frameOf } from '../beast/view';
import { h } from '../dom';
import { bi, tr } from '../i18n';
import { draw, lasts, prepare, shotName, strike, type Page } from '../intro/film';
import { LENGTH, narrationFor, type Finish } from '../intro/ending';
import { EGG, END, LINES } from '../intro/marks';
import { auditions, openings, Sound, styles, takes, type VoiceStyle } from '../intro/score';
import { newSeed } from '../store';

export interface Film { finish?: Finish; /** The creature to hatch in the last shot. */ egg?: Egg; /** Opens the screen that comes after. */ next(): void; /** Over, or skipped. */ done?(): void }
/** The longest the film waits for its recordings, behind a black screen. */
const PATIENCE = 6000;

/** The canvas of the film, as sharp as the phone can follow. */
function reel(pack?: string, finish?: Finish) {
  const cv = h('canvas', null), c = cv.getContext('2d')!; let q = 1, slow = 0;
  const page: Page = { W: 1, H: 1, still: matchMedia('(prefers-reduced-motion: reduce)').matches, low: 0, hatch: pack ? { pack, x: 0, y: -60, s: 1 } : null };
  const size = () => { const d = Math.min(2, window.devicePixelRatio || 1) * q, w = Math.round(ui.clientWidth * d), hh = Math.round(ui.clientHeight * d); if (w === page.W && hh === page.H) return; cv.width = page.W = w; cv.height = page.H = hh; page.low = stage.safeBot * 400 / ui.clientWidth; };
  /** A slow phone gets fewer pixels, not fewer pictures. */
  const pace = (took: number) => { if (took > 0.03 && took < 1) slow += took > 0.06 ? 4 : 1; else slow = Math.max(0, slow - 0.5); if (slow > 24 && q > 0.55) { q *= 0.8; slow = 0; } };
  return { cv, page, length: finish ? LENGTH : lasts(page.hatch), show(t: number, take?: number) { size(); draw(c, t, page, finish, take); }, pace };
}
/** Heavy drawings, a few at a time. */
async function props() { const x = document.createElement('canvas').getContext('2d')!; let from = performance.now(); for (const _ of prepare(x)) if (performance.now() - from > 10) { await new Promise((r) => setTimeout(r)); from = performance.now(); } }
const ready = (sound: Sound) => Promise.all([
  sound.film === 'intro' && props(),
  Promise.race([sound.load(), new Promise((r) => setTimeout(r, sound.film === 'intro' ? PATIENCE : 300))]),
]);

/** To be called as soon as the film is likely to be shown: its recordings travel while the title is on. */
export const rewind = () => void new Sound().load();
export function film(o: Film) {
  const r = reel(o.egg && packBody({ ...o.egg, layers: [] }), o.finish), { cv, page } = r, sound = new Sound(o.finish ? 'ending' : 'intro'); let t = 0, last = 0, on = false, over = false, landed = false;
  const box = h('div', { class: 'cinema' }, cv, h('button', { type: 'button', class: 'skip', onclick: () => { audio.unlock(); end(); } }, tr('Passer', 'Skip')));
  const end = () => { if (over) return; over = true; sound.stop(); void keepAwake(false); if (!landed) o.next(); box.remove(); strike(); o.done?.(); };
  /** The next screen opens under the film, which takes the creature to its place in it, then fades. */
  const land = () => {
    landed = true; o.next(); ui.append(box); box.querySelector('.skip')?.remove(); const w = ui.querySelector<HTMLCanvasElement>('.window canvas'); if (!w || !page.hatch) return;
    const r = w.getBoundingClientRect(), u = ui.getBoundingClientRect(), k = u.width / 400, f = frameOf(unpackBody(page.hatch.pack), r.width, r.height, { pad: 14, floor: r.height * 0.8 }); Object.assign(page.hatch, { x: (r.left - u.left + f.x - u.width / 2) / k, y: (r.top - u.top + f.y - u.height / 2) / k, s: f.s / k });
  };
  const step = (ts: number) => {
    if (over) return; if (!box.isConnected) { over = true; sound.stop(); strike(); return; } requestAnimationFrame(step); const took = last ? (ts - last) / 1000 : 0, dt = Math.min(0.1, took); last = ts; if (!on) return;
    t = sound.sync(t + dt); if (page.hatch && !landed && t > EGG - 0.4) land(); if (t >= r.length) return end();
    if (landed && t > END - 0.45) { box.classList.add('fades'); cv.style.opacity = String(Math.max(0, (END - t) / 0.45)); }
    r.show(t); r.pace(took);
  };
  audio.play(null); show(screen('solid')); ui.append(box); if (o.finish) r.show(0); void keepAwake(true); requestAnimationFrame(step); void ready(sound).then(() => { on = true; });
}

const clock = (t: number) => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`;
/** /?intro and /?ending loop the films with a clock and a seek bar. /?intro=36 starts at that second. */
export function review(ask: URLSearchParams, finish?: Finish) {
  const which = finish ? 'ending' : 'intro', compare = auditions && ask.has('voix');
  const music = auditions && finish && !compare && ask.has('musique') ? auditions.endingMusic(ask) : null;
  const audition = compare || !!music;
  const pack = () => packBody({ ...plainEgg(newSeed()), layers: [] });
  const r = reel(finish ? undefined : pack(), finish), long = r.length;
  const clamp = (v: number) => Math.min(long - 0.1, Math.max(0, v));
  let take = takes[which].find(n => n === Number(ask.get('voix'))) ?? 1;
  const linesForTake = () => finish ? narrationFor(take) : LINES;
  const effects = Object.keys(styles) as VoiceStyle[];
  let style = effects.find(key => key === ask.get('effet')) ?? 'chaud';
  // Keep the opening chosen for each intro in the audition URL, outside the game save.
  const firstLine = () => {
    const key = ask.get('debut' + take) ?? '';
    return !finish && compare && openings.includes(key) ? key : '';
  };
  let t = clamp(Number(ask.get(which) || (compare ? linesForTake()[0][0] : 0)) || 0);
  let solo = false, play = !audition, busy = true, failed = false, last = 0, seen = -1;
  const recording = () => compare ? new Sound(which, take, solo, style, firstLine()) : new Sound(which);
  let sound = recording();
  const label = h('b', null, ''), bar = h('input', { type: 'range', min: '0', max: String(long), step: '0.1', 'aria-label': tr('Moment du film', 'Film position') });
  const key = h('button', { type: 'button', class: 'key' });
  const hint = h('div', { class: 'hint' }, tr('Touche l’image pour le son', 'Tap the screen for sound'));
  const deck = h('div', { class: 'deck' }, h('div', { class: 'row' }, key, h('div', { class: 'grow' }, label, bar)), hint);
  const box = h('div', { class: 'cinema review' + (audition ? ' audition' : '') + (music ? ' soundtrack' : '') }, r.cv, deck);

  function reflect() {
    key.textContent = play ? '❚❚' : '▶';
    key.setAttribute('aria-label', play ? 'Pause' : tr('Lecture', 'Play'));
  }
  async function load(s: Sound) {
    const ok = await s.load(music?.mix);
    if (s !== sound) return; // A second tap can overtake the first download.
    busy = false; seen = -1; failed = audition && !ok;
    if (failed) { play = false; reflect(); }
  }
  function go(to: number, run = play) {
    sound.stop(); t = clamp(to); seen = -1; busy = true; failed = false; play = run;
    if (run) audio.unlock();
    reflect();
    void load(sound = recording());
  }
  key.onclick = () => go(t, !play);
  r.cv.onclick = () => { if (!audio.awake() && play) audio.unlock(); else go(t, !play); };
  bar.oninput = () => go(Number(bar.value));

  if (audition) {
    // Listen independently of the game's mute switches, without saving any preference.
    audio.prefs.sound = audio.prefs.music = true; audio.applyPrefs();
  }
  if (music) {
    music.controls(deck, index => {
      if (!play) go(t, true);
      else sound.switchMusic(index);
    }, at => go(at, true), () => go(t));
  }
  if (compare) {
    const other = finish ? 'intro' : 'ending';
    const switchFilm = h('a', null, finish ? 'Intro →' : tr('Fin du jeu →', 'Ending →'));
    const title = h('div', { class: 'row between' }, h('strong', null, finish ? tr('Fin du niveau 12', 'End of level 12') : 'Introduction'), switchFilm);
    const buttons = takes[which].map(n => h('button', { type: 'button', onclick: () => {
      take = n; remember(); replay();
    } }, tr('Voix ', 'Voice ') + n));
    const treatments = effects.map(key => h('button', { type: 'button', onclick: () => {
      style = key; remember(); replay();
    } }, bi(styles[key])));
    const select = h('select', { 'aria-label': tr('Variante de « Le sperme »', 'Opening line (French)') },
      h('option', { value: '' }, 'Original'),
      openings.map(id => h('option', { value: id }, Number(id) ? tr('Variante ', 'Variation ') + id : tr('Essai ', 'Take ') + id.toUpperCase())));
    function replaceOpening(id: string) {
      if (id) ask.set('debut' + take, id);
      else ask.delete('debut' + take);
      // Reopening a shared link should audition the chosen first line, even after seeking.
      ask.set('intro', '');
      remember(); go(LINES[0][0] - 0.08, true);
    }
    select.onchange = () => replaceOpening(select.value);
    const arrow = (step: number, label: string) => h('button', {
      type: 'button', 'aria-label': label, onclick: () => {
        const i = (select.selectedIndex + step + select.length) % select.length;
        replaceOpening(select.options[i].value);
      },
    }, step < 0 ? '‹' : '›');
    const opening = h('div', { class: 'row openings' }, h('span', null, tr('« Le sperme »', '“Sperm”')),
      arrow(-1, tr('Variante précédente', 'Previous variation')), select, arrow(1, tr('Variante suivante', 'Next variation')));
    const isolate = h('button', { type: 'button', onclick: () => {
      solo = !solo; update(); go(t);
    } }, tr('Voix seule', 'Voice only'));
    function remember() {
      ask.set('voix', String(take));
      ask.set('effet', style);
      history.replaceState(null, '', '?' + ask);
      update();
    }
    function update() {
      buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(takes[which][i] === take)));
      treatments.forEach((b, i) => b.setAttribute('aria-pressed', String(effects[i] === style)));
      select.value = firstLine();
      const link = new URLSearchParams(ask);
      link.delete(which); link.set(other, ''); link.set('voix', '1'); link.set('effet', style);
      switchFilm.href = '?' + link;
      isolate.setAttribute('aria-pressed', String(solo));
    }
    function replay() {
      // Start on the same sentence even in a short breath between two cues.
      const lines = linesForTake();
      let at = lines[0][0];
      if (t <= lines[lines.length - 1][1] + 1) {
        for (const [from] of lines) if (from <= t + 0.1) at = from;
      }
      go(at - 0.08, true);
    }
    deck.prepend(title, h('div', { class: 'row choices', role: 'group', 'aria-label': tr('Voix', 'Voices') }, buttons),
      h('div', { class: 'row effects', role: 'group', 'aria-label': tr('Effet d’annonceur', 'Voice effects') }, treatments));
    if (!finish) deck.insertBefore(opening, key.parentElement);
    deck.append(h('div', { class: 'row options' },
      h('button', { type: 'button', onclick: replay }, tr('↻ Rejouer la phrase', '↻ Replay line')), isolate));
    update();
  }
  window.addEventListener('keydown', (e) => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLButtonElement || e.target instanceof HTMLSelectElement) return;
    if (e.key === ' ') { e.preventDefault(); go(t, !play); }
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') go(t + (e.key === 'ArrowLeft' ? -2 : 2));
  });
  const step = (ts: number) => {
    requestAnimationFrame(step);
    const took = last ? (ts - last) / 1000 : 0; last = ts;
    hint.hidden = audition || !!audio.awake();
    // Auditions start at the requested sample, even if the browser takes a
    // few frames to unlock sound. Once running, sync follows the audio clock.
    if (play && !busy) t = sound.sync(audition ? t : t + Math.min(0.1, took));
    if (t >= long) {
      if (r.page.hatch) r.page.hatch.pack = pack();
      go(0);
    }
    if (t !== seen) {
      r.show(t, compare ? take : undefined); seen = t;
      if (play && !busy) r.pace(took);
      const status = failed ? (music ? tr('Audio indisponible', 'Audio unavailable') : tr('Voix indisponible', 'Voice unavailable')) : busy ? tr('Chargement…', 'Loading…') : music ? music.title() : finish ? tr('Le dernier vol', 'The Final Flight') : shotName(t);
      label.textContent = clock(t) + '  ·  ' + status;
      bar.value = String(t);
    }
  };
  reflect(); show(screen('solid')); ui.append(box); void keepAwake(true);
  if (!finish) void props();
  void load(sound); requestAnimationFrame(step);
}
