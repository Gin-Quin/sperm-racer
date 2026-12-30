// 3. The Bouncy Snack. A birthday tea for somebody who is due in nine months: everything on the table bounces, and every good bounce sends you higher than the last one.
import type { Act } from '../acts';
import type { Step } from '../boss';
import type { G } from '../generate';
import { at, DS, type Ent, type Zone } from '../level';
import type { Race, Racer } from '../race';
import { SOFT, letters, mine, one, rings, row, weave, type Chapter, type Tale } from './kit';

/** Things of this level: a cake to bounce on (`b`: which one, `ph`: how far it sways), a sugared almond in the air (`b`: how high), a marshmallow for a giant. */
export const TREAT = 1, ALMOND = 2, PUFF = 3;
/** Its zones: the straw, its very end, the tablecloth one bounces across, the top of the wedding cake, the buffet, the giant flan, the whole table seen from the sky, the slide of whipped cream, the invitation. */
export const STRAW = 1, SPIT = 2, CLOTH = 3, LOFT = 4, BUFFET = 5, FLAN = 6, TABLE = 7, CREAM = 8, CARD = 9;
/** Floors: how high and how far each of them goes. Beside a cake, it all starts again from the ground floor. */
export const TOP = 8, HIGH = [82, 125, 175, 230, 290, 355, 420, 485, 550], far = (n: number) => 540 + 140 * n;
/** The floor it takes to reach the top of the wedding cake (with a landing right in the middle), and how high that is. */
export const FINE = 7, DECK = 150;
/** The giant flan: how long each bounce of the whole pack lasts, how high it goes, and the great leap that follows. */
export const LAST = [0.95, 1.2, 1.5], SOAR = [190, 370, 640], LEAP = 5600, SKY = 620; const PARTY = LAST.reduce((a, b) => a + b, 0);
/** How close to the middle a landing has to be, as a share of the cake. */
const HEART = 0.42, EXACT = 0.28;
export const treatX = (e: Ent, t: number) => e.x + (e.ph ? Math.sin(t * 1.15 + e.id) * e.ph : 0);

/** A tablecloth covered with cakes: whoever comes down on one goes up again. */
function cloth(t: Tale, h: number, rows: number, step: number, r: number, sway: number, tail: number) {
  const y0 = t.part(h, 420 + rows * step + tail, (g) => {
    for (let i = 0; i < rows; i++) (i % 3 === 0 ? [-0.74, -0.25, 0.25, 0.74] : i % 3 === 1 ? [-0.5, 0, 0.5] : [-0.8, -0.3, 0.2, 0.68]).forEach((u, k) => mine(g, TREAT, u, 420 + i * step, r + ((i + k) % 3) * 7, (i * 2 + k) % 5, sway && i > 2 ? sway : 0));
  }); t.own(CLOTH, y0 + 60, y0 + 420 + (rows - 1) * step + 40, { h: step });
}

function lay(t: Tale) {
  // An invitation the size of a car park. Then lemonade.
  t.own(CARD, 200, 1500); t.bare(1050, 250);
  t.part(250, 1500, (g) => row(g, 'bubble', [-0.35, 0.35, 0], 100, 520, 44));
  // Within reach of one another: the first flick calls for the next.
  t.part(260, 1700, (g) => { row(g, 'bubble', [-0.42, -0.18, 0.08, 0.32, 0.08, -0.18], 160, 230, 40); });
  t.part(290, 1750, (g) => { row(g, 'bumper', [-0.5, 0.5, -0.5, 0.5], 200, 330, 38); one(g, 'bubble', 0, 1500, 40); });

  // Up the straw. There is room for one and a half.
  t.grow(92); const sip = t.y; for (const d of [230, -330, 260]) { t.bend2(d, 900); t.part(92, 960, (g) => g.band('flow', 0, 960, 70, () => 0)); } t.own(STRAW, sip - 120, t.y); t.own(SPIT, t.y, t.y + 90);
  // Three trampolines nobody can miss, to get the idea. Then the whole tablecloth.
  t.part(300, 1750, (g) => { t.tramps(g, 1000, [-0.62, 0, 0.62], 700, 120, 62); });
  cloth(t, 520, 27, 290, 66, 0, 200);

  // The wedding cake stands in the way. Left, right… or over the top.
  t.cut(560, 1500, [
    { k: 'letters', h: 190, n: ['Bonbons', 'Sweets'], f: (g, len) => { for (let i = 0; 120 + i * 330 < len - 300; i++) one(g, 'bumper', i % 2 ? 0.5 : -0.5, 120 + i * 330, 36); letters(g, [0, len * 0.35], [0, len * 0.7]); } },
    { k: 'turbo', h: 170, n: ['Toboggan', 'Slide'], f: (g, len) => { g.band('flow', 0, len, 80, weave(0.3, 1.5)); rings(g, [0.25, -0.25, 0], len * 0.2, len * 0.28); } },
  ], 160);
  { const f = t.l.forks[0], y0 = Math.ceil((f.y + 720) / DS) * DS, y1 = Math.floor((f.end - 720) / DS) * DS, xs = new Float32Array((y1 - y0) / DS + 1); for (let i = 0; i < xs.length; i++) xs[i] = t.bend(y0 + i * DS); t.own(LOFT, y0, y1, { lanes: [{ xs, v: 0, gap: 0, seed: 0, ramps: 0 }] });
    for (let i = 0; 260 + i * 150 < y1 - y0; i++) { const y = y0 + 260 + i * 150; t.l.add('own', t.bend(y) + 44 * Math.sin(i * 0.75), y, 20, ALMOND, DECK + 20, 0, 0, 0); } }

  // Four letters in a row, and right behind them a room full of things to walk through.
  let a = t.y; t.part(300, 1000, (g) => letters(g, [0, 250], [0, 400], [0, 550], [0, 700])); t.part(500, 4300, (g) => { for (let i = 0; i < 15; i++) for (const u of i % 2 ? [-0.82, -0.42, 0, 0.42, 0.82] : [-0.62, -0.2, 0.2, 0.62]) mine(g, PUFF, u + 0.05 * Math.sin(i * 2.3), 160 + i * 272, 44, (i * 3 + Math.round((u + 1) * 7)) % 4); }); t.own(BUFFET, a, t.y);

  // All the way down the whipped cream.
  a = t.y; t.curve(480, 300, 2100, (g) => { g.band('flow', 40, 2100, 130, weave(0.25, 0.6)); rings(g, [0.2, 0.3], 600, 640); }); t.curve(-560, 300, 2300, (g) => { g.band('flow', 0, 2250, 130, weave(-0.25, 0.6)); rings(g, [-0.25, -0.2, 0.1], 500, 600); }); t.own(CREAM, a, t.y);

  // Candles are lit. The cakes are bigger, and they have started to dance.
  t.mood(1); t.bare(500, 300); cloth(t, 540, 21, 330, 78, 46, 60);
  // THE flan, from bank to bank. Everybody on it at once.
  t.grow(600); const y = t.y; t.part(600, 1250, () => {}); t.own(FLAN, y, y + 1250, { r: 560 });
  t.part(600, LEAP - 900, () => {}); t.own(TABLE, y + 1250, t.y); t.part(430, 700, (g) => {
    t.bulls(g, 200, [-0.55, 0, 0.55], 86); const y0 = y + 330 + 170 * LAST.length, y1 = g.y + 200;
    for (const [k, s] of [-1, 1, 0].entries()) for (let i = 0; i < 7; i++) { const p = 0.16 + k * 0.26 + i * 0.027, yy = y0 + p * (y1 - y0); t.l.add('own', t.bend(yy) + s * 150 + 60 * Math.sin(i * 0.8), yy, 26, ALMOND, 4 * SKY * p * (1 - p), 0, 0, 0); }
  });
  // Down in the cream, and all the way to whoever ate everything.
  a = t.y - 500; t.curve(-420, 320, 2100, (g) => { g.band('flow', 0, 2100, 140, weave(0.2, 0.6)); rings(g, [0.2, 0.25, 0], 400, 560); }); t.curve(380, 300, 1700, (g) => { g.band('flow', 0, 1700, 130, weave(-0.2, 0.5)); rings(g, [-0.2, 0], 400, 700); }); t.own(CREAM, a, t.y);
  t.done();
}

export interface Splat { x: number; y: number; t: number; /** Floor reached: 0 beside a cake. */ n: number; fine: boolean }
export class Snack implements Act {
  readonly own: Zone[]; private rows: { y: number; l: Ent[] }[] = []; private almonds: Ent[]; private here: Zone | null = null;
  /** Which floor everybody is on, and where the last landings were (for the pictures). */ readonly floors = new Map<Racer, number>(); splats: Splat[] = []; /** The best floor of the race. */ best = 0;
  /** Up on the wedding cake. */ readonly deck = new Map<Racer, boolean>(); up = -9;
  /** Marshmallows burst in a row, and almonds caught in a row. */ burst = 0; sweet = 0;
  /** On the flan: who is there and since when. `start`: when the player landed on it, `flops`: every time the pack came down, `flown`: when they all took off. */
  readonly guests = new Map<Racer, { since: number; side: number; k: number }>(); start: number | null = null; flops: { x: number; y: number; t: number; big: number }[] = []; flown = -9; hearts = 0; readonly flan: Zone; readonly table: Zone; /** Where everybody comes down after the great leap. */ readonly land: number; /** The row that leads to the top of the wedding cake. */ readonly lift: number;
  constructor(readonly race: Race) {
    const L = race.level, by = new Map<number, Ent[]>(); this.own = L.zones.filter((z) => z.k === 'own'); this.flan = this.own.find((z) => z.n === FLAN)!; this.table = this.own.find((z) => z.n === TABLE)!; this.land = L.ents.find((e) => e.k === 'bull')!.y;
    const first = this.own.find((z) => z.n === CLOTH)!; for (const e of L.ents) if (e.k === 'own' && e.a === TREAT) by.set(e.y, [...(by.get(e.y) ?? []), e]); this.rows = [...by].map(([y, l]) => ({ y, l })).sort((a, b) => a.y - b.y); this.lift = this.rows.filter((q) => q.y <= first.y1).at(-1)!.y; this.almonds = L.ents.filter((e) => e.k === 'own' && e.a === ALMOND).sort((a, b) => a.y - b.y);
  }
  zone(y: number, n?: number) { for (const z of this.own) if (y >= z.y0 && y < z.y1 && (!n || z.n === n)) return z; return null; }
  /** Row the racer is coming down on, or the next one. */
  target(r: { y: number; hop?: Racer['hop'] }) { const y = r.hop ? r.hop.y1 - 2 : r.y + 40; return this.rows.find((q) => q.y > y) ?? null; }
  /** Where the middle of the flan is, for the next landing: it wanders a little. */
  heart(t: number) { const z = this.flan, k = this.start === null ? 0 : this.beat(t).k, y = this.spotY(k + 1); return [this.race.level.cx(y) + [0, 170, -190, 60][Math.min(3, k)], y, z.r] as const; }
  private spotY(k: number) { return this.flan.y0 + 330 + 170 * k; }
  /** Which bounce of the pack is under way, and how far it is. */
  beat(t: number) { let q = t - (this.start ?? t), k = 0; while (k < LAST.length && q >= LAST[k]) q -= LAST[k++]; return { k, f: k < LAST.length ? q / LAST[k] : 0 }; }

  step() {
    const { race } = this, { me, t } = race; if (t <= 0) return; const z = me.dig > 0 ? null : this.zone(me.y);
    if (z !== this.here) { this.here = z; if (z) race.ev('mine:enter', me, z.n); }
    for (const r of race.racers) if (r.kind !== 'net' && r.fin === null && r.dig <= 0) this.hop(r);
    if (this.start !== null && t - this.start > PARTY && this.flown < 0) { this.flown = t; race.ev('mine:leap', me, this.hearts); for (const r of [...this.guests.keys()]) this.fly(r); }
    while (this.almonds.length && me.y > this.almonds[0].y) { const e = this.almonds.shift()!, dx = Math.abs(me.x - e.x); if (me.y - e.y > 200 || Math.abs(me.z - e.b) > 130) { this.sweet = 0; continue; } if (dx < 52) { e.dead = true; this.sweet++; race.gain(me, 0.035); me.boost = Math.max(me.boost, 0.5); race.ev('mine:almond', me, this.sweet, '', e.x, e.y); } else this.sweet = 0; }
  }
  /** On the tablecloth, nobody ever stops bouncing. */
  private hop(r: Racer) {
    if (r.hop || r.pipe || r.strike || r.gun || r.gulp > 0 || this.guests.has(r) || this.deck.has(r)) return;
    const { race } = this, { me, t } = race, z = this.zone(r.y), mine = r === me; if (!z) { this.floors.delete(r); return; }
    if (z.n === FLAN) { this.board(r); return; }
    if (z.n === SPIT) { r.brake = r.dash = 0; r.hop = { y0: r.y, y1: z.y0 + 760, h: 170, v: 1150, vx: 0, k: 'ramp' }; race.ev('mine:spit', r); return; }
    if (z.n !== CLOTH) { this.floors.delete(r); return; }
    const was = this.floors.get(r), at0 = this.rows.find((q) => Math.abs(q.y - r.y) < 60 && q.y >= z.y0 && q.y <= z.y1), e = at0?.l.reduce((a, b) => (Math.abs(treatX(b, t) - r.x) < Math.abs(treatX(a, t) - r.x) ? b : a)), off = e ? Math.abs(treatX(e, t) - r.x) : 999, ok = !!e && off < e.r + 16, fine = ok && off < e!.r * HEART;
    const n = was === undefined || !ok ? 0 : Math.min(r.bot ? 7 : TOP, was + (fine ? 2 : 1)); this.floors.set(r, n); r.brake = r.dash = 0; r.z = 0;
    if (ok) e!.tt = t; if (mine) { this.best = Math.max(this.best, n); this.splats = this.splats.filter((q) => t - q.t < 1.6); this.splats.push({ x: r.x, y: r.y, t, n, fine }); if (was !== undefined) { if (ok) { race.gain(r, 0.045 + (fine ? 0.05 : 0) + 0.008 * n); race.ev('mine:bounce', r, n, fine ? 'fine' : ''); } else race.ev('mine:cloth', r, was); } }
    // As far as this floor goes: the row there, or whatever comes after the tablecloth.
    const want = r.y + far(n), next = this.rows.find((q) => q.y >= want - this.gap(z) * 0.5 && q.y <= z.y1); let y1 = next?.y ?? 0, h = HIGH[n];
    if (!next) {
      const loft = this.own.find((q) => q.n === LOFT && q.y0 > z.y1 && q.y0 < z.y1 + 3200), last = this.rows.filter((q) => q.y <= z.y1).at(-1)!;
      if (last.y > r.y + 330) y1 = last.y; // one more, on the last row
      else if (loft && mine && off < e!.r * EXACT && n >= FINE) { y1 = r.y + (loft.y0 + 40 - r.y) / 0.925; h = HIGH[TOP]; this.deck.set(r, false); this.up = t; race.ev('mine:up', r, n); }
      else y1 = this.flan.y0 > z.y1 && this.flan.y0 < z.y1 + 1200 ? this.flan.y0 + 330 : z.y1 + Math.min(700, 300 + 60 * n);
    }
    const bot = r.bot ? this.together(r) * 0.98 : 1;
    r.hop = { y0: r.y, y1, h, v: (950 + 72 * n + 42 * Math.min(3, r.rush)) * bot, vx: 0, k: 'ramp' };
  }
  /** This is a party: whoever is left behind hurries up, whoever runs ahead takes their time. */
  private together(r: Racer) { const d = r.y - this.race.me.y - r.ai.gap; return (d > 0 ? Math.max(0.8, 1 - d / 5000) : Math.min(1.45, 1 - d / 2600)) * (this.start !== null && this.flown < 0 ? 1.25 : 1); }
  private gap(z: Zone) { return z.h; }

  // ---------------------------------------------------------------- the giant flan
  private board(r: Racer) {
    const { race } = this, { me, t } = race; if (this.flown > 0) { this.guests.set(r, { since: t, side: 0, k: 0 }); this.fly(r); return; }
    this.guests.set(r, { since: t, side: ((race.racers.indexOf(r) * 0.618) % 1) * 2 - 1, k: 0 }); r.brake = r.dash = 0; r.strike = null; r.hop = { y0: r.y, y1: this.flan.y1, h: 0, v: 300, vx: 0, k: 'ramp' };
    if (r === me) { this.start = t; race.ev('mine:flan', r); } if (r === me) this.flop(r, 1); }
  private flop(r: Racer, big: number) { const { t } = this.race; this.flops = this.flops.filter((q) => t - q.t < 2.4); this.flops.push({ x: r.x, y: r.y, t, big }); }
  private fly(r: Racer) {
    const mine = r === this.race.me, i = this.race.racers.indexOf(r); this.guests.delete(r); r.z = 0; const y1 = this.land;
    r.hop = { y0: r.y, y1, h: SKY + (mine ? 25 * this.hearts : -40 + ((i * 53) % 90)), v: ((y1 - r.y) / LEAP) * (mine ? 1800 + 75 * this.hearts : 1790 + ((i * 37) % 11) * 14), vx: 0, k: 'fly' }; r.boost = Math.max(r.boost, 1);
  }
  carry(r: Racer, dt: number, k: number): boolean {
    const { race } = this, { me, t, level: L } = race;
    const steer = (lo: number, hi: number, grip = r.st.handling) => { const side = 640 * dt * k * (grip / 8); r.tx = Math.max(lo, Math.min(hi, r.tx)); r.x = Math.max(lo, Math.min(hi, r.x + Math.max(-side, Math.min(side, (r.tx - r.x) * (1 - Math.exp(-grip * dt)))))); r.lean += (Math.max(-1, Math.min(1, (r.x - r.px) / dt / 520)) - r.lean) * (1 - Math.exp(-12 * dt)); r.px = r.x; };
    if (this.deck.has(r)) { // along the top of the wedding cake
      const z = this.own.find((q) => q.n === LOFT)!; if (!this.deck.get(r)) { if (r.hop && r.y < z.y0 + 40) return false; this.deck.set(r, true); r.hop = { y0: r.y, y1: z.y1, h: 0, v: 1400, vx: 0, k: 'ramp' }; race.ev('mine:deck', r); }
      const c = (y: number) => at(z.lanes[0].xs, Math.max(0, Math.min(z.y1 - z.y0, y - z.y0))), y0 = r.y; r.v = 1320 + 60 * Math.min(4, r.rush); r.y += r.v * dt; r.z += (DECK - r.z) * Math.min(1, 14 * dt); const d = c(r.y) - c(y0); r.x += d; r.tx += d; steer(c(r.y) - 74, c(r.y) + 74); race.gain(r, 0.05 * dt);
      if (r.y >= z.y1) { this.deck.delete(r); const y1 = L.forks[0].end + 420; r.hop = { y0: r.y - (y1 - r.y) * 0.18, y1, h: 270, v: 1500, vx: 0, k: 'ramp' }; race.gain(r, 0.2); r.boost = 1.4; race.ev('mine:down', r); } return true;
    }
    const q = this.guests.get(r); if (!q) return false; const w = 330, c = L.cx(r.y); let y = this.spotY(0), z = 0;
    if (this.start === null) { const f = ((t + q.side) / 0.8) % 1; z = 4 * 95 * f * (1 - f); y = this.spotY(0) - 60 + 70 * q.side; if (r.bot) r.tx = c + q.side * w; if (t - q.since > 7 && me.y < this.flan.y0 - 2200) { this.fly(r); return true; } } // they wait for the others, up to a point
    else {
      const b = this.beat(t); if (b.k >= LAST.length) return true; if (b.k !== q.k) { q.k = b.k; if (r === me) { const [hx] = this.heart(t - LAST[b.k - 1] * 0.5), ok = Math.abs(r.x - hx) < 95; if (ok) this.hearts++; race.gain(r, ok ? 0.12 : 0.05); this.flop(r, 1 + b.k * 0.5); race.ev('mine:flop', r, b.k, ok ? 'fine' : ''); } else this.flops.push({ x: r.x, y: r.y, t, big: 0.35 }); }
      z = 4 * SOAR[b.k] * b.f * (1 - b.f) * (r === me ? 1 : 0.72 + 0.26 * Math.abs(q.side)); y = this.spotY(b.k + b.f) + (r === me ? 0 : 90 * Math.sin(q.side * 9)); if (r.bot) r.tx = c + (0.35 + 0.65 * Math.abs(q.side)) * Math.sign(q.side || 1) * w;
    }
    const zz = r.z; r.z += (z - r.z) * Math.min(1, (r === me ? 40 : 16) * dt); r.v = Math.max(620, Math.min(1700, Math.abs(r.z - zz) / dt)); r.y += Math.max(0, Math.min(900 * dt, (y - r.y) * Math.min(1, 9 * dt))); steer(c - 430, c + 430); return true;
  }

  // ---------------------------------------------------------------- the rest
  ground(r: Racer) {
    const z = this.zone(r.y); let k = z?.n === STRAW ? 1.2 : z?.n === CREAM ? 1.12 : 1; return r.bot ? k * this.together(r) : k;
  }
  /** Marshmallows: a giant walks through them, everybody else is gently pushed along. */
  touch(r: Racer, e: Ent) {
    if (e.a !== PUFF || r.hop) return; const { race } = this, { me, t } = race, dx = r.x - e.x, dy = r.y - e.y, d = Math.hypot(dx, dy);
    if (r.mega > 0 || r.dash > 0) { if (d > e.r + r.st.radius * (r.mega > 0 ? 2.6 : 1)) return; e.dead = true; if (r === me) { this.burst++; race.gain(r, 0.02); if (r.mega > 0) r.mega = Math.min(3.4, r.mega + 0.14); } race.ev('mine:puff', r, r === me ? this.burst : 0, String(e.b), e.x, e.y); return; }
    if (d > e.r + r.st.radius * 0.8 || (e.tt && t - e.tt < 0.4)) return; e.tt = t; const s = Math.sign(dx || (r.tx - e.x) || 1); r.x += s * 5; r.tx = r.x + s * 74; r.boost = Math.max(r.boost, 0.4); if (r === me) race.ev('mine:soft', r, s, '', e.x, e.y);
  }
  scout(r: { x: number; y: number; v: number; hop?: Racer['hop']; mega?: number }, look: number, n: number, line: (i: number, y: number) => number, cost: number[]) {
    const { race } = this, { t } = race, z = this.zone(r.y);
    if (z?.n === CLOTH || (r.hop && this.zone(r.hop.y1, CLOTH))) { const q = this.target(r); if (q) { const eta = t + (q.y - r.y) / Math.max(400, r.v); for (let i = 0; i < n; i++) { const x = line(i, q.y), d = Math.min(...q.l.map((e) => Math.abs(treatX(e, eta) - x))); cost[i] += d < 28 ? -1.5 : Math.min(2, d / 80); } } return; }
    if (z?.n === FLAN) { const [x, y] = this.heart(t); for (let i = 0; i < n; i++) cost[i] += Math.min(2, Math.abs(line(i, y) - x) / 90); return; }
    if (r.hop?.k === 'fly' && r !== race.me) { const i = race.racers.indexOf(r as Racer), y = r.y + look * 0.55, x = race.level.cx(y) + (((i * 0.618) % 1) * 2 - 1) * 340; for (let k = 0; k < n; k++) cost[k] += Math.abs(line(k, y) - x) / 160; return; } // side by side, so that everybody can be seen
    race.level.near(r.y + 20, r.y + look, (e) => { if (e.k !== 'own' || (e.a !== ALMOND && e.a !== PUFF) || (e.a === ALMOND && !r.hop)) return; for (let i = 0; i < n; i++) { const d = Math.abs(line(i, e.y) - e.x); if (d < e.r + 14) cost[i] += e.a === ALMOND ? -0.4 : (r.mega ?? 0) > 0 ? -0.4 : 0.35; } });
  }
}

const up = (t = 1.25): Step => ({ m: 'up', t, w: 0.55 }), dodge = (m: 'goL' | 'goR', t = 1.25): Step => ({ m, t, w: 0.75 });

export const snack: Chapter = {
  name: ['Le Goûter à Ressorts', 'The Bouncy Snack'], line: ['Même le flan rebondit.', 'Even the custard bounces.'], news: ['bubble', 'bumper', 'tramp'],
  theme: 6, len: 67900, diff: 0, egg: 'plain', shell: 1.12, calm: true,
  host: { n: ['L’Ovule gourmand', 'The Greedy Egg'], say: [['J’ai encore faim !', 'Still hungry!'], ['Y’a du rab ?', 'Any seconds?'], ['Une toute petite part…', 'Just a tiny slice…'], ['C’est moi, la bosse, là ?', 'Is that bump me?'], ['Boing.', 'Boing.']] },
  how: ['Il saute : fais-le rebondir !', 'It jumps: bounce it back!'],
  fight: { first: 1.5, gain: 1, layers: [
    { calm: [1.7, 2.2], combos: [['up', up()], [dodge('goL'), up()], [dodge('goR'), up()]] },
    { calm: [1.5, 2], combos: [[up(), up()], [dodge('goL'), dodge('goR'), up()], [['mash', 6], up()]] },
    { calm: [1.3, 1.8], combos: [['freeze', up()], [up(), up(), up(1.4)], [dodge('goR'), ['mash', 6], up()]] },
  ], words: { up: ['BOING !', 'BOING!'], goL: ['UNE CUILLÈRE !', 'SPOON!'], goR: ['UNE CUILLÈRE !', 'SPOON!'], mash: ['CHATOUILLE-LE !', 'TICKLE IT!'], freeze: ['SOURIEZ !', 'SAY CHEESE!'] } },
  foes: { n: 7, hard: 0.05, gap: [-1100, 500], wrist: [2.6, 5.2], tie: 1, pace: 0 },
  poster: 'tramp', toys: [...SOFT, 'bumps', 'suds'], signs: true, lay, act: (race) => new Snack(race),
};
