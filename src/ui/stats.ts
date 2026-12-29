// The life of a creature in numbers, each with something silly to say about it.
import type { Exhibit } from '../../shared/beast';
import { h } from '../dom';
import { bi, getLang, tr, type Bi } from '../i18n';
import { levelOf, type Beast } from '../store';
import { EGG_TXT } from '../text';
import { EGGS } from '../world';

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
const SWUM: Said = [
  [0, ['Un vrai parcourt quinze centimètres, et il s’en vante.', 'A real one covers six inches, and brags about it.']], [10, ['Sans jamais demander son chemin.', 'Without ever asking for directions.']], [42.2, ['Un marathon, sans une gourde.', 'A marathon, without a water bottle.']], [100, ['On attend toujours la carte postale.', 'Still no postcard.']],
  [392, ['Paris-Lyon à la nage.', 'Paris to Lyon, swimming.']], [1000, ['La France du nord au sud, en frétillant.', 'France from north to south, wiggling.']], [3400, ['Un Tour de France, sans vélo.', 'A Tour de France, without a bike.']], [6371, ['De quoi atteindre le centre de la Terre.', 'Far enough to reach the centre of the Earth.']], [40075, ['Le tour du monde, pour revenir au même point.', 'Around the world, to end up in the same place.']],
];
const BUTTS: Said = [
  [0, ['Trop de politesse.', 'Far too polite.']], [1, ['La diplomatie a échoué.', 'Diplomacy has failed.']], [25, ['Casque conseillé.', 'Helmet recommended.']], [100, ['Les bulles ont porté plainte.', 'The bubbles are pressing charges.']], [500, ['Un front classé monument historique.', 'A forehead listed as a historic monument.']], [2000, ['Il ne reste plus grand-chose à cogner.', 'There is not much left to bump into.']],
];
const BEAT: Said = [
  [0, ['Rendez-vous face à un Ovule, sans pouce tranquille.', 'To be measured against an Egg, easy thumb off.']], [0.1, ['Un métronome s’endormirait.', 'A metronome would doze off.']], [4, ['Plus rapide qu’un cœur affolé.', 'Faster than a racing heart.']], [6, ['Un pouce à montrer au docteur.', 'A doctor should see that thumb.']], [8, ['Un pouce à faire assurer.', 'That thumb needs insurance.']], [10, ['Le pouce fume un peu.', 'That thumb is smoking.']], [13, ['Les colibris prennent des notes.', 'Hummingbirds are taking notes.']],
];
/** Wiggles it takes to whip one egg white. */
const WHITE = 250;
const whipped = (n: number) => { const w = Math.floor(n / WHITE); return n < 1 ? tr('Pas encore un seul.', 'Not a single one yet.') : !w ? tr('Pas de quoi monter un blanc en neige.', 'Not enough to whip one egg white.') : n >= 1e5 ? tr('Un colibri met une demi-heure. Mais il a deux ailes.', 'A hummingbird needs half an hour. But it has two wings.') : tr(`De quoi monter ${w} blanc${w > 1 ? 's' : ''} en neige.`, `Enough to whip ${w} egg white${w > 1 ? 's' : ''}.`); };

const figure = (n: number, d = 0) => n.toLocaleString(getLang(), { maximumFractionDigits: d });
/** Never more than six characters: it has to fit in its box. */
const short = (n: number) => (n < 1e5 ? figure(n) : n < 1e6 ? `${figure(Math.floor(n / 1e3))} k` : `${figure(n / 1e6, 1)} M`);
const say = (l: Said, n: number) => bi([...l].reverse().find(([from]) => n >= from)![1]);

const midnight = (t: number) => { const d = new Date(t); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()); };
/** Nights gone by since it hatched, whatever the hour. */
export const daysOf = (born: number, now = Date.now()) => Math.max(0, Math.round((midnight(now) - midnight(born)) / 864e5));

/** `fast` and `life` are missing from showcases published before they were kept: their lines are then left out. */
export function statsOf(b: Beast | Exhibit) {
  const days = daysOf(b.born), grown = levelOf(b), l = b.life, n = l?.eggs.reduce((a, x) => a + x, 0) ?? 0, pet = l && EGGS[l.eggs.indexOf(Math.max(...l.eggs))];
  const row = (v: string, unit: string, name: string, joke: string) => h('li', null, h('div', { class: 'much' + (v.length > 4 ? ' long' : '') }, h('b', null, v), h('small', null, unit)), h('p', { class: 'sm' }, h('b', null, name), h('br', null), joke));
  return h('div', { class: 'paper' }, h('h3', null, tr('Sa vie en chiffres', 'Life in numbers')), h('ul', { class: 'stats' }, row(short(days), tr(days > 1 ? 'jours' : 'jour', days === 1 ? 'day' : 'days'), tr('Depuis l’éclosion', 'Since hatching'), say(DAYS, days)),
    row(short(grown), tr(grown > 1 ? 'évolutions' : 'évolution', grown === 1 ? 'evolution' : 'evolutions'), tr('Au fil des podiums', 'One podium at a time'), say(GROWN, grown)),
    b.fast !== undefined && row(b.fast ? short(b.fast) : '?', 'km/h', tr('Vitesse max en course', 'Top speed in a race'), say(PACE, b.fast)),
    l && [row(l.km < 1 ? figure(l.km * 1000) : l.km < 100 ? figure(l.km, 1) : short(Math.floor(l.km)), l.km < 1 ? 'm' : 'km', tr('Distance en course', 'Distance raced'), say(SWUM, l.km)),
      row(short(l.wiggles), tr(l.wiggles > 1 ? 'coups' : 'coup', l.wiggles === 1 ? 'stroke' : 'strokes'), tr('Frétillements', 'Wiggles'), whipped(l.wiggles)),
      row(l.rate ? figure(l.rate, 1) : '?', tr('par seconde', 'per second'), tr('Cadence face à l’Ovule', 'Pace against the Egg'), say(BEAT, l.rate)),
      row(short(l.butts), tr(l.butts > 1 ? 'coups' : 'coup', l.butts === 1 ? 'hit' : 'hits'), tr('Coups de boule', 'Headbutts'), [l.chain > 1 && tr(`Jusqu’à ${l.chain} d’affilée.`, `Up to ${l.chain} in a row.`), say(BUTTS, l.butts)].filter(Boolean).join(' ')),
      row(short(n), tr(n > 1 ? 'percés' : 'percé', 'pierced'), tr('Ovules', 'Eggs'), n && pet ? tr(`Victime préférée : ${bi(EGG_TXT[pet].n)}.`, `Favourite victim: ${bi(EGG_TXT[pet].n)}.`) : tr('Aucun pour l’instant. Ils dorment bien.', 'None so far. They sleep well.'))]));
}
