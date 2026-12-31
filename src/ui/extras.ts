// The smaller screens: gestures, settings, and what has changed since last time.
import * as audio from '../audio';
import { head, nameInput, screen, setLazy, show, stage } from '../app';
import { btn, h, live } from '../dom';
import { bi, getLang, tr } from '../i18n';
import { persist, save, syncPrefs } from '../store';
import { EGG_TXT } from '../text';
import { CIRCUIT_THEME, CIRCUITS, EGGS } from '../world';
import { habitat } from '../draw/habitat';
import { eggView } from '../draw/egg';
import { film } from './intro';
import { syncShelf } from './share';

const line = (id: string, a: string, b: string) => h('div', { class: 'row', style: 'text-align:left' }, live(42, 42, (c) => stage.glyph(id, 0, 0, 1.15, c), true), h('p', { class: 'sm' }, h('b', null, a), h('br', null), b));
export function moves() {
  return h('div', { class: 'players' }, line('wiggle', tr('Frétiller', 'Wiggle'), tr('Gauche-droite régulier, sans jamais t’arrêter : ta vitesse monte toute la course.', 'Slide your thumb left and right. Keep a steady rhythm to build up speed.')), line('dash', tr('Dash : coup sec vers une cible', 'Dash: flick towards a target'), tr('Tu ricoches sur les rivaux, les bulles et les bactéries, et tu peux enchaîner.', 'Bounce off rivals, bubbles and germs. Aim for the next one to chain ricochets.')),
    line('back', tr('Marche arrière : pouce vers le bas', 'Reverse: drag down'), tr('Tu tournes sur toi-même : plus lent, mais intouchable. Lâche le pouce, et tu repars.', 'You spin and slow down, but nothing can hit you. Lift your thumb to speed off again.')));
}
/** Easy mode: one switch, and what it changes. */
export function lazySwitch(again: () => void) {
  return h('div', { class: 'lazy' }, h('button', { type: 'button', class: 'sw' + (save.lazy ? ' on' : ''), 'aria-pressed': String(save.lazy), onclick: () => { audio.unlock(); audio.fx.ui(); setLazy(!save.lazy); again(); } }, tr('Pouce tranquille', 'Auto-wiggle'), h('i', null, save.lazy ? tr('oui', 'on') : tr('non', 'off'))),
    h('p', { class: 'sm' }, save.lazy ? tr('Garde le pouce posé sur l’écran : ta créature frétille. Glisse-le pour la diriger, lève-le pour ralentir. Mais face à l’Ovule, c’est à toi de frétiller, et à fond.', 'Hold to wiggle, slide to steer and lift to slow down. Once you reach the Egg, wiggle your thumb as fast as you can!') : tr('Mal au pouce, ou juste la flemme ? Garde le pouce posé, et ta créature frétille pour toi jusqu’à l’Ovule.', 'Sore thumb? Hold it on the screen and your creature will wiggle for you until you reach the Egg.')));
}
/** The five Eggs, and how to deal with each of them. */
export const eggs = () => h('div', { class: 'players' }, EGGS.map((k) => h('div', { class: 'row', style: 'text-align:left' }, eggView(48, k), h('p', { class: 'sm' }, h('b', null, bi(EGG_TXT[k].n)), h('br', null), bi(EGG_TXT[k].how)))));

/** A postcard from one of the circuits. */
const placeView = (i: number, w: number, hh: number) => h('span', { class: 'peek' }, live(w, hh, (c) => { c.translate(-w / 2, -hh / 2); habitat(c, w, hh, (CIRCUIT_THEME + i) * 2, hh * 0.76); }, true));
/** One page for those who knew the game before: what works differently since their last race. */
export function news(then: () => void) {
  if (save.v6 || !save.tuto) return then(); const was = save.v5, done = () => { save.v3 = save.v4 = save.v5 = save.v6 = true; save.tab = 1; persist(); then(); };
  show(screen('veil center', h('div', { class: 'paper mid' }, h('h2', null, tr('Cinq circuits sortent de terre', 'Five new circuits')), h('div', { class: 'players' },
    CIRCUITS.map((c, i) => h('div', { class: 'row', style: 'text-align:left' }, placeView(i, 56, 44), h('p', { class: 'sm' }, h('b', null, bi(c.name)), h('br', null), bi(c.news)))),
    !save.v3 && line('wiggle', tr('Une créature à toi', 'A creature of your own'), tr('Chaque podium lui ajoute une évolution, et c’est toi qui la poses. Jusqu’au niveau 50.', 'Each podium finish earns you a new part. You decide where it goes, all the way to level 50.')),
    !was && h('div', { class: 'row', style: 'text-align:left' }, eggView(42, 'spots'), h('p', { class: 'sm' }, h('b', null, tr('Cinq Ovules, cinq combats', 'Five Eggs, five fights')), h('br', null), tr('Chaque piste annonce qui t’attend au bout.', 'Each track shows you who’s waiting at the finish.'))),
    !was && line('steer', tr('Plus aucun pouvoir', 'No more powers'), tr('Si une créature en portait un, elle choisit une autre mutation.', 'If your creature had a power, pick a new mutation for it.')),
    !save.v4 && line('back', tr('Une marche arrière', 'Reverse'), tr('Tire le pouce vers le bas : tu tournes sur toi-même, plus lent mais intouchable. Lâche, et tu repars.', 'Drag down to spin and dodge. Lift your thumb to speed off again.'))),
    was && h('p', { class: 'sm' }, tr('Trois pièces sont cachées dans chacun. Elles ouvrent un décor de plus pour ta vitrine.', 'Find all three hidden coins on a circuit to unlock an extra habitat for your showcase.'))), btn(tr('Compris', 'Got it'), done, 'go')));
}
export function settings(back: () => void) {
  const sw = (n: string, k: 'music' | 'sound' | 'haptics') => h('button', { type: 'button', class: 'sw' + (save[k] ? ' on' : ''), 'aria-pressed': String(save[k]), onclick: () => { save[k] = !save[k]; persist(); syncPrefs(); audio.unlock(); audio.applyPrefs(); audio.fx.ui(); settings(back); } }, n, h('i', null, save[k] ? tr('oui', 'on') : tr('non', 'off')));
  show(screen('solid', head(tr('Réglages', 'Settings'), back),
    h('div', { class: 'paper' }, h('label', { class: 'sm' }, h('b', null, tr('Ton nom, pour les amis et la vitrine', 'Your name in races and on your showcase'))), nameInput(() => { persist(); syncShelf(); }), sw(tr('Musique', 'Music'), 'music'), sw(tr('Bruitages', 'Sound effects'), 'sound'), sw(tr('Vibrations', 'Vibration'), 'haptics'), h('button', { type: 'button', class: 'sw on', onclick: () => { save.lang = getLang() === 'fr' ? 'en' : 'fr'; persist(); syncPrefs(); settings(back); } }, tr('Langue', 'Language'), h('i', null, tr('français', 'English'))),
      btn(tr('Revoir l’intro', 'Watch the intro again'), () => film({ next: () => settings(back), done: () => audio.play(-1) }), 's')),
    h('div', { class: 'paper' }, h('h3', null, tr('Confort', 'Accessibility')), lazySwitch(() => settings(back))),
    h('div', { class: 'paper' }, h('h3', null, tr('Les figures', 'Controls')), moves()), h('div', { class: 'paper' }, h('h3', null, tr('Les cinq Ovules', 'The five Eggs')), eggs())));
}
