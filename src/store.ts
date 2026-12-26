import { packBody, unpackBody, type Body } from '../shared/beast';
import { BARE, goodGenes, MILESTONES, mutationsAt, type Clade, type Gene, type Genome, type Slot } from '../shared/genes';
import { hash } from '../shared/rng';
import { prefs } from './audio';
import type { Todo } from './beast/deal';
import { plainEgg, settle } from './beast/draw';
import { CATS } from './beast/kit';
import { partOf } from './beast/parts';
import { diceName } from './beast/words';
import { getLang, setLang, type Lang } from './i18n';
import { CIRCUIT_THEME, CIRCUITS, COINS } from './world';

/** One creature of the collection. Its level is the number of layers in `pack`: one per race won. */
export interface Beast { id: string; name: string; born: number; races: number; wins: number; firsts: number; pack: string; /** Evolutions won but not placed yet. */ todo: Todo[]; /** Mutations it carries, for good (see genes.ts). */ genes: string; /** Mutations its own levels have already handed out, to itself or to another creature. Below zero, it has some to choose again. */ given: number }
type OldGenome = Genome & { power?: Gene };
interface OldBirth { g: OldGenome; gen: number; at: number; by: string }
interface OldRun { gen: number; stage: number; genome: OldGenome; firsts: number }
interface Save {
  key: string; name: string; lang: Lang; music: boolean; sound: boolean; haptics: boolean; /** Easy mode: the creature wiggles by itself. */ lazy: boolean;
  nuc: number; own: string[]; trail: number;
  beasts: Beast[]; /** The one that races. */ cur: string;
  /** How rivals adapt, races run so far, seed of the destinations on offer. */
  skill: number; runs: number; seed: number;
  /** Parts already met, worlds already won. */
  seen: number[]; homes: number[];
  /** For each circuit: best time, and coins found, one bit each. `tab`: races at random (0) or circuits (1). */
  laps: (number | null)[]; coins: number[]; tab: 0 | 1;
  /** `v3` to `v6`: knows the third version, the reverse gear, the five Eggs, the five circuits. */
  tuto: boolean; v3: boolean; v4: boolean; v5: boolean; v6: boolean; /** Address of the public showcase, empty while it stays private. */ shelf: string;
}
const KEY = 'sperm-racer-1';
const rnd = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join('');
export const newSeed = () => Math.floor(Math.random() * 1e9);
const fresh = (): Save => ({ key: rnd(), name: '', lang: getLang(), music: true, sound: true, haptics: true, lazy: false, nuc: 0, own: [], trail: 0, beasts: [], cur: '', skill: 0, runs: 0, seed: newSeed(), seen: [], homes: [], laps: [], coins: [], tab: 0, tuto: false, v3: false, v4: false, v5: false, v6: false, shelf: '' });

export const newBeast = (name: string, b: Body): Beast => ({ id: rnd().slice(0, 10), name, born: Date.now(), races: 0, wins: 0, firsts: 0, pack: packBody(b), todo: [], genes: BARE, given: 0 });
export const levelOf = (b: Beast) => b.pack.length / 8 - 1;
/** The level behind the next mutation to choose. */
export const dueLevel = (b: Beast) => MILESTONES[Math.max(0, b.given)];
/** Mutations earned by the levels of a creature and not handed out yet. */
export const mutationsDue = (b: Beast) => Math.max(0, mutationsAt(levelOf(b)) - b.given);

/** Saves from the first two versions: every species becomes a creature, with the evolutions it had already earned. */
const HERITAGE: Record<Slot | 'power', Record<Clade, number>> = {
  head: { octo: 202, frog: 203, hen: 204, cactus: 205, eel: 206, tardi: 207, bread: 208 }, tail: { octo: 135, frog: 134, hen: 133, cactus: 142, eel: 170, tardi: 147, bread: 146 },
  skin: { octo: 181, frog: 193, hen: 183, cactus: 191, eel: 180, tardi: 198, bread: 190 }, core: { octo: 1, frog: 7, hen: 12, cactus: 6, eel: 11, tardi: 8, bread: 9 }, power: { octo: 117, frog: 213, hen: 148, cactus: 154, eel: 173, tardi: 152, bread: 155 },
};
function heir(g: OldGenome, won: number, at: number, firsts: number): Beast {
  const seed = hash(JSON.stringify(g) + at), b: Body = { ...plainEgg(seed), layers: [] };
  for (const s of ['skin', 'tail', 'core', 'head', 'power'] as const) if (g[s]) b.layers.push(settle(b, partOf(HERITAGE[s][g[s]!.c]), seed + b.layers.length));
  const due = Math.max(0, Math.min(10, won - b.layers.length)), x = newBeast(diceName(), b);
  return { ...x, born: at, races: won, wins: b.layers.length + due, firsts, todo: Array.from({ length: due }, (_, i) => ({ cat: CATS[(seed + i * 5) % CATS.length], stars: 2 as const, seed: seed + i })) };
}
function upgrade(j: Partial<Save> & { album?: OldBirth[]; run?: OldRun | null; style?: number[] }): Save {
  const s: Save = { ...fresh(), ...j };
  if (!j.beasts) {
    s.beasts = []; const r = j.run; if (r && (r.gen || r.stage)) s.beasts.push(heir(r.genome, r.gen * 5 + r.stage, Date.now(), r.firsts ?? 0));
    for (const b of j.album ?? []) s.beasts.push(heir(b.g, (b.gen + 1) * 5, b.at, 0));
    s.cur = s.beasts[0]?.id ?? ''; s.seen = [...new Set(s.beasts.flatMap((b) => unpackBody(b.pack).layers.map((l) => l.p)))]; s.trail = j.style?.[3] ?? 0; s.own = (j.own ?? []).filter((x) => x.startsWith('3:')); s.runs = 0; if (r) s.skill = Math.min(0.9, 0.15 + r.gen * 0.12);
    for (const k of ['album', 'run', 'heir', 'style', 'v2', 'best'] as const) delete (s as unknown as Record<string, unknown>)[k];
  }
  s.laps = CIRCUITS.map((_, i) => s.laps[i] ?? null); s.coins = CIRCUITS.map((_, i) => s.coins[i] ?? 0);
  for (const b of s.beasts) { if (!goodGenes(b.genes)) b.genes = BARE; b.given ??= 0; if (b.genes.slice(8) !== '--') { b.given -= Number(b.genes[9]); b.genes = b.genes.slice(0, 8) + '--'; } } // powers are gone: whoever carried one chooses again
  return s;
}
function load(): Save { try { const j = localStorage.getItem(KEY); return j ? upgrade(JSON.parse(j) as Partial<Save>) : upgrade({ beasts: [] }); } catch { return upgrade({ beasts: [] }); } }
export const save = load();
export function persist() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* private mode: play on without saving */ } }
export function syncPrefs() { prefs.music = save.music; prefs.sound = save.sound; prefs.haptics = save.haptics; setLang(save.lang); }
syncPrefs(); persist();

export const current = () => save.beasts.find((b) => b.id === save.cur) ?? save.beasts[0] ?? null;
export function meet(ids: number[]) { const s = new Set(save.seen); let n = 0; for (const i of ids) if (!s.has(i)) { s.add(i); n++; } if (n) save.seen = [...s]; return n; }
export const allCoins = (i: number) => save.coins[i] === (1 << COINS) - 1;
/** Habitats, two per place. A podium wins both, except in the circuits, where the second one takes all the coins. */
export const ownsHome = (id: number) => { const i = id >> 1; return i === 0 || (id % 2 && i >= CIRCUIT_THEME ? allCoins(i - CIRCUIT_THEME) : save.homes.includes(i)); };
/** Prices of the trails, in nucleotides. */
export const TRAIL_PRICES = [0, 100, 150, 200, 250, 350];
export const ownsTrail = (i: number) => !TRAIL_PRICES[i] || save.own.includes('3:' + i);
/** Asks the browser not to throw the collection away when space runs low. */
export function keepSafe() { void navigator.storage?.persist?.().catch(() => false); }
