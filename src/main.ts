import { logo } from './html';
import * as audio from './audio';
import { keepAwake, nav, screen, show, stage, ui } from './app';
import { holding } from './back';
import { beastView } from './beast/view';
import { btn, h } from './dom';
import { tr } from './i18n';
import { current, dueLevel, levelOf, mutationsDue, persist, save } from './store';
import { news, settings } from './ui/extras';
import { formSwitch, shown } from './ui/forms';
import { ibtn, icon } from './ui/icons';
import { invited, join, leaveRoom, multi, pending } from './ui/multi';
import { sheet, showcase, visit } from './ui/showcase';
import { backdropRace, mySkin, play, run } from './ui/solo';
import { trails } from './ui/trail';
import { fight, speed, training } from './ui/training';
import { reviewEnding } from './ui/ending';
import { film, review, rewind } from './ui/intro';
import { chapters, briefing, storyTrip } from './ui/story';
import { makeCircuit, makeWorld, type Order } from './world';
import { tutorial } from './ui/tutorial';
import { create, evolve, mutate, newEgg, replay, retouch } from './ui/workshop';

function home() { shown.form = 'creature'; leaveRoom(); void keepAwake(false); backdropRace(); audio.play(-1); menu(); }
Object.assign(nav, { home, play });

/** Browsers keep the sound off until a first touch, so that touch opens the menu and the music together. */
function title() {
  if (audio.awake() || (!save.music && !save.sound)) return home(); backdropRace(); audio.play(-1); if (!current() && !save.intro) rewind();
  show(h('button', { type: 'button', class: 'screen title', onclick: () => { audio.unlock(); audio.fx.ui(); menu(); } }, logo(), h('span', { class: 'grow' }), h('b', { class: 'touch' }, tr('Touche l’écran', 'Tap the screen'))));
}
/** The very first time: the film, whose last picture is the screen where the first creature hatches. */
function opening() { const egg = newEgg(); film({ egg, next: () => create(home, undefined, egg), done: () => { save.intro = true; persist(); audio.play(-1); } }); }
/** The creature that races, between two arrows that call in the others. */
function menu() {
  const b = current(); if (!b) return save.intro ? create(home) : opening(); // no way around the first egg
  const due = b.todo.length, many = save.beasts.length > 1;
  const portrait = h('div', { class: 'window' });
  // Let the menu and the name take the space they need before framing the creature.
  const observer = new ResizeObserver(([entry]) => {
    if (!portrait.isConnected) return observer.disconnect();
    const { width, height } = entry.contentRect;
    portrait.replaceChildren(beastView(width, height, () => b.pack, { home: true, pad: 10, form: () => shown.form, genes: () => b.genes }));
  });
  observer.observe(portrait);
  const turn = (d: number) => { const l = save.beasts, n = l[(l.indexOf(b) + d + l.length) % l.length]; save.cur = n.id; persist(); if (stage.race) stage.race.me.skin = mySkin(); menu(); ui.querySelector('.screen')?.classList.add('still'); };
  const note = due ? tr(`Évolution n° ${levelOf(b) + 1} à poser`, `Place evolution #${levelOf(b) + 1}`) : mutationsDue(b) ? tr(`Mutation du niveau ${dueLevel(b)} à choisir`, `Choose a level ${dueLevel(b)} mutation`) : '';
  show(screen('home', logo(),
    h('div', { class: 'pickone' }, many && btn(icon('back', 26), () => turn(-1), 'round s', { 'aria-label': tr('Créature précédente', 'Previous creature') }),
      h('button', { type: 'button', class: 'case hero', 'aria-label': tr(`Voir ${b.name}`, `See ${b.name}`), onclick: () => { audio.unlock(); audio.fx.ui(); news(() => sheet(b)); } }, portrait, h('div', { class: 'plate' }, h('b', null, b.name), h('small', null, tr(`niveau ${levelOf(b)}`, `level ${levelOf(b)}`)))), formSwitch(shown).el,
      many && btn(icon('next', 26), () => turn(1), 'round s', { 'aria-label': tr('Créature suivante', 'Next creature') })),
    h('div', { class: 'menu' }, ibtn('friends', tr('Jouer avec des amis', 'Play with friends'), () => news(multi), 'pink'),
      ibtn('story', [tr('Scénario', 'Story'), note && h('small', null, note)], () => news(() => play()), 'yel'),
      ibtn('train', tr('Entraînement', 'Training'), () => news(training), 'teal'),
      h('div', { class: 'row' }, ibtn('shelf', tr('Vitrine', 'Showcase'), () => news(showcase), 's'), ibtn('gear', tr('Réglages', 'Settings'), () => settings(home), 's')))));
}

async function boot() {
  const racing = holding(); // the phone threw the page away in the middle of a race
  audio.unlock(); // some browsers allow sound straight away, on sites you play often or have installed
  // Sprites bake their lettering, so fonts must be ready first.
  await Promise.race([Promise.all([document.fonts.load('20px Shrikhand'), document.fonts.load('800 20px "Grandstander Variable"')]), new Promise((r) => setTimeout(r, 2500))]);
  // iOS only counts the end of a touch as permission to play sound.
  for (const n of ['pointerdown', 'pointerup', 'touchend', 'click']) window.addEventListener(n, () => audio.unlock(), { capture: true });
  document.addEventListener('gesturestart', (e) => e.preventDefault());
  const ask = new URLSearchParams(location.search); if (ask.has('intro')) return review(ask); if (ask.has('ending')) return reviewEnding(ask);
  const code = new URLSearchParams(location.search).get('r')?.toUpperCase(), shelf = location.pathname.match(/^\/v\/([a-z2-7]{10})(?:\/([a-z0-9]{4,24}))?\/?$/);
  if (shelf) { backdropRace(); audio.play(-1); void visit(shelf[1], shelf[2]); } else if (code && /^[A-Z]{4}$/.test(code)) { backdropRace(); if (current() && pending() === code) join(code, racing); else invited(code); } else title();
  if (import.meta.env.DEV || import.meta.env.MODE === 'test') Object.assign(window, { G: { stage, save, home, play, run, evolve, mutate, create, retouch, replay, showcase, sheet, tutorial, multi, settings, trails, training, speed, fight, news, film, persist, current, chapters, briefing, trip: (o: Partial<Order> & { circuit?: number; story?: number }) => o.story !== undefined ? storyTrip(o.story) : ({ world: o.circuit === undefined ? makeWorld({ seed: 1, diff: 0.2, ...o }) : makeCircuit(o.circuit, o.seed ?? 1), hard: 0.25, stars: 2, prize: 'hat', level: 12 }) } });
}
void boot();
