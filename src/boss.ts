// What the Eggs have up their sleeve. A fight goes in turns: a calm moment to dig, then a combo, a chain of moves that the thumb must answer one after the other.
// Runs without a display, like the race. Each phone directs the fight of its own player, and rivals answer the same combos.
// Free races, training and races between friends use the habits of each kind of Egg (`HABITS`: one move at a time). Every level of the story brings its own `Fight`.
import type { Bi } from './i18n';
import type { EggKind } from './world';
import type { Input, Racer } from './race';

/** What the thumb can be asked to do:
 *  `pop` tap the pimples, `beat` tap each ring as it closes, `back` thumb down until the spikes are in, `charge` thumb down, then let go to ram,
 *  `turn` draw circles, `freeze` do not wiggle, `up` `upL` `upR` flick up, up left, up right, `mash` wiggle flat out, `goL` `goR` slide to one side while wiggling, `blow` wiggle fast enough to stand its breath. */
export type MoveKind = 'pop' | 'beat' | 'back' | 'charge' | 'turn' | 'freeze' | 'up' | 'upL' | 'upR' | 'mash' | 'goL' | 'goR' | 'blow';
/** One move of a combo. `n`: how much of it (pimples, rings, turns, strokes; seconds for `back`, `freeze`, `blow` and the shortest `charge`). `t`: seconds to answer, `w`: seconds of warning, both worked out from `n` if left out. */
export type Step = MoveKind | readonly [MoveKind, number] | { m: MoveKind; n?: number; t?: number; w?: number };
/** How the Egg fights as long as one of its three layers holds. */
export interface Layer {
  /** Seconds of plain wiggling between two combos. */ calm: [number, number];
  /** Played in this order first, then at random, never the same one twice in a row. */ combos: Step[][];
  /** Below 1, everything goes faster: warnings, time to answer, and time between two moves. */ pace?: number;
}
export interface Fight { layers: [Layer, Layer, Layer]; /** What a combo is worth, 1 as usual. */ gain?: number; /** Seconds before the first combo. */ first?: number; /** What to shout for a move, instead of the usual words. */ words?: Partial<Record<MoveKind, Bi>> }

/** A pimple to burst, or a ring to tap in time (`at`): where it sits on the screen, from 0 to 1, and when it was hit. */
export interface Spot { u: number; v: number; hit: number; at?: number }
export type Phase = 'calm' | 'warn' | 'act';
/** What the fight needs from the race. `bite` digs by a share of the whole Egg. `in`: who is fighting (by default, whoever is digging). `hold`: strokes per second that stand its breath. */
export interface Host { me: Racer; racers: Racer[]; hold?: number; bite(r: Racer, a: number): void; ev(k: string, r: Racer | null, a?: number, s?: string): void; in?(r: Racer): boolean }

/** A good answer, the end of a combo, and each move it had: shares of the Egg. A bad answer: some ground lost, and stars around the head. */
const GOOD = 0.012, END = 0.028, LOSS = 0.035, POP = 0.008, DAZE = 0.9;
/** After a combo, a moment when every blow counts more. Combos without a slip in between are worth more and more. */
const OPEN = 1.7, SOFT = 1.6; export const STREAK = [1, 1.15, 1.3, 1.5];
/** These Eggs take longer than the plain one, since a good part of the fight is not spent wiggling. */
export const THICK = 1.5;
/** How long it takes to notice that the Egg has opened its eyes. How far off the beat a tap may land. How far aside is far enough. */
const BLINK = 0.38, OFF = 0.24, ASIDE = 0.34;
/** How far back racers stand while the spikes are out, and while the lid is on. */
export const AWAY = 2, LID = 1.1;

/** Usual amount, warning and time to answer, and the shortest warning in the middle of a combo. */
const USUAL: Record<MoveKind, { n: number; w: number; min: number; t(n: number): number }> = {
  pop: { n: 2, w: 0.5, min: 0.22, t: (n) => 0.7 + 0.55 * n }, beat: { n: 3, w: 0.4, min: 0.25, t: (n) => 1.1 + 0.52 * (n - 1) },
  back: { n: 0.6, w: 0.95, min: 0.62, t: (n) => n }, charge: { n: 0.5, w: 0.45, min: 0.3, t: () => 2.3 },
  turn: { n: 1.5, w: 0.45, min: 0.28, t: (n) => 1.3 + 0.95 * n }, freeze: { n: 1.1, w: 0.8, min: 0.5, t: (n) => n },
  up: { n: 1, w: 0.4, min: 0.24, t: () => 1 }, upL: { n: 1, w: 0.4, min: 0.24, t: () => 1 }, upR: { n: 1, w: 0.4, min: 0.24, t: () => 1 },
  mash: { n: 8, w: 0.35, min: 0.22, t: (n) => 0.45 + n / 6.2 }, goL: { n: 1, w: 0.4, min: 0.28, t: () => 0.95 }, goR: { n: 1, w: 0.4, min: 0.28, t: () => 0.95 },
  blow: { n: 1.6, w: 1.1, min: 0.7, t: (n) => n },
};
const one = (calm: [number, number], s: (q: number) => Step): Fight => ({ layers: [0, 1, 2].map((q) => ({ calm: [calm[0] - 0.25 * q, calm[1] - 0.25 * q], combos: [[s(q)]] })) as unknown as Fight['layers'], first: 2.6 });
/** One habit for each kind. The plain Egg only asks for speed, and blows now and then (see `breath` in race.ts). */
const HABITS: Record<Exclude<EggKind, 'plain'>, Fight> = {
  spots: one([2.7, 3.5], (q) => ({ m: 'pop', n: 2 + q, w: 0.6, t: 1.7 + 0.55 * (2 + q) })), urchin: one([2.7, 3.5], (q) => ({ m: 'back', n: 0.55 + 0.35 * q, w: 1.15 - 0.13 * q })),
  jar: one([2.7, 3.5], (q) => ({ m: 'turn', n: 2 + q, w: 0.55, t: 6.5 })), guard: one([2.3, 4], (q) => ({ m: 'freeze', n: 1.55 + 0.2 * q, w: 0.95 - 0.1 * q })),
};
export interface Beat { m: MoveKind; n: number; t: number; w: number }
const beatOf = (s: Step, pace: number, first: boolean): Beat => {
  const q = typeof s === 'string' ? { m: s } : 'm' in s ? s : { m: s[0], n: s[1] }, u = USUAL[q.m], n = q.n ?? u.n, own = q.m === 'back' || q.m === 'freeze' || q.m === 'blow' ? 1 : pace;
  return { m: q.m, n, t: (('t' in q && q.t) || u.t(n)) * own, w: first ? (('w' in q && q.w) || u.w) * pace : Math.max(u.min, (('w' in q && q.w) || u.w) * 0.6 * pace) };
};
const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);

export class Duel {
  phase: Phase = 'calm'; t = 0; len = 2.6; /** Attacks so far. */ n = 0; /** Which layer the fight is about, from 0 to 2. */ heat = 0;
  /** The combo under way, and how many of its moves are done. */ combo: Beat[] = []; at = 0;
  /** Combos in a row without a slip. */ streak = 0;
  spots: Spot[] = []; /** The lid: how far it has been turned, and what it takes, in radians. */ turned = 0; need = 1; /** Strokes given so far in a `mash`. */ count = 0;
  /** Where the player has slid to, from -1 to 1: right now, and evened out. */ side = 0; lean = 0; /** How hard the last ram was, from 0 to 1. */ power = 0;
  /** How the player answered the last attack, and how long ago. */
  result: '' | 'won' | 'lost' = ''; since = 9; /** Which move that was. */ was: MoveKind | null = null;
  readonly plan: Fight | null; /** One of the usual habits, one move at a time, as opposed to the fight of a level. */ readonly old: boolean; private done = true; private seq = 0; private last = -1; private early = 0; private swept = 0;
  constructor(readonly kind: EggKind, private h: Host, fight?: Fight) { this.plan = fight ?? (kind === 'plain' ? null : HABITS[kind]); this.old = !fight; }

  /** The move being announced or asked for. */
  get beat(): Beat | null { return this.phase === 'calm' ? null : this.combo[this.at] ?? null; }
  get move(): MoveKind | null { return this.beat?.m ?? null; }
  private inside(r: Racer) { return r.fin === null && (this.h.in ? this.h.in(r) : r.dig > 0); }
  /** Is the player in the fight? */
  get on() { return !!this.plan && this.inside(this.h.me); }
  /** An attack the player still has to answer. */
  get asks() { return this.on && this.phase === 'act' && !this.done; }
  /** Its breath, for a `blow`: up to 1 as it fills its lungs, down to -1 as it blows. */
  get wind() { return !this.on || this.move !== 'blow' ? 0 : this.phase === 'warn' ? Math.min(1, this.t / this.len) : -Math.sin(Math.PI * Math.min(1, this.t / this.len) ** 0.7); }
  private get layer() { return this.plan!.layers[this.heat]; }
  /** The player has just arrived: a moment to breathe. */
  reset() { this.go('calm', this.plan?.first ?? 2.2); this.n = this.streak = this.seq = 0; this.last = -1; this.result = ''; this.since = 9; this.combo = []; this.side = this.lean = 0; }
  private go(p: Phase, len: number) { this.phase = p; this.t = 0; this.len = len; }
  private rr(a: number, b: number) { return a + Math.random() * (b - a); }

  step(dt: number, heat: number) {
    if (!this.plan) return; if (heat !== this.heat) { this.heat = heat; this.seq = 0; this.last = -1; } const me = this.h.me; this.t += dt; this.since += dt;
    if (this.phase === 'calm') { if (this.t >= this.len) this.begin(); return; }
    if (this.phase === 'warn') { if (this.t >= this.len) this.attack(); return; }
    const b = this.combo[this.at];
    if (this.asks) { // the spikes catch whoever is not backing away, or comes back too soon; a ring that closes on nobody is a ring missed
      if (b.m === 'back' && this.t > 0.1 && me.brake <= 0) return this.fail(me);
      if (b.m === 'beat' && this.spots.some((s) => !s.hit && this.t > s.at! + OFF)) return this.fail(me);
      if (b.m === 'blow' && me.rate < (this.h.hold ?? 5)) this.swept += dt;
    }
    if (this.t < this.len) return;
    if (this.asks) {
      const ok = b.m === 'back' || b.m === 'freeze' || (b.m === 'goL' && this.lean < -ASIDE) || (b.m === 'goR' && this.lean > ASIDE) || (b.m === 'blow' && this.swept < 0.45 * b.t);
      if (ok) return this.pass(me); if (this.old && b.m === 'turn') { this.h.ev('bossoff', me, 0, b.m); this.done = true; return this.rest(); }
      return this.fail(me);
    }
    // Nobody to answer, or an answer that went wrong: the player starts afresh, rivals carry on.
    if (this.on || this.at + 1 >= this.combo.length) this.rest(); else this.next();
  }
  private rest() { const [a, b] = this.layer.calm; this.go('calm', this.rr(a, b)); this.spots = []; this.combo = []; this.done = true; }
  private begin() {
    const l = this.layer.combos; let i = this.seq++; if (i >= l.length) { i = Math.floor(Math.random() * l.length); if (i === this.last && l.length > 1) i = (i + 1) % l.length; } this.last = i;
    const pace = this.layer.pace ?? 1; this.combo = l[i].map((s, k) => beatOf(s, pace, k === 0)); this.at = -1; this.result = ''; this.next();
  }
  private next() { this.at++; const b = this.combo[this.at]; this.spots = []; this.count = this.early = this.swept = 0; this.done = false; this.go('warn', b.w); this.h.ev('bosswarn', this.h.me, this.at, b.m); }

  private attack() {
    const b = this.combo[this.at], q = this.heat; this.n++; this.done = false; this.go('act', b.t * (b.m === 'freeze' ? this.rr(0.86, 1.14) : 1));
    if (b.m === 'pop') this.scatter(b.n); if (b.m === 'beat') { this.scatter(b.n); const gap = (b.t - 1.1) / Math.max(1, b.n - 1); this.spots.forEach((s, i) => { s.at = 0.75 + i * gap; }); }
    if (b.m === 'turn') { this.turned = 0; this.need = Math.PI * 2 * b.n; }
    this.h.ev('bossact', this.h.me, this.at, b.m); if (this.at) return;
    // Rivals answer the whole combo in one go: the better ones are rarely caught, and quicker to finish.
    const all = this.combo.reduce((s, c, i) => s + c.t * (c.m === 'back' || c.m === 'freeze' || c.m === 'blow' ? 1 : 0.7) + (i ? c.w : 0), 0);
    for (const r of this.h.racers) if (r.kind === 'bot' && this.inside(r)) {
      const s = r.ai.skill; r.pass = Math.random() < 0.42 + 0.45 * s; r.trial = !this.old ? all * (r.pass ? 1.02 - 0.3 * s : this.rr(0.2, 0.7)) : b.m === 'pop' ? (r.pass ? (2 + q) * (0.62 - 0.28 * s) + 0.3 : this.len) : b.m === 'turn' ? (2 + q) * (1 - 0.35 * s) + 0.4 : r.pass ? this.len + 0.2 + 0.3 * (1 - s) : this.rr(0.12, 0.5);
    }
  }
  /** Pimples come up anywhere a thumb can reach, never on top of each other. */
  private scatter(n: number) {
    this.spots = []; for (let i = 0, tries = 0; i < n && tries < 200; tries++) { const u = this.rr(0.16, 0.84), v = this.rr(0.37, 0.79); if (this.spots.some((s) => Math.hypot(s.u - u, (s.v - v) * 2) < 0.34)) continue; this.spots.push({ u, v, hit: 0 }); i++; }
  }

  /** What the player's thumb is up to, besides wiggling. */
  answer(r: Racer, dt: number, inp: Input) {
    if (!this.plan) return; const b = this.beat, m = b?.m, aside = m === 'goL' || m === 'goR';
    this.side = clamp(this.side + inp.dx / 95, -1.3, 1.3); if (!aside) this.side *= Math.exp(-1.8 * dt); this.lean += (this.side - this.lean) * (1 - Math.exp(-7 * dt));
    if ((m === 'back' || m === 'charge' || (this.old && this.kind === 'urchin')) && inp.still > 0.22 && r.stun <= 0) { if (r.brake === 0) this.h.ev('reverse', r); r.brake += dt; r.spin = 0.22; }
    else if (r.brake > 0) { const held = r.brake; r.brake = 0; this.h.ev('relaunch', r, Math.min(1, held / 0.6)); if (m === 'charge' && this.asks && held >= b!.n) { this.power = Math.min(1, held / (b!.n * 2)); return this.pass(r); } }
    if (!b || !this.on) return;
    if (m === 'up' || m === 'upL' || m === 'upR') { // a flick may come a touch early: it was seen coming
      if (!inp.moves.length || this.done || (this.phase === 'warn' && this.t < 0.1)) return; const a = inp.aim ?? 0, ok = m === 'up' ? Math.abs(a) < 0.62 : m === 'upL' ? a < -0.2 : a > 0.2;
      if (ok) { if (this.phase === 'warn') this.attack(); this.pass(r); } else if (this.asks) this.fail(r); return;
    }
    if (!this.asks) return;
    if (m === 'pop') for (const p of inp.pokes ?? []) {
      const i = p < 0 ? this.spots.findIndex((s) => !s.hit) : p, s = this.spots[i]; if (!s || s.hit) continue; s.hit = this.t; this.h.ev('bosspop', r, i); this.h.bite(r, POP);
      if (this.on && this.spots.every((x) => x.hit)) return this.pass(r);
    }
    if (m === 'beat') for (const p of inp.pokes ?? []) {
      const i = p < 0 ? this.spots.findIndex((s) => !s.hit) : p, s = this.spots[i]; if (!s || s.hit) continue; if (Math.abs(this.t - s.at!) > OFF) { if (++this.early > b.n) return this.fail(r); continue; }
      s.hit = this.t; this.h.ev('bosspop', r, i); this.h.bite(r, POP); if (this.on && this.spots.every((x) => x.hit)) return this.pass(r);
    }
    if (m === 'turn') { this.turned += inp.turn ?? 0; if (Math.abs(this.turned) >= this.need) this.pass(r); }
  }
  /** A stroke of the player. Under the gaze of the Egg, it is one too many. */
  moved(r: Racer) {
    if (!this.asks) return; const m = this.move; if (m === 'freeze' && this.t > BLINK) this.fail(r);
    if (m === 'mash' && ++this.count >= this.combo[this.at].n) this.pass(r);
  }
  /** A rival is done with its answer. */
  settle(r: Racer) {
    const n = Math.max(1, this.combo.length); if (!r.pass) { if (!this.old || this.kind !== 'jar') this.lose(r, this.move ?? 'back'); return; }
    r.open = OPEN; this.h.ev('bosswin', r, 0, this.move ?? ''); this.h.bite(r, (END + GOOD * (2 * n - 1)) * (this.plan?.gain ?? 1));
  }

  /** How much a blow of the head is worth right now. */
  worth(r: Racer): number {
    if (!this.plan) return 1; if (r.stun > 0) return 0.25; if (r.brake > 0) return 0; if (r.open > 0) return SOFT; if (r !== this.h.me || !this.asks) return 1;
    switch (this.move) { case 'turn': return 0.12; case 'pop': case 'beat': case 'charge': case 'up': case 'upL': case 'upR': return 0.5; case 'mash': return 1.3; default: return 1; }
  }
  /** Where a racer is pushed to, away from the shell. */
  push(r: Racer): number {
    const me = r === this.h.me, m = this.move, busy = me ? this.asks : r.trial > 0 && this.phase === 'act';
    if (r.brake > 0 || (!me && r.trial > 0 && r.pass && (this.old ? this.kind === 'urchin' : m === 'back'))) return m === 'charge' ? Math.min(AWAY * 1.4, r.brake * 2.6) : AWAY;
    return m === 'turn' && busy ? LID + 0.7 * r.dig : 0;
  }

  /** One move answered. The next one follows at once; the last one opens the Egg up. */
  private pass(r: Racer) {
    const m = this.combo[this.at].m, n = this.at + 1, last = n >= this.combo.length, gain = (this.plan!.gain ?? 1) * STREAK[Math.min(STREAK.length - 1, this.streak)]; this.done = true; this.result = 'won'; this.since = 0; this.was = m;
    if (!last) { this.h.ev('bossstep', r, n, m); this.h.bite(r, GOOD * gain); if (this.on) this.next(); else this.rest(); return; }
    this.streak++; r.open = OPEN; this.h.ev('bosswin', r, this.old ? 0 : this.streak, m); this.h.bite(r, (END + GOOD * n) * gain); this.rest();
  }
  private fail(r: Racer) { const m = this.combo[this.at].m; this.done = true; this.result = 'lost'; this.since = 0; this.was = m; this.streak = 0; this.t = Math.max(this.t, this.len - 0.45); this.lose(r, m); }
  private lose(r: Racer, m: MoveKind) { r.stun = DAZE; r.slip = Math.max(r.slip, 1); r.open = r.brake = 0; this.h.bite(r, -LOSS); this.h.ev('bosslose', r, 0, m); }
}
