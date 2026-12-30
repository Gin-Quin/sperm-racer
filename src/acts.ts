// What only one level has. An act plugs its own rules into the race: a chase, a wall that has to be broken, a finish that is not an Egg…
// Runs without a display, like the race: `scripts/story.ts` plays whole levels headless. The pictures, sounds and words go in `levels/art/`.
// Everything that moves on its own must follow the clock of the race (`race.t`), never a clock of its own.
import type { Ent } from './level';
import type { Input, Race, Racer } from './race';

/** How a synthetic player behaves, for the checks. See `SKILLS` in scripts/balance.ts. */
export interface Hand { rate: number; jitter: number; react: number; blunder: number; sprint: number }

export interface Act {
  /** Once per tick, before anybody moves. */
  step?(dt: number): void;
  /** The thumb of the player. Return true to take it over: nothing else will look at it. */
  control?(r: Racer, dt: number, inp: Input): boolean;
  /** Takes over the whole movement of a racer (the player's or a rival's): return true when it did. `k`: reach of the thumb. */
  carry?(r: Racer, dt: number, k: number): boolean;
  /** What the ground does: a factor for the wanted speed. */
  ground?(r: Racer, dt: number): number;
  /** Somebody is near a thing of the level (`kind: 'own'`, told apart by `e.a`). Called for each of them within 170 units. */
  touch?(r: Racer, e: Ent, dt: number): void;
  /** For rivals and synthetic players: adds the danger (above 0) or the appeal (below 0) of each line ahead. `line(i, y)`: where line i goes through at y. */
  scout?(r: { x: number; y: number; v: number }, look: number, n: number, line: (i: number, y: number) => number, cost: number[]): void;
  /** For `scripts/open.ts`, which proves that there is always a way through: what is shut at height y, at time t, for somebody going at speed v, as [from, to] across the track. */
  shuts?(y: number, t: number, v: number): [number, number][];
  /** A racer has reached the end of the track. Return true to keep it away from the Egg. */
  arrive?(r: Racer): boolean;
  /** Continue beyond the shell instead of finishing the race there. */
  afterEgg?(r: Racer): void;
  /** The podium is full, but the player is about to finish: true to let them get there, however long it takes. */
  waits?(): boolean;
  /** True while the player is in a fight of the act's own (`race.duel` may be swapped for it): easy mode stops, as it does at the Egg. */
  brawl?: boolean;
  /** How a synthetic player answers what only this level asks. Return true when `inp` is complete. */
  hand?(inp: Input, sk: Hand, dt: number, rng: () => number): boolean;
}
