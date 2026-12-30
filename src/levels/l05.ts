// 5. The Moody Marsh. The moon hangs over it, and the water does as she pleases: she laughs, and mudbanks go under; she sulks, and a lake turns into a maze of ditches; she sleeps, and the whole marsh breathes along.
// In the middle, the great wave of the full moon picks everybody up at once. At the end, whoever has been following the moon all this time finds out who she is.
import type { Act, Hand } from '../acts';
import type { Step } from '../boss';
import { ease as smooth, type G } from '../generate';
import { at, bandX, DS, entX, type Band, type Ent, type Hole, type Zone } from '../level';
import type { Input, Race, Racer } from '../race';
import type { Look } from '../world';
import { cross, kids, letters, mine, one, picket, rings, row, weave, WILD, type Chapter, type Tale } from './kit';

const { min, max, abs, sin, cos, exp, sign, PI } = Math, clamp = (v: number, a = 0, b = 1) => min(b, max(a, v)), mix = (a: number, b: number, f: number) => a + (b - a) * f;

/** Its zones. `TIDE`: the water goes from one level (`h`) to another (`v`) once the player is `r` units in, right under their eyes. `SNORE`: it comes and goes with the breath of the moon. `SURF`: the great wave. `BALL`: germs dancing under the full moon. `MOODY`: she cannot make up her mind.
 *  `x`: how much further apart the banks are at high tide. */
export const TIDE = 1, SNORE = 2, SURF = 3, BALL = 4, MOODY = 5;
/** Things of this level: a bendy straw that sucks racers up (`b`: how far it goes). */
export const STRAW = 1;
export type Mood = 'grump' | 'joy' | 'sleep' | 'mad' | 'sad' | 'oops' | 'love';
/** The tide comes in, or goes out, in so many seconds. */
const TURN = 1.7;
/** How high the water is, from 0 to 1, while she sleeps, and while she changes her mind. */
export const snore = (t: number) => smooth(clamp(0.5 + 0.95 * sin((t * PI * 2) / 4.8))), dither = (t: number) => smooth(clamp(0.5 + 1.5 * sin((t * PI * 2) / 6.4)));

// ------------------------------------------------------------------ the great wave
/** Its pace, how long its slope is, and half the width of the moonbeam that carries. */
export const SWELL = 1480, SLOPE = 520, BEAM = 118;
/** Where the moonbeam falls, `d` units into the zone, as a share of the half width. */
export const beamAt = (d: number) => 0.58 * clamp(d / 1800) * sin(d / 1230);
export interface Wave { z: Zone; y: number; v: number; t: number; /** Since when the player has been riding it, and when it broke. */ up: number; broke: number }
/** Somebody on the wave. `s`: from the foam (0) to the very front of the slope (1). */
export interface Ride { s: number; t: number; trick: number; gulp: number; inside: number }

/** A mudbank that comes and goes: its shape at low tide. */
interface Bank { h: Hole; y1: number; lo: Float32Array; hi: Float32Array }
export interface Basin { z: Zone; w: number; was: number; at: number; banks: Bank[]; i0: number; lo: Float32Array; hi: Float32Array }
/** How much the pack changes from one race to the next, and how much rivals at the Egg keep to the player's own progress: those ahead, then those behind. */
const FORM = 0.5, HELD = 11, PULL = 4.5;

export class Marsh implements Act {
  readonly basins: Basin[]; readonly surf: Zone | null; readonly ball: Zone | null; readonly straws = new Map<Ent, Band>();
  wave: Wave | null = null; rides = new Map<Racer, Ride>();
  mood: Mood = 'grump'; /** The one before. */ past: Mood = 'grump'; moodT = -9; /** How full she is, from 0 to 1. */ full = 0.3;
  /** Germs brushed past in a row, right behind their tail, and when. Mudbanks swum over in a row. Dancers knocked over. */ wakes = 0; wakeT = -9; overs = 0; overT = -9; bowls = 0; bowlT = -9; tricks = 0;
  /** The player over a sunken mudbank: since where. */ private on: Bank | null = null; private from = 0;
  private passed = new Set<number>(); private dancers: Ent[] = []; private down = new Set<number>(); private arm = new Map<Racer, number>(); private wept = false; private open = false;
  constructor(readonly race: Race) {
    const L = race.level, own = L.zones.filter((z) => z.k === 'own');
    this.basins = own.filter((z) => z.n === TIDE || z.n === SNORE || z.n === MOODY).map((z) => { const i0 = Math.floor(z.y0 / DS), i1 = Math.ceil(z.y1 / DS); return { z, w: 0, was: 0, at: -1, i0, lo: L.lo.slice(i0, i1 + 1), hi: L.hi.slice(i0, i1 + 1), banks: L.holes.filter((h) => h.y0 >= z.y0 && h.y1 <= z.y1).map((h) => ({ h, y1: h.y1, lo: h.lo.slice(), hi: h.hi.slice() })) }; });
    this.surf = own.find((z) => z.n === SURF) ?? null; this.ball = own.find((z) => z.n === BALL) ?? null; if (this.ball) this.dancers = L.ents.filter((e) => e.k === 'bact' && e.y > this.ball!.y0 && e.y < this.ball!.y1);
    for (const e of L.ents) if (e.k === 'own' && e.a === STRAW) { // bends of its own, over the banks and all
      const y1 = e.y + e.b, n = Math.ceil(e.b / DS) + 1, xs = new Float32Array(n), to = L.cx(y1); for (let i = 0; i < n; i++) { const f = i / (n - 1); xs[i] = mix(e.x, to, smooth(f)) + sin(f * PI * 5) * 105 * sin(f * PI); } this.straws.set(e, { id: -1 - e.id, k: 'pipe', y0: e.y, y1, r: 46, xs, got: 0 });
    }
    const form = 1 + FORM * (Math.random() * 2 - 1); for (const r of race.racers) if (r.kind === 'bot') { r.ai.wrist *= form; r.ai.gap += (700 * (form - 1)) / FORM; } // some nights the whole pack is in a good mood
  }
  basin(y: number) { for (const b of this.basins) if (y >= b.z.y0 && y < b.z.y1) return b; return null; }
  private free(r: Racer) { return r.fin === null && r.dig <= 0 && !r.hop && !r.pipe && !r.gun && r.kind !== 'net'; }

  // ---------------------------------------------------------------- the water
  /** What the water of a basin will be at a given time: known in advance, except for the one that waits for the player. */
  waterAt(b: Basin, t: number) { const { z } = b; return z.n === SNORE ? snore(t) : z.n === MOODY ? dither(t) : b.at < 0 ? z.h : mix(z.h, z.v, smooth(clamp((t - b.at) / TURN))); }
  private flood(b: Basin, w: number) {
    if (abs(w - b.was) < 0.002 && b.was >= 0) return; b.was = w; const L = this.race.level, { z } = b, up = 1 - w;
    for (let i = 0; i < b.lo.length; i++) { const y = (b.i0 + i) * DS, o = z.x * w * smooth(clamp((y - z.y0) / 420)) * smooth(clamp((z.y1 - y) / 420)); L.lo[b.i0 + i] = b.lo[i] - o; L.hi[b.i0 + i] = b.hi[i] + o; }
    const k = clamp(up * 1.12 - 0.04); for (const q of b.banks) { q.h.y1 = k < 0.04 ? q.h.y0 - 1 : q.y1; for (let i = 0; i < q.lo.length; i++) { const m = (q.lo[i] + q.hi[i]) / 2, d = ((q.hi[i] - q.lo[i]) / 2) * k; q.h.lo[i] = m - d; q.h.hi[i] = m + d; } }
  }
  /** The sunken mudbank under this spot, if the water is high enough to swim over it. */
  shoal(x: number, y: number, t = this.race.t, slack = 6): Bank | null {
    const b = this.basin(y); if (!b || this.waterAt(b, t) < 0.62) return null; for (const q of b.banks) if (y > q.h.y0 + 30 && y < q.y1 - 30 && x > at(q.lo, y - q.h.y0) - slack && x < at(q.hi, y - q.h.y0) + slack) return q; return null;
  }

  step(dt: number) {
    const { race } = this, { me, t } = race;
    for (const b of this.basins) {
      if (b.z.n === TIDE && b.at < 0 && me.y > b.z.y0 + b.z.r && me.y < b.z.y1 && t > 0) { b.at = t; race.ev('mine:turn', me, b.z.v); }
      if (me.y > b.z.y0 - 3500 && me.y < b.z.y1 + 3000) { b.w = this.waterAt(b, t); this.flood(b, b.w); }
    }
    this.humour(dt); if (t <= 0) return; this.brush(); this.skim(); this.dance(); this.swell(dt);
    if (me.fin === null) for (const o of race.racers) if (o.kind === 'bot' && o.dig > 0 && o.fin === null) { // under the same moon: whoever is ahead is held back, whoever is behind is pulled along
      const was = this.arm.get(o) ?? o.dig, d = o.dig - was, top = Math.floor(was * 3 + 1) / 3 - 0.004; if (d > 0 && o.dig < top) o.dig = min(top, was + d * clamp(1 + (o.dig > me.dig ? HELD : PULL) * (me.dig - o.dig), 0.15, 2.4)); this.arm.set(o, o.dig);
    }
    const d = race.duel, weep = d.on && d.move === 'mash' && d.phase === 'act'; if (weep !== this.wept) { this.wept = weep; race.ev(weep ? 'mine:tears' : 'mine:dry', me); if (weep) for (const o of race.racers) if (o.bot && o.dig > 0 && o.fin === null) o.stun = max(o.stun, 0.5); }
  }
  /** What she is up to. */
  private humour(dt: number) {
    const { race } = this, { me, t } = race; let m = this.mood; const w = this.wave, b = this.basin(me.y), z = b?.z;
    if (me.dig > 0 || race.woke !== null) m = eggMood(race); else if (w && (!w.broke || t - w.broke < 1.5)) m = 'joy'; else if (z) m = z.n === SNORE ? 'sleep' : b!.w > 0.5 ? 'joy' : z.n === MOODY ? 'mad' : 'grump'; else if (this.ball && me.y > this.ball.y0 - 500 && me.y < this.ball.y1) m = 'joy'; else if (this.surf && me.y > this.surf.y0 - 1500 && me.y < this.surf.y0) m = 'mad'; else if (me.y > race.level.len - 5200) m = 'sleep';
    if (m !== this.mood) { this.past = this.mood; this.mood = m; this.moodT = t; race.ev('mine:mood', me, 0, m); }
    const to = z ? 0.12 + 0.88 * b!.w : m === 'joy' ? 1 : m === 'sleep' ? 0.9 : 0.3; this.full += (to - this.full) * (1 - exp(-3 * dt));
  }

  // ---------------------------------------------------------------- pleasures
  /** Right behind the tail of a germ: its wake pulls. */
  private brush() {
    const { race } = this, { me, t } = race; if (!this.free(me) || me.mega > 0) return;
    race.level.near(me.y - 90, me.y, (e) => {
      if (e.k !== 'bact' || !e.a || this.passed.has(e.id)) return; this.passed.add(e.id); const c = cos(t * e.b + e.ph), dir = sign(e.a * e.b * c), back = -dir * (me.x - entX(e, t)); if (abs(e.a * e.b * c) < 34 || me.inv > 0.6 || back < e.r * 0.5 || back > 128) return;
      this.wakes = t - this.wakeT < 6 ? this.wakes + 1 : 1; this.wakeT = t; race.gain(me, 0.07 + 0.025 * min(5, this.wakes)); me.boost = max(me.boost, 0.7); race.ev('mine:wake', me, this.wakes, '', entX(e, t), e.y);
    });
  }
  /** Over the mud, at high tide. */
  private skim() {
    const { race } = this, { me, t } = race, q = this.free(me) ? this.shoal(me.x, me.y) : null; if (q === this.on) return;
    if (this.on && me.y - this.from > 230) { this.overs = t - this.overT < 5 ? this.overs + 1 : 1; this.overT = t; race.gain(me, 0.1); me.boost = max(me.boost, 0.8); race.ev('mine:over', me, this.overs); }
    this.on = q; this.from = me.y; if (q) race.ev('mine:shoal', me);
  }
  get skimming() { return !!this.on; }
  private dance() {
    const { race } = this, { me, t } = race; if (!this.ball || me.y < this.ball.y0 - 200 || me.y > this.ball.y1 + 400) return; if (!this.open) { this.open = true; race.ev('mine:ball', me); }
    for (const e of this.dancers) if (e.dead && !this.down.has(e.id)) { this.down.add(e.id); if (me.mega <= 0 || abs(e.y - me.y) > 260) continue; for (const o of this.dancers) if (!o.dead && abs(o.y - e.y) < 5 && abs(entX(o, t) - entX(e, t)) < 300) o.dead = true; /* the whole row goes down with it */ this.bowls = t - this.bowlT < 1.6 ? this.bowls + 1 : 1; this.bowlT = t; me.mega = max(me.mega, 1); race.gain(me, 0.02); race.ev('mine:bowl', me, this.bowls, '', entX(e, t), e.y); }
  }

  // ---------------------------------------------------------------- the great wave
  private swell(dt: number) {
    const { race } = this, { me, t } = race, z = this.surf; if (!z) return; let w = this.wave;
    if (!w) { if (me.dig > 0 || me.y < z.y0 || me.y > z.y0 + 3000) return; w = this.wave = { z, y: me.y - 1900, v: 2300, t, up: 0, broke: 0 }; race.ev('mine:swell', me); }
    if (w.broke) return; w.v += ((w.up ? SWELL : max(SWELL + 500, me.v + 1150)) - w.v) * (1 - exp(-5 * dt)); w.y += w.v * dt;
    for (const r of race.racers) if (!this.rides.has(r) && this.free(r) && r.y < z.y1 - 300 && r.y < w.y + SLOPE * 0.62) {
      this.rides.set(r, { s: clamp((r.y - w.y) / SLOPE, 0.05, 0.6), t, trick: -9, gulp: t, inside: 0 }); r.brake = r.dash = r.stun = 0; r.strike = null; if (r === me) { w.up = t; race.freeze = 0.1; race.gain(r, 0.25); } race.ev('mine:lift', r);
    }
    if (w.y + SLOPE < z.y1) return; w.broke = t; // it breaks, and throws everybody as far as they had climbed
    for (const [r, q] of this.rides) { if (r.fin !== null || r.dig > 0) continue; const L = race.level, y1 = r.y + 1250 + 1150 * q.s, v = 1750, c = L.cx(y1), h = L.hw(y1) - 60, x1 = clamp(r.x - L.bend(r.y) + L.bend(y1), c - h, c + h); r.z = 0; r.twirl = 0; r.hop = { y0: r.y, y1, h: 190 + 90 * q.s, v, vx: (x1 - L.bend(y1) - (r.x - L.bend(r.y))) / ((y1 - r.y) / v), k: 'fly' }; r.boost = max(r.boost, 1 + q.s); race.gain(r, 0.15 + 0.25 * q.s); race.ev('mine:thrown', r, q.s); }
    this.rides.clear(); race.freeze = 0.08; race.ev('mine:break', me);
  }
  /** Where the moonbeam falls at this height. */
  beam(y: number) { const z = this.surf!, L = this.race.level; return L.cx(y) + L.hw(y) * beamAt(y - z.y0); }
  control(r: Racer, _dt: number, inp: Input): boolean {
    const q = this.rides.get(r); if (!q) return false; inp.still = 0;
    if (inp.moves.length) { if (this.race.t - q.trick > 0.75) { q.trick = this.race.t; q.s = min(1, q.s + 0.05); this.tricks++; r.twirl = 0.01; this.race.gain(r, 0.07); this.race.ev('mine:trick', r, this.tricks); } inp.moves = []; } return false;
  }
  carry(r: Racer, dt: number, k: number): boolean {
    const q = this.rides.get(r), w = this.wave; if (!q || !w) return false; const { race } = this, L = race.level, { me, t } = race, mine = r === me, off = abs(r.x - this.beam(r.y));
    if (off < BEAM) { q.inside += dt; q.s = min(1, q.s + dt * (0.13 + 0.16 * min(1, r.drive))); if (mine) race.gain(r, 0.12 * dt); } else { q.inside = 0; q.s = max(0, q.s - dt * (0.12 + 0.24 * min(1, (off - BEAM) / 200))); }
    if (r.bot) q.s += (0.1 + 0.2 * r.ai.skill + 0.6 * ((r.ai.nerve * 7.3) % 1) + 0.12 * sin(r.ai.wob * 0.9 + r.ai.kind) - q.s) * (1 - exp(-1.2 * dt));
    if (mine && q.s < 0.03 && t - q.gulp > 1.6) { q.gulp = t; race.ev('mine:gulp', r); }
    const y0 = r.y, want = w.y + 30 + q.s * (SLOPE - 40), a = (t - q.trick) / 0.6; r.y = min(w.z.y1, y0 + max(0, w.v * dt + clamp((want - y0) * (1 - exp(-4 * dt)), -900 * dt, 1300 * dt))); r.v += (w.v + 330 * q.s - r.v) * (1 - exp(-5 * dt)); r.z = a < 1 ? 60 * sin(PI * a) : 0; r.surf = max(r.surf, 0.1); r.inv = max(r.inv, 0.25); r.brake = 0;
    const flow = L.flow(r.x, y0) * (r.y - y0), side = 760 * dt * k * (r.st.handling / 8); r.x += flow; r.tx += flow; r.x += clamp((r.tx - r.x) * (1 - exp(-r.st.handling * dt)), -side, side); race.walls(r, dt);
    r.lean += (clamp((r.x - r.px) / dt / 520, -1, 1) - r.lean) * (1 - exp(-12 * dt)); r.px = r.x; race['collide'](r, dt); return true;
  }

  // ---------------------------------------------------------------- what the ground does
  ground(r: Racer) { return this.shoal(r.x, r.y) ? 1.32 : 1; }
  touch(r: Racer, e: Ent, dt: number) {
    if (e.a !== STRAW || !this.free(r) || this.rides.has(r)) return; const b = this.straws.get(e)!, dx = e.x - r.x; if (r.y < e.y && abs(dx) < 140) r.tx += clamp(dx, -420 * dt, 420 * dt); /* it is already sucking */ if (abs(r.x - bandX(b, max(e.y, r.y))) > b.r + 14 || r.y < e.y - 14 || r.y > e.y + 60) return; r.pipe = b; r.dash = r.brake = 0; r.strike = null; this.race.ev('mine:sip', r); if (r === this.race.me) this.race.ev('pipe', r);
  }
  scout(r: { x: number; y: number; v: number }, look: number, n: number, line: (i: number, y: number) => number, cost: number[]) {
    const { race } = this, t = race.t; if (this.rides.has(r as Racer)) { const y = r.y + 260; for (let i = 0; i < n; i++) cost[i] += min(2, max(0, abs(line(i, y) - this.beam(y) - ((r as Racer).bot ? 170 * sin((r as Racer).ai.nerve * 40) : 0)) - 50) / 110); return; }
    if (this.basin(r.y + 200)) for (const d of [170, 360]) { const y = r.y + d; for (let i = 0; i < n; i++) if (this.shoal(line(i, y), y, t + d / max(200, r.v), -10)) cost[i] -= 0.45; }
    race.level.near(r.y, r.y + look, (e) => { if (e.k === 'own' && e.a === STRAW) for (let i = 0; i < n; i++) cost[i] += abs(line(i, e.y) - e.x) < 34 ? -1.6 : 0.3; });
  }
  /** Showing off costs nothing up there. */
  hand(inp: Input, sk: Hand, dt: number, rng: () => number): boolean { if (this.rides.has(this.race.me) && rng() < dt * (0.9 - sk.react)) inp.moves.push('dash'); return false; }
}

/** The face she pulls while she is being dug into: each of her moves comes from one of her moods. */
export function eggMood(race: Race): Mood {
  const d = race.duel, me = race.me; if (race.woke === null) return 'sleep'; if (me.fin !== null) return me.rank === 1 ? 'love' : 'joy'; if (!d.on) return 'mad';
  if (d.result === 'lost' && d.since < 1.4) return 'joy'; if (d.result === 'won' && d.since < (d.move ? 0.3 : 0.9)) return 'oops';
  switch (d.move) { case 'blow': return 'grump'; case 'beat': return 'joy'; case 'goL': case 'goR': return 'mad'; case 'mash': return 'sad'; case 'up': case 'upL': case 'upR': return 'oops'; }
  return (['grump', 'joy', 'mad'] as const)[d.heat];
}

// ------------------------------------------------------------------ the track
const look = (id: string, dark: boolean, [bg, bg2, deco, deco2, wall, wall2, line, accent, danger, danger2, soft]: string[]): Look => ({ id: 's4.' + id, dark, bg, bg2, deco, deco2, wall, wall2, line, accent, danger, danger2, soft });
/** Four lights: a moonlit night, the ball, the bottom of the sea once it has gone, and daybreak. */
const NIGHT = look('night', true, ['#14425c', '#10374e', '#1f5f78', '#348a96', '#a8c94a', '#86a834', '#0a1c2e', '#ffd166', '#ff6f91', '#ffd0dc', '#d6fff2']);
const PARTY = look('party', true, ['#43309a', '#372584', '#5f4bc2', '#8f78ea', '#c9e65a', '#a5c83e', '#170f38', '#ffe45c', '#ff7a5c', '#ffd8cc', '#d9c8ff']);
const SEABED = look('seabed', true, ['#866b94', '#785e87', '#6f5580', '#ac90b6', '#ffdb8f', '#f2c063', '#2a1530', '#ffe45c', '#ff6f91', '#ffd0dc', '#d6fff2']);
const DAWN = look('dawn', false, ['#ffcdbb', '#ffbaa8', '#ffa39c', '#ffe3b8', '#7a43c9', '#5c2ba6', '#20123f', '#ff8a3c', '#e8447a', '#ffc4d8', '#8fe3ff']);

function lay(t: Tale) {
  const flow = (g: G, r: number, a = 0, n = 1, from = 30, to = g.room - 30) => g.band('flow', from, to, r, weave(a, n)), light = (l: Look) => t.zone('mood', t.y, t.y + 60, { look: l });
  /** Germs in step with each other, `n` of them side by side. */
  const dancers = (g: G, dy: number, n: number, speed: number, ph: number, reach = 0.24) => { for (let i = 0; i < n; i++) one(g, 'bact', n < 2 ? 0 : -0.7 + (1.4 * i) / (n - 1), dy, 22, g.f.h(g.y + dy) * reach, speed, ph); };
  // Dusk. Something moves, all by itself, with room all around. Then two of them, and something to be brave with.
  t.bare(420, 235); t.part(240, 2500, (g) => { rings(g, [0.35, -0.35], 180, 330); cross(g, 'bact', 1150, 0.55, 0.8); rings(g, [0], 1560, 0); cross(g, 'bact', 2150, 0.55, 0.9, 1.6); });
  t.curve(260, 200, 1900, (g) => { flow(g, 52, 0.42, 1.2); g.give('shield', 0.75, 1250); }); t.part(235, 1700, (g) => { cross(g, 'bact', 420, 0.55, 0.95, 0); cross(g, 'bact', 760, 0.55, 0.95, PI); letters(g, [0, 1050]); cross(g, 'bact', 1420, 0.6, 1); });
  // High tide: the largest lake there is, and sunken banks to skim over. Then the moon takes offence, and the lake turns into a maze.
  let a = t.part(400, 3500, (g) => { flow(g, 74, 0.45, 1.4, 100, 2500); g.isle(-0.55, 900, 300, 62); g.isle(0.55, 1500, 300, 62); g.isle(-0.5, 2250, 300, 62); g.isle(0.1, 2950, 260, 62); rings(g, [0.05, -0.1, 0.1], 500, 800); });
  t.web(400, [
    { len: 1300, veins: [{ f: (g, l) => { letters(g, [0, l * 0.3]); one(g, 'spike', 0.42, l * 0.72, 15); } }, { w: 0.9, f: (g, l) => { flow(g, 46, 0, 1, 0, l); } }, { w: 1.2, f: (g, l) => { cross(g, 'bact', l * 0.45, 0.5, 1.1); one(g, 'bumper', -0.4, l * 0.9, 24); } }, { w: 0.9, f: (g, l) => { g.band('rail', 0, l, 22, weave(0.2, 1)); } }] },
    { len: 1300, veins: [{ w: 1.1, f: (g, l) => { one(g, 'acid', -0.35, l * 0.25, 46, 60); one(g, 'acid', 0.35, l * 0.7, 46, 60); letters(g, [0.6, l * 0.28]); } }, { w: 0.7, f: (g, l) => flow(g, 42, 0, 1, 0, l) }, { w: 1.2, f: (g, l) => { row(g, 'bubble', [-0.3, 0.3, -0.3], l * 0.2, l * 0.28, 28); } }] },
    { len: 1000, veins: [{ f: (g, l) => rings(g, [0], l * 0.5, 0) }, { f: (g, l) => one(g, 'spike', 0.55, l * 0.5, 14) }, { f: (g, l) => { flow(g, 42, 0, 1, 0, l); } }, { f: (g, l) => kids(g, 0, l * 0.2, 4) }, { f: (g, l) => one(g, 'acid', 0.5, l * 0.6, 34, 60) }] },
  ], { gap: 380, wall: 42, bend: 220 }); t.own(TIDE, a - 700, t.y + 60, { h: 1, v: 0, r: 3650, x: 200 });
  // The last trickle of water: hardly room for one, and nothing but speed.
  t.mood(1); t.curve(330, 86, 1500, (g) => flow(g, 48)); t.curve(-420, 80, 1500, (g) => flow(g, 46)); t.curve(260, 92, 1100, (g) => { flow(g, 48); });
  // She has dropped off. The water comes and goes with her snores: over the banks when they are under, round them when they are not. Germs sleep too.
  light(NIGHT); a = t.part(310, 5200, (g) => {
    g.isle(0, 640, 330, 118); g.isle(-0.42, 1620, 330, 96); g.isle(0.42, 1980, 330, 96); g.isle(0, 2960, 360, 128); g.isle(0.42, 3900, 330, 96); g.isle(-0.42, 4200, 330, 96);
    for (const [u, dy] of [[0, 1180], [0.1, 1400], [-0.1, 2470], [0.12, 2690], [0, 3440]] as const) one(g, 'bact', u, dy, 22); letters(g, [0.82, 640], [-0.82, 2960]); rings(g, [0], 4800, 0);
  }); t.own(SNORE, a - 300, t.y + 40, { x: 110 });
  // Three ways across: a straw somebody left in there, puddles with letters among them, or a thread to follow.
  t.cut(480, 1700, [
    { k: 'pipe', n: ['La paille', 'The straw'], h: 165, f: (g, len) => { mine(g, STRAW, 0, 260, 46, len + 420); one(g, 'ring', 0, 60, 40); } },
    { k: 'letters', h: 175, f: (g, len) => { for (let i = 0; 260 + i * 560 < len - 60; i++) { one(g, 'acid', i % 2 ? 0.48 : -0.48, 260 + i * 560, 74, 64); if (i < 2) letters(g, [i % 2 ? 0.6 : -0.6, 520 + i * 560]); } } },
    { k: 'turbo', h: 165, f: (g, len) => { g.band('rail', 60, len - 60, 24, (q) => 0.42 * sin((q * len) / 260)); cross(g, 'bact', len * 0.5, 0.5, 0.9); } },
  ], -240);
  // Four ditches, high walls, no way over. Then she sees the funny side, and up it all goes.
  a = t.web(340, [{ len: 2300, veins: [{ f: (g, l) => { row(g, 'spike', [0.5, -0.5], 380, 400, 14); rings(g, [0], l - 200, 0); } }, { f: (g) => { flow(g, 44, 0, 1, 0, 800); } }, { f: (g) => { cross(g, 'bact', 420, 0.4, 1.2); } }, { f: (g) => { one(g, 'acid', 0.4, 420, 38, 60); letters(g, [-0.5, 430]); } }] }], { gap: 320, wall: 52 });
  t.part(340, 2300, (g) => { g.isle(0, 500, 340, 66); g.isle(-0.5, 1250, 340, 66); g.isle(0.5, 1250, 340, 66); g.isle(0, 2000, 260, 66); }); t.own(TIDE, a - 200, t.y + 40, { h: 0, v: 1, r: 1500, x: 210 });
  // Five letters in a row: a giant arrives at the ball of the full moon. Everybody dances in step.
  light(PARTY); t.curve(260, 104, 1700, (g) => { letters(g, [0, 250], [0, 560], [0, 870], [0, 1180], [0, 1490]); });
  a = t.part(430, 4700, (g) => { dancers(g, 300, 4, 1.5, 0); for (let i = 0; i < 12; i++) dancers(g, 680 + i * 330, i % 2 ? 4 : 5, 1.5, (i % 4) * (PI / 2), 0.17); }); t.own(BALL, a - 60, t.y);
  // The sea goes out. Not a sound. Then everything it had comes back at once.
  t.part(235, 1700, (g) => { rings(g, [0], 250, 0); picket(g, 1100); }); light(SEABED);
  a = t.part(450, 13400, (g) => { for (let i = 0; i < 12; i++) { const d = 2500 + i * 880; one(g, 'ring', beamAt(d), d, 46); } for (const d of [4200, 8000, 11200]) letters(g, [-0.72 * sign(beamAt(d)), d]); }); t.own(SURF, a, t.y);
  t.part(430, 2500, (g) => { t.bulls(g, 1000, [-0.6, 0, 0.6], 92); t.bulls(g, 1550, [-0.35, 0.35], 92); t.bulls(g, 2050, [-0.6, 0, 0.6], 92); });
  // What is left of the marsh, and a moon that cannot make up her mind.
  light(NIGHT); a = t.web(400, [
    { len: 1350, veins: [{ f: (g, l) => { flow(g, 46, 0, 1, 0, l * 0.6); one(g, 'spike', 0.4, l * 0.85, 15); } }, { w: 1.2, f: (g, l) => { cross(g, 'bact', l * 0.3, 0.5, 1.3); cross(g, 'bact', l * 0.75, 0.5, 1.3, 2); } }, { f: (g, l) => { one(g, 'acid', -0.4, l * 0.3, 44, 70); letters(g, [0.5, l * 0.32]); rings(g, [0], l * 0.8, 0); } }] },
    { len: 1350, veins: [{ f: (g, l) => { rings(g, [0], l * 0.3, 0); one(g, 'spike', -0.45, l * 0.65, 15); } }, { f: (g, l) => { g.band('rail', 0, l, 22, weave(0.3, 1.4)); } }, { f: (g, l) => { row(g, 'bumper', [-0.3, 0.3], l * 0.3, l * 0.4, 24); } }, { w: 0.8, f: (g, l) => flow(g, 42, 0, 1, 0, l) }] },
  ], { gap: 400, wall: 84, bend: -260 }); t.own(MOODY, a - 200, t.y + 40, { x: 150 });
  t.part(235, 1900, (g) => { rings(g, [0], 250, 0); picket(g, 1200); });
  // The exam: germs in a bend that gets tighter, with urchins to lean on.
  t.curve(-320, 200, 2350, (g) => { g.give('shield', 0, 150); for (let i = 0; i < 5; i++) { cross(g, 'bact', 520 + i * 400, 0.5, 1.15 + i * 0.05, i * 2.2); if (i % 2) one(g, 'spike', i % 4 === 1 ? 0.86 : -0.86, 520 + i * 400, 16); } });
  // Day breaks. The moon comes down to the water, straight ahead.
  light(DAWN); t.curve(300, 90, 1500, (g) => flow(g, 48)); t.part(260, 1500, (g) => { flow(g, 70); rings(g, [0, 0], 400, 600); }); t.done();
}

const sigh = (n = 1.6): Step => ({ m: 'blow', n, w: 1.15 }), laugh = (n = 3): Step => ({ m: 'beat', n }), tears = (n = 15): Step => ({ m: 'mash', n, t: 3.6, w: 1.2 });
export const marsh: Chapter = {
  name: ['Le Marais Mal Luné', 'The Moody Marsh'], line: ['Quelque chose a bougé.', 'Something moved.'], news: ['bact', 'shield', 'acid'],
  theme: 1, len: 84800, diff: 0.18, egg: 'plain', shell: 1.35,
  host: { n: ['L’Ovule Lunatique', 'The Moonstruck Egg'], say: [['Je ne boude pas.', 'I am not sulking.'], ['Si. Je boude.', 'Yes. I am sulking.'], ['Vous me suiviez depuis le début ?', 'You followed me all this way?'], ['Tout va bien. TOUT VA BIEN !', 'I am fine. I AM FINE!']] },
  how: ['Regarde sa tête : elle change d’humeur avant de frapper.', 'Watch the face: the mood changes before each move.'],
  fight: { first: 1.7, gain: 0.62, layers: [
    { calm: [1.7, 2.2], combos: [['goL', 'goR'], [laugh(), 'up'], [sigh(), 'up']] },
    { calm: [1.5, 1.9], combos: [[laugh(), 'goL', 'upR'], [sigh(), laugh(2)], ['goR', 'goL', 'up'], [sigh(1.4), 'goR', 'upL']] },
    { calm: [1.3, 1.7], pace: 0.93, combos: [[tears(), 'up'], ['goL', laugh(), 'goR'], [sigh(1.3), tears(12), 'upL'], ['goR', 'goL', 'upR'], [laugh(2), tears(12)]] },
  ], words: { beat: ['RIS AVEC !', 'LAUGH ALONG!'], blow: ['GROS SOUPIR !', 'BIG SIGH!'], mash: ['NAGE !!', 'SWIM!!'], goL: ['VAGUE !', 'WAVE!'], goR: ['VAGUE !', 'WAVE!'] } },
  foes: { n: 8, hard: 0.3, gap: [-1700, 1500], wrist: [8, 12.4], tie: 1, pace: 0 },
  poster: 'bact', toys: WILD, lay, act: (race) => new Marsh(race),
};
