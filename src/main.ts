import '@fontsource/shrikhand/latin-400.css';
import '@fontsource-variable/grandstander/index.css';
import './style.css';
import * as audio from './audio';
import { keepAwake, nav, screen, show, stage, ui } from './app';
import { holding } from './back';
import { beastView } from './beast/view';
import { btn, h } from './dom';
import { fsButton } from './fullscreen';
import { tr } from './i18n';
import { current, dueLevel, levelOf, mutationsDue, persist, save } from './store';
import { news, settings, trails } from './ui/extras';
import { invited, join, leaveRoom, multi, pending } from './ui/multi';
import { sheet, showcase, visit } from './ui/showcase';
import { backdropRace, play, run } from './ui/solo';
import { makeCircuit, makeWorld, type Order } from './world';
import { tutorial } from './ui/tutorial';
import { create, evolve, mutate, replay, retouch } from './ui/workshop';

function home() { leaveRoom(); void keepAwake(false); backdropRace(); audio.play(-1); menu(); }
Object.assign(nav, { home, play });

const logo = () => h('h1', { class: 'logo' }, h('span', { 'data-t': 'Sperm' }, 'Sperm'), h('span', { 'data-t': 'Racer' }, 'Racer'));
/** Browsers keep the sound off until a first touch, so that touch opens the menu and the music together. */
function title() {
  home(); if (audio.awake() || (!save.music && !save.sound)) return;
  show(h('button', { type: 'button', class: 'screen title', onclick: () => { audio.unlock(); audio.fx.ui(); menu(); } }, logo(), h('span', { class: 'grow' }), h('b', { class: 'touch' }, tr('Touche l’écran', 'Tap the screen'))));
}
function menu() {
  const b = current(); if (!b) return create(home); // no way around the first egg
  const due = b.todo.length, w = Math.min(270, ui.clientWidth * 0.66), hh = Math.max(104, Math.min(240, ui.clientHeight - 590 - Math.max(0, ui.clientWidth - 390) * 0.66 - stage.safeTop - stage.safeBot));
  show(screen('home', fsButton('corner'), logo(), h('div', { class: 'grow' }),
    h('button', { type: 'button', class: 'case hero', 'aria-label': tr(`Voir ${b.name}`, `See ${b.name}`), onclick: () => { audio.unlock(); audio.fx.ui(); news(() => sheet(b)); } }, h('div', { class: 'window' }, beastView(w, hh, () => b.pack, { home: true, pad: 10 })), h('div', { class: 'plate' }, h('b', null, b.name), h('small', null, tr(`niveau ${levelOf(b)}`, `level ${levelOf(b)}`)))),
    btn(due ? [tr(`Poser l’évolution n° ${levelOf(b) + 1}`, `Place evolution no. ${levelOf(b) + 1}`), h('small', null, due > 1 ? tr(`${due} évolutions t’attendent`, `${due} evolutions are waiting`) : tr('et retour en piste', 'then back to the track'))] : mutationsDue(b) ? [tr('Choisir une mutation', 'Choose a mutation'), h('small', null, tr(`Cadeau du niveau ${dueLevel(b)}`, `Level ${dueLevel(b)} gift`))] : tr('Courir', 'Race'), () => news(() => play()), 'go'),
    btn(tr('À plusieurs', 'With friends'), () => news(multi), 'pink'),
    h('div', { class: 'row' }, btn(tr('Vitrine', 'Showcase'), () => news(showcase), 's'), btn(tr('Traînées', 'Trails'), () => trails(home), 's'), btn(tr('Réglages', 'Settings'), () => settings(home), 's'))));
}

async function boot() {
  const racing = holding(); // the phone threw the page away in the middle of a race
  audio.unlock(); // some browsers allow sound straight away, on sites you play often or have installed
  // Sprites bake their lettering, so fonts must be ready first.
  await Promise.race([Promise.all([document.fonts.load('20px Shrikhand'), document.fonts.load('800 20px "Grandstander Variable"')]), new Promise((r) => setTimeout(r, 2500))]);
  // iOS only counts the end of a touch as permission to play sound.
  for (const n of ['pointerdown', 'pointerup', 'touchend', 'click']) window.addEventListener(n, () => audio.unlock(), { capture: true });
  document.addEventListener('gesturestart', (e) => e.preventDefault());
  const code = new URLSearchParams(location.search).get('r')?.toUpperCase(), shelf = location.pathname.match(/^\/v\/([a-z2-7]{10})(?:\/([a-z0-9]{4,24}))?\/?$/);
  if (shelf) { backdropRace(); audio.play(-1); void visit(shelf[1], shelf[2]); } else if (code && /^[A-Z]{4}$/.test(code)) { backdropRace(); if (current() && pending() === code) join(code, racing); else invited(code); } else title();
  if (import.meta.env.DEV || import.meta.env.MODE === 'test') Object.assign(window, { G: { stage, save, home, play, run, evolve, mutate, create, retouch, replay, showcase, sheet, tutorial, multi, settings, trails, news, persist, current, trip: (o: Partial<Order> & { circuit?: number }) => ({ world: o.circuit === undefined ? makeWorld({ seed: 1, diff: 0.2, ...o }) : makeCircuit(o.circuit, o.seed ?? 1), hard: 0.25, stars: 2, prize: 'hat', level: 12 }) } });
}
void boot();
