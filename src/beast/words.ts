// What is said about a creature: its name, its kitchen-Latin species, its rank.
import type { Body } from '../../shared/beast';
import { hash, mulberry, pick } from '../../shared/rng';
import { bi, getLang, type Bi } from '../i18n';
import { partOf } from './parts';
import type { Part } from './kit';

export const NAME_MAX = 22;
const FIRST: Record<'fr' | 'en', string[]> = {
  fr: ['Gustave', 'Monique', 'Pamplemousse', 'Croûton', 'Huguette', 'Bernard', 'Zézette', 'Patapouf', 'Cornichon', 'Josiane', 'Norbert', 'Chaussette', 'Gaston', 'Biscotte', 'Raymonde', 'Tournevis', 'Ginette', 'Abricot', 'Firmin', 'Paulette', 'Cacahuète', 'Edmond', 'Rutabaga', 'Colette', 'Boulon', 'Yvette', 'Barnabé', 'Praline', 'Anatole', 'Quenelle', 'Roger', 'Mirabelle', 'Siphon', 'Marguerite', 'Ficelle', 'Hector', 'Nougat', 'Bérénice', 'Truffe', 'Léon', 'Clafoutis', 'Odette', 'Papillote', 'Marcel', 'Cannelloni', 'Suzette', 'Bidule', 'Achille'],
  en: ['Gus', 'Mildred', 'Pickles', 'Crouton', 'Doris', 'Bernard', 'Wobble', 'Noodle', 'Agnes', 'Norbert', 'Waffles', 'Gertrude', 'Biscuit', 'Ethel', 'Spanner', 'Turnip', 'Gladys', 'Barnaby', 'Peanut', 'Maureen', 'Mango', 'Cuthbert', 'Muffin', 'Edna', 'Sprocket', 'Beryl', 'Nugget', 'Horace', 'Truffle', 'Winifred', 'Dumpling', 'Clive', 'Marmalade', 'Olga', 'Button', 'Hector', 'Pudding', 'Prudence', 'Crumpet', 'Leon', 'Gizmo', 'Mabel', 'Tofu', 'Percy', 'Ravioli', 'Enid', 'Bagel', 'Otto'],
};
const LAST: Record<'fr' | 'en', string[]> = {
  fr: ['de Luxe', 'du Placard', '3000', 'Junior', 'XXL', 'à Roulettes', 'des Bois', 'Turbo', 'von Miettes', 'du Dimanche', 'l’Unique', 'Bis', 'Maximus', 'et Fils', 'Tout-Terrain', 'd’Occasion', 'du Frigo', 'à Ressorts', 'McFlan', 'sans Filtre', 'de la Cave', 'Puissance 4', 'en Personne', 'du Futur'],
  en: ['Deluxe', 'of the Cupboard', '3000', 'Junior', 'XXL', 'on Wheels', 'of the Woods', 'Turbo', 'von Crumbs', 'on Sundays', 'the Unique', 'Bis', 'Maximus', 'and Sons', 'All-Terrain', 'Second-Hand', 'of the Fridge', 'on Springs', 'McFlan', 'Unplugged', 'of the Cellar', 'to the Max', 'in Person', 'of the Future'],
};
export function diceName(): string {
  const l = getLang(), r = Math.random, a = pick(r, FIRST[l]); if (r() < 0.45) return a;
  const s = `${a} ${pick(r, LAST[l])}`; return s.length > NAME_MAX ? a : s;
}

const SMALL = new Set(['de', 'du', 'des', 'la', 'le', 'les', 'l', 'd', 'a', 'en', 'au', 'aux', 'et', 'sur', 'un', 'une', 'qui', 'the', 'of', 'on', 's', 'in', 'top']);
const words = (p: Part) => bi(p.n).toLowerCase().replace(/œ/g, 'oe').normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/[^a-z]+/).filter((w) => w.length > 1 && !SMALL.has(w));
const root = (w: string) => { const r = w.replace(/(es|s|x)$/, '').replace(/[aeiouy]+$/, ''); return r.length < 2 ? w : r; };
/** The parts that strike first: big, rare and visible. */
export function stars(b: Body): Part[] {
  const m = new Map<number, number>(); for (const l of b.layers) { if (l.hide) continue; const p = partOf(l.p), w = l.s * Math.sqrt(p.box[0] * p.box[1]) * (0.7 + p.rare * 0.5) * (p.cat === 'skin' || p.cat === 'aura' ? 0.45 : 1); if (w > (m.get(l.p) ?? 0)) m.set(l.p, w); }
  return [...m].sort((a, c) => c[1] - a[1]).map(([id]) => partOf(id));
}
export function species(b: Body): string {
  const s = stars(b), n = b.layers.length, rank = n < 3 ? 'nudus' : n < 10 ? 'minor' : n < 25 ? 'vulgaris' : n < 50 ? 'maximus' : n < 100 ? 'grandissimus' : 'perfectus'; if (!s.length) return 'Ovulus nudus';
  const fr = getLang() === 'fr', head = (p: Part) => { const w = words(p); return fr ? w[0] : w[w.length - 1]; }, tail = (p: Part) => { const w = words(p); return fr ? w[w.length - 1] : w[0]; };
  const a = root(head(s[0]) ?? 'ovul'), q = s[1] ?? s[0], z = root(tail(q) ?? 'nud'), h = hash(a + z), G = ['us', 'us', 'ius', 'opus', 'ix'], E = ['is', 'um', 'ensis', 'osus', 'atus'];
  return a[0].toUpperCase() + a.slice(1) + G[h % 5] + ' ' + z + E[(h >>> 4) % 5] + ' ' + rank;
}

const TITLES: [number, Bi][] = [[0, ['Œuf tout nu', 'Bare egg']], [1, ['Têtard', 'Tadpole']], [3, ['Bestiole', 'Critter']], [6, ['Drôle de bestiole', 'Odd critter']], [10, ['Curiosité', 'Curiosity']], [15, ['Phénomène', 'Phenomenon']], [20, ['Attraction locale', 'Local attraction']], [30, ['Monstre sympathique', 'Friendly monster']], [40, ['Monument', 'Monument']], [50, ['Légende vivante', 'Living legend']], [65, ['Erreur de la nature', 'Mistake of nature']], [80, ['Chef-d’œuvre', 'Masterpiece']], [100, ['Créature parfaite', 'Perfect creature']], [150, ['Divinité de poche', 'Pocket deity']], [200, ['Problème cosmique', 'Cosmic problem']]];
export const title = (level: number) => bi([...TITLES].reverse().find(([n]) => level >= n)![1]);
/** Next rank to reach, for those who like to have a goal. */
export const nextTitle = (level: number) => { const t = TITLES.find(([n]) => n > level); return t ? { at: t[0], n: bi(t[1]) } : null; };
