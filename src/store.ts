import { levelOfPack, MAX_LEVEL, newLife, packBody, type Body, type Life } from '../shared/beast';
import { BARE, carried, goodGenes, MILESTONES, mutationsAt, packGenome, peak, unpackGenome } from '../shared/genes';
import { prefs } from './audio';
import type { Todo } from './beast/deal';
import { SAVE_KEY as KEY } from './save-key';
import { getLang, setLang, type Lang } from './i18n';
import type { Race } from './race';
import { CIRCUIT_THEME, CIRCUITS, COINS, EGGS, type EggKind } from './world';

/** What the player has done on a level of the story. `far`: how much of it was covered at best, out of 100. `place` and `time`: best ones, 0 before the first finish. */
export interface Feat { met: boolean; far: number; place: number; time: number; /** Best time in a solo rematch. */ eggTime?: number;
  /** Hidden until first contact, then 0 until the first win in training. */ capoteTime?: number;
  /** Paths explored so far, as bits (`Level.way`). */ ways?: number; /** Longest flight, in metres, for a level that ends in the air. */ fly?: number }
/** One creature of the collection. Its level is the number of layers in `pack`: one per race won. */
export interface Beast { id: string; name: string; born: number; races: number; wins: number; firsts: number; pack: string; /** Evolutions won but not placed yet. */ todo: Todo[]; /** Mutations it carries, for good (see genes.ts). */ genes: string; /** What it leaves behind: see `draw/trail.ts`. */ trail: number; /** Speed training: best speed (km/h), best acceleration (km/h per second), kilometres covered in all. */ speed: { top: number; acc: number; km: number }; /** Best speed in a real race, training left out (km/h), 0 before the first one. */ fast: number; life: Life }
interface Save {
  key: string; name: string; lang: Lang; music: boolean; sound: boolean; haptics: boolean; /** Easy mode: the creature wiggles while the screen is pressed. */ lazy: boolean;
  nuc: number; own: string[];
  beasts: Beast[]; /** The one that races. */ cur: string;
  /** How rivals adapt, races run so far, seed of the destinations on offer. */
  skill: number; runs: number; seed: number;
  /** Parts already met, worlds already won. */
  seen: number[]; homes: number[];
  /** For each circuit: best time, and coins found, one bit each. `tab`: races at random (0) or circuits (1). */
  laps: (number | null)[]; coins: number[]; tab: 0 | 1;
  /** The story, level by level. */ feats: Feat[];
  /** Classic Eggs already beaten, and the best time against each of them in training, 0 before the first one. */
  eggs: Partial<Record<EggKind, number>>;
  /** `v3` to `v6`: knows the third version, the reverse gear, the five Eggs, the five circuits. */
  tuto: boolean; /** Has seen the opening film, or skipped it. */ intro: boolean; v3: boolean; v4: boolean; v5: boolean; v6: boolean; /** Address of the public showcase, empty while it stays private. */ shelf: string; /** Which tracks of the story the best times belong to: see `TRACKS`. */ tracks?: number;
}

/** Twelve levels and the bonus race. */
export const LEVELS = 13;
/** Goes up when the tracks of the story are laid again: places are kept, times are not, as they could no longer be compared. 2: 30 December 2026. */
const TRACKS = 2;
const rnd = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join('');
export const newSeed = () => Math.floor(Math.random() * 1e9);
const fresh = (): Save => ({ key: rnd(), name: '', lang: getLang(), music: true, sound: true, haptics: true, lazy: false, nuc: 0, own: [], beasts: [], cur: '', skill: 0, runs: 0, seed: newSeed(), seen: [], homes: [], laps: [], coins: [], tab: 0, feats: [], eggs: {}, tuto: false, intro: false, v3: false, v4: false, v5: false, v6: false, shelf: '' });

export const newBeast = (name: string, b: Body): Beast => ({ id: rnd().slice(0, 10), name, born: Date.now(), races: 0, wins: 0, firsts: 0, pack: packBody(b), todo: [], genes: BARE, trail: 0, speed: { top: 0, acc: 0, km: 0 }, fast: 0, life: newLife() });
export const levelOf = (b: { pack: string }) => levelOfPack(b.pack);
/** Nothing left to win on a podium: its last evolution is here, or waiting to be placed. */
export const maxed = (b: Beast) => levelOf(b) + b.todo.length >= MAX_LEVEL;
/** The level behind the next mutation to choose. */
export const dueLevel = (b: Beast) => MILESTONES[carried(unpackGenome(b.genes))];
/** Mutations earned by the levels of a creature and not chosen yet. */
export const mutationsDue = (b: Beast) => Math.max(0, mutationsAt(levelOf(b)) - carried(unpackGenome(b.genes)));
/** The gift of the last level. */
export const crown = (b: Beast) => { if (levelOf(b) >= MAX_LEVEL) b.genes = packGenome(peak(unpackGenome(b.genes))); };

/** Nobody is given a creature: every one of them hatches from an egg its player chose. Saves from the first two versions had species instead; those stay in the save, unused, and their player starts with an egg too. */
function upgrade(j: Partial<Save> & { trail?: number }): Save {
  const s: Save = { ...fresh(), ...j };
  if (s.lang !== 'fr' && s.lang !== 'en') s.lang = getLang();
  if (!j.beasts) { s.own = (j.own ?? []).filter((x) => x.startsWith('3:')); s.runs = 0; }
  s.laps = CIRCUITS.map((_, i) => s.laps[i] ?? null); s.coins = CIRCUITS.map((_, i) => s.coins[i] ?? 0); s.feats = Array.from({ length: LEVELS }, (_, i) => s.feats[i] ?? { met: false, far: 0, place: 0, time: 0 });
  if (j.tracks !== TRACKS) { for (const f of s.feats) f.time = 0; s.tracks = TRACKS; }
  // The trail used to be the same for the whole collection.
  for (const b of s.beasts) { b.trail ??= j.trail ?? 0; b.speed ??= { top: 0, acc: 0, km: 0 }; b.fast ??= 0; b.life ??= newLife(); if (!goodGenes(b.genes)) b.genes = BARE; b.genes = b.genes.slice(0, 8) + '--'; delete (b as { given?: number }).given; b.todo.length = Math.min(b.todo.length, MAX_LEVEL - levelOf(b)); crown(b); } // powers are gone, and a creature no longer gives its mutations away: whoever has an empty slot chooses again
  // Older saves also marked encounters with a zero. Keep records and confirmed finishes.
  EGGS.forEach((k, i) => {
    const confirmed = (!j.eggs || s.eggs[k] === 0) && s.beasts.some((b) => b.life.eggs?.[i] > 0);
    const beaten = confirmed || CIRCUITS.some((c, j) => c.egg === k && (s.laps[j] !== null || s.homes.includes(CIRCUIT_THEME + j)));
    if (beaten) s.eggs[k] ??= 0; else if (!s.eggs[k]) delete s.eggs[k];
  });
  return s;
}
function load(): Save { try { const j = localStorage.getItem(KEY); return j ? upgrade(JSON.parse(j) as Partial<Save>) : upgrade({ beasts: [] }); } catch { return upgrade({ beasts: [] }); } }
export const save = load();
export function persist() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* private mode: play on without saving */ } }
export function syncPrefs() { prefs.music = save.music; prefs.sound = save.sound; prefs.haptics = save.haptics; setLang(save.lang); }
syncPrefs(); persist();

export const current = () => save.beasts.find((b) => b.id === save.cur) ?? save.beasts[0] ?? null;
/** A race is over, won, lost or given up: everything about it goes to the card of the creature. Says which records fell. */
export function logged(b: Beast, r: Race, kmh: number) {
  const l = b.life, rate = Math.round(r.peak * 10) / 10, fell = { speed: b.fast > 0 && kmh > b.fast, rate: l.rate > 0 && rate > l.rate };
  b.fast = Math.max(b.fast, kmh); l.wiggles += r.wiggles; l.km += r.km; l.rate = Math.max(l.rate, rate); l.butts += r.butts; l.chain = Math.max(l.chain, r.best);
  if (r.me.fin !== null && !r.level.world.story?.bare) {
    const k = r.level.world.egg; l.eggs[EGGS.indexOf(k)]++; if (!r.level.world.story) save.eggs[k] ??= 0;
  }
  return fell;
}
export function meet(ids: number[]) { const s = new Set(save.seen); let n = 0; for (const i of ids) if (!s.has(i)) { s.add(i); n++; } if (n) save.seen = [...s]; return n; }
export const allCoins = (i: number) => save.coins[i] === (1 << COINS) - 1;
/** Habitats, two per place. A podium wins both, except in the circuits, where the second one takes all the coins. */
export const ownsHome = (id: number) => { const i = id >> 1; return i === 0 || (id % 2 && i >= CIRCUIT_THEME ? allCoins(i - CIRCUIT_THEME) : save.homes.includes(i)); };
/** Prices of the shapes of trail, in nucleotides. Colours are free. */
export const TRAIL_PRICES = [0, 100, 150, 200, 250, 350];
export const ownsTrail = (i: number) => !TRAIL_PRICES[i] || save.own.includes('3:' + i);
/** Asks the browser not to throw the collection away when space runs low. */
export function keepSafe() { void navigator.storage?.persist?.().catch(() => false); }
