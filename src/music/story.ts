// The story borrows some circuit recordings and adds its own. Times refer to the
// prepared MP3s (scripts/tunes.py). The track numbers the parts from one.
import type { EggKind } from '../world';
import beans from './the-beanstalk-sprint.mp3';
import jelly from './jelly-jump-racers.mp3';
import chase from './the-grand-chase.mp3';
import orbit from './orbital-velocity.mp3';
import road from './ring-road.mp3';
import cell from './phagocytosis-protocol.mp3';
import escape from './runaway-furnace.mp3';
import mirrors from './infinite-mirror-madness.mp3';
import furnace from './furnace-finish-line.mp3';
import light from './flying-toward-the-light.mp3';
import seaside from './1996-seaside-racer-2.mp3';
import lap from './the-final-lap.mp3';
import station from './subway-station-master.mp3';
import last from './d-minor-final-boss.mp3';

export type Tune = number | keyof typeof STORY_SCENES;
export type BossTune = EggKind | keyof typeof STORY_SCORES | 'circus' | 'josiane' | 'mirrors';

export interface Scene { url: string; at: number; loop?: [number, number]; soft?: boolean }
export interface Finale { url: string; loop: [number, number]; end: number; key: number }
/** With no layer cues, play the whole finale from `start` or the loop's first beat. */
export interface Score extends Finale { at?: [number, number, number]; start?: number }

const parts = (url: string, loop: [number, number], ...starts: number[]): Scene[] =>
  starts.map((at) => ({ url, loop, at }));

const [approach, maze, daylight] = parts(cell, [61.22, 115.71], 0, 26.24, 80.125);
const [first, dark, pursuit] = parts(escape, [105.07, 146.255], 14.275, 63.985, 106.815);

export const STORY_SCENES = {
  garden: parts(beans, [19.075, 60.87], 0),
  snack: parts(jelly, [6.235, 75.915], 0),
  woods: parts(chase, [62.315, 136.71], 0, 25.955, 78.16),
  orbit: parts(orbit, [65.36, 123.945], 0),
  rushHour: parts(road, [132.332, 152.702], 0, 84.928),
  // Each time the cell gets stuck, the chase gives way to the laboratory pulse.
  cell: [approach, first, { ...maze, soft: true }, dark, { ...daylight, soft: true }, pursuit],
  fair: parts(mirrors, [63.22, 126.46], 0),
  furnace: parts(furnace, [108.52, 154.68], 0, 125.31),
  arrows: parts(light, [131.705, 167.625], 0, 115.96),
  bonus: parts(seaside, [17.5, 105.74], 0),
};

export const STORY_SCORES = {
  steward: { url: lap, at: [6.075, 20.685, 44.075], loop: [38.96, 56.495], end: 56.685, key: 3 },
  station: { url: station, at: [5.785, 26.095, 45.26], loop: [43.54, 65], end: 65.19, key: -4 },
  last: { url: last, at: [12.75, 24.255, 50.505], loop: [38.695, 56.415], end: 56.605, key: 3 },
} satisfies Record<string, Score>;
