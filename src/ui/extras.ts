// The smaller screens: gestures, settings, trails, and what has changed since last time.
import * as audio from '../audio';
import { coin, close, head, nameInput, nav, screen, setLazy, show, stage, toast } from '../app';
import { btn, h, live } from '../dom';
import { TRAILS } from '../draw/swimmer';
import { fsSwitch } from '../fullscreen';
import { bi, getLang, tr } from '../i18n';
import { ownsTrail, persist, save, syncPrefs, TRAIL_PRICES } from '../store';
import { EGG_TXT } from '../text';
import { EGGS } from '../world';
import { eggView } from '../draw/egg';
import { syncShelf } from './share';
import { tutorial } from './tutorial';

const line = (id: string, a: string, b: string) => h('div', { class: 'row', style: 'text-align:left' }, live(42, 42, (c) => stage.glyph(id, 0, 0, 1.15, c), true), h('p', { class: 'sm' }, h('b', null, a), h('br', null), b));
export function moves() {
  return h('div', { class: 'players' }, line('wiggle', tr('Frétiller', 'Wiggle'), tr('Gauche-droite régulier, sans jamais t’arrêter : ta vitesse monte toute la course.', 'Steady left-right, never stopping: your speed builds up all race long.')), line('dash', tr('Dash : coup sec vers une cible', 'Dash: flick towards a target'), tr('Tu ricoches sur les rivaux, les bulles et les bactéries, et tu peux enchaîner.', 'Ricochet off rivals, bubbles and bacteria, and chain them.')),
    line('back', tr('Marche arrière : pouce vers le bas', 'Reverse: thumb down'), tr('Tu tournes sur toi-même : plus lent, mais intouchable. Lâche le pouce, et tu repars.', 'You spin on the spot: slower, but untouchable. Let go and off you go again.')));
}
/** Easy mode: one switch, and what it changes. */
export function lazySwitch(again: () => void) {
  return h('div', { class: 'lazy' }, h('button', { type: 'button', class: 'sw' + (save.lazy ? ' on' : ''), 'aria-pressed': String(save.lazy), onclick: () => { audio.unlock(); audio.fx.ui(); setLazy(!save.lazy); again(); } }, tr('Pouce tranquille', 'Easy thumb'), h('i', null, save.lazy ? tr('oui', 'on') : tr('non', 'off'))),
    h('p', { class: 'sm' }, save.lazy ? tr('Ta créature nage toute seule. Glisse le pouce pour la diriger, pose-le ou lève-le quand tu veux. Face à l’Ovule, une tape par seconde suffit.', 'Your creature swims by itself. Slide your thumb to steer, rest it or lift it whenever you like. Against the Egg, one tap per second is enough.') : tr('Mal au pouce, ou juste la flemme ? Ta créature frétille toute seule, et tu ne fais que la diriger.', 'Sore thumb, or just feeling lazy? Your creature wiggles by itself, and all you do is steer.')));
}
/** The five Eggs, and how to deal with each of them. */
export const eggs = () => h('div', { class: 'players' }, EGGS.map((k) => h('div', { class: 'row', style: 'text-align:left' }, eggView(48, k), h('p', { class: 'sm' }, h('b', null, bi(EGG_TXT[k].n)), h('br', null), bi(EGG_TXT[k].how)))));

/** One page for those who knew the game before: what works differently since their last race. */
export function news(then: () => void) {
  if (save.v5 || !save.tuto) return then(); const done = () => { save.v3 = save.v4 = save.v5 = true; persist(); then(); };
  show(screen('veil center', h('div', { class: 'paper mid' }, h('h2', null, tr('La course a encore muté', 'The race has mutated again')), h('div', { class: 'players' },
    !save.v3 && line('wiggle', tr('Une créature à toi', 'A creature of your own'), tr('Chaque podium lui ajoute une évolution, et c’est toi qui la poses. Sans limite.', 'Every podium adds one evolution, and you place it yourself. No limit.')),
    h('div', { class: 'row', style: 'text-align:left' }, eggView(42, 'spots'), h('p', { class: 'sm' }, h('b', null, tr('Cinq Ovules, cinq combats', 'Five Eggs, five fights')), h('br', null), tr('Crève des boutons, recule devant les piquants, dévisse un couvercle, ou ne bouge plus d’un cil. Chaque piste annonce qui t’attend au bout.', 'Burst pimples, back away from spikes, unscrew a lid, or do not move a hair. Every track says who is waiting at the end.'))),
    line('steer', tr('Plus aucun pouvoir', 'No more powers'), tr('Les cadeaux et la mutation « Pouvoir » ont disparu. Si une créature en portait une, elle en choisit une autre.', 'Parcels and the “Power” mutation are gone. A creature that carried one gets to choose another.')),
    h('p', { class: 'sm' }, h('b', null, tr('Mal au pouce ?', 'Sore thumb?')), tr(' Le mode « Pouce tranquille » est dans les réglages.', ' Turn on “Easy thumb” in the settings.')),
    !save.v4 && line('back', tr('Une marche arrière', 'A reverse gear'), tr('Tire le pouce vers le bas : tu tournes sur toi-même, plus lent mais intouchable. Lâche, et tu repars. Plus besoin de dessiner un cercle.', 'Pull your thumb down: you spin on the spot, slower but untouchable. Let go and off you go. No more circles to draw.')),
    !save.v3 && save.beasts.length > 0 && line('steer', tr('Une vitrine', 'A showcase'), tr('Tes anciennes espèces t’y attendent, avec des évolutions à poser.', 'Your old species are waiting there, with evolutions to place.'))), btn(tr('Compris', 'Got it'), done, 'go'))));
}
export function settings(back: () => void) {
  const sw = (n: string, k: 'music' | 'sound' | 'haptics') => h('button', { type: 'button', class: 'sw' + (save[k] ? ' on' : ''), 'aria-pressed': String(save[k]), onclick: () => { save[k] = !save[k]; persist(); syncPrefs(); audio.unlock(); audio.applyPrefs(); audio.fx.ui(); settings(back); } }, n, h('i', null, save[k] ? tr('oui', 'on') : tr('non', 'off')));
  show(screen('solid', head(tr('Réglages', 'Settings'), back),
    h('div', { class: 'paper' }, h('label', { class: 'sm' }, h('b', null, tr('Ton nom, pour les amis et la vitrine', 'Your name, for friends and the showcase'))), nameInput(() => { persist(); syncShelf(); }), sw(tr('Musique', 'Music'), 'music'), sw(tr('Bruitages', 'Sound effects'), 'sound'), sw(tr('Vibrations', 'Vibration'), 'haptics'), fsSwitch(), h('button', { type: 'button', class: 'sw on', onclick: () => { save.lang = getLang() === 'fr' ? 'en' : 'fr'; persist(); syncPrefs(); settings(back); } }, tr('Langue', 'Language'), h('i', null, tr('français', 'English')))),
    h('div', { class: 'paper' }, h('h3', null, tr('Confort', 'Comfort')), lazySwitch(() => settings(back))),
    h('div', { class: 'paper' }, h('h3', null, tr('Les figures', 'The moves')), moves()), h('div', { class: 'paper' }, h('h3', null, tr('Les cinq Ovules', 'The five Eggs')), eggs()), btn(tr('Refaire l’échauffement', 'Replay the warm-up'), () => tutorial(nav.home), 's')));
}

const TRAIL_COL = ['#b9a8d8', '#ffc93c', '#ff4f6d', '#4fd08a', '#5fd3f3', '#ff8a3c'], TRAIL_TXT = () => [tr('Bulles', 'Bubbles'), tr('Étincelles', 'Sparks'), tr('Cœurs', 'Hearts'), tr('Confettis', 'Confetti'), tr('Musique', 'Music'), tr('Braise', 'Embers')];
/** What the player leaves behind: the one thing nucleotides buy for good. */
export function trails(back: () => void) {
  show(screen('solid', h('div', { class: 'row between' }, h('h2', null, tr('Traînées', 'Trails')), coin(save.nuc), close(back)), h('p', { class: 'sm' }, tr('Ce que tu sèmes derrière toi quand tu frétilles. Les nucléotides paient aussi d’autres cartes à l’atelier.', 'What you scatter behind you as you wiggle. Nucleotides also pay for more cards in the workshop.')),
    h('div', { class: 'cases' }, Array.from({ length: TRAILS }, (_, i) => { const own = ownsTrail(i), price = TRAIL_PRICES[i]; return h('button', { type: 'button', class: 'case trail' + (save.trail === i ? ' on' : ''), 'aria-pressed': String(save.trail === i), onclick: () => {
      if (!own) { if (save.nuc < price) { audio.fx.bump(); return toast(tr(`Il te manque ${price - save.nuc} nucléotides`, `You need ${price - save.nuc} more nucleotides`)); } save.nuc -= price; save.own.push('3:' + i); audio.fx.gene(); } else audio.fx.ui(); save.trail = i; persist(); trails(back); } },
      live(96, 96, (c, t) => { c.fillStyle = TRAIL_COL[i]; for (let k = 0; k < 9; k++) { const x = Math.sin(t * 3 + k * 0.8) * 16, y = -36 + k * 9, r = 9 - k * 0.8; c.save(); c.translate(x, y); c.beginPath(); if (i === 2) { c.moveTo(0, r); c.bezierCurveTo(-r * 1.8, -r * 0.4, -r * 0.7, -r * 1.5, 0, -r * 0.4); c.bezierCurveTo(r * 0.7, -r * 1.5, r * 1.8, -r * 0.4, 0, r); } else if (i === 3) { c.rotate(t * 3 + k); c.rect(-r * 0.8, -r * 0.4, r * 1.6, r * 0.8); } else if (i === 1) for (let q = 0; q < 8; q++) { const a = (q * Math.PI) / 4, z = q % 2 ? r * 0.45 : r * 1.2; c.lineTo(Math.cos(a) * z, Math.sin(a) * z); } else if (i === 4) { c.ellipse(0, r * 0.6, r * 0.7, r * 0.5, -0.3, 0, 7); c.rect(r * 0.45, -r * 1.4, r * 0.3, r * 2); } else c.arc(0, 0, r, 0, 7); c.fill(); c.restore(); } }), h('div', { class: 'plate' }, h('b', null, TRAIL_TXT()[i]), h('small', null, own ? (save.trail === i ? tr('choisie', 'chosen') : tr('à toi', 'yours')) : tr(`${price} nucléotides`, `${price} nucleotides`)))); }))));
}
