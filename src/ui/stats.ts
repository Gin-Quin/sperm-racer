// The life of a creature in numbers.
import type { Exhibit } from '../../shared/beast';
import { h } from '../dom';
import { bi, getLang, tr } from '../i18n';
import { levelOf, type Beast } from '../store';
import { EGG_TXT } from '../text';
import { EGGS } from '../world';

const figure = (n: number, d = 0) => n.toLocaleString(getLang(), { maximumFractionDigits: d });
/** Never more than six characters: it has to fit in its box. */
const short = (n: number) => (n < 1e5 ? figure(n) : n < 1e6 ? `${figure(Math.floor(n / 1e3))} k` : `${figure(n / 1e6, 1)} M`);

const midnight = (t: number) => { const d = new Date(t); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()); };
/** Nights gone by since it hatched, whatever the hour. */
export const daysOf = (born: number, now = Date.now()) => Math.max(0, Math.round((midnight(now) - midnight(born)) / 864e5));

/** Figures and facts only, no jokes: the owner had them removed. `fast` and `life` are missing from showcases published before they were kept: their lines are then left out. */
export function statsOf(b: Beast | Exhibit) {
  const days = daysOf(b.born), grown = levelOf(b), l = b.life, n = l?.eggs.reduce((a, x) => a + x, 0) ?? 0, pet = l && EGGS[l.eggs.indexOf(Math.max(...l.eggs))];
  const row = (v: string, unit: string, name: string, more = '') => h('li', null, h('div', { class: 'much' + (v.length > 4 ? ' long' : '') }, h('b', null, v), h('small', null, unit)), h('p', { class: 'sm' }, h('b', null, name), more && [h('br', null), more]));
  return h('div', { class: 'paper' }, h('h3', null, tr('Sa vie en chiffres', 'Life in numbers')), h('ul', { class: 'stats' }, row(short(days), tr(days > 1 ? 'jours' : 'jour', days === 1 ? 'day' : 'days'), tr('Depuis l’éclosion', 'Since hatching')),
    row(short(grown), tr(grown > 1 ? 'évolutions' : 'évolution', grown === 1 ? 'evolution' : 'evolutions'), tr('Depuis l’œuf', 'Since the egg')),
    b.fast !== undefined && row(b.fast ? short(b.fast) : '?', 'km/h', tr('Vitesse max en course', 'Top speed in a race')),
    l && [row(l.km < 1 ? figure(l.km * 1000) : l.km < 100 ? figure(l.km, 1) : short(Math.floor(l.km)), l.km < 1 ? 'm' : 'km', tr('Distance en course', 'Distance raced')),
      row(short(l.wiggles), tr(l.wiggles > 1 ? 'coups' : 'coup', l.wiggles === 1 ? 'stroke' : 'strokes'), tr('Frétillements', 'Wiggles')),
      row(l.rate ? figure(l.rate, 1) : '?', tr('par seconde', 'per second'), tr('Cadence record face à l’Ovule', 'Best pace against the Egg')),
      row(short(l.butts), tr(l.butts > 1 ? 'coups' : 'coup', l.butts === 1 ? 'hit' : 'hits'), tr('Coups de boule', 'Headbutts'), l.chain > 1 ? tr(`Jusqu’à ${l.chain} d’affilée`, `Up to ${l.chain} in a row`) : ''),
      row(short(n), tr(n > 1 ? 'percés' : 'percé', 'pierced'), tr('Ovules', 'Eggs'), n && pet ? tr(`Victime préférée : ${bi(EGG_TXT[pet].n)}`, `Favourite victim: ${bi(EGG_TXT[pet].n)}`) : '')]));
}
