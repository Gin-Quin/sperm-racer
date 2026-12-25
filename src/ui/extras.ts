// The smaller screens: gestures, settings, trails, and what has changed since last time.
import * as audio from '../audio';
import { coin, close, head, nameInput, nav, screen, show, stage, toast } from '../app';
import { btn, h, live } from '../dom';
import { TRAILS } from '../draw/swimmer';
import { fsSwitch } from '../fullscreen';
import { getLang, tr } from '../i18n';
import { ownsTrail, persist, save, syncPrefs, TRAIL_PRICES } from '../store';
import { syncShelf } from './share';
import { tutorial } from './tutorial';

const line = (id: string, a: string, b: string) => h('div', { class: 'row', style: 'text-align:left' }, live(42, 42, (c) => stage.glyph(id, 0, 0, 1.15, c), true), h('p', { class: 'sm' }, h('b', null, a), h('br', null), b));
export function moves() {
  return h('div', { class: 'players' }, line('wiggle', tr('Frétiller', 'Wiggle'), tr('Gauche-droite régulier, sans jamais t’arrêter : ta vitesse monte toute la course.', 'Steady left-right, never stopping: your speed builds up all race long.')), line('wiggle', tr('Face à l’Ovule', 'Against the Egg'), tr('Au bout de chaque piste, seule compte la vitesse de ton pouce. Quand il souffle, accélère.', 'At the end of every track, only the speed of your thumb counts. When it blows, go faster.')), line('dash', tr('Dash : coup sec vers une cible', 'Dash: flick towards a target'), tr('Tu ricoches sur les rivaux, les bulles et les bactéries, et tu peux enchaîner.', 'Ricochet off rivals, bubbles and bacteria, and chain them.')),
    line('hold', tr('Freiner : pouce immobile', 'Brake: hold still'), tr('Tu passes les virages serrés et sèmes les globules. Repars : effet ressort.', 'Take tight bends and shake off white cells. Move again: you spring forward.')), line('spin', tr('Vrille : un cercle', 'Spin: a circle'), tr('Intouchable un instant, bouscule les voisins.', 'Untouchable for a moment, shoves neighbours away.')),
    line('slap', tr('Coup de flagelle : vers le bas', 'Tail slap: flick down'), tr('Freine les rivaux juste derrière.', 'Slows down rivals right behind you.')), line('tap', tr('Pouvoir : tape l’écran', 'Power: tap the screen'), tr('Quand une mutation t’en donne un. Lève et tape, ou utilise un autre doigt.', 'When a mutation gives you one. Lift and tap, or use another finger.')));
}
export function settings(back: () => void) {
  const sw = (n: string, k: 'music' | 'sound' | 'haptics') => h('button', { type: 'button', class: 'sw' + (save[k] ? ' on' : ''), 'aria-pressed': String(save[k]), onclick: () => { save[k] = !save[k]; persist(); syncPrefs(); audio.unlock(); audio.applyPrefs(); audio.fx.ui(); settings(back); } }, n, h('i', null, save[k] ? tr('oui', 'on') : tr('non', 'off')));
  show(screen('solid', head(tr('Réglages', 'Settings'), back),
    h('div', { class: 'paper' }, h('label', { class: 'sm' }, h('b', null, tr('Ton nom, pour les amis et la vitrine', 'Your name, for friends and the showcase'))), nameInput(() => { persist(); syncShelf(); }), sw(tr('Musique', 'Music'), 'music'), sw(tr('Bruitages', 'Sound effects'), 'sound'), sw(tr('Vibrations', 'Vibration'), 'haptics'), fsSwitch(), h('button', { type: 'button', class: 'sw on', onclick: () => { save.lang = getLang() === 'fr' ? 'en' : 'fr'; persist(); syncPrefs(); settings(back); } }, tr('Langue', 'Language'), h('i', null, tr('français', 'English')))),
    h('div', { class: 'paper' }, h('h3', null, tr('Les figures', 'The moves')), moves()), btn(tr('Refaire l’échauffement', 'Replay the warm-up'), () => tutorial(nav.home), 's')));
}

const TRAIL_COL = ['#b9a8d8', '#ffc93c', '#ff4f6d', '#4fd08a', '#5fd3f3', '#ff8a3c'], TRAIL_TXT = () => [tr('Bulles', 'Bubbles'), tr('Étincelles', 'Sparks'), tr('Cœurs', 'Hearts'), tr('Confettis', 'Confetti'), tr('Musique', 'Music'), tr('Braise', 'Embers')];
/** What the player leaves behind: the one thing nucleotides buy for good. */
export function trails(back: () => void) {
  show(screen('solid', h('div', { class: 'row between' }, h('h2', null, tr('Traînées', 'Trails')), coin(save.nuc), close(back)), h('p', { class: 'sm' }, tr('Ce que tu sèmes derrière toi quand tu frétilles. Les nucléotides paient aussi d’autres cartes à l’atelier.', 'What you scatter behind you as you wiggle. Nucleotides also pay for more cards in the workshop.')),
    h('div', { class: 'cases' }, Array.from({ length: TRAILS }, (_, i) => { const own = ownsTrail(i), price = TRAIL_PRICES[i]; return h('button', { type: 'button', class: 'case trail' + (save.trail === i ? ' on' : ''), 'aria-pressed': String(save.trail === i), onclick: () => {
      if (!own) { if (save.nuc < price) { audio.fx.bump(); return toast(tr(`Il te manque ${price - save.nuc} nucléotides`, `You need ${price - save.nuc} more nucleotides`)); } save.nuc -= price; save.own.push('3:' + i); audio.fx.gene(); } else audio.fx.ui(); save.trail = i; persist(); trails(back); } },
      live(96, 96, (c, t) => { c.fillStyle = TRAIL_COL[i]; for (let k = 0; k < 9; k++) { const x = Math.sin(t * 3 + k * 0.8) * 16, y = -36 + k * 9, r = 9 - k * 0.8; c.save(); c.translate(x, y); c.beginPath(); if (i === 2) { c.moveTo(0, r); c.bezierCurveTo(-r * 1.8, -r * 0.4, -r * 0.7, -r * 1.5, 0, -r * 0.4); c.bezierCurveTo(r * 0.7, -r * 1.5, r * 1.8, -r * 0.4, 0, r); } else if (i === 3) { c.rotate(t * 3 + k); c.rect(-r * 0.8, -r * 0.4, r * 1.6, r * 0.8); } else if (i === 1) for (let q = 0; q < 8; q++) { const a = (q * Math.PI) / 4, z = q % 2 ? r * 0.45 : r * 1.2; c.lineTo(Math.cos(a) * z, Math.sin(a) * z); } else if (i === 4) { c.ellipse(0, r * 0.6, r * 0.7, r * 0.5, -0.3, 0, 7); c.rect(r * 0.45, -r * 1.4, r * 0.3, r * 2); } else c.arc(0, 0, r, 0, 7); c.fill(); c.restore(); } }), h('div', { class: 'plate' }, h('b', null, TRAIL_TXT()[i]), h('small', null, own ? (save.trail === i ? tr('choisie', 'chosen') : tr('à toi', 'yours')) : tr(`${price} nucléotides`, `${price} nucleotides`)))); }))));
}

/** One page for those who knew the game before. */
export function news(then: () => void) {
  if (save.v3 || !save.tuto) return then(); const done = () => { save.v3 = true; persist(); then(); };
  show(screen('veil center', h('div', { class: 'paper mid' }, h('h2', null, tr('La course a encore muté', 'The race has mutated again')), h('div', { class: 'players' },
    line('hold', tr('Une créature à toi', 'A creature of your own'), tr('Chaque podium lui ajoute une évolution, et c’est toi qui la poses. Sans limite.', 'Every podium adds one evolution, and you place it yourself. No limit.')), line('steer', tr('Des mondes sans fin', 'Endless worlds'), tr('Chaque course invente sa piste : plus longue, plus large, avec des chemins à gauche et à droite.', 'Every race invents its track: longer, wider, with paths left and right.')),
    line('dash', tr('Des mutations en pleine course', 'Mutations mid-race'), tr('Passe une porte pour prendre un gène. Il ne sert que pour cette course.', 'Go through a gate to take a gene. It only lasts for that race.')), line('tap', tr('Une vitrine', 'A showcase'), save.beasts.length ? tr('Tes anciennes espèces t’y attendent, avec des évolutions à poser.', 'Your old species are waiting there, with evolutions to place.') : tr('Pour ranger tes créatures, et les montrer.', 'To keep your creatures, and show them off.'))), btn(tr('Compris', 'Got it'), done, 'go'))));
}
