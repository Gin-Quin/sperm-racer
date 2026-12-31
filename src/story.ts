// The story: twelve levels in a fixed order, and a bonus race after them. Finishing one opens the next (`ui/story.ts`).
// Each level lives in its own file, in `levels/`. This one turns them into worlds and rivals for the race.
import { mulberry, shuffle } from '../shared/rng';
import { levelOfPack, rivalLevel, strength } from '../shared/beast';
import { rivalPack } from './beast/wild';
import { STORY } from './levels';
import { Tale } from './levels/kit';
import type { Lesson } from './levels/lessons';
import type { Kind, Level, ZoneKind } from './level';
import { makeRacer, type Racer } from './race';
import { NAMES, rivalName, rivalGenes, train } from './solo';
import { looksAt, type World } from './world';

export { CAPOTE_LEVEL, STORY } from './levels';
export { LESSONS, type Lesson } from './levels/lessons';
export type { Chapter, Foes } from './levels/kit';

/** The last level of the story: the ending film comes after it. */
export const FINALE = STORY.findLastIndex((c) => !c.bonus);
/** Whether there is a track, independently of the player's progress. */
export const playable = (i: number) => !!STORY[i] && !STORY[i].locked;

/** `seed`: who turns up. The track itself never changes. */
export function makeStory(i: number, seed: number): World {
  const c = STORY[i]; if (!playable(i)) throw new Error(`level ${i + 1} has no track yet`);
  return { seed, theme: c.theme, dress: c.dress, look: { ...looksAt(c.dress ?? c.theme)[0], id: `s${i}.0` }, name: c.name, len: c.len, diff: c.diff, gold: false, egg: c.egg, shape: 'mixed', twist: 'none', mix: ['bubbles', 'pillars'], letters: 0, racers: c.foes.n + 1, story: { id: i, line: c.line, lay: (l) => c.lay(new Tale(l, c.toys, c.signs)), shell: c.shell, hp: c.hp, calm: !!c.calm, fight: c.fight, how: c.how, host: c.host, act: c.act, bare: !!c.bare, tune: c.tune, score: c.score } };
}
/** The rivals of a level: as strong as the level says, whatever the player has won or lost before. `looks`: how evolved they look. */
export function storyBots(i: number, seed: number, looks = 2 + i * 3): Racer[] {
  const { foes: f, diff } = STORY[i], r = mulberry(seed ^ 0x57a9), at = (q: [number, number], s: number) => q[0] + (q[1] - q[0]) * s;
  return shuffle(r, NAMES).slice(0, f.n).map(([name, kind], k) => {
    const s = strength(k, f.n), pack = rivalPack(name, rivalLevel(looks, s)), b = makeRacer('b' + k, 'bot', rivalName(name), { pack, trail: 0 }, rivalGenes(r, levelOfPack(pack))), ai = train(b, kind, f.hard, s, r).ai;
    ai.gap = at(f.gap, s); ai.wrist = at(f.wrist, s); ai.tie = f.tie; ai.base *= 1 + f.pace; ai.skill = Math.min(0.95, ai.skill + diff * 0.1); return b;
  });
}
/** What to explain before a level: everything new in it, the first time only. */
export const lessonsFor = (i: number, played: boolean): Lesson[] => (played ? [] : STORY[i]?.news ?? []);

/** What each thing on a track is called in the lessons. Whatever is not listed explains itself, or goes with something that is. */
export const TAUGHT: { ent: Partial<Record<Kind, Lesson>>; band: Record<'flow' | 'against' | 'rail' | 'pipe', Lesson>; zone: Partial<Record<ZoneKind, Lesson>> } = {
  ent: { nuc: 'letters', shield: 'shield', ring: 'ring', bumper: 'bumper', whirl: 'whirl', baby: 'baby', bubble: 'bubble', pillar: 'bank', spike: 'spike', picket: 'picket', bact: 'bact', gate: 'gate', rotor: 'rotor', acid: 'acid', boulder: 'boulder', worm: 'worm', tramp: 'tramp', bull: 'tramp', hoop: 'cannon', cannon: 'cannon', juggle: 'juggle', timer: 'timer', pane: 'pane' },
  band: { flow: 'flow', against: 'against', rail: 'rail', pipe: 'pipe' }, zone: { tube: 'folk', mirror: 'double', chase: 'chase', dark: 'dark' },
};
/** Where a level shows something for the first time, for the picture on its card. */
export function sight(l: Level, k: Lesson): [number, number] | null {
  const own = STORY[l.world.story?.id ?? -1]?.where?.(l, k); if (own) return own;
  const spots: [number, number][] = []; for (const e of l.ents) if (TAUGHT.ent[e.k] === k) spots.push([e.x, e.y]);
  for (const b of l.bands) if (TAUGHT.band[b.k] === k) spots.push([b.xs[Math.min(b.xs.length - 1, 16)], b.y0 + (b.k === 'pipe' ? 30 : 320)]);
  for (const z of l.zones) if (TAUGHT.zone[z.k] === k || (k === 'giant' && z.lanes.some((q) => q.ramps > 0.5))) spots.push([l.cx(z.y0 + 700), z.y0 + 700]);
  for (const h of l.holes) if (k === 'bank' ? h.islet : k === 'sealed' && h.seal) spots.push([h.lo[0] + h.seal * 60, h.y0 - (h.seal ? 120 : -60)]);
  if (k === 'fork') for (const f of l.forks) spots.push([l.cx(f.y), f.y + 500]);
  if (k === 'drift') { let best = 0; for (let y = 1500; y < l.len * 0.3; y += 100) { const d = Math.abs(l.bend(y + 400) - l.bend(y - 400)); if (d > best) { best = d; spots.splice(0, 9, [l.cx(y), y]); } } }
  return spots.sort((a, b) => a[1] - b[1])[0] ?? null;
}
