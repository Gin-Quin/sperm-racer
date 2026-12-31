// Solo rules: which races are on offer, how hard they are, and who shows up.
import { mulberry, pick, shuffle, type Rng } from '../shared/rng';
import { BASE, CLADES, mutationsAt, SLOTS, unpackGenome, type Genome } from '../shared/genes';
import { PODIUM } from '../shared/protocol';
import { levelOfPack, rivalLevel, strength, unpackBody } from '../shared/beast';
import { prizes, type Todo } from './beast/deal';
import type { Cat } from './beast/kit';
import { rivalPack } from './beast/wild';
import { tr } from './i18n';
import { Level } from './level';
import { BOT_KINDS, makeRacer, type Racer } from './race';
import { CIRCUITS, EGGS, makeCircuit, makeWorld, THEMES, type World } from './world';

export { PODIUM } from '../shared/protocol';
/** Every race ends at the Egg. One in five ends at a golden one. */
export const GOLD_EVERY = 5;

// The original names seed the rivals’ looks and travel over the network.
// Translate only the display name, never a player or a guest from a showcase.
export const NAMES: [string, number, string][] = [
  ['Jean-Michel', 0, 'Johnny Dash'], ['Turbo Dédé', 0, 'Turbo Ted'], ['Fusée Molle', 0, 'Floppy Rocket'], ['Zigouigoui', 0, 'Wiggleton'],
  ['Professeur Zigzag', 1, 'Professor Zigzag'], ['Mme Trajectoire', 1, 'Miss Direction'], ['Gépéesse', 1, 'Sat Nav'],
  ['Gros Robert', 2, 'Big Bob'], ['La Boule', 2, 'Wrecking Ball'], ['Tonton Buffle', 2, 'Uncle Buffalo'],
  ['Mamie Sieste', 3, 'Granny Snooze'], ['Morphée', 3, 'Morpheus'], ['Cinq Minutes', 3, 'Five More Minutes'],
  ['Gérard Selfie', 4, 'Sid Selfie'], ['Tata Valise', 4, 'Auntie Carry-On'], ['Le Perdu', 4, 'Lost Larry'], ['Bob Tongs', 4, 'Bob Flip-Flops'],
  ['Kévin Triche', 5, 'Kevin Cheats'], ['Maître Filou', 5, 'Sir Sneaky'], ['Lady Magouille', 5, 'Lady Shifty'],
];
export function rivalName(key: string) {
  return tr(key, NAMES.find(([fr]) => fr === key)?.[2] ?? key);
}

/** One race on offer. `stars`: how brave you have to be, and how good the reward is. `level`: how evolved rivals look. */
export interface Trip { world: World; hard: number; stars: 1 | 2 | 3; prize: Cat; level: number }
export interface Guest { name: string; pack: string; genes?: string }

/** Rivals follow the player's own form: `skill` rises with every win and drops with every loss. */
export const hardness = (skill: number, level: number) => skill * (0.55 + 0.45 * Math.min(1, level / 6));
export const afterRace = (skill: number, rank: number) => Math.max(0, Math.min(1.5, skill + (rank === 1 ? 0.06 : rank <= PODIUM ? 0.03 : -0.1)));

/** Three different places to choose from, from quiet to unreasonable, each with an Egg of its own. The first two races stick to the plain one. */
export function trips(o: { seed: number; races: number; skill: number; pack: string }): Trip[] {
  const r = mulberry(o.seed), base = hardness(o.skill, o.races), gold = (o.races + 1) % GOLD_EVERY === 0, themes = shuffle(r, Array.from({ length: THEMES }, (_, i) => i)), body = unpackBody(o.pack), won = prizes(body, r, 3), eggs = shuffle(r, EGGS);
  return ([1, 2, 3] as const).map((stars, i) => {
    const hard = Math.max(0, base + [-0.1, 0.02, 0.16][i]), gentle = o.races < 2 || hard < 0.06;
    return { stars, hard, prize: won[i], level: body.layers.length, world: makeWorld({ seed: Math.floor(r() * 1e9), theme: themes[i], diff: Math.min(1, hard * 0.85), gold, gentle, egg: o.races < 2 ? 'plain' : eggs[i] }) };
  });
}
/** The five circuits, always on offer, always in the same order. Only the rivals and the prize change. */
export function tours(o: { seed: number; races: number; skill: number; pack: string }): Trip[] {
  const r = mulberry(o.seed ^ 0x51c), base = hardness(o.skill, o.races), gold = (o.races + 1) % GOLD_EVERY === 0, body = unpackBody(o.pack), won = prizes(body, r, CIRCUITS.length);
  return CIRCUITS.map((c, i) => ({ stars: c.stars, hard: Math.max(0, base + [-0.1, -0.05, 0.02, 0.06, 0.14][i]), prize: won[i], level: body.layers.length, world: makeCircuit(i, Math.floor(r() * 1e9), gold) }));
}
export const rewardOf = (t: Trip, rank: number, gift: boolean): Todo => ({ cat: t.prize, stars: t.stars, seed: t.world.seed, first: rank === 1, gift, egg: t.world.gold });

/** Rivals mutate at the same levels as the player's creatures. */
export function rivalGenes(r: Rng, level: number): Genome {
  const g: Genome = {};
  for (const s of shuffle(r, SLOTS).slice(0, mutationsAt(level))) g[s] = { c: pick(r, CLADES), lv: 1 };
  return g;
}

/** Pushes the wiggling of rivals against the Egg. Tuned with `scripts/rivals.ts` to dig 50 % faster than without it: the best ones need more, as their sprints are cut short by `BOT_TOP`. */
const push = (hard: number) => 1.27 + 0.28 * hard;

/** Nerve and pace of a rival: `f` is its place in the pecking order, from 0 to 1. Every race has its stragglers, its crowd and a few to be afraid of: `WEAK` is what the last one wiggles compared with the best. */
const WEAK = 0.45;
export function train(b: Racer, kind: number, hard: number, f: number, r: Rng) {
  // Genes are mostly for show on rivals: their pace comes from `base`.
  b.st.vmax = BASE.vmax; b.st.yeast = 0; b.freeHits = 0; const s = Math.max(0, Math.min(1, f + (r() - 0.5) * 0.14)), arm = WEAK + (1.04 - WEAK) * s;
  b.ai.kind = kind; b.ai.base = (1 + 0.17 * hard) * (0.92 + s * 0.1); b.ai.gap = -2300 + s * (2450 + 900 * hard); b.ai.cap = 1.55 + 1.15 * hard + s * 0.7; b.ai.skill = Math.min(0.95, 0.25 + s * 0.4 + hard * 0.6 + r() * 0.1); b.ai.wrist = push(hard) * (3.9 + 3.9 * hard) * arm; return b;
}
/** `guests`: creatures from a showcase, invited to the start line. */
export function soloBots(t: { world: World; hard: number; level?: number }, guests: Guest[] = []): Racer[] {
  const { hard, world } = t, r = mulberry(world.seed ^ 0xb075), n = world.racers - 1;
  return shuffle(r, NAMES).slice(0, n).map(([name, kind], i) => {
    const guest = guests[n - 1 - i], pack = guest?.pack ?? rivalPack(name, rivalLevel(t.level ?? 6, strength(i, n))), genes = rivalGenes(r, levelOfPack(pack)), b = makeRacer('b' + i, 'bot', guest?.name ?? rivalName(name), { pack, trail: 0 }, guest ? unpackGenome(guest.genes ?? '') : genes); b.star = !!guest && n - 1 - i < 3;
    return train(b, kind, hard, strength(i, n), r);
  });
}
export const trackOf = (t: { world: World }) => new Level(t.world);
