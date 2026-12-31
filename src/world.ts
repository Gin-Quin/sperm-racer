// Invents worlds: every seed gives a place, its colours, its name, its traps and its own rule.
import { mulberry, pick, shuffle, type Rng } from '../shared/rng';
import { toHex, toLch, turnHue } from './draw/colour';
import type { Tune, BossTune } from './music/story';
import type { Bi } from './i18n';
import type { Level } from './level';
import type { Act } from './acts';
import type { Fight } from './boss';
import type { Race } from './race';

export interface Look {
  /** Unique per world: drawings are cached under this name. */
  id: string; dark: boolean;
  bg: string; bg2: string; deco: string; deco2: string;
  wall: string; wall2: string; line: string; accent: string;
  danger: string; danger2: string; soft: string;
}
export const SHAPES = ['mixed', 'maze', 'open', 'gut'] as const;
export type Shape = (typeof SHAPES)[number];
export const TWISTS = ['none', 'night', 'tide', 'spring', 'wind', 'feast', 'crowd', 'soap'] as const;
export type Twist = (typeof TWISTS)[number];
/** Who waits at the end. They are fought in different ways: see `boss.ts`. */
export const EGGS = ['plain', 'spots', 'urchin', 'jar', 'guard'] as const;
export type EggKind = (typeof EGGS)[number];
export type Trap = 'bubbles' | 'pillars' | 'acid' | 'bacts' | 'drifters' | 'chicane' | 'curtains' | 'gates' | 'rotors' | 'against' | 'boulders' | 'whirls' | 'worm';

export interface World {
  seed: number; theme: number; /** Scenery borrowed from another place, if any. */ dress?: number; look: Look; name: Bi;
  len: number; diff: number; /** The Egg at the end is a golden one: thicker shell, luckier cards. */ gold: boolean; egg: EggKind;
  shape: Shape; twist: Twist; mix: Trap[]; letters: number; racers: number;
  /** Which of the hand-made circuits this is, if any. */ circuit?: number;
  /** A level of the story (see `levels/kit.ts`): draws its own track, always the same. */
  story?: { id: number; line: Bi; lay(l: Level): void; shell: number; hp?: number; calm: boolean; fight?: Fight; how?: Bi; host?: { n: Bi }; act?(race: Race): Act; bare: boolean; tune?: Tune; score?: BossTune | null };
}

const L = (dark: 0 | 1, ...c: string[]): Look => ({ id: '', dark: !!dark, bg: c[0], bg2: c[1], deco: c[2], deco2: c[3], wall: c[4], wall2: c[5], line: c[6], accent: c[7], danger: c[8], danger2: c[9], soft: c[10] });
/** Hand-picked sets for each theme; seeds then turn them around the colour wheel. */
export const LOOKS: Look[][] = [
  [L(0, '#ffe3c9', '#ffcfa8', '#ffbd9b', '#ffd98a', '#ff6b5e', '#e8463f', '#20123f', '#ffc93c', '#7a3ff2', '#c3a4ff', '#7fd8d4'), L(0, '#d8f0ff', '#bfe2fb', '#a6d2f3', '#ffe08a', '#ff7a9c', '#e8577e', '#20123f', '#ffc93c', '#5a3fd8', '#cabfff', '#ffd0a8')],
  [L(0, '#e6f27c', '#d1e34f', '#b9d13b', '#f6ffb0', '#7a43c9', '#5c2ba6', '#20123f', '#ff8a3c', '#ff4f79', '#ffc0cd', '#8fe3ff'), L(0, '#ffe9a0', '#ffdb70', '#f7c94e', '#fff6cf', '#2f8f5a', '#1f7044', '#20123f', '#ff7a3c', '#c8328c', '#ffc0e4', '#a8e8ff')],
  [L(1, '#0f5d6e', '#0a4a5b', '#17778a', '#2796a0', '#8ff0cf', '#4fcfae', '#0a2540', '#ffd166', '#ff6f91', '#ffd0dc', '#d6fff2'), L(1, '#3a2a6b', '#2f2059', '#4d3a88', '#6a52b0', '#9ae66e', '#6cc246', '#170f38', '#ffd166', '#ff6f91', '#ffd0dc', '#d9c8ff')],
  [L(1, '#231b52', '#1a1340', '#31266e', '#46388f', '#ff9fb8', '#e8718f', '#140c33', '#ffe45c', '#ff5d5d', '#ffd2c2', '#a8c8ff'), L(1, '#10403c', '#0b322f', '#185650', '#247a70', '#ffb38a', '#e88d5e', '#062220', '#ffe45c', '#ff5d7a', '#ffd2dc', '#a8f0e0')],
  [L(1, '#7a1f6b', '#5a1560', '#99307c', '#c44a86', '#341052', '#4d1a70', '#1a0630', '#ffce3a', '#3fe0d0', '#c9fff6', '#ffb3d9'), L(1, '#2b2f8f', '#22257a', '#3a41ad', '#5a63d0', '#120c3a', '#241a5c', '#0a0628', '#ffce3a', '#ff7a5c', '#ffd8cc', '#a8d8ff')],
  [L(0, '#d9f1fb', '#bfe4f5', '#a6d6ee', '#ffffff', '#3f7fd9', '#2a5fb8', '#20123f', '#ff9a3c', '#e8447a', '#ffc4d8', '#b9f0e4'), L(1, '#1d3f73', '#173462', '#2a5490', '#4a7ab8', '#d7f3ff', '#9fd4f0', '#0f2147', '#ffce3a', '#ff6f91', '#ffd0dc', '#8fe3ff')],
  [L(0, '#fff0d0', '#ffe0aa', '#f7cf90', '#ffd9c0', '#b8652e', '#96491c', '#20123f', '#ffd23c', '#e0413a', '#ffc2b0', '#ffb8d0'), L(0, '#ffe0ee', '#ffc8e0', '#ffb3d3', '#fff0b8', '#7b3f9e', '#5f2b80', '#20123f', '#ffd23c', '#e0413a', '#ffc8b8', '#b8f0e0')],
  [L(1, '#0b2a4a', '#08213c', '#123a62', '#1d5a86', '#ff8f6b', '#e06a48', '#051428', '#ffe45c', '#ff4f9a', '#ffc8e2', '#7ff0e0'), L(1, '#123f52', '#0c3142', '#1a5468', '#287a8c', '#c9a0ff', '#a274e8', '#061e2a', '#ffe45c', '#ff6a4f', '#ffd4c8', '#8ff0c8')],
  [L(0, '#ffcf7a', '#ffbb52', '#ffa83c', '#ffe3a0', '#8f1f3a', '#6e1230', '#20123f', '#fff06a', '#3a5cff', '#c2ceff', '#ff9f8a'), L(1, '#5a1220', '#470c1a', '#781c2c', '#a83030', '#ff8a2c', '#e0661a', '#2a0610', '#ffe45c', '#5fd3f3', '#d8f6ff', '#ffb38a')],
  [L(1, '#3b2a7a', '#30216a', '#4d3a98', '#6d55c0', '#ffd166', '#e8b03c', '#1c1244', '#6ff0c8', '#ff5f7a', '#ffd0d8', '#b9a8ff'), L(0, '#f0e4ff', '#e0ccff', '#d2b8fb', '#fff2b8', '#5b47c9', '#4432a8', '#20123f', '#ffb52e', '#e83e6a', '#ffc4d4', '#9fe8d8')],
  [L(0, '#dff5c0', '#c9ec9f', '#b5e085', '#ffe8a0', '#e0559a', '#be3a7e', '#20123f', '#ffcf3a', '#6a3fd8', '#d4c4ff', '#9fe0ff'), L(0, '#ffeef5', '#ffdcea', '#ffcadf', '#d6f5b0', '#4aa860', '#338548', '#20123f', '#ffb52e', '#d8344a', '#ffc4c4', '#c0e8ff')],
  [L(1, '#1f2a6b', '#18205a', '#2c3a88', '#4a58b0', '#ff5f5f', '#e03f48', '#0d1238', '#ffd93c', '#3fe0c0', '#ccfff2', '#ffb0dc'), L(0, '#fff2b0', '#ffe680', '#ffdb5c', '#ffc0d8', '#2f7fd0', '#1f62ae', '#20123f', '#ff6f91', '#7a2fd0', '#dcc4ff', '#ffd0b0')],
  // The five circuits. The second set is what they turn into along the way.
  [L(0, '#9debf4', '#7edeea', '#79d8ec', '#c1f6fc', '#416cdb', '#2851af', '#1b1850', '#ffbf32', '#ef486f', '#ffd0e1', '#fff8d8'), L(1, '#163672', '#122e62', '#1d4686', '#285997', '#41cfda', '#21a5c5', '#0a153c', '#ffda45', '#ff6084', '#ffd9dd', '#a8fff6')],
  [L(1, '#3a1d5e', '#30174f', '#512b7c', '#7340a0', '#ff9486', '#e36d68', '#1a0a33', '#ffe45c', '#4fe0d0', '#d2fff8', '#ffc9dd'), L(0, '#ffe3d3', '#ffd0bd', '#ffbcaa', '#fff3cc', '#c2508f', '#9f3a75', '#2a0f33', '#ffc93c', '#2f5fd8', '#ccdaff', '#fff4ec')],
  [L(1, '#0a2347', '#071a38', '#10345f', '#1c4f80', '#4a3a92', '#352974', '#040d20', '#7dffd0', '#ff5f8a', '#ffd0dc', '#9fd8ff'), L(0, '#e4daff', '#d4c7fb', '#c6b6f6', '#f4eeff', '#7657cf', '#5f42b4', '#20123f', '#ffc93c', '#f03f7c', '#ffd0dc', '#8ff0d8')],
  [L(1, '#1a1749', '#120f39', '#2b2667', '#423b8d', '#9373ff', '#7147d5', '#100833', '#4cffe2', '#ff5273', '#ffd2de', '#a8ddff'), L(1, '#54134e', '#420c42', '#691d62', '#8a3075', '#46dfc4', '#16b59e', '#200935', '#ffde69', '#ff5273', '#ffd2de', '#ffc7ef')],
  [L(0, '#d6f9ed', '#b4eadd', '#a6e5db', '#f7fff0', '#287694', '#19547a', '#181a45', '#ffbf3e', '#e94072', '#ffcad6', '#cbacff'), L(1, '#34205a', '#291648', '#4b316e', '#69458e', '#56dfce', '#20adae', '#180c36', '#ffe363', '#ff6787', '#ffcedc', '#bcb1ff')],
];
/** Josiane's lymph node only lends its scenery to level 9 of the story: no creature can live there, so it stays out of `LOOKS`. */
export const NODE = 17;
const NODE_LOOKS = [L(1, '#1d2458', '#171d4a', '#2b3474', '#3f4a98', '#c3aefc', '#a48bee', '#0b0e2c', '#ffe45c', '#ff5f8a', '#ffd0dc', '#8ff0e0'), L(1, '#14484c', '#0f3a3e', '#1f5c5f', '#2f7a78', '#f4dc9a', '#ddbd6c', '#06201f', '#ffe45c', '#ff5f7a', '#ffd2dc', '#a8f0e0')];
/** So does the shaft of light of level 12, in five shades, from the bottom up to broad daylight. */
export const SHAFT = 18;
const SHAFT_LOOKS = [
  L(1, '#17123d', '#110d30', '#262060', '#372f86', '#4b62dc', '#384cb8', '#0a0722', '#ffe45c', '#ff5f7a', '#ffd0d8', '#9fd8ff'), L(1, '#4a2c86', '#3d2372', '#6141a4', '#8260c8', '#ff9d6e', '#ea7e50', '#1d0d3f', '#ffe45c', '#ff4f79', '#ffd0dc', '#ffd9c0'),
  L(0, '#ffa884', '#ff9870', '#ffbf9f', '#ffd9b4', '#6a3fb8', '#54309a', '#20123f', '#fff06a', '#2f3fd8', '#c2ceff', '#ffe3d0'), L(0, '#ffe58c', '#ffda66', '#fff0b8', '#fffbe6', '#ff8f45', '#ec7626', '#20123f', '#4fc3ff', '#c8285a', '#ffc4d4', '#fff6d0'),
  L(0, '#fffae0', '#fff3c0', '#ffffff', '#ffffff', '#ffd45c', '#f7bf38', '#20123f', '#4fc3ff', '#c8285a', '#ffc4d4', '#ffffff'),
];
/** The night garden of level 12, in six shades: blue night, green eyes, honey, open air, storm, dawn. */
export const GARDEN = 19;
const GARDEN_LOOKS = [
  L(1, '#1c1c5a', '#151548', '#2a2b78', '#40429c', '#3cc8b4', '#28a392', '#090926', '#ffe45c', '#ff7a2f', '#ffdcc0', '#a8e8ff'), L(1, '#0e443c', '#0a362f', '#16594d', '#247a68', '#cbe96c', '#9fc63f', '#04201b', '#ffe45c', '#ff7a2f', '#ffdcc0', '#c8f5e0'),
  L(0, '#ffdf9e', '#ffd17f', '#ffecc4', '#ffc264', '#7442c4', '#5a2f9e', '#20123f', '#2aa6e0', '#d8401f', '#ffd0b8', '#fff6dc'), L(0, '#c3f0f2', '#a9e4ea', '#dcfaf6', '#92d8e2', '#5c58dc', '#4541b8', '#20123f', '#ffc93c', '#e8561f', '#ffd6bc', '#ffffff'),
  L(1, '#261440', '#1c0e31', '#3c2160', '#573284', '#7292ff', '#5270e0', '#0b0518', '#ffe45c', '#ff6a2a', '#ffdcc0', '#b8c8ff'), L(0, '#fff4e4', '#ffead0', '#ffffff', '#fffaf0', '#ffd08a', '#f5b45e', '#20123f', '#4fc3ff', '#d8401f', '#ffd0b8', '#ffffff'),
];
/** The nursery of level 1, in four shades: rose milk at the start, lilac for the hall, honey for the basin, peach before the Egg. */
export const NURSERY = 20;
const NURSERY_LOOKS = [
  L(0, '#ffe9ed', '#ffdce3', '#ffd0d9', '#ffeeec', '#ffb3a1', '#f99a86', '#20123f', '#ffc93c', '#7a3ff2', '#c3a4ff', '#fff4ea'), L(0, '#ece2ff', '#dfd1ff', '#d3c1fb', '#f1e8ff', '#ff93b4', '#f1739a', '#20123f', '#ffc93c', '#7a3ff2', '#c3a4ff', '#fff4ea'),
  L(0, '#ffefc4', '#ffe4a2', '#ffe0a2', '#ffeec6', '#ab8dea', '#906fd8', '#20123f', '#ffc93c', '#7a3ff2', '#c3a4ff', '#fff4ea'), L(0, '#ffe3d6', '#ffd2bf', '#ffc4af', '#ffeadd', '#d9689f', '#c04d86', '#20123f', '#ffc93c', '#7a3ff2', '#c3a4ff', '#fff4ea'),
];
/** The flora of level 2, in three shades: daylight, the bottom of a fold, and the golden hour. Its scenery comes with its other pictures, in `levels/art/l02.ts`. */
export const FLORA = 22;
const FLORA_LOOKS = [
  L(0, '#d3f8ea', '#bcf0dd', '#a6e6cf', '#ffe2c2', '#c19bf2', '#ab82e4', '#20123f', '#ffe45c', '#ff4f79', '#ffc0cd', '#fff6e6'), L(0, '#f1e4ff', '#e5d2fe', '#d5bef8', '#ffd8ea', '#43bdaa', '#30a392', '#20123f', '#ffe45c', '#ff4f79', '#ffc0cd', '#fff6e6'),
  L(0, '#fff1bf', '#ffe69c', '#f8d483', '#ffd2bd', '#b18aea', '#9b72d9', '#20123f', '#ffe45c', '#ff4f79', '#ffc0cd', '#fff6e6'),
];
/** The two sets of colours of any scenery. */
export const looksAt = (scenery: number): Look[] => (scenery === NODE ? NODE_LOOKS : scenery === SHAFT ? SHAFT_LOOKS : scenery === GARDEN ? GARDEN_LOOKS : scenery === NURSERY ? NURSERY_LOOKS : scenery === FLORA ? FLORA_LOOKS : LOOKS[scenery]);
/** Places drawn at random. The ones after them belong to the circuits. */
export const THEMES = 12;
/** Tune played in each theme: five recorded worlds for all places, then one per circuit (`SCENES` in audio.ts). */
export const TUNE_OF = [0, 1, 2, 3, 4, 4, 0, 2, 1, 3, 2, 0, 5, 6, 7, 8, 9];

/** The same place once the lights are out. */
function dusk(l: Look): Look {
  if (l.dark) return l; const dim = (h: string, k: number) => { const c = toLch(h); c[0] = 0.12 + c[0] * k; c[1] *= 0.9; return toHex(c); };
  return { ...l, dark: true, bg: dim(l.bg, 0.24), bg2: dim(l.bg2, 0.19), deco: dim(l.deco, 0.32), deco2: dim(l.deco2, 0.4), line: '#120a2c' };
}
function lookOf(r: Rng, theme: number, seed: number): Look {
  const base = pick(r, LOOKS[theme]), q = r(), deg = q < 0.3 ? 0 : q < 0.75 ? (r() - 0.5) * 70 : r() * 360, trap = q > 0.75 ? deg : 0, out = { ...base, id: `${theme}.${(seed >>> 0).toString(36)}` };
  if (deg) for (const k of ['bg', 'bg2', 'deco', 'deco2', 'wall', 'wall2', 'line', 'soft'] as const) out[k] = k === 'line' && !base.dark ? base[k] : turnHue(base[k], deg);
  if (trap) for (const k of ['danger', 'danger2'] as const) out[k] = turnHue(base[k], trap);
  return out;
}

// ------------------------------------------------------------------ names
export const PLACES: Bi[][] = [
  [['La Grande Bousculade', 'The Great Stampede'], ['La Cohue', 'The Crush'], ['La Ruée', 'The Rush'], ['L’Avenue', 'The Avenue'], ['Le Troupeau', 'The Herd']],
  [['Le Marais', 'The Marsh'], ['La Mare', 'The Pond'], ['Le Bouillon', 'The Broth'], ['La Vinaigrette', 'The Vinaigrette'], ['Le Bain Acide', 'The Acid Bath']],
  [['La Forêt', 'The Forest'], ['La Jungle', 'The Jungle'], ['Le Sous-bois', 'The Undergrowth'], ['Les Lianes', 'The Creepers'], ['Le Maquis', 'The Thicket']],
  [['Le Commissariat', 'The Police Station'], ['La Ruelle', 'The Back Alley'], ['Le Péage', 'The Toll Gate'], ['Le Quartier', 'The District'], ['La Patrouille', 'The Patrol']],
  [['Les Trompes', 'The Tubes'], ['La Galaxie', 'The Galaxy'], ['Le Trou Noir', 'The Black Hole'], ['La Nébuleuse', 'The Nebula'], ['L’Orbite', 'The Orbit']],
  [['La Chambre Froide', 'The Cold Store'], ['La Banquise', 'The Ice Floe'], ['Le Congélateur', 'The Freezer'], ['Le Glacier', 'The Glacier'], ['L’Igloo', 'The Igloo']],
  [['Le Fournil', 'The Bakehouse'], ['Le Buffet', 'The Buffet'], ['La Cantine', 'The Canteen'], ['La Pâtisserie', 'The Pastry Shop'], ['Le Goûter', 'The Tea Party']],
  [['Les Abysses', 'The Abyss'], ['La Fosse', 'The Deep'], ['L’Aquarium', 'The Aquarium'], ['Le Récif', 'The Reef'], ['Le Grand Fond', 'The Seabed']],
  [['La Grosse Fièvre', 'The Fever'], ['Le Volcan', 'The Volcano'], ['Le Sauna', 'The Sauna'], ['La Fournaise', 'The Furnace'], ['Le Barbecue', 'The Barbecue']],
  [['Le Centre Nerveux', 'The Nerve Centre'], ['La Migraine', 'The Migraine'], ['Le Cerveau', 'The Brain'], ['Le Court-circuit', 'The Short Circuit'], ['Le Standard', 'The Switchboard']],
  [['La Flore Intestinale', 'The Gut Flora'], ['Le Potager', 'The Vegetable Patch'], ['La Serre', 'The Greenhouse'], ['Le Jardin', 'The Garden'], ['Les Plates-bandes', 'The Flowerbeds']],
  [['La Fête Foraine', 'The Funfair'], ['La Kermesse', 'The Village Fair'], ['Le Manège', 'The Carousel'], ['Le Carnaval', 'The Carnival'], ['Le Grand Huit', 'The Roller Coaster']],
  [['Les Jeux olympiques du flagelle', 'The Flagellum Olympics']], [['La Grande Transhumance', 'The Great Migration']], [['Josiane a faim', 'Josie Is Hungry']], [['La Montée des hormones', 'Hormone Surge']], [['L’Incubateur', 'The Incubator']],
];
/** Endings that fit any place, whatever its gender or number. */
export const ENDINGS: Bi[] = [
  ['des Soupirs', 'of Sighs'], ['sans Retour', 'of No Return'], ['du Lundi Matin', 'of Monday Morning'], ['de Tonton Gérard', 'of Uncle Gerald'], ['à Ressorts', 'on Springs'], ['des Coudes Mous', 'of Soft Elbows'],
  ['de la Dernière Chance', 'of Last Resort'], ['en Pente', 'on a Slope'], ['du Genou Gauche', 'of the Left Knee'], ['à Moustaches', 'with Moustaches'], ['de la Grosse Flemme', 'of Utter Laziness'], ['sans Chaussettes', 'without Socks'],
  ['des Voisins', 'of the Neighbours'], ['du Petit Doigt', 'of the Little Finger'], ['des Gens Pressés', 'of Hasty Swimmers'], ['en Travaux', 'under Construction'], ['à Volonté', 'at Will'], ['de Minuit Moins Dix', 'of Ten to Midnight'],
  ['du Hoquet', 'of Hiccups'], ['des Mille Bidules', 'of a Thousand Gizmos'], ['de Tante Odile', 'of Aunt Olive'], ['à Roulettes', 'on Wheels'], ['du Fou Rire', 'of the Giggles'], ['sans Mode d’Emploi', 'without Instructions'],
  ['des Courants d’Air', 'of Draughts'], ['du Troisième Sous-sol', 'of Basement Level Three'], ['des Oreilles Sales', 'of Dirty Ears'], ['du Grand Frisson', 'of the Big Thrill'], ['des Objets Perdus', 'of Lost Property'], ['en Solde', 'on Sale'],
  ['du Colonel Panique', 'of Colonel Panic'], ['des Siestes Ratées', 'of Failed Naps'], ['sans Frein', 'without Brakes'], ['du Dimanche Soir', 'of Sunday Evening'], ['des Chatouilles', 'of Tickles'], ['à l’Envers', 'Upside Down'],
  ['de la Raclette', 'of Melted Cheese'], ['des Six Orteils', 'of Six Toes'], ['en Pyjama', 'in Pyjamas'], ['du Nombril', 'of Belly Buttons'], ['des Idées Floues', 'of Fuzzy Thinking'], ['sous Pression', 'under Pressure'],
  ['des Grands Timides', 'of the Very Shy'], ['à Moitié Prix', 'at Half Price'], ['du Vieux Slip', 'of Old Underpants'], ['du Fromage Oublié', 'of the Forgotten Cheese'], ['des Klaxons', 'of Honking Horns'], ['à Réaction', 'with Jet Engines'],
  ['du Bisou Baveux', 'of the Slobbery Kiss'], ['sans Fond', 'without a Bottom'], ['des Promesses', 'of Promises'], ['en Accordéon', 'with Accordion Pleats'], ['du Mollet Droit', 'of the Right Calf'], ['des Pas Perdus', 'of Lost Steps'],
];

// ------------------------------------------------------------------ recipes
/** Traps at home in each theme. A world mixes a few of them with strangers. */
const HOME: Trap[][] = [
  ['bubbles', 'pillars', 'drifters'], ['acid', 'bubbles', 'bacts'], ['curtains', 'gates', 'pillars'], ['drifters', 'gates', 'chicane'], ['whirls', 'rotors', 'drifters'], ['pillars', 'boulders', 'gates'],
  ['rotors', 'boulders', 'bubbles'], ['whirls', 'worm', 'drifters'], ['against', 'boulders', 'acid'], ['chicane', 'rotors', 'bacts'], ['bacts', 'curtains', 'worm'], ['rotors', 'gates', 'bubbles'],
];
const ALL: Trap[] = ['bubbles', 'pillars', 'acid', 'bacts', 'drifters', 'chicane', 'curtains', 'gates', 'rotors', 'against', 'boulders', 'whirls', 'worm'];
/** Kept away from beginners. */
const HARD: Trap[] = ['chicane', 'against', 'worm', 'boulders'];

export interface Order { seed: number; diff: number; theme?: number; gold?: boolean; egg?: EggKind; len?: number; twist?: Twist; shape?: Shape; /** First races: gentle traps, no special rule. */ gentle?: boolean }

export function makeWorld(o: Order): World {
  const r = mulberry(o.seed ^ 0x3c6ef372), theme = o.theme ?? Math.floor(r() * THEMES); let look = lookOf(r, theme, o.seed);
  const place = pick(r, PLACES[theme]), end = pick(r, ENDINGS), q = r();
  const shape: Shape = o.shape ?? (q < 0.34 ? 'mixed' : q < 0.58 ? 'maze' : q < 0.84 ? 'open' : 'gut');
  const twist: Twist = o.twist ?? (o.gentle || r() < 0.3 ? 'none' : pick(r, TWISTS.slice(1)));
  if (twist === 'night') look = dusk(look);
  const ok = (t: Trap) => !o.gentle || !HARD.includes(t), home = shuffle(r, HOME[theme].filter(ok)), away = shuffle(r, ALL.filter((t) => ok(t) && !HOME[theme].includes(t)));
  const mix = [...home, ...away].slice(0, Math.max(home.length + 1, 4) + (r() < 0.5 ? 1 : 0));
  return {
    seed: o.seed, theme, look, name: [`${place[0]} ${end[0]}`, `${place[1]} ${end[1]}`], len: o.len ?? 74000 + Math.floor(r() * 5) * 5500, diff: o.diff, gold: !!o.gold, egg: o.egg ?? EGGS[(o.seed >>> 4) % EGGS.length],
    shape, twist, mix, letters: twist === 'feast' ? 20 : 12, racers: twist === 'crowd' ? 15 : 10,
  };
}
/** A quiet, endless straight for the warm-up. */
export function blankWorld(theme: number, len: number): World {
  return { seed: 5, theme, look: { ...LOOKS[theme][0], id: `${theme}.blank` }, name: ['', ''], len, diff: 0, gold: false, egg: 'plain', shape: 'gut', twist: 'none', mix: [], letters: 0, racers: 1 };
}

// ------------------------------------------------------------------ circuits
/** Five places laid out by hand, always the same: see `tracks.ts`. Each one brings something no other race has. */
export interface Circuit { name: Bi; /** Circuits with their own colours on the cards and instruction-only commentary. */ motif?: 'stadium' | 'pulse' | 'lab'; /** What awaits there, in one breath. */ line: Bi; /** What is new. */ news: Bi; egg: EggKind; diff: number; len: number; letters: number; /** How brave you have to be. */ stars: 1 | 2 | 3 }
export const CIRCUITS: Circuit[] = [
  { name: PLACES[12][0], motif: 'stadium', line: ['Vise les cibles à la réception.', 'Land on the targets.'], news: ['Tremplins et anneaux', 'Springboards and rings'], egg: 'jar', diff: 0.2, len: 70500, letters: 8, stars: 1 },
  { name: PLACES[13][0], line: ['Tout le monde voyage, personne ne regarde.', 'Everyone’s on the move. Nobody’s looking.'], news: ['Des habitants et une grosse dormeuse', 'Locals and one big sleeper'], egg: 'guard', diff: 0.35, len: 70500, letters: 8, stars: 1 },
  { name: PLACES[14][0], line: ['Et elle a senti quelque chose.', 'She’s picked up a scent. Yours.'], news: ['Une bête te poursuit', 'Something is after you'], egg: 'urchin', diff: 0.45, len: 77000, letters: 8, stars: 2 },
  { name: PLACES[15][0], motif: 'pulse', line: ['Enchaîne les dalles allumées.', 'Follow the glowing tiles.'], news: ['Cellules en rythme', 'Pulsing cells'], egg: 'plain', diff: 0.55, len: 76000, letters: 8, stars: 2 },
  { name: PLACES[16][0], motif: 'lab', line: ['Passe par les sas verts.', 'Swim through the green gates.'], news: ['Clone et image inversée', 'Clones and flips'], egg: 'spots', diff: 0.7, len: 66500, letters: 8, stars: 3 },
];
export const motifOf = (w: World) => w.circuit === undefined ? (w.story && w.theme === 16 ? 'lab' : undefined) : CIRCUITS[w.circuit].motif;
export const CIRCUIT_THEME = 12;
/** Coins hidden in each circuit. They open its second habitat. */
export const COINS = 3;
/** `seed`: who turns up. The track itself never changes. */
export function makeCircuit(i: number, seed: number, gold = false): World {
  const c = CIRCUITS[i], theme = CIRCUIT_THEME + i;
  return { seed, theme, look: { ...LOOKS[theme][0], id: `c${i}.0` }, name: c.name, len: c.len, diff: c.diff, gold, egg: c.egg, shape: 'mixed', twist: 'none', mix: ['bubbles', 'pillars'], letters: c.letters, racers: 10, circuit: i };
}
export const lookOfCircuit = (i: number, k: 0 | 1): Look => ({ ...LOOKS[CIRCUIT_THEME + i][k], id: `c${i}.${k}` });
