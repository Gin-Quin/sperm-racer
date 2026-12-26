// What the Eggs have up their sleeve. The plain one only asks for speed; the four others attack in turns: calm, a warning, then a move to answer.
// Runs without a display, like the race. Each phone directs the fight of its own player, and rivals answer the same attacks.
import type { EggKind } from './world';
import type { Input, Racer } from './race';

/** A pimple to burst: where it sits on the screen, from 0 to 1, and when it was burst. */
export interface Spot { u: number; v: number; hit: number }
export type Phase = 'calm' | 'warn' | 'act';
/** What the fight needs from the race. `bite` digs by a share of the whole Egg. */
export interface Host { me: Racer; racers: Racer[]; bite(r: Racer, a: number): void; ev(k: string, r: Racer | null, a?: number, s?: string): void }

/** A good answer: a share of the Egg at once, then a moment when every blow counts more. A bad one: some ground lost, and stars around the head. */
const PRIZE = 0.04, LOSS = 0.035, POP = 0.008, OPEN = 1.7, SOFT = 1.6, DAZE = 0.9;
/** These Eggs take longer than the plain one, since a good part of the fight is not spent wiggling. */
export const THICK = 1.5;
/** How long it takes to notice that the Egg has opened its eyes. */
const BLINK = 0.38;
/** How far back racers stand while the spikes are out, and while the lid is on. */
export const AWAY = 2, LID = 1.1;

export class Duel {
  phase: Phase = 'calm'; t = 0; len = 2.6; /** Attacks so far. */ n = 0; heat = 0;
  spots: Spot[] = []; /** The lid: how far it has been turned, and what it takes, in radians. */ turned = 0; need = 1;
  /** How the player answered the current attack, and how long ago. */
  result: '' | 'won' | 'lost' = ''; since = 9;
  constructor(readonly kind: EggKind, private h: Host) {}

  /** Is the player in the fight? */
  get on() { const m = this.h.me; return this.kind !== 'plain' && m.dig > 0 && m.fin === null; }
  /** An attack the player still has to answer. */
  get asks() { return this.on && this.phase === 'act' && !this.result; }
  /** The player has just arrived: a moment to breathe. */
  reset() { this.go('calm', 2.6); this.n = 0; this.result = ''; this.since = 9; }
  private go(p: Phase, len: number) { this.phase = p; this.t = 0; this.len = len; }
  private rr(a: number, b: number) { return a + Math.random() * (b - a); }

  step(dt: number, heat: number) {
    if (this.kind === 'plain') return; const k = this.kind, me = this.h.me; this.heat = heat; this.t += dt; this.since += dt;
    if (this.phase === 'calm') { if (this.t < this.len) return; this.go('warn', { spots: 0.6, urchin: 1.15 - 0.13 * heat, jar: 0.55, guard: 0.95 - 0.1 * heat }[k]); this.result = ''; this.h.ev('bosswarn', me, 0, k); return; }
    if (this.phase === 'warn') { if (this.t >= this.len) this.attack(); return; }
    // The spikes catch whoever is not backing away, or comes back too soon.
    if (this.asks && k === 'urchin' && this.t > 0.1 && me.brake <= 0) this.lose(me);
    if (this.t < this.len) return;
    if (this.asks) { if (k === 'urchin' || k === 'guard') this.win(me); else if (k === 'spots') this.lose(me); else this.h.ev('bossoff', me, 0, k); }
    this.rest();
  }
  private rest() { this.go('calm', this.kind === 'guard' ? this.rr(2.3, 4) : this.rr(2.7, 3.5) - 0.25 * this.heat); this.spots = []; }

  private attack() {
    const k = this.kind, q = this.heat; this.n++; this.result = '';
    if (k === 'spots') { this.scatter(2 + q); this.go('act', 1.7 + 0.55 * (2 + q)); } else if (k === 'urchin') this.go('act', 0.55 + 0.35 * q);
    else if (k === 'jar') { this.turned = 0; this.need = Math.PI * 2 * (2 + q); this.go('act', 6.5); } else this.go('act', this.rr(1.3, 1.8) + 0.2 * q);
    this.h.ev('bossact', this.h.me, 0, k);
    // Rivals answer too: the better ones are rarely caught, and quicker to finish.
    for (const r of this.h.racers) if (r.kind === 'bot' && r.dig > 0 && r.fin === null) {
      const s = r.ai.skill; r.pass = Math.random() < 0.42 + 0.45 * s; r.trial = k === 'spots' ? (r.pass ? (2 + q) * (0.62 - 0.28 * s) + 0.3 : this.len) : k === 'jar' ? (2 + q) * (1 - 0.35 * s) + 0.4 : r.pass ? this.len + 0.2 + 0.3 * (1 - s) : this.rr(0.12, 0.5);
    }
  }
  /** Pimples come up anywhere a thumb can reach, never on top of each other. */
  private scatter(n: number) {
    this.spots = []; for (let i = 0, tries = 0; i < n && tries < 200; tries++) { const u = this.rr(0.16, 0.84), v = this.rr(0.37, 0.79); if (this.spots.some((s) => Math.hypot(s.u - u, (s.v - v) * 2) < 0.34)) continue; this.spots.push({ u, v, hit: 0 }); i++; }
  }

  /** What the player's thumb is up to, besides wiggling. */
  answer(r: Racer, dt: number, inp: Input) {
    if (this.kind === 'urchin') { if (inp.still > 0.22 && r.stun <= 0) { if (r.brake === 0) this.h.ev('reverse', r); r.brake += dt; r.spin = 0.22; } else if (r.brake > 0) { const c = Math.min(1, r.brake / 0.6); r.brake = 0; this.h.ev('relaunch', r, c); } }
    if (!this.asks) return;
    if (this.kind === 'spots') for (const p of inp.pokes ?? []) {
      const i = p < 0 ? this.spots.findIndex((s) => !s.hit) : p, s = this.spots[i]; if (!s || s.hit) continue; s.hit = this.t; this.h.ev('bosspop', r, i); this.h.bite(r, POP);
      if (this.on && this.spots.every((x) => x.hit)) { this.win(r); this.rest(); return; }
    }
    if (this.kind === 'jar') { this.turned += (inp.turn ?? 0) + (inp.auto && inp.held ? 9 * dt : 0); if (Math.abs(this.turned) >= this.need) { this.win(r); this.rest(); } }
  }
  /** A stroke of the player. Under the gaze of the Egg, it is one too many. */
  moved(r: Racer) { if (this.kind === 'guard' && this.asks && this.t > BLINK) this.lose(r); }
  /** A rival is done with its answer. */
  settle(r: Racer) { if (r.pass) this.win(r); else if (this.kind !== 'jar') this.lose(r); }

  /** How much a blow of the head is worth right now. */
  worth(r: Racer): number {
    if (this.kind === 'plain') return 1; if (r.stun > 0) return 0.25; if (r.brake > 0) return 0; if (r.open > 0) return SOFT;
    return r === this.h.me && this.asks ? (this.kind === 'jar' ? 0.12 : this.kind === 'spots' ? 0.5 : 1) : 1;
  }
  /** Where a racer is pushed to, away from the shell. */
  push(r: Racer): number {
    const busy = r === this.h.me ? this.asks : r.trial > 0; if (this.kind === 'urchin') return r.brake > 0 || (r.trial > 0 && r.pass) ? AWAY : 0;
    return this.kind === 'jar' && busy ? LID + 0.7 * r.dig : 0;
  }

  private win(r: Racer) { if (r === this.h.me) { this.result = 'won'; this.since = 0; } r.open = OPEN; this.h.ev('bosswin', r, 0, this.kind); this.h.bite(r, PRIZE); }
  private lose(r: Racer) {
    if (r === this.h.me) { this.result = 'lost'; this.since = 0; if (this.phase === 'act') this.t = Math.max(this.t, this.len - 0.45); }
    r.stun = DAZE; r.slip = Math.max(r.slip, 1); r.open = r.brake = 0; this.h.bite(r, -LOSS); this.h.ev('bosslose', r, 0, this.kind);
  }
}
