// The life of a creature in numbers.
import type { Exhibit } from '../../shared/beast';
import { h } from '../dom';
import { bi, getLang, tr } from '../i18n';
import { type Beast } from '../store';
import { EGG_TXT } from '../text';
import { EGGS } from '../world';
import { icon, type Icon } from './icons';

const figure = (n: number, d = 0) => n.toLocaleString(getLang(), { maximumFractionDigits: d });
/** Never more than six characters: the name beside it needs room. */
const short = (n: number) => (n < 1e5 ? figure(n) : n < 1e6 ? `${figure(Math.floor(n / 1e3))} k` : `${figure(n / 1e6, 1)} M`);

const midnight = (t: number) => { const d = new Date(t); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()); };
/** Nights gone by since it hatched, whatever the hour. */
export const daysOf = (born: number, now = Date.now()) => Math.max(0, Math.round((midnight(now) - midnight(born)) / 864e5));

/** Figures and facts only, no jokes: the owner had them removed. `fast` and `life` are missing from showcases published before they were kept: their lines are then left out. */
export function statsOf(b: Beast | Exhibit) {
  const days = daysOf(b.born), grown = b.pack.length / 8 - 1, l = b.life, n = l?.eggs.reduce((a, x) => a + x, 0) ?? 0, pet = l && EGGS[l.eggs.indexOf(Math.max(...l.eggs))];
  const row = (id: Icon, name: string, more: string, v: string, unit = '') => h('li', null, icon(id, 42), h('div', { class: 'what' }, h('b', null, name), more && h('small', null, more)), h('div', { class: 'much' }, h('b', null, v), unit && h('small', null, unit)));
  return h('div', { class: 'paper' }, h('h3', null, tr('Sa vie en chiffres', 'Life in numbers')), h('ul', { class: 'stats' }, row('cake', tr('Âge', 'Age'), '', short(days), tr(days > 1 ? 'jours' : 'jour', days === 1 ? 'day' : 'days')),
    row('film', tr('Évolutions', 'Evolutions'), '', short(grown)),
    b.fast !== undefined && row('speed', tr('Vitesse max', 'Top speed'), tr('en course', 'in a race'), b.fast ? short(b.fast) : '?', 'km/h'),
    l && [row('way', tr('Distance', 'Distance'), tr('en course', 'in races'), l.km < 1 ? figure(l.km * 1000) : l.km < 100 ? figure(l.km, 1) : short(Math.floor(l.km)), l.km < 1 ? 'm' : 'km'),
      row('lesson', tr('Frétillements', 'Wiggles'), '', short(l.wiggles)),
      row('pace', tr('Cadence max', 'Top pace'), tr('face à l’Ovule', 'against the Egg'), l.rate ? figure(l.rate, 1) : '?', tr('par s', 'per s')),
      row('butt', tr('Coups de boule', 'Headbutts'), l.chain > 1 ? tr(`jusqu’à ${l.chain} d’affilée`, `up to ${l.chain} in a row`) : '', short(l.butts)),
      row('pierced', tr('Ovules percés', 'Eggs pierced'), n && pet ? tr(`victime préférée : ${bi(EGG_TXT[pet].n)}`, `favourite victim: ${bi(EGG_TXT[pet].n)}`) : '', short(n))]));
}
