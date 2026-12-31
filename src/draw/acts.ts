// The pictures, sounds and words that only one level of the story has. Its rules are in `acts.ts` and in its own file; they never import anything from here.
// All hooks are optional and are called with every picture: keep them light, draw through `sprite` whatever does not change, and never keep a clock of your own (`race.t`, `v.t`).
import type { Band, Ent } from '../level';
import type { Ev, Race, Racer } from '../race';
import type { Stage } from '../stage';
import type { Bi } from '../i18n';
import type { Look } from '../world';
import type { Face } from './egg';
import type { C2 } from './ink';
import type { Badge, Board } from './siege';
import type { View } from './things';
import { ART } from '../levels/art';

/** The camera: what it looks at, how close (`z`, about 0.55 to 1), and how far down the screen that point is (`low`, from 0 to 1). */
export interface Cam { x: number; y: number; z: number; low: number }
export interface Art {
  // ---- in the picture of the race, from the back to the front (`v` turns units of the track into pixels, see `X`, `Y` and `put`)
  /** Replaces the place itself: scenery, banks and everything on the track. Return true when it did; racers are still drawn on top. */
  scene?(c: C2, v: View, race: Race, t: number): boolean;
  /** Flat on the floor, below everything that stands on the track. */ floor?(c: C2, v: View, race: Race, t: number): void;
  /** A thing of the level (`k: 'own'`). */ thing?(c: C2, v: View, b: Look, race: Race, e: Ent, t: number): void;
  /** Draws one of the usual things its own way (never a picket line). Return true when it did. */ dress?(c: C2, v: View, b: Look, race: Race, e: Ent, t: number): boolean;
  /** The same for what flies or shows a mirror: hoops, targets, cannons, juggled balls, panes. `top`: the part of it that hangs above the racers. */ stunt?(c: C2, v: View, race: Race, e: Ent, t: number, top: boolean): boolean;
  /** Draws a rail its own way. Return true to leave out the usual strand. */ rail?(c: C2, v: View, race: Race, q: Band): boolean;
  /** Draws the little ones who follow the player its own way: `path` is where the player has just been, the latest last. Return true to leave out the usual ones. */ brood?(c: C2, v: View, race: Race, path: readonly (readonly [number, number])[]): boolean;
  /** Just below the racers, above the banks. */ under?(c: C2, v: View, race: Race, t: number): void;
  /** Nobody should see this racer right now. */ hides?(r: Racer, race: Race): boolean;
  /** How big this racer is drawn, 1 as usual. */ size?(r: Racer, race: Race): number;
  /** The Egg keeps its next move to itself: neither its glove nor its weak spot shows. */ coy?(race: Race): boolean;
  /** Above everything in the race, below the display. */ over?(c: C2, v: View, race: Race, t: number): void;
  /** Takes the camera over: change `q`, and return true. */ camera?(race: Race, q: Cam, dt: number): boolean;
  // ---- on the screen (`b.k`: size of a unit when the screen is 400 wide)
  /** Hides the usual display: rank, speed, progress. */ quiet?(race: Race): boolean;
  /** On top of the usual display. */ hud?(b: Board, race: Race, stage: Stage): void;
  /** A special symbol or caption for one step of the combo below the player. */ badge?: Badge;
  /** Something else than a boxing glove for `goL` and `goR`. Called with every picture of the fight; return true to put the glove away. */ glove?(c: C2, v: View, race: Race): boolean;
  /** How the Egg holds itself, in units and shares of its size: up in the air (`y`), squashed (`sy`)… Nothing: it stays put. */ pose?(race: Race): { x: number; y: number; sx: number; sy: number } | null;
  /** What this Egg wears, over its face: drawn around its centre, `S` pixels for each unit. */ wear?(c: C2, S: number, race: Race, v: View): void;
  /** Its face, given the one it would pull by itself. */ mood?(f: Face, race: Race): Face; /** Its colours, layer after layer: plain, dots, shine. */ skin?: [string, string, string][];
  /** Over everything, once the race is over: `age` seconds after the player's finish (`won`), or after everybody lost (`lost`). */
  cover?(b: Board, race: Race, age: number, how: 'won' | 'lost', stage: Stage): void;
  /** How many seconds that lasts before the result comes up (3.2 and 5 by default). */ won?: number; lost?: number;
  /** What the result says after a race lost for good: a title, and a line drawn at random. */ grief?: { n: Bi; d: Bi[] };
  // ---- what happens
  /** Something has happened: the events of the act (`race.ev('mine:…')`), and the usual ones. Return true to leave out the usual pops, sounds and sparks. */
  event?(e: Ev, stage: Stage): boolean;
  /** Once per picture, for sounds that follow the race rather than an event. */ tick?(race: Race, stage: Stage, dt: number): void;
}
export const artOf = (race: Race | null | undefined): Art | undefined => ART[race?.level.world.story?.id ?? -1];
