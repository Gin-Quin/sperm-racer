import { type Exhibit } from './beast';

export const MAX_PLAYERS = 8;
/** Points by finishing position. */
export const POINTS = [12, 9, 7, 5, 4, 3, 2, 1];
/** Finish this high and the creature evolves. */
export const PODIUM = 3;
/** Small races have small podiums: one step for two racers, two for four. */
export const podiumOf = (racers: number) => Math.min(PODIUM, Math.ceil(racers / 2));

/** What a racer looks like: a packed creature (see beast.ts) and the trail it leaves, shape and colour (see src/draw/trail.ts). */
export interface Skin { pack: string; trail: number }

export interface PlayerInfo extends Skin {
  id: string; name: string; /** Name of the creature, and its mutations. */ beast: string; genes: string;
  points: number; ready: boolean; online: boolean; wins: number;
}

/** `pause`: between two races, those on the podium place their new evolution. */
export type Phase = 'lobby' | 'race' | 'pause' | 'end';

export interface RoomInfo {
  code: string; host: string; phase: Phase; players: PlayerInfo[];
  races: number; bots: boolean; index: number; /** The cup runs on the circuits, not on tracks drawn at random. */ tour?: boolean;
  /** End of the current phase, on the server's clock. */
  until: number;
}

export interface BotInfo { id: string; name: string; kind: number; level: number }

export interface RaceInfo {
  index: number; of: number; /** From `THEMES` on, one of the circuits. */ theme: number; seed: number; hard: number; /** The Egg is a golden one. */ egg: boolean; /** Which Egg it is, as a number in `EGGS`. */ boss?: number; startAt: number;
  racers: string[]; bots: BotInfo[];
}

export interface ResultRow { id: string; time: number | null; points: number; bot: boolean; name: string }

/** [id, y, x, speed, drive*100, flags, rush*100, race time in centiseconds]. Against the Egg, y goes on past the finish (1000 for the whole shell) and speed is strokes per second*100. */
export type StateRow = [string, number, number, number, number, number, number, number];

export const F = {
  spin: 1, dash: 2, stun: 4, still: 64, transe: 128, shield: 512, mega: 2048, air: 4096, gulp: 8192,
} as const;

/** Effects one racer causes on another, or that everybody should see. */
export interface GameEvent {
  k: 'stun' | 'push' | 'emote';
  to?: string; from: string; a?: number;
}

/** What somebody who drops back into a race has missed: finish times, their own last known place, and when the race closes (0: not yet). */
export interface Back { fins: Record<string, number>; row: StateRow | null; close: number }

export interface Me extends Skin { name: string; beast: string; genes: string }
export type ClientMsg =
  /** `tab` names the page, `n` counts its connections: a greeting held up by a dead line must not push out a newer one. */
  | ({ t: 'hello'; id: string; tab?: string; n?: number } & Me)
  /** Leaving on purpose. Without it, a player who vanishes is expected back. */
  | { t: 'bye' }
  | ({ t: 'me' } & Me)
  | { t: 'ready'; v: boolean }
  | { t: 'opts'; races: number; bots: boolean; tour?: boolean }
  | { t: 'start' }
  | { t: 's'; r: StateRow[] }
  | { t: 'ev'; e: GameEvent }
  | { t: 'fin'; id: string; time: number }
  | { t: 'again' }
  | { t: 'ping'; c: number };

export type ServerMsg =
  | { t: 'room'; you: string; room: RoomInfo }
  | { t: 'race'; race: RaceInfo; now: number; back?: Back }
  | { t: 's'; r: StateRow[] }
  | { t: 'ev'; e: GameEvent }
  | { t: 'fin'; id: string; time: number; close: number }
  /** `again`: repeated to somebody who has just come back. */
  | { t: 'res'; rows: ResultRow[]; seed: number; again?: boolean }
  | { t: 'err'; e: 'full' | 'unknown' }
  | { t: 'pong'; c: number; s: number };

/** Body of PUT /api/shelf. The key stays between the player and the server, the address is its fingerprint. */
export interface ShelfPut { key: string; name: string; beasts: Exhibit[] }
