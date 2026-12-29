// Three numbers about a creature, each with something silly to say about it.
import type { Exhibit } from '../../shared/beast';
import { h } from '../dom';
import { bi, tr, type Bi } from '../i18n';
import { levelOf, type Beast } from '../store';

/** From this number on, this is what is said. */
type Said = [number, Bi][];
const DAYS: Said = [
  [0, ['Encore tiède.', 'Still warm.']], [1, ['Toute la vie devant soi, soit environ cinq jours.', 'A whole life ahead, so about five days.']], [5, ['Un vrai spermatozoïde tient cinq jours. Chapeau.', 'A real sperm lasts five days. Hats off.']], [10, ['Déjà deux vies de spermatozoïde.', 'Two sperm lifetimes already.']],
  [30, ['A enterré toutes les mouches de sa génération.', 'Has outlived every fly of its generation.']], [74, ['Le temps d’en fabriquer un neuf, de A à Z.', 'Long enough to make a new one from scratch.']], [100, ['Cent jours : Napoléon n’a pas tenu plus.', 'A hundred days: Napoleon did not last longer.']], [270, ['Neuf mois : ce serait déjà un bébé.', 'Nine months: it could have been a baby by now.']], [365, ['Un an, et personne n’a pensé au gâteau.', 'One year, and nobody thought of a cake.']],
];
const GROWN: Said = [
  [0, ['Un œuf, et aucun projet.', 'An egg with no plans.']], [1, ['Tout commence par un détail.', 'It all starts with a detail.']], [5, ['Darwin prend des notes.', 'Darwin is taking notes.']], [10, ['La nature aurait mis dix millions d’années.', 'Nature would have needed ten million years.']],
  [25, ['Méconnaissable, même en famille.', 'Even the family would not know who this is.']], [50, ['Darwin a posé son crayon.', 'Darwin has put his pencil down.']], [100, ['L’évolution demande une pause.', 'Evolution is asking for a break.']],
];
const PACE: Said = [
  [0, ['Une course, et on saura.', 'One race, and we shall know.']], [1, ['Un vrai plafonne à 0,0002 km/h. Pas mal.', 'A real one peaks at 0.0002 km/h. Not bad.']], [45, ['Plus rapide qu’Usain Bolt.', 'Faster than Usain Bolt.']], [71, ['Plus rapide qu’une autruche.', 'Faster than an ostrich.']], [115, ['Plus rapide qu’un guépard.', 'Faster than a cheetah.']], [131, ['Trop rapide pour l’autoroute.', 'Too fast for the motorway.']],
  [161, ['Plus rapide qu’une chauve-souris du Brésil, et c’est la championne.', 'Faster than a Brazilian bat, and that one is the champion.']], [201, ['Plus rapide qu’un parachutiste en chute libre.', 'Faster than a skydiver in free fall.']], [253, ['Plus rapide que bien des ouragans.', 'Faster than most hurricanes.']], [321, ['Plus rapide qu’un TGV.', 'Faster than a French high-speed train.']], [390, ['Plus rapide qu’un faucon pèlerin en piqué.', 'Faster than a diving peregrine falcon.']], [901, ['Plus rapide qu’un avion de ligne.', 'Faster than an airliner.']], [1236, ['Le mur du son a déposé plainte.', 'The sound barrier is pressing charges.']],
];
const say = (l: Said, n: number) => bi([...l].reverse().find(([from]) => n >= from)![1]);

const midnight = (t: number) => { const d = new Date(t); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()); };
/** Nights gone by since it hatched, whatever the hour. */
export const daysOf = (born: number, now = Date.now()) => Math.max(0, Math.round((midnight(now) - midnight(born)) / 864e5));

/** `fast` is missing from showcases published before it was measured: that line is then left out. */
export function statsOf(b: Beast | Exhibit) {
  const days = daysOf(b.born), grown = levelOf(b), row = (v: number | string, unit: string, name: string, joke: string) => h('li', null, h('div', { class: 'much' }, h('b', null, v), h('small', null, unit)), h('p', { class: 'sm' }, h('b', null, name), h('br', null), joke));
  return h('ul', { class: 'stats' }, row(days, tr(days > 1 ? 'jours' : 'jour', days === 1 ? 'day' : 'days'), tr('Depuis l’éclosion', 'Since hatching'), say(DAYS, days)),
    row(grown, tr(grown > 1 ? 'évolutions' : 'évolution', grown === 1 ? 'evolution' : 'evolutions'), tr('Au fil des podiums', 'One podium at a time'), say(GROWN, grown)),
    b.fast !== undefined && row(b.fast || '?', 'km/h', tr('Vitesse max en course', 'Top speed in a race'), say(PACE, b.fast)));
}
