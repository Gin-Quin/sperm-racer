// The race simulation. No DOM in here: the balance script runs it headless.
// Nobody ever dies: what a mistake costs is speed.
import { statsOf, type Genome, type Stats } from '../shared/genes';
import type { Act } from './acts';
import { AWAY, Duel, THICK } from './boss';
import { F, type Back, type GameEvent, type Skin, type StateRow } from '../shared/protocol';
import { n2 } from '../shared/rng';
import { Stunts, type Hop } from './stunts';
import { at, bandX, entX, entY, gateX, LOOSE, picketAhead, ROLL, SKIN, WORM, wormAt, type Band, type Ent, type Level } from './level';

export type Move = 'dash';
export interface Stroke { amp: number; dt: number }
export interface Input { dx: number; strokes: Stroke[]; moves: Move[]; /** Seconds spent reversing: thumb pulled back, or at rest. */ still: number; /** Dash direction, in radians from straight ahead. */ aim?: number; /** Reach of the thumb: grows when the camera pulls back. */ k?: number;
  /** Against the Egg: pimples touched (-1 for the next one), and circles drawn, in radians. */ pokes?: number[]; turn?: number;
  /** Easy mode, up to the Egg: the creature wiggles as long as the screen is pressed. `held`: the thumb is on the screen, `tap`: it has just landed. */ auto?: boolean; held?: boolean; tap?: boolean }
/** Response to lateral input, independent of wiggle amplitude. */
export const STEERING = 1.25;
export const NO_INPUT: Input = { dx: 0, strokes: [], moves: [], still: 0 };

export const BOT_KINDS = ['sprinter', 'clever', 'brute', 'sleeper', 'tourist', 'cheat'] as const;
/** Game units in a kilometre: at 4 units per second, the dial says 1 km/h. */
export const KM = 14_400;
/** Extra speed per point of rush. */
export const RUSH = 0.38;
/** Swimming askew: weight of the cost of a diagonal, the steepest one that counts (these two together: 15 % at most), the drift that stays free, and the seconds it takes to be noticed.
 *  A wiggling thumb goes back and forth faster than that, and pays next to nothing. */
const SKEW = 1.6, STEEP = 0.42, FREE = 110, NOTICE = 0.12;
/** Speed towards the Egg: a racer that crosses the stream loses a little of it. */
export const onward = (r: Racer) => r.v * (1 - r.skew);
/** Rush has no ceiling, but it gets harder and harder to come by: past `EASY` (as a share of `rushMax`) every gain shrinks, and never down to nothing. */
const EASY = 0.8;
export const ease = (q: number) => (q <= EASY ? 1 : 0.5 / (0.5 + q - EASY));
/** How long the thumb must rest before it counts as reversing. */
export const HOLD = 0.22;
/** Reversing: turns per second, and how long the tail needs between two lashes. */
const TWIRL = 2.3, LASH = 3;
/** Easy mode, in strokes per second. On the track only: against the Egg, everybody wiggles. */
const GLIDE = 4.3;
/** Rush needed to burst through the skin of a sealed path. */
export const BURST = 1.6;
/** How many little ones can follow at once. */
export const BROOD = 10;
const PIPE = 1550, WAVE = 1250, WAVES = 8;

/** Gusts of windy worlds, from -1 to 1. A whisper (0.02) announces each of them. */
export function gust(t: number): number {
  const c = ((t % 6.5) + 6.5) % 6.5, dir = Math.floor(t / 6.5) % 2 ? 1 : -1;
  return c < 3.9 ? 0 : c < 4.8 ? dir * 0.02 : dir * Math.sin(((c - 4.8) / 1.7) * Math.PI);
}
/** Crest of the n-th wave in tidal worlds. They come from behind, faster than anyone. */
export const waveY = (t: number, n: number) => (t - n * WAVES) * WAVE - 1500;
export const wavesPast = (t: number, y: number) => Math.max(0, Math.floor((t - (y + 1500) / WAVE) / WAVES) + 1);

// ------------------------------------------------------------------ the Egg
/** Its three layers have to be broken one by one. What is broken stays broken. */
export const LAYERS = 3;
export const layerOf = (dig: number) => Math.min(LAYERS - 1, Math.floor(dig * LAYERS));
/** Where racers stand, measured from its centre: nose on the shell, then right through it. */
export const EGG_OUT = 440, EGG_IN = 290;
/** Wiggling, in strokes per second: the fastest that counts. Far beyond any thumb, so that nobody ever feels a limit. */
export const TOP_RATE = 48;
/** Rivals stay within human reach, even in full sprint. */
export const BOT_TOP = 12.6;
/** Pictures and noises stop growing there: beyond, they would only be a blur. */
export const calm = (rate: number) => Math.min(14, rate);
/** How far ahead the Egg makes itself heard. */
export const WARN = 2400;
/** Base strokes at five per second, before the health multiplier. */
const SHELL = 125, SHELL_GOLD = 155, EGG_HP = 1.25;
/** The Egg fills its lungs (up to 1), then blows everybody away (down to -1). `t`: seconds since it woke up. */
export function breath(t: number): number {
  const c = t % 7.4; return c < 4.2 ? 0 : c < 5.6 ? (c - 4.2) / 1.4 : -Math.sin(((c - 5.6) / 1.8) * Math.PI);
}
/** Position on the track and angle of a racer, whether it is still swimming or already digging. */
export function standing(L: Level, r: Racer): [number, number, number] {
  if (r.dig <= 0) return [r.x, r.y, 0]; const R = EGG_OUT - r.dig * (EGG_OUT - EGG_IN) + r.slip * 85;
  return [L.cx(L.len) + Math.sin(r.turn) * R, L.len + EGG_OUT - Math.cos(r.turn) * R, -r.turn];
}
/** Some rivals take a break in the middle of the siege: a nap, or a picture. */
export const resting = (r: Racer) => r.bot && r.fin === null && ((BOT_KINDS[r.ai.kind] === 'sleeper' && r.dig > 0.4 && r.dig < 0.42) || (BOT_KINDS[r.ai.kind] === 'tourist' && r.dig > 0.55 && r.dig < 0.57));

export interface Target { r?: Racer; e?: Ent; m?: Mob }
export interface Racer { /** Somebody worth naming on the track. */ star?: boolean;
  id: string; kind: 'me' | 'bot' | 'net'; bot: boolean; name: string; skin: Skin;
  genome: Genome; st: Stats;
  x: number; y: number; v: number; tx: number; px: number; lean: number;
  /** Sideways speed across the stream, smoothed twice, and the share of forward speed it costs. */
  veer: number; drift: number; skew: number;
  drive: number; groove: number; phase: number;
  /** 0 to 3 and beyond, without end: builds up while wiggling, slower and slower (see `ease`), and collapses on a shock. */
  rush: number; transe: boolean;
  /** Seconds spent reversing: the racer spins on the spot, slow but out of reach, and springs forward on release. `twirl` is the angle of the spin. */
  brake: number; twirl: number;
  /** Seconds before the next headbutt, and before the next dodge (reversing). They only run once the move is over. */
  butt: number; dodge: number;
  inv: number; stun: number; dash: number; /** Time left out of reach. */ spin: number;
  boost: number; panic: number; /** Before the tail can lash out again. */ lash: number; mega: number;
  /** Seconds left on a wave, the pipe being ridden, the rail underfoot. */
  surf: number; waves: number; whirl: number; pipe: Band | null; rail: Band | null;
  /** Little ones following in line: each adds a touch of speed. */
  babies: number;
  shield: boolean; shieldT: number; spinHit: boolean; freeHits: number;
  nuc: number; letters: number; goo: number; rubbing: boolean;
  /** Way through the Egg, from 0 to 1. Above 0, the racer has stopped swimming. */
  dig: number; fin: number | null; rank: number; hits: number;
  /** Digging: strokes per second, time between two strokes, place around the Egg (wanted, current), how far the Egg blew the racer away. */
  rate: number; beat: number; spot: number; turn: number; slip: number; docked: number;
  /** Time left to enjoy a soft spot of the Egg. Rivals: time left to answer its attack, and whether they will manage. Easy mode: strokes due. */
  open: number; trial: number; pass: boolean; auto: number;
  lastStroke: number; ema: number; strike: Target | null; strikeT: number;
  ai: { kind: number; /** Where this rival likes to sit compared with the best human. */ gap: number; /** How closely it follows that place: 1 as usual, 0 for a rival who runs its own race and waits for nobody. */ tie: number; base: number; cap: number; pace: number; skill: number; /** Strokes per second against the Egg. */ wrist: number; /** What it is up to there (sprint, cruise or slump, as a share of its usual pace), for how long, and how moody it is, from 0 to 1. */ gear: number; gearT: number; nerve: number; peck: number; goal: number; think: number; wob: number; cd: number; /** Time left reversing. */ back: number };
  net: { y: number; x: number; v: number; t: number; dig: number; /** Off the ground, over there. */ air?: boolean };
  /** Circuits: the flight under way and the height above the ground; the cannon it sits in, since when, and the last one it used; time left between the jaws of Josiane. */
  hop: Hop | null; z: number; gun: Ent | null; gunT: number; gunId: number; gulp: number;
}

export interface Mine { x: number; y: number; owner: string; t: number }
export interface Shot { x: number; y: number; vx: number; vy: number; owner: string; t: number }
/** A boulder on its way down. */
export interface Mob { x: number; y: number; r: number; t: number; ph: number; gone?: boolean }
export interface Ev { k: string; x: number; y: number; r?: Racer; a?: number; s?: string }

export function makeRacer(id: string, kind: Racer['kind'], name: string, skin: Skin, genome: Genome = {}): Racer {
  const st = statsOf(genome); if (kind === 'me') st.handling *= STEERING;
  return {
    id, kind, bot: kind === 'bot', name, skin, genome, st,
    x: 0, y: 0, v: 0, tx: 0, px: 0, lean: 0, drive: 0, groove: 0, phase: Math.random() * 6, rush: 0, transe: false, brake: 0, twirl: 0,
    butt: 0, dodge: 0,
    inv: 0, stun: 0, dash: 0, spin: 0, boost: 0, panic: 0, lash: 0, mega: 0, surf: 0, waves: -1, whirl: 0, pipe: null, rail: null,
    babies: 0, shield: st.featherCd > 0, shieldT: 0, spinHit: false, freeHits: st.freeHits,
    nuc: 0, letters: 0, goo: 0, rubbing: false,
    dig: 0, fin: null, rank: 1, hits: 0, rate: 0, beat: 0.25, spot: 0, turn: 0, slip: 0, docked: 0, open: 0, trial: 0, pass: true, auto: 0, lastStroke: -9, ema: 0.25, strike: null, strikeT: 0,
    ai: { kind: 0, gap: 0, tie: 1, base: 0.9, cap: 2, pace: 1, skill: 0.6, wrist: 5, gear: 1, gearT: 0.8 + Math.random() * 2, nerve: Math.random(), peck: 0, goal: 0.5, think: Math.random() * 0.2, wob: Math.random() * 6, cd: 5 + Math.random() * 6, back: 0 },
    net: { y: 0, x: 0, v: 0, t: 0, dig: 0 }, hop: null, z: 0, gun: null, gunT: 0, gunId: -1, gulp: 0, veer: 0, drift: 0, skew: 0,
  };
}

const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);

export interface RaceOpts {
  level: Level; racers: Racer[]; multi?: boolean; tuto?: boolean; drill?: boolean;
  emit?: (e: Ev) => void; send?: (e: GameEvent) => void;
}

export class Race {
  level: Level; racers: Racer[]; me: Racer;
  t = -3.2; started = false;
  multi: boolean; tuto: boolean; /** Speed training: nothing but wiggling, and speed also follows the pace of the thumb at every moment. */ drill: boolean;
  mines: Mine[] = []; shots: Shot[] = []; mobs: Mob[] = [];
  order: Racer[] = [];
  gotGene = false; drafting = false; stretch = false;
  /** Ricochets in a row, and the time left to chain another. */
  chainN = 0; rico = 0; best = 0; downed = 0; wind = 0;
  /** For the card of the creature: headbutts that landed, wiggles, and where it all began. */
  butts = 0; wiggles = 0; private from = 0;
  /** The siege: when the Egg woke up, what it takes to stand its breath, the player's best pace. */
  woke: number | null = null; hold: number; peak = 0; duel: Duel;
  /** Only on the circuits, and in the story. */
  stunts: Stunts | null = null;
  /** What this level of the story has of its own. */
  act: Act | null = null;
  /** Paths of the forks explored so far, as bits (`Level.way`): the ones the player knew, and the ones just found. */
  ways = 0;
  /** A level that ends in the air: metres flown by the player, metres short of the podium, and its best flight so far. */
  flown = 0; short = 0; farthest = 0;
  /** The race is lost for good, for everybody (only an act decides that): since when, and why. */
  lost: { t: number; why: string } | null = null;
  /** Picket lines: the last one that saw the player coming, and how many were dodged. */
  private seen: Ent | null = null; slipped = 0;
  private near = false; private readonly shell: number; private readonly eggHp: number; private gale = false; private swept = 0;
  /** Seconds left of a very short stop, on big moments. */ freeze = 0; /** Seconds before rivals may shove the player again. */ grace = 0; private lastTouch = -9;
  private emit: (e: Ev) => void;
  private send: (e: GameEvent) => void;

  constructor(o: RaceOpts) {
    this.level = o.level; this.racers = o.racers; this.multi = !!o.multi; this.tuto = !!o.tuto; this.drill = !!o.drill;
    this.emit = o.emit ?? (() => {}); this.send = o.send ?? (() => {});
    this.me = o.racers.find((r) => r.kind === 'me')!; this.hold = 4.2 + 2.6 * this.level.diff;
    const tale = this.level.world.story; this.eggHp = tale?.hp ?? EGG_HP;
    this.duel = new Duel(this.level.world.egg, { me: this.me, racers: this.racers, bite: (r, a) => this.bite(r, a), ev: (k, r, a, s) => { const [x, y] = r ? standing(this.level, r) : [0, 0]; this.ev(k, r, a, s, x, y); } }, tale?.fight);
    this.shell = (this.level.world.gold ? SHELL_GOLD : SHELL) * (tale?.shell ?? 1) * (this.duel.plan ? THICK : 1);
    const n = o.racers.length, per = 5;
    o.racers.forEach((r, i) => {
      const row = Math.floor(i / per), cols = Math.min(per, n - row * per);
      r.y = o.level.start - row * 62;
      r.x = r.tx = r.px = o.level.cx(r.y) + (i % per - (cols - 1) / 2) * 56;
      r.net.x = r.x; r.net.y = r.y;
    });
    this.order = [...o.racers]; this.from = this.me.y;
    if (o.level.world.circuit !== undefined || o.level.world.story) { const race = this; this.stunts = new Stunts({ me: this.me, racers: this.racers, level: this.level, get t() { return race.t; }, gain: (r, a) => this.gain(r, a), hit: (r, x, why) => this.hit(r, x, why), ev: (k, r, a, s, x, y) => this.ev(k, r, a, s, x, y), take: (r, e) => this.take(r, e) }); }
    this.act = tale?.act?.(this) ?? null;
  }

  /** Tells the stage. Acts have events of their own, and `levels/art/` answers them. */
  ev(k: string, r: Racer | null, a?: number, s?: string, x?: number, y?: number) {
    this.emit({ k, x: x ?? r?.x ?? 0, y: y ?? r?.y ?? 0, r: r ?? undefined, a, s });
  }

  /** The picket line the player is about to meet, a second and a half ahead at most. */
  picket(): Ent | null { const r = this.me; return r.hop || r.pipe || r.gun ? null : picketAhead(this.level, r.x, r.y, Math.max(260, r.v * 1.5)); }

  /** Everybody has lost. The picture goes on for a while: see `Art.cover`. */
  lose(why: string) { if (this.lost || this.me.fin !== null) return; this.lost = { t: this.t, why }; this.ev('gameover', this.me, 0, why); }

  /** How far the player has come, in kilometres. */
  get km() { return Math.max(0, this.me.y - this.from) / KM; }

  /** Turns real time into race time: a very short stop on big moments (solo only, online clocks are shared). */
  pace(dt: number): number {
    if (this.rico > 0 && (this.rico -= dt) <= 0) this.chainN = 0;
    if (this.freeze <= 0) return dt;
    this.freeze -= dt; return this.multi || this.level.world.circuit === 3 ? dt : dt * 0.05; // the Drum Machine never misses a beat
  }

  step(dt: number, inp: Input) {
    const n = Math.max(1, Math.ceil(dt / 0.02), Math.ceil((dt * this.me.v) / 24)); // small steps at high speed: nothing thin may be jumped over
    for (let i = 0; i < n; i++) this.sub(dt / n, i === 0 ? inp : { dx: 0, strokes: [], moves: [], still: inp.still, k: inp.k, auto: inp.auto, held: inp.held });
  }

  private sub(dt: number, inp: Input) {
    const before = this.t;
    if (!this.multi) this.t += dt;
    if (this.multi ? !this.started && this.t >= 0 : before < 0 && this.t >= 0) { this.started = true; this.launch(); }
    this.stunts?.step(dt); this.act?.step?.(dt); this.grace -= dt; this.wind = this.level.world.twist === 'wind' && this.t > 0 ? gust(this.t) : 0;
    if (this.woke !== null) this.duel.step(dt, layerOf(this.duel.on ? this.me.dig : Math.max(...this.racers.map((r) => (r.fin === null ? r.dig : 0)))));
    for (const r of this.racers) {
      if (r.kind === 'net') { this.stepNet(r, dt); continue; }
      if (r.kind === 'me') this.control(r, dt, inp); else this.think(r, dt);
      this.twirl(r, dt); this.move(r, dt, r.kind === 'me' ? inp.k ?? 1 : 1);
    }
    if (!this.act?.brawl) this.contacts(dt); this.stepThings(dt); this.rank(); // nobody shoves anybody while they all push together
    if (!this.stretch && !this.tuto && this.me.y > this.level.len - 9000) { this.stretch = true; this.ev('stretch', this.me); }
    const line = this.me.dig <= 0 && this.t > 0 ? this.picket() : null; if (line && line !== this.seen) { this.seen = line; this.ev('picket', this.me, 0, '', line.x, line.y); }
    if (!this.near && !this.tuto && !this.level.world.story?.bare && this.me.y > this.level.len - WARN) { this.near = true; this.ev('warn', this.me); }
  }

  private launch() {
    for (const r of this.racers) {
      if (r.st.startBoost && r.kind !== 'net') { r.boost = 1.6 * r.st.startBoost; r.v = r.st.vmax; r.rush = 0.6 * r.st.startBoost; }
      if (r.kind === 'me' && r.groove > 0.25) { r.boost = Math.max(r.boost, 0.9); r.v = r.st.vmax * 0.9; r.rush += 0.35; this.ev('cannon', r); }
    }
    this.ev('go', this.me);
  }

  // ---------------------------------------------------------------- player
  gain(r: Racer, a: number) { r.rush += a * ease(r.rush / r.st.rushMax); }

  private control(r: Racer, dt: number, inp: Input) {
    const t = this.t; if (this.lost || this.act?.control?.(r, dt, inp)) return; if (this.drill) inp = { ...inp, moves: [], still: 0 };
    if (inp.auto && r.dig <= 0) this.glide(r, dt, inp);
    else for (const s of inp.strokes) this.stroke(r, s, t);
    if (t - r.lastStroke > 0.6) r.groove = Math.max(0, r.groove - 0.55 * dt);
    r.drive *= Math.exp(-0.85 * dt * (r.st.coast / 0.95));
    if (t < 0) { r.tx += inp.dx * 0.5; return; }
    if (r.dig > 0) { if (r.fin === null) this.duel.answer(r, dt, inp); return; }
    // Rush only fades when the thumb stops, and a well-timed brake protects it for a second.
    const idle = t - r.lastStroke > 0.45, aloft = !!r.hop || !!r.gun || r.gulp > 0, braking = inp.still > HOLD && (r.brake > 0 || r.dodge <= 0) && r.stun <= 0 && !r.strike && !r.pipe && !aloft;
    if (idle && (!braking || r.brake > 1)) r.rush = Math.max(0, r.rush - r.st.fade * dt);
    if (braking) this.reverse(r, dt); else if (r.brake > 0) this.relaunch(r);
    if (!r.transe && r.rush >= 1.5) { r.transe = true; this.ev('transe', r); } else if (r.transe && r.rush < 1.2) { r.transe = false; this.ev('transeOff', r); }
    r.tx += inp.dx * 1.4 * (r.stun > 0 ? 0.25 : 1);
    if (this.drill) { r.rate = 1 / Math.max(r.beat, t - r.lastStroke); r.tx += (this.level.cx(r.y) - r.tx) * Math.min(1, 5 * dt); } // kept off the banks
    if (r.gun && r.gunT > 0.12 && (inp.moves.length || (inp.auto && inp.tap))) { this.stunts!.fire(r); return; }
    for (const m of inp.moves) this.doMove(r, m, inp.aim ?? 0);
  }

  /** Easy mode: a steady, honest pace for as long as the screen is pressed, as far as the Egg. Tapping goes no faster than holding. */
  private glide(r: Racer, dt: number, inp: Input) {
    if (this.t < 0 || (inp.still > 0 && (r.brake > 0 || r.dodge <= 0))) return;
    r.auto += GLIDE * dt; if (!inp.held && !inp.tap) r.auto = Math.min(1, r.auto); else if (r.auto >= 1) { r.auto -= 1; this.stroke(r, { amp: 60, dt: 1 / GLIDE }, this.t); }
  }

  /** Backing up: the racer spins like a top, slows down, and nothing can touch it. */
  private reverse(r: Racer, dt: number) {
    if (r.brake === 0) {
      r.spinHit = false; this.ev('reverse', r);
      if (r.lash <= 0) { // the tail whips round, for whoever sits right behind
        r.lash = LASH; const reach = r.st.slapRange; let n = 0;
        if (r.kind === 'me') for (const o of this.racers) { const dy = r.y - o.y; if (o !== r && dy > -40 && dy < reach && Math.abs(o.x - r.x) < reach * 0.7) { this.affect(o, 'stun', 0.95, r); n++; } }
        if (n) this.ev('slap', r, n);
        if (r.st.spinZap) { this.ev('zapring', r, r.st.spinZap); this.around(r, r.st.spinZap, (o) => this.affect(o, 'stun', 1, r)); }
      }
    }
    r.brake += dt; r.spin = 0.22;
  }
  /** Letting go: a gentle push, just enough not to lose too much time. */
  private relaunch(r: Racer) {
    const c = clamp(r.brake / 0.6, 0, 1), top = r.st.vmax * (r.bot ? r.ai.base * r.ai.pace : 1) * (1 + RUSH * r.rush); r.brake = 0; r.dodge = r.st.rest;
    r.boost = Math.max(r.boost, 0.25 + 0.4 * c + r.st.slapBoost * c); r.drive = Math.max(r.drive, 0.9); r.v = Math.max(r.v, top * (0.66 + 0.2 * c));
    this.ev('relaunch', r, c);
  }
  /** The spin itself, which always ends facing forward. */
  private twirl(r: Racer, dt: number) {
    const turn = Math.PI * 2; if (r.brake > 0) r.twirl += turn * TWIRL * dt;
    else if (r.twirl > 0) { const end = Math.ceil(r.twirl / turn - 0.02) * turn; r.twirl += turn * TWIRL * 1.5 * dt; if (r.twirl >= end) r.twirl = 0; }
  }

  private stroke(r: Racer, s: Stroke, t: number) {
    const f = clamp(s.amp / 55, 0.45, 1), iv = clamp(s.dt > 0 ? s.dt : t - r.lastStroke, 1 / TOP_RATE, 1);
    if (r.kind === 'me' && r.fin === null) this.wiggles++;
    r.drive = Math.min(1.12, r.drive + 0.275 * f); r.lastStroke = t; r.beat += (Math.min(iv, 0.7) - r.beat) * 0.24;
    if (this.digging(r)) { this.ev('stroke', r, 1); this.duel.moved(r); if (this.digging(r)) this.headbutt(r); return; }
    if (iv < 0.62) {
      const err = Math.abs(iv - r.ema) / r.ema; r.ema += (iv - r.ema) * 0.35;
      if (err < r.st.grooveTol) r.groove = Math.min(1, r.groove + r.st.grooveGain); else r.groove = Math.max(0, r.groove - 0.1);
    } else r.ema += (0.25 - r.ema) * 0.3;
    if (t > 0 && r.fin === null) {
      this.gain(r, r.st.rushGain * (0.45 + 0.55 * r.groove) * (1.3 - Math.min(EASY, r.rush / r.st.rushMax)));
    }
    if (r.stun > 0) r.stun -= 0.05;
    this.ev('stroke', r, r.groove);
  }

  // ---------------------------------------------------------------- the siege
  private digging(r: Racer) { return r.dig > 0 && r.fin === null; }
  /** Lungs of the Egg: see `breath`. */
  get air() { return this.duel.plan || this.woke === null || this.level.world.story?.calm ? 0 : breath(this.t - this.woke); }

  /** A rematch goes straight to the Egg, skipping the track. */
  eggPractice = false;
  practiceEgg() {
    this.eggPractice = this.near = this.started = this.stretch = true; this.t = 0.7;
    const r = this.me; r.x = r.tx = r.px = this.level.cx(this.level.len); this.dock(r);
  }
  /** The end of the track: the Egg, unless the level has something else in store. */
  private arrive(r: Racer) { if (!this.act?.arrive?.(r)) this.dock(r); }
  /** Nose against the shell. The faster you come in, the deeper you go. */
  private dock(r: Racer) {
    const L = this.level, n = this.racers.length - 1, gap = Math.min(0.16, 0.66 / Math.ceil(n / 2)), dx = r.x - L.cx(L.len), taken = this.racers.filter((o) => o !== r && o.dig > 0).map((o) => o.spot);
    // The player gets the middle, the others the nearest free place on either side.
    if (r !== this.me) { let cost = 1e9; for (let i = 0; i < n; i++) { const a = (i % 2 ? 1 : -1) * (0.05 + (Math.floor(i / 2) + 1) * gap), c = Math.abs(Math.sin(a) * EGG_OUT - dx); if (c < cost && !taken.includes(a)) { cost = c; r.spot = a; } } }
    r.dig = r.kind === 'net' ? Math.max(0.001, r.net.dig) : Math.max(r.net.dig, 0.02 + 0.02 * Math.min(3, r.rush)); r.turn = Math.asin(clamp(dx / EGG_OUT, -0.9, 0.9)); r.y = L.len; r.v = r.brake = r.dash = r.spin = r.slip = 0; r.docked = this.t; r.rate = 1 / r.beat; r.strike = null; r.rubbing = false; r.twirl = 0;
    this.woke ??= this.t; if (r === this.me) this.duel.reset(); const [x, y] = standing(L, r); this.ev('egg', r, r.dig, '', x, y);
  }

  /** Against the Egg, how fast you wiggle is what counts. The rest is up to `boss.ts`. */
  private siege(r: Racer, dt: number) {
    const t = this.t, a = this.air, k = (q: number) => 1 - Math.exp(-q * dt), gale = a < 0 && t - r.docked > 1.5; r.turn += ((r === this.me ? this.duel.lean * 0.3 : r.spot) - r.turn) * k(r === this.me ? 6 * STEERING : 6);
    if (r.kind === 'me') { r.rate = 1 / Math.max(r.beat, t - r.lastStroke); if (t - r.docked > 1.2) this.peak = Math.max(this.peak, r.rate); }
    else if (r.kind === 'net') r.dig += (r.net.dig - r.dig) * k(7);
    else if (r.trial > 0) { r.rate += (0.8 - r.rate) * k(9); if ((r.trial -= dt) <= 0) { this.duel.settle(r); if (!this.digging(r)) return; } }
    else { this.shift(r, dt); r.rate += (this.wrist(r, gale) - r.rate) * k(5); r.ai.peck += r.rate * dt; if (r.ai.peck >= 1) { r.ai.peck -= 1; this.headbutt(r); if (!this.digging(r)) return; } }
    // Too slow when it blows, and you slide back, though never past a broken layer.
    const swept = gale && r.rate < this.hold; if (r.open > 0 && r.brake <= 0) r.open -= dt;
    const far = swept ? -a : r.kind === 'net' ? (r.brake > 0 ? AWAY : 0) : this.duel.push(r); r.slip += (far - r.slip) * k(far > 1 ? 11 : swept ? 6 : 4);
    if (swept && r.kind !== 'net') r.dig = Math.max(Math.min(r.dig, layerOf(r.dig) / LAYERS + 0.003), r.dig + a * 0.07 * (1 - r.rate / this.hold) * dt);
    if (r.kind === 'me') { if (gale) { this.gale = true; if (swept) this.swept += dt; } else if (this.gale) { this.ev(this.swept < 0.35 ? 'held' : 'swept', r); this.gale = false; this.swept = 0; } }
    const [x] = standing(this.level, r); r.x = r.tx = r.px = x; r.y = this.level.len; r.lean = 0;
  }
  /** One stroke, one blow of the head: the quicker the pace, the harder it lands. */
  private headbutt(r: Racer) {
    const gale = this.air < 0 && this.t - r.docked > 1.5, a = ((0.75 + 0.05 * Math.min(TOP_RATE, r.rate)) * (gale ? (r.rate >= this.hold ? 1.35 : 0.3) : this.duel.worth(r))) * (r.bot ? 1 : r.st.pierce) / this.shell; if (!a) return;
    const [x, y] = standing(this.level, r); this.ev('dig', r, r.dig, '', x, y); this.bite(r, a);
  }
  /** Digs by a share of the whole Egg, or loses some ground, though never past a broken layer. */
  private bite(r: Racer, a: number) {
    if (r.fin !== null) return;
    // Strokes, taps and whole combos all draw from the same amount of health.
    a /= this.eggHp;
    const was = layerOf(r.dig); if (a < 0) { r.dig = Math.max(Math.min(r.dig, was / LAYERS + 0.003), r.dig + a); return; }
    r.dig += a; const [x, y] = standing(this.level, r);
    if (r.dig >= 1) {
      r.slip = 0;
      r.dig = 1; r.fin = this.t; this.ev('finish', r, 0, '', x, y);
    }
    else if (layerOf(r.dig) > was) { if (r.kind === 'me') this.freeze = 0.14; this.ev('layer', r, layerOf(r.dig), '', x, y); }
  }
  /** Nobody digs like clockwork: each rival sprints, cruises and runs out of breath when it feels like it. Never the same surprise twice in a row. */
  private shift(r: Racer, dt: number) {
    const ai = r.ai, was = ai.gear, q = Math.random(), z = Math.random(); if ((ai.gearT -= dt) > 0) return;
    if (was < 1.2 && q < 0.26 + 0.2 * ai.nerve) { ai.gear = 1.32 + 0.2 * ai.nerve + 0.15 * z; ai.gearT = 1.2 + 1.5 * Math.random(); }
    else if (was > 0.8 && q > 0.74 - 0.2 * ai.nerve) { ai.gear = 0.68 - 0.18 * ai.nerve - 0.1 * z; ai.gearT = 1 + 1.4 * Math.random(); }
    else { ai.gear = 0.9 + 0.2 * z; ai.gearT = 1.2 + 2 * Math.random(); }
  }
  /** Pace of a rival. Everyone has a way of their own, and nobody lets the player run away. */
  private wrist(r: Racer, gale: boolean): number {
    const ai = r.ai, d = r.dig, kind = BOT_KINDS[ai.kind]; if (resting(r)) return 1.3;
    let q = 1 + 0.08 * Math.sin(ai.wob * 1.3 + ai.kind * 2), lead = 0; for (const o of this.racers) if (!o.bot) lead = Math.max(lead, o.dig);
    if (kind === 'sprinter') q *= d < 0.45 ? 1.22 : 0.86; else if (kind === 'sleeper') q *= d < 0.42 ? 0.9 : 1.28; else if (kind === 'brute') q *= Math.sin(ai.wob * 2.1) > 0.5 ? 1.45 : 0.86; else if (kind === 'tourist') q *= 1.08; else if (kind === 'cheat') q *= lead > d ? 1.14 : 0.94;
    const v = ai.wrist * ai.gear * q * (1 + clamp((lead - d) * 0.4, -0.1, 0.12)); return Math.min(BOT_TOP, gale && (kind === 'clever' || ai.skill > 0.55 + 0.3 * Math.sin(ai.wob + ai.kind)) ? Math.max(v, this.hold + 0.4) : v);
  }

  doMove(r: Racer, m: Move, aim = 0): boolean {
    if (r.stun > 0 || r.dig > 0 || r.strike || r.pipe || r.hop || r.gun || r.gulp > 0 || this.t < 0) return false;
    if (r.dash > 0) return false;
    if (r.butt > 0) { if (r.kind === 'me') this.ev('notyet', r); return false; }
    r.butt = r.st.rest; const t = r.kind === 'me' ? this.aimAt(aim) : null;
    if (t) { r.strike = t; r.strikeT = 0; r.brake = 0; } else r.dash = r.st.dashTime;
    this.ev(m, r); return true;
  }

  private spines(r: Racer, x: number, y: number, n: number, gap: number) {
    for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * gap; this.shots.push({ x, y: y + 20, vx: Math.sin(a) * 900, vy: Math.cos(a) * 900 + r.v * 0.8, owner: r.id, t: 0 }); }
  }

  around(r: Racer, d: number, f: (o: Racer) => void) { for (const o of this.racers) if (o !== r && o.fin === null && Math.hypot(o.x - r.x, o.y - r.y) < d) f(o); }

  affect(o: Racer, k: 'stun' | 'push', a: number, from: Racer | null) {
    if (o.dig > 0 || o.hop || o.gun || o.gulp > 0) return;
    if (o.kind === 'net') { this.send({ k, to: o.id, from: from?.id ?? '', a }); return; }
    // Rivals may spoil a run now and then, never in a row.
    if (o.kind === 'me' && k !== 'push' && (!from || from.bot)) { if (this.grace > 0) return; this.grace = 7; }
    if (k !== 'push' && o.st.stealth && Math.random() < o.st.stealth) { this.ev('missed', o); return; }
    if (k !== 'push' && (o.spin > 0 || o.mega > 0 || (o.inv > 0 && k === 'stun'))) { this.ev('block', o); return; }
    if (k !== 'push' && o.shield) { o.shield = false; o.shieldT = 0; o.inv = Math.max(o.inv, 1); this.ev('shieldpop', o); return; } // out of reach for a moment, or the same contact would strike again at once
    if (k === 'stun') { o.stun = Math.max(o.stun, o.bot ? a : a * 0.6); o.v *= 0.45; o.rush *= 0.6; o.inv = Math.max(o.inv, a + 0.8); this.ev('stunned', o, a, from?.name); }
    if (k === 'push') o.tx += a;
  }

  /** A shock: most of the rush is gone, the race goes on. Returns true when it landed. */
  hit(r: Racer, fromX: number, why = ''): boolean {
    if (r.inv > 0 || r.mega > 0 || r.strike || r.dig > 0 || r.hop || r.gun || r.gulp > 0) return false;
    if (r.spin > 0) {
      if (r.kind === 'me' && !r.spinHit && r.brake > 0 && r.brake < r.st.sharp) { r.spinHit = true; this.gain(r, r.st.cool); this.ev('perfect', r); }
      return false;
    }
    if (r.shield) { r.shield = false; r.shieldT = 0; r.inv = 1; this.ev('shieldpop', r); return false; }
    if (r.freeHits > 0) { r.freeHits--; r.inv = 1.2; this.ev('free', r); return false; }
    const had = r.rush;
    r.tx += Math.sign(r.x - fromX || 1) * 42; r.v *= 0.45; r.rush *= r.st.shock; r.drive *= 0.6; r.inv = 1.4; r.surf = 0; r.hits++;
    if (r.st.panic) r.panic = 2.6;
    if (r.babies) { this.ev('scatter', r, r.babies); r.babies = Math.floor(r.babies / 3); }
    if (r.bot) r.stun = 0.35; else { this.chainN = 0; this.rico = 0; }
    this.ev('hit', r, had, why);
    return true;
  }

  // ---------------------------------------------------------------- ricochets
  posOf(t: Target): [number, number] { return t.r ? [t.r.x, t.r.y] : t.m ? [t.m.x, t.m.y] : [entX(t.e!, this.t), entY(t.e!, this.t)]; }

  /** Best thing to bounce on in a direction; null looks all around. */
  aimAt(aim: number | null, skip?: Target | null): Target | null {
    const r = this.me, s = r.st; let top: Target | null = null, cost = 1e9;
    if (r.dig > 0 || r.pipe || r.hop || r.gun || r.gulp > 0 || this.act?.brawl) return null;
    const line = picketAhead(this.level, r.x, r.y - 30, s.reach + 30); // nobody ricochets across a picket line
    const see = (x: number, y: number, bias: number, t: Target) => {
      if (line && y > line.y - 30) return;
      const dx = x - r.x, dy = y - r.y, d = Math.hypot(dx, dy); if (d > s.reach || d < 20 || dy < -14) return;
      if (this.level.holesNear(y).length) { const [lo, hi] = this.level.span(r.x, y); if (x < lo - 6 || x > hi + 6) return; } // not through an island
      const a = Math.abs(Math.atan2(dx, dy) - (aim ?? 0)); if (a > (aim === null ? 1.3 : 0.68)) return;
      const c = d + a * (aim === null ? 60 : 210) + bias; if (c < cost) { cost = c; top = t; }
    };
    for (const o of this.racers) if (o !== r && o !== skip?.r && o.dig <= 0 && o.stun <= 0 && !o.pipe && !o.hop && o.z < 20 && !o.gun && o.gulp <= 0) see(o.x, o.y, -90, { r: o });
    for (const m of this.mobs) if (m !== skip?.m) see(m.x, m.y, -30, { m });
    this.level.near(r.y - 20, r.y + s.reach, (e) => { if (e !== skip?.e && (e.k === 'bact' || e.k === 'bubble' || (e.k === 'bumper' && !(e.tt && this.t - e.tt < 1.6)) || (e.k === 'spike' && s.hitSpikes))) see(entX(e, this.t), entY(e, this.t), e.k === 'bubble' ? 40 : e.k === 'bumper' ? 30 : 10, { e }); });
    return top;
  }

  /** Homing flight towards the chosen target. */
  private home(r: Racer, dt: number) {
    const t = r.strike!, [x, y] = this.posOf(t), dx = x - r.x, dy = y - r.y, d = Math.hypot(dx, dy) || 1; r.strikeT += dt;
    if ((t.r ? t.r.dig > 0 : t.m ? !!t.m.gone : !!t.e!.dead) || r.strikeT > 0.7 || r.y >= this.level.len - 4) { r.strike = null; r.dash = 0.16; r.tx = r.x; return; }
    if (r.mega <= 0 && picketAhead(this.level, r.x, r.y - 20, 50)) { r.strike = null; r.dash = 0.1; r.tx = r.x; return; } // the line gets the last word
    const go = (1050 + (t.r ? t.r.v : t.m ? 380 : 0)) * dt;
    r.lean += (clamp(dx / d, -1, 1) - r.lean) * Math.min(1, 20 * dt);
    const far = d > go + 16, m = far ? go : Math.max(0, d - 14);
    r.x += (dx / d) * m; r.y += (dy / d) * m; r.tx = r.px = r.x; this.walls(r, dt);
    if (!far) this.impact(r, t, dx / d);
  }

  private topple(t: Target, dx: number) {
    const r = this.me, [x, y] = this.posOf(t);
    if (t.r) { this.downed++; this.affect(t.r, 'push', clamp(dx * 60 + (t.r.x >= r.x ? 40 : -40), -80, 80), r); this.affect(t.r, 'stun', 1.2, r); }
    else if (t.m) { t.m.gone = true; this.ev('pop', r, t.m.r, 'boulder', x, y); }
    else if (t.e!.k === 'bumper') { t.e!.tt = this.t; this.ev('bumper', r, 0, '', x, y); }
    else { t.e!.dead = true; this.ev('pop', r, t.e!.r, t.e!.k, x, y); }
  }

  private impact(r: Racer, t: Target, dx: number) {
    const s = r.st, [x, y] = this.posOf(t), n = ++this.chainN, lead = !!t.r && t.r.rank === 1; this.best = Math.max(this.best, n);
    r.strike = null; r.inv = Math.max(r.inv, 0.45); r.boost = Math.max(r.boost, 0.6); r.drive = 1;
    this.gain(r, t.r ? 0.18 : 0.1); r.v = Math.max(r.v, s.vmax * (1 + RUSH * r.rush) * 1.2);
    this.freeze = 0.05; this.rico = s.rest + s.rico; this.butts++;
    this.topple(t, dx); if (lead) this.ev('dethrone', t.r!, 0, t.r!.name);
    this.ev('strike', r, n, t.r ? 'racer' : t.m ? 'boulder' : t.e!.k, x, y);
    const I = s.inst;
    if (s.blast) { for (const o of this.racers) if (o !== r && o !== t.r && o.fin === null && Math.hypot(o.x - x, o.y - y) < s.blast) this.topple({ r: o }, o.x > x ? 1 : -1); this.ev('zapring', r, s.blast); }
    if (I.hen) this.mines.push({ x: r.x, y: r.y - 40, owner: r.id, t: 0 });
    if (I.cactus) this.spines(r, x, y, I.cactus * 2 + 1, 0.24);
    if (I.tardi && n % (4 - I.tardi) === 0 && !r.shield) { r.shield = true; this.ev('shieldup', r); }
    if (I.eel) for (let i = 0; i < I.eel; i++) { const z = this.aimAt(null, t); if (!z) break; const [zx, zy] = this.posOf(z); this.ev('zap', r, 0, '', zx, zy); this.topple(z, 0); }
  }

  // ---------------------------------------------------------------- motion
  private speed(r: Racer): number {
    const s = r.st;
    let v = s.vmax * (r.bot ? r.ai.base * r.ai.pace : 1) * (0.3 + 0.7 * Math.min(1, r.drive)) * (1 + RUSH * r.rush);
    if (s.yeast) v *= 1 + s.yeast * r.letters;
    if (r.babies) v *= 1 + 0.009 * r.babies;
    if (r.panic > 0) v *= 1 + s.panic;
    if (r.mega > 0) v *= 1.32; else if (r.boost > 0) v *= 1.2;
    if (this.stretch) v *= 1.06;
    if (r.whirl > 0) v *= 1.14;
    if (r.surf > 0) v = Math.max(v, WAVE);
    if (r.brake > 0) v = Math.min(v, s.vmax * (0.5 + s.stealth * 0.3));
    if (r.stun > 0) v *= 0.3;
    if (this.drill && r.kind === 'me') v *= 0.55 + 0.1 * r.rate;
    return v;
  }

  /** What a diagonal costs: a long way across the stream slows down, a wiggle or a quick dodge hardly does. Following the stream, or a rail, is free. */
  private askew(r: Racer, across: number, dt: number) {
    const e = 1 - Math.exp(-dt / NOTICE); r.veer += ((r.rail || this.drill ? 0 : across / dt) - r.veer) * e; r.drift += (r.veer - r.drift) * e;
    const q = Math.min(STEEP, Math.max(0, Math.abs(r.drift) - FREE) / Math.max(r.v, r.st.vmax)); r.skew = SKEW * (1 - Math.sqrt(1 - q * q));
  }

  private move(r: Racer, dt: number, k: number) {
    const L = this.level, s = r.st, twist = L.world.twist, me = r.kind === 'me';
    for (const q of ['inv', 'stun', 'dash', 'boost', 'panic', 'lash', 'spin', 'mega', 'goo', 'surf', 'whirl'] as const) if (r[q] > 0) r[q] -= dt;
    if (s.featherCd && !r.shield) { r.shieldT += dt; if (r.shieldT > s.featherCd) { r.shield = true; this.ev('shieldup', r); } }
    r.phase += dt * (this.digging(r) ? 3 + calm(r.rate) * 3.3 : 4 + 14 * Math.min(1.1, r.drive) + 4 * Math.min(4, r.rush) + (r.dash > 0 ? 14 : 0));
    if (r.dash <= 0 && !r.strike) r.butt -= dt; if (r.brake <= 0) r.dodge -= dt;
    if (r.fin !== null) return;
    if (r.dig > 0) { this.siege(r, dt); return; }
    if (this.t < 0) { r.x += (r.tx - r.x) * (1 - Math.exp(-6 * (r === this.me ? STEERING : 1) * dt)); this.walls(r, dt); return; }
    const { skew } = r; r.skew = 0; if (this.act?.carry?.(r, dt, k)) { if (r.dig <= 0 && r.fin === null && r.y >= L.len) this.arrive(r); return; } // in a pipe, in the air or homing in, there is no such thing as a diagonal
    if (r.pipe) { this.ride(r, r.pipe, dt); return; }
    if (r.strike) { this.home(r, dt); return; }
    const S = this.stunts; if (S?.carry(r, dt, k)) { if (r.y >= L.len) this.arrive(r); return; }
    r.skew = skew;

    let target = this.speed(r), draft = false;
    for (const o of this.racers) { const dy = o.y - r.y; if (o !== r && dy > 34 && dy < 190 && Math.abs(o.x - r.x) < 26) { draft = true; break; } }
    if (draft) { target *= 1 + s.draft; if (me) this.gain(r, 0.04 * dt); }
    if (me) this.drafting = draft;
    if (twist === 'tide') this.tide(r);
    if (S) { target *= S.ground(r, dt); if (r.hop) return; } if (this.act?.ground) target *= this.act.ground(r, dt);

    const was = r.rail; r.rail = null;
    {
      const free = r.dash > 0 || r.mega > 0;
      for (const b of L.bandsNear(r.y)) {
        if (r.y < b.y0 - 20 || r.y > b.y1) continue; const d = Math.abs(r.x - bandX(b, r.y));
        if (b.k === 'flow') { if (d < b.r) target *= 1.35; }
        else if (b.k === 'against') { if (d < b.r && r.mega <= 0) target *= 1 - 0.45 * (1 - s.currentRes); }
        else if (b.k === 'rail') { if (d < b.r + 9 && r.y >= b.y0) { r.rail = b; target *= 1.14; if (me) this.gain(r, 0.16 * dt); } }
        else if (d < b.r && r.y < b.y0 + 40) { r.pipe = b; r.dash = r.brake = 0; this.ev('pipe', r); return; }
      }
      L.near(r.y - 140, r.y + 140, (e) => {
        if (e.k === 'curtain') { if (!free && Math.abs(r.y - e.y) < e.a + 6 && Math.abs(r.x - e.x) < e.r) { target *= 0.62 + 0.38 * s.goo; this.sticky(r, dt, 1.4 * (1 - s.goo)); } }
        else if (e.k === 'acid') { const dx = (r.x - e.x) / e.r, dy = (r.y - e.y) / e.a; if (!free && !s.acidProof && dx * dx + dy * dy < 0.86) { target *= 0.75; this.sticky(r, dt, 1.3); } }
      });
    }
    if (me && r.rail && r.rail !== was) this.ev('rail', r);
    if (me && was && !r.rail && r.y >= was.y1 - 30 && was.got > 0.7 && !was.used) { was.used = true; r.boost = Math.max(r.boost, 1.1); this.gain(r, 0.22); this.ev('railend', r); }

    if (r.dash > 0) r.v = Math.max(r.v, s.vmax * (r.bot ? r.ai.base : 1) * (1.45 + 0.3 * r.rush));
    else r.v += (target - r.v) * (1 - Math.exp(-(target > r.v ? (r.surf > 0 ? 6 : s.accel) : r.brake > 0 ? 3.6 : r.stun > 0 ? 5 : s.coast * 1.5) * dt));

    const y0 = r.y, x0 = r.x; let stream = 0;
    r.y += onward(r) * dt;
    // The stream carries everyone along its banks. The faster you go, the more a bend throws you outwards. Braking grips.
    const dy = r.y - y0;
    if (dy > 0) {
      const slip = r.bot ? 0 : clamp((r.rush - 0.5) * 0.24, 0, 0.5) * (r.brake > 0 ? 0.3 : 1) * (8 / Math.max(8, s.handling / STEERING)) * (twist === 'soap' ? 1.5 : 1), flow = L.flow(r.x, y0) * dy, carry = flow - (L.bend(r.y) - L.bend(y0)) * slip; stream = flow;
      r.tx += carry; r.x += carry; if (me && r.rail) r.rail.got += dy / (r.rail.y1 - r.rail.y0);
    }
    if (this.wind && Math.abs(this.wind) > 0.03) r.tx += this.wind * (r.bot ? 60 : 210) * (r.brake > 0 ? 0.3 : 1) * dt;
    const grip = s.handling * (twist === 'soap' && !r.bot ? 0.5 : 1), side = 640 * dt * k * (grip / 8);
    r.x += clamp((r.tx - r.x) * (1 - Math.exp(-grip * dt)), -side, side);
    this.walls(r, dt); this.askew(r, r.x - x0 - stream, dt);
    r.lean += (clamp((r.x - r.px) / dt / 520, -1, 1) - r.lean) * (1 - Math.exp(-12 * dt)); r.px = r.x;

    this.collide(r, dt); if (r.y >= L.len) this.arrive(r);
  }

  /** Inside a pipe: no steering, no danger, just speed. */
  private ride(r: Racer, b: Band, dt: number) {
    r.v = PIPE; r.y = Math.min(b.y1, r.y + PIPE * dt); const x = bandX(b, r.y); r.x += (x - r.x) * (1 - Math.exp(-22 * dt)); r.tx = r.x; r.inv = Math.max(r.inv, 0.3);
    r.lean += (clamp((r.x - r.px) / dt / 700, -1, 1) - r.lean) * (1 - Math.exp(-12 * dt)); r.px = r.x;
    if (r.y >= b.y1) { r.pipe = null; r.x = r.tx = r.px = x; r.boost = Math.max(r.boost, 1); if (r.kind === 'me') this.gain(r, 0.15); this.ev('pipeout', r); }
  }

  /** Waves sweep the whole track. Keep wiggling as one arrives and you ride its crest. */
  private tide(r: Racer) {
    const n = wavesPast(this.t, r.y); if (r.waves < 0) { r.waves = n; return; }
    if (n > r.waves) { r.waves = n; const ok = r.bot ? Math.random() < 0.55 + r.ai.skill * 0.3 : r.groove > 0.3 && r.brake <= 0 && r.stun <= 0; if (ok) { r.surf = r.bot ? 1.5 : 2.3; if (r.kind === 'me') this.gain(r, 0.12); } this.ev(ok ? 'surf' : 'splash', r); }
    if (r.surf > 0 && r.brake > 0) r.surf = 0;
  }

  private sticky(r: Racer, dt: number, drain: number) {
    r.rush = Math.max(0, r.rush - drain * dt);
    if (r.goo <= 0 && drain > 0) { r.goo = 0.5; if (r.kind === 'me') this.ev('goo', r); }
  }

  walls(r: Racer, dt: number) {
    const L = this.level, m = r.st.radius * 0.8, me = r.kind === 'me', spring = L.world.twist === 'spring' ? 0.5 : 0; let [lo, hi] = L.span(r.x, r.y);
    lo += m; hi -= m;
    if (me && (r.x < lo || r.x > hi)) for (const h of L.holesNear(r.y)) { // the thin skin of a sealed path
      if (!h.seal || h.open || r.y <= h.y0 - SKIN || r.y > h.y0 + 30 || (h.seal < 0 ? r.x > lo : r.x < hi)) continue;
      if (r.rush >= BURST || r.dash > 0 || r.strike || r.mega > 0 || r.surf > 0) { h.open = true; r.boost = Math.max(r.boost, 1.3); r.inv = Math.max(r.inv, 0.5); this.gain(r, 0.12); this.freeze = 0.06; this.ev('burst', r); return; }
      if (!r.rubbing) this.ev('skin', r);
    }
    r.tx = clamp(r.tx, lo - 16, hi + 16);
    const rub = r.x < lo || r.x > hi;
    if (rub) {
      const side = r.x < lo ? 1 : -1, over = side > 0 ? lo - r.x : r.x - hi; r.x += side * (over > 60 ? Math.min(over, 1500 * dt) : over);
      const jump = Math.max(r.st.wallBounce, spring); if (me && !r.rubbing) this.ev(jump ? 'bounce' : 'rub', r, side);
      if (jump) { if (!r.rubbing) { r.boost = Math.max(r.boost, jump); r.tx = r.x + side * 64; } }
      else if (r.mega <= 0) { r.v *= Math.exp(-0.7 * dt); r.rush = Math.max(0, r.rush - 0.7 * dt); }
    }
    r.rubbing = rub;
  }

  // ---------------------------------------------------------------- obstacles
  private collide(r: Racer, dt: number) {
    const L = this.level, S = this.stunts, t = this.t, me = r.kind === 'me', rad = r.st.radius, pull = r.st.magnet;
    const smash = r.mega > 0 || (r.dash > 0 && r.st.dashSmash);
    L.near(r.y - 170, r.y + Math.max(170, me ? pull : 0), (e) => {
      const ex = entX(e, t), ey = entY(e, t), dx = r.x - ex, dy = r.y - ey, d = Math.hypot(dx, dy);
      if (e.k === 'own') { this.act?.touch?.(r, e, dt); return; } if (S && S.touch(r, e, dt)) return;
      const near = () => { if (me && !e.near && r.inv <= 0 && dy > 0 && d < e.r + rad + 15) { e.near = true; this.gain(r, 0.06); this.ev('near', r); } };
      const pop = () => { e.dead = true; this.ev('pop', r, e.r, e.k, ex, ey); };
      switch (e.k) {
        case 'nuc': case 'gene': case 'shield':
          if (!me) return;
          if (d < e.r + rad + 10) return this.take(r, e);
          if (d < pull + e.r && pull > 60) { e.x += dx * Math.min(1, 10 * dt); e.y += dy * Math.min(1, 10 * dt) + r.v * dt * 0.85; }
          return;
        case 'baby':
          if (!me) return;
          if (d < e.r + rad + 12) { e.dead = true; const full = r.babies >= BROOD; if (!full) r.babies++; this.gain(r, full ? 0.05 : 0.02); this.ev('baby', r, full ? BROOD + 1 : r.babies, '', ex, ey); } else if (d < 74) { e.x += dx * Math.min(1, 6 * dt); e.y += dy * Math.min(1, 6 * dt); }
          return;
        case 'ring':
          if (Math.abs(dy) < 18 && Math.abs(dx) < e.r + 6 && !(e.tt && me)) { if (me) { e.tt = 1; this.gain(r, 0.1); this.ev('ring', r, 0, '', ex, ey); } r.boost = Math.max(r.boost, 0.95); }
          return;
        case 'bubble': case 'pillar': {
          const m = e.r + rad * 0.85; if (d >= m) return near();
          if (smash || (e.k === 'bubble' && (r.dash > 0 || r.spin > 0))) return pop();
          const side = Math.sign(dx || (r.tx - ex) || 1);
          r.x += side * (m - Math.abs(dx)) * Math.min(1, 14 * dt); r.tx = r.x + side * 40;
          if (!e.tt || t - e.tt > 0.6) { e.tt = t; e.near = true; if (!r.st.steady) { r.v *= 0.7; r.rush *= 0.72; } if (me) this.ev('bump', r, e.r, e.k, ex, ey); }
          return;
        }
        case 'bumper': { // springs back, and gives more than it takes
          if (d >= e.r + rad * 0.9 || (e.tt && t - e.tt < 0.35)) return; const side = Math.sign(dx || (r.tx - ex) || 1);
          e.tt = t; r.x += side * 6; r.tx = r.x + side * 118; r.boost = Math.max(r.boost, 0.6); if (dy < 0) r.y += 4; if (me) this.gain(r, 0.05); this.ev('bumper', r, side, '', ex, ey); return;
        }
        case 'whirl': { // skim it for speed, stay out of the eye
          if (r.mega > 0 || d > e.r) return; const k = 1 - d / e.r; r.whirl = 0.25; r.tx += ((-dx / (d || 1)) * 150 * k + e.a * (dy < 0 ? 1 : -1) * 70 * k) * dt; if (me) { this.gain(r, 0.22 * dt); if (!e.near) { e.near = true; this.ev('whirl', r, 0, '', ex, ey); } }
          if (d < 26 && !(e.tt && t - e.tt < 1.5)) { e.tt = t; r.v *= 0.6; r.rush *= 0.75; r.tx = r.x + e.a * 130; this.ev('dizzy', r, 0, '', ex, ey); } return;
        }
        case 'worm': for (let i = 0; i < WORM; i++) { const [wx, wy] = wormAt(e, t, i); if (Math.hypot(r.x - wx, r.y - wy) < e.r * 0.86 + rad * 0.7) { if (!smash) this.hit(r, wx, 'worm'); return; } } return;
        case 'picket': { // no way round: spin through, or get stung. `tt`, `b`: when and where somebody last went through
          if (Math.abs(dy) > e.r * 0.86 + rad * 0.72 || r.x < e.lo - 20 || r.x > e.hi + 20) return; if (smash) return pop();
          const fresh = !e.tt || t - e.tt > 0.5 || Math.abs(e.b - r.x) > 60; if (fresh || me) { e.tt = t; e.b = r.x; }
          const late = r.spin <= 0 && r.dodge > r.st.rest - 0.35, spun = r.spin > 0 || late, tx = r.tx; if (!late && this.hit(r, r.x, 'picket')) { r.tx = tx; r.dash = 0; } else if (spun) { r.inv = Math.max(r.inv, 0.25); if (me && e.a !== 1) { e.a = 1; this.slipped++; this.ev('slipped', r, r.spinHit ? 1 : 0); } } // in time is in time, even if the thumb let go a touch too soon
          return;
        }
        case 'spike': case 'bact':
          if (d >= e.r * 0.86 + rad * 0.72) return near();
          if (smash || (e.k === 'bact' && (r.dash > 0 || r.spin > 0 || r.st.thorns > 0))) pop(); else this.hit(r, ex, e.k);
          return;
        case 'gate': {
          if (smash || Math.abs(dy) > 16 || r.x < e.lo - 20 || r.x > e.hi + 20) return; const g = gateX(e, t);
          if (Math.abs(r.x - g) > e.r - rad * 0.5 && this.hit(r, r.x * 2 - g, 'gate')) r.tx = g; // knocked towards the opening, never stopped
          return;
        }
        case 'rotor': {
          if (d > e.r + rad) return; const a = t * e.b + e.ph;
          for (let k = 0; k < 2; k++) {
            const ax = Math.cos(a + (k * Math.PI) / 2), ay = Math.sin(a + (k * Math.PI) / 2), along = clamp(dx * ax + dy * ay, -e.r, e.r);
            if (Math.hypot(dx - along * ax, dy - along * ay) < 9 + rad * 0.6) { if (smash) pop(); else this.hit(r, ex, 'rotor'); return; }
          }
          return;
        }
      }
    });
  }

  private take(r: Racer, e: Ent) {
    e.dead = true; this.freeze = 0.05;
    if (r.st.letterShield && !r.shield) { r.shield = true; this.ev('shieldup', r); }
    if (e.k === 'shield') { r.shield = true; this.gain(r, 0.05); r.boost = Math.max(r.boost, 0.6); this.ev('shieldgot', r, 0, '', e.x, e.y); return; }
    if (e.k === 'gene') { this.gotGene = true; this.gain(r, 0.2); r.boost = 1; this.ev('gene', r, 0, '', e.x, e.y); return; }
    r.letters++; r.nuc += 10 * r.st.nucMul; this.gain(r, 0.15); r.boost = Math.max(r.boost, 0.9); this.ev('nuc', r, e.a, '', e.x, e.y);
    if (r.letters % 4 === 0) { r.mega = 3.4; r.nuc += 40 * r.st.nucMul; this.gain(r, 0.3); this.ev('sequence', r); }
  }

  /** Soft bodies pushing each other, plus thorns and rolling. */
  private contacts(dt: number) {
    const R = this.racers;
    for (let i = 0; i < R.length; i++) for (let j = i + 1; j < R.length; j++) {
      const a = R[i], b = R[j], dy = a.y - b.y; if (dy > 42 || dy < -42) continue;
      const dx = a.x - b.x; if (dx > 30 || dx < -30 || a.dig > 0 || b.dig > 0 || a.pipe || b.pipe || Math.abs(a.z - b.z) > 24 || a.gun || b.gun || a.gulp > 0 || b.gulp > 0) continue;
      const push = (30 - Math.abs(dx)) * Math.min(1, 10 * dt), s = Math.sign(dx || (i % 2 ? 1 : -1)), hard = (r: Racer) => r.dash > 0 || r.spin > 0 || r.mega > 0;
      const wa = hard(a) ? 0.1 : 1, wb = hard(b) ? 0.1 : 1;
      if (a.kind !== 'net') { a.x += s * push * 0.5 * wa; a.tx += s * push * (wb < 1 ? 2.4 : 0.5) * wa; }
      if (b.kind !== 'net') { b.x -= s * push * 0.5 * wb; b.tx -= s * push * (wa < 1 ? 2.4 : 0.5) * wb; }
      this.offend(a, b); this.offend(b, a);
      if ((a.kind === 'me' || b.kind === 'me') && this.t - this.lastTouch > 0.5) { this.lastTouch = this.t; this.ev('touch', a.kind === 'me' ? b : a); }
    }
  }
  private offend(a: Racer, b: Racer) {
    if (a.kind === 'net' || b.stun > 0 || b.inv > 0 || a.hop || b.hop) return;
    const p = a.mega > 0 ? 1.2 : a.spin > 0 || a.dash > 0 ? 0.7 : a.st.thorns; if (!p) return;
    this.affect(b, 'stun', p, a); if (b.kind === 'net') b.inv = p + 0.6; if (a.kind === 'me') { this.downed++; this.ev('knock', b); }
  }

  private stepThings(dt: number) {
    const L = this.level, me = this.me;
    for (const m of this.mines) {
      m.t += dt;
      for (const r of this.racers) if (r.kind !== 'net' && m.t < 90 && !(r.id === m.owner && m.t < 1.2) && Math.abs(r.y - m.y) < 28 && Math.abs(r.x - m.x) < 28 && r.dig <= 0) { m.t = 99; this.affect(r, 'stun', 1.1, null); this.ev('splat', r, 0, 'egg', m.x, m.y); break; }
    }
    this.mines = this.mines.filter((m) => m.t < 14);
    for (const s of this.shots) {
      s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; const [lo, hi] = L.span(s.x, s.y); if (s.x < lo || s.x > hi) s.t = 9;
      const own = this.racers.find((r) => r.id === s.owner);
      L.near(s.y - 40, s.y + 40, (e) => { if (s.t < 9 && ['spike', 'bact', 'bubble', 'pillar', 'boulder'].includes(e.k) && Math.hypot(entX(e, this.t) - s.x, e.y - s.y) < e.r + 8) { s.t = 9; e.dead = true; this.ev('pop', own ?? null, e.r, e.k, e.x, e.y); } });
      if (own && own.kind !== 'net') for (const r of this.racers) if (r !== own && s.t < 9 && Math.hypot(r.x - s.x, r.y - s.y) < 28) { s.t = 9; this.affect(r, 'stun', 0.95, own); }
      for (const m of this.mobs) if (s.t < 9 && !m.gone && Math.hypot(m.x - s.x, m.y - s.y) < m.r + 8) { s.t = 9; m.gone = true; this.ev('pop', own ?? null, m.r, 'boulder', m.x, m.y); }
    }
    this.shots = this.shots.filter((s) => s.t < 0.9);
    // Boulders break loose as the player comes near, and roll down the stream.
    if (this.t > 0) L.near(me.y, me.y + LOOSE, (e) => { if (e.k === 'boulder') { e.dead = true; this.mobs.push({ x: e.x, y: e.y, r: e.r, t: 0, ph: e.ph }); this.ev('roll', me, 0, '', e.x, e.y); } });
    for (const m of this.mobs) {
      if (m.gone) continue; m.t += dt; m.ph += dt * 9; m.x -= L.flow(m.x, m.y) * ROLL * dt; m.y -= ROLL * dt; if (m.y < me.y - 900) m.gone = true;
      for (const r of this.racers) if (r.kind !== 'net' && !r.pipe && r.fin === null && Math.hypot(r.x - m.x, r.y - m.y) < m.r * 0.92 + r.st.radius * 0.72) { if (r.mega > 0 || (r.dash > 0 && r.st.dashSmash)) { m.gone = true; this.ev('pop', r, m.r, 'boulder', m.x, m.y); break; } else this.hit(r, m.x, 'boulder'); }
    }
    this.mobs = this.mobs.filter((m) => !m.gone && m.t < 20);
  }

  // ---------------------------------------------------------------- rivals
  private think(r: Racer, dt: number) {
    const ai = r.ai, L = this.level, t = this.t; ai.wob += dt;
    if (t < 0) { r.drive = 0.3 + 0.2 * Math.sin(ai.wob * 5); return; }
    if (r.dig > 0) return;
    const f = clamp(r.y / L.len, 0, 1), kind = BOT_KINDS[ai.kind];
    let want = 0.95 + 0.05 * Math.sin(ai.wob * 0.7 + ai.kind), cap = ai.cap;
    if (kind === 'sprinter') cap *= f < 0.4 ? 1.2 : 0.88;
    if (kind === 'sleeper') cap *= f < 0.4 ? 0.82 : f > 0.75 ? 1.2 : 1;
    if (kind === 'tourist') want *= 0.95 + 0.05 * Math.sin(ai.wob * 0.4);
    r.rush = r.rush < cap ? Math.min(cap, r.rush + dt * 0.15 * (1.3 - r.rush / 3)) : r.rush - 0.1 * dt;
    // Keeps the pack around the best human, then lets go for the final sprint.
    let lead = -1e9; for (const o of this.racers) if (!o.bot) lead = Math.max(lead, o.y);
    if (lead > -1e8) { const d = lead + ai.gap * Math.min(1, t / 9) - r.y, k = (r.y > L.len - 9000 ? 0.55 : 1) * ai.tie; ai.pace = 1 + k * (d > 0 ? Math.min(0.36, d / 1300) : -Math.min(0.3, -d / 1500)); }
    r.drive += (want - r.drive) * Math.min(1, 2.2 * dt); r.groove = 0.6;
    if (r.stun > 0 || r.pipe || r.gun || r.gulp > 0) return;
    ai.think -= dt; ai.cd -= dt;
    if (ai.think <= 0) { ai.think = 0.1 + 0.12 * (1 - ai.skill); if (this.steer(r) && Math.random() < ai.skill * 0.45 && ai.back <= 0) ai.back = 0.45 + 0.3 * Math.random(); }
    // A picket line: the clever ones spin in time, the others get stung. Each has made up its mind beforehand.
    const line = ai.back <= 0 && picketAhead(L, r.x, r.y, 70 + r.v * 0.2); if (line && n2(line.id, Math.floor(ai.nerve * 997)) < 0.3 + 0.65 * ai.skill) ai.back = 0.5;
    if (ai.back > 0) { ai.back -= dt; this.reverse(r, dt); } else if (r.brake > 0) this.relaunch(r);
    const [a, b] = L.span(r.x, r.y + 80); r.tx += clamp(a + (b - a) * ai.goal - r.tx, -330 * dt, 330 * dt);
    if (ai.cd <= 0) { ai.cd = 7 + Math.random() * 7; if (Math.random() < 0.4) { r.butt = 0; this.doMove(r, 'dash'); } }
  }

  /** Picks the least dangerous line ahead, inside the path this rival is on. Returns true when nothing looks safe. */
  private steer(r: Racer): boolean {
    const L = this.level, ai = r.ai, look = 110 + r.v * 0.6, lanes = 9, cost = new Array<number>(lanes).fill(0), kind = BOT_KINDS[ai.kind], yl = r.y + look * 0.6;
    const guess = (y: number) => r.x + L.flow(r.x, r.y) * Math.min(260, y - r.y), [a, b] = L.span(guess(yl), yl), w = Math.max(60, b - a), step = Math.min(0.1, 62 / w), u0 = clamp((r.x - a) / w, 0.08 + 4 * step, 0.92 - 4 * step);
    const us = cost.map((_, i) => clamp(u0 + (i - 4) * step, 0.08, 0.92));
    for (let i = 0; i < lanes; i++) {
      const x = a + us[i] * w; cost[i] = Math.abs(x - r.x) * 0.006 + Math.abs(us[i] - 0.5) * 0.2 + Math.random() * (1.15 - ai.skill) * 0.9;
      if (kind === 'brute' && this.me.fin === null && Math.abs(this.me.y - r.y) < 90) cost[i] += Math.min(1.6, Math.abs(x - this.me.x) * 0.012);
      // Rivals spread out instead of piling up on the same line.
      for (const o of this.racers) if (o !== r && o.y > r.y - 20 && o.y < r.y + 130 && Math.abs(x - o.x) < 34) cost[i] += kind === 'clever' && o.y > r.y + 40 ? -0.3 : 0.5;
      for (const q of L.bandsNear(yl)) if (q.k === 'pipe' ? q.y0 > r.y && q.y0 < r.y + look && Math.abs(x - q.xs[0]) < 40 : yl > q.y0 && yl < q.y1 && Math.abs(x - bandX(q, yl)) < q.r + 14) cost[i] += q.k === 'against' ? 1.4 : q.k === 'pipe' ? -1 : -0.7;
    }
    L.near(r.y + 8, r.y + look, (e) => {
      const eta = this.t + (e.y - r.y) / Math.max(120, r.v), ex = e.k === 'gate' ? gateX(e, eta) : entX(e, eta), [c, d0] = L.span(guess(e.y), e.y);
      for (let i = 0; i < lanes; i++) {
        const x = c + us[i] * (d0 - c), d = Math.abs(x - ex);
        if (e.k === 'spike' || e.k === 'bact' || e.k === 'bubble' || e.k === 'pillar' || e.k === 'bumper') { if (d < e.r + 21) cost[i] += e.k === 'bubble' || e.k === 'bumper' ? 1.5 : 3; }
        else if (e.k === 'acid') { if (d < e.r * 0.95) cost[i] += 3; }
        else if (e.k === 'rotor') { if (d < e.r + 8) cost[i] += 2.2; }
        else if (e.k === 'whirl') { if (d < 60) cost[i] += 1.5; }
        else if (e.k === 'curtain') { if (d < e.r) cost[i] += 1.6; }
        else if (e.k === 'gate') { if (d > e.r - 14 && x > e.lo && x < e.hi) cost[i] += 1 + d * 0.012; }
        else if (e.k === 'worm') { for (let j = 0; j < WORM; j += 2) if (Math.abs(x - wormAt(e, eta, j)[0]) < e.r + 20) { cost[i] += 2.5; break; } }
      }
    });
    { const line = (i: number, y: number) => { const [c, d] = L.span(guess(y), y); return c + us[i] * (d - c); }; this.stunts?.scout(r, look, lanes, line, cost); this.act?.scout?.(r, look, lanes, line, cost); }
    for (const m of this.mobs) if (m.y > r.y && m.y < r.y + look * 1.4) for (let i = 0; i < lanes; i++) if (Math.abs(a + us[i] * w - m.x) < m.r + 22) cost[i] += 2.6;
    for (const m of this.mines) if (m.y > r.y && m.y < r.y + look) for (let i = 0; i < lanes; i++) if (Math.abs(a + us[i] * w - m.x) < 34) cost[i] += 2;
    let best = 4; for (let i = 0; i < lanes; i++) if (cost[i] < cost[best]) best = i;
    ai.goal = us[best]; return cost[best] > 2.4;
  }

  // ---------------------------------------------------------------- network
  private stepNet(r: Racer, dt: number) {
    const n = r.net; r.phase += dt * (this.digging(r) ? 3 + calm(r.rate) * 3.3 : 4 + 14 * Math.min(1.1, r.drive) + 4 * Math.min(4, r.rush));
    if (r.inv > 0) r.inv -= dt; if (r.spin > 0) r.spin -= dt; this.twirl(r, dt); r.z += ((n.air ? 95 : 0) - r.z) * (1 - Math.exp(-9 * dt));
    if (r.fin !== null) return;
    if (n.dig > 0) { if (r.dig <= 0) { r.x = n.x; this.dock(r); } this.siege(r, dt); return; }
    const age = clamp(this.t - n.t, 0, 0.6), ty = Math.min(this.level.len, n.y + n.v * age); r.v = n.v;
    if (Math.abs(ty - r.y) > 1100) { r.y = ty; r.x = n.x; }
    r.y += n.v * dt; r.y += (ty - r.y) * (1 - Math.exp(-7 * dt)); r.x += (n.x - r.x) * (1 - Math.exp(-9 * dt));
    r.lean += (clamp((r.x - r.px) / Math.max(dt, 0.001) / 520, -1, 1) - r.lean) * (1 - Math.exp(-10 * dt)); r.px = r.x; r.tx = r.x;
  }

  row(r: Racer): StateRow {
    const f = (r.spin > 0 ? F.spin : 0) | (r.dash > 0 || r.strike ? F.dash : 0) | (r.stun > 0 ? F.stun : 0) | (r.brake > 0 ? F.still : 0)
      | (r.transe ? F.transe : 0) | (r.shield ? F.shield : 0) | (r.mega > 0 ? F.mega : 0) | (r.hop ? F.air : 0) | (r.gulp > 0 ? F.gulp : 0);
    const dig = this.digging(r);
    return [r.id, Math.round(r.y + (dig ? r.dig * 1000 : 0)), Math.round(r.x), Math.round(dig ? r.rate * 100 : onward(r)), Math.round(r.drive * 100), f, Math.round(r.rush * 100), Math.round(this.t * 100)];
  }
  applyRow(row: StateRow) {
    const r = this.racers.find((o) => o.id === row[0]); if (!r || r.kind !== 'net' || r.fin !== null) return;
    const [, y, x, v, d, f, rush, t] = row; if (t / 100 < r.net.t - 0.02 && t / 100 > r.net.t - 1) return; // older by a lot: that phone has set its clock right
    const dig = y > this.level.len ? Math.min(1, (y - this.level.len) / 1000) : 0; r.net = { y: Math.min(y, this.level.len), x, v: dig ? 0 : v, t: t / 100, dig, air: !!(f & F.air) }; r.gulp = f & F.gulp ? 0.3 : 0; if (dig) r.rate = v / 100; r.drive = d / 100; r.rush = rush / 100;
    r.spin = f & F.spin ? Math.max(r.spin, 0.2) : 0; r.dash = f & F.dash ? 0.2 : 0; r.stun = f & F.stun ? 0.2 : 0; r.brake = f & F.still ? 0.3 : 0;
    r.transe = !!(f & F.transe); r.shield = !!(f & F.shield); r.mega = f & F.mega ? 0.2 : 0;
  }
  /** The bots run on one phone at a time: this one takes them over, or hands them back. `done`: those whose finish counts. */
  lead(on: boolean, done: Set<string>) {
    for (const r of this.racers) if (r.bot && (r.kind === 'bot') !== on) {
      if (on) { r.kind = 'bot'; r.tx = r.x; continue; }
      r.kind = 'net'; r.strike = null; r.hop = r.gun = null; r.gulp = 0; if (r.fin !== null && !done.has(r.id)) r.fin = null; r.net = { y: r.y, x: r.x, v: r.v, t: this.t - 1, dig: r.dig };
    }
  }
  /** Back after a cut: finish times missed meanwhile. With `lost`, the page itself was gone, and the racer goes back to where it was last seen. */
  catchUp(b: Back, lost: boolean) {
    for (const r of this.racers) {
      if (b.fins[r.id] !== undefined) { r.fin = b.fins[r.id]; r.dig = 1; }
    }
    const m = this.me, L = this.level.len; if (!lost || !b.row || m.fin !== null) return; const [, y, x, v] = b.row;
    m.y = Math.max(m.y, Math.min(y, L - 5)); m.x = m.tx = m.px = x; m.v = y > L ? 200 : v; m.inv = 1.5; m.net.dig = y > L ? Math.min(0.99, (y - L) / 1000) : 0;
  }
  applyEvent(e: GameEvent) {
    const from = this.racers.find((r) => r.id === e.from) ?? null;
    if (e.k === 'emote') { if (from) this.ev('emote', from, e.a); return; }
    const to = this.racers.find((r) => r.id === e.to); if (to && to.kind !== 'net') this.affect(to, e.k, clamp(e.a ?? 1, -80, 6), from);
  }

  private rank() {
    const v = (r: Racer) => (r.fin !== null ? 1e9 - r.fin * 1000 : r.y + r.dig);
    this.order.sort((a, b) => v(b) - v(a)); this.order.forEach((r, i) => { r.rank = i + 1; });
  }
}
