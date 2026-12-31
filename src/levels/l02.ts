// 2. The Inner Flora. A living meadow of friendly bacteria: colonies open, spores sprout under whoever goes by, and one giant strand rises all at once.
// Strands to follow, too: they do lead upwards, and the thumb learns to hold a line. Nothing stings, nothing attacks.
import type { Act, Hand } from '../acts';
import type { Step } from '../boss';
import type { G } from '../generate';
import type { Ent, Zone } from '../level';
import type { Input, Race, Racer } from '../race';
import { FLORA, looksAt, type Look } from '../world';
import { kids, letters, mine, one, rings, weave, type Chapter, type Tale } from './kit';

/** Things of this level: colonies (a little one shelters in each), spores that shoot up under the nose, the crypt and its canal, and what is only there to be looked at
 *  (signs, the tufts on the banks, the spring of the first current). `b` tells the variants apart. */
export const COLONY = 1, SPORE = 2, CRYPT = 3, SIGN = 4, TUFT = 5, SPRING = 6;
/** Signs. */
export const S_FLUID = 0, S_STRAND = 1, S_COLONY = 2, S_SPORES = 3, S_UP = 4, S_NAME = 5;
/** Its zones: the bed of spores, the giant strand, the flight that follows, and the field where one is a giant. */
export const BED = 1, STRAND = 2, SKY = 3, FIELD = 4;

const { sin, cos, min, max, abs, PI, hypot } = Math, clamp = (v: number, a = 0, b = 1) => min(b, max(a, v)), ease = (f: number) => { const q = clamp(f); return q * q * (3 - 2 * q); };

// ------------------------------------------------------------------ the giant strand
/** The ride, piece by piece: length, slope at the end of it, turn to the right, and how much it leans. A unit of track is a unit of strand, so the race goes on as usual: only the picture climbs. */
const RIDE: { len: number; to: number; yaw?: number; bank?: number; loop?: boolean }[] = [
  { len: 700, to: 0.68 }, { len: 3600, to: 0.68, yaw: -8.2, bank: -0.42 }, { len: 500, to: 0.05, yaw: -0.25 }, { len: 850, to: 0 },
  { len: 380, to: -1.16 }, { len: 1250, to: -1.16 }, { len: 520, to: 0 }, { len: 2100, to: 0, loop: true }, { len: 260, to: 0 }, { len: 2500, to: -0.3, yaw: 7, bank: 0.42 }, { len: 540, to: 0.42 },
];
export const RIDE_LEN = RIDE.reduce((s, p) => s + p.len, 0), RS = 20;
/** Where each piece starts. */
export const [LIFT_OFF, SPIRAL, CREST, TOP, TIP, DROP, PULL, LOOP, OUT, HELIX, SKI] = RIDE.map((_, i) => RIDE.slice(0, i).reduce((s, p) => s + p.len, 0));
export type V3 = [number, number, number];
/** One point of the strand: place, slope, and its three directions: ahead, up, and to the right. */
export interface Knot { p: V3; th: number; t: V3; u: V3; r: V3 }
export const KNOTS: Knot[] = [];
{
  let p: V3 = [0, 0, 0], th = 0, psi = 0; const side = (a: number): V3 => [cos(a), -sin(a), 0]; let s = 0, at = 0;
  for (const q of RIDE) {
    const th0 = th, psi0 = psi, n = q.len; const to = q.loop ? th0 + 2 * PI : q.to; const end = at + n;
    for (; s <= end; s += RS) {
      const f = clamp((s - at) / n), g = q.loop ? f : ease(f * (abs(q.to - th0) < 0.5 && n > 1000 ? 6 : 1)), edge = ease((f * n) / 420) * ease(((1 - f) * n) / 420);
      th = th0 + (to - th0) * g; psi = psi0 + (q.yaw ?? 0) * f; const t: V3 = [sin(psi) * cos(th), cos(psi) * cos(th), sin(th)], up: V3 = [-sin(psi) * sin(th), -cos(psi) * sin(th), cos(th)], rt = side(psi), b = (q.bank ?? 0) * edge, cb = cos(b), sb = sin(b);
      KNOTS.push({ p: [...p], th, t, u: [up[0] * cb + rt[0] * sb, up[1] * cb + rt[1] * sb, up[2] * cb + rt[2] * sb], r: [rt[0] * cb - up[0] * sb, rt[1] * cb - up[1] * sb, rt[2] * cb - up[2] * sb] });
      const drift = q.loop ? (420 / n) * RS : 0; p = [p[0] + t[0] * RS + rt[0] * drift, p[1] + t[1] * RS + rt[1] * drift, p[2] + t[2] * RS]; // a loop must miss itself
    }
    th = q.loop ? 0 : q.to; psi = psi0 + (q.yaw ?? 0); at = end;
  }
}
export const PEAK = max(...KNOTS.map((k) => k.p[2]));
const knot = (s: number) => KNOTS[clamp(Math.round(s / RS), 0, KNOTS.length - 1)];
/** Up slowly, down very fast: what has been climbed is given back. */
const slope = (s: number) => (s < TIP ? 1 - 0.2 * clamp(knot(s).th / 0.68) : Math.sqrt(0.95 + 1.75 * (1 - knot(s).p[2] / PEAK)));

/** Somebody carried by a stem, or a stem that has done its job and flowers. */
export interface Stem { x0: number; y0: number; y1: number; r: Racer | null; x: number; y: number; z: number; t: number; n: number; id: number }
/** Somebody in the canal of the crypt. */
interface Dig { y0: number; y1: number; x: number; t: number }
const CANAL = 2700, SLIDE = 1750;
/** The jump at the end of the strand: how long it is, and where the golden drop hangs. */
export const FLIGHT = 2250, GOLDEN = 0.76;

export class Flora implements Act {
  stems: Stem[] = []; digs = new Map<Racer, Dig>(); readonly zones: Zone[]; readonly strand: Zone; readonly field: Zone;
  /** Spores in a row without letting go, and round bacteria burst by a giant. */ bloom = 0; bed = -9; burst = 0; burstT = -9;
  /** The golden drop: when it was drunk. */ gold = -1; private gaps = new Map<Racer, number>(); private jumped = new Set<Racer>(); private at: Zone | null = null; private sly = false; private opened = 0;
  constructor(readonly race: Race) { this.zones = race.level.zones.filter((z) => z.k === 'own'); this.strand = this.zones.find((z) => z.n === STRAND)!; this.field = this.zones.find((z) => z.n === FIELD)!; }
  zone(y: number): Zone | null { for (const z of this.zones) if (y >= z.y0 && y < z.y1) return z; return null; }
  private free(r: Racer) { return !r.hop && !r.pipe && !r.gun && r.dig <= 0 && r.fin === null && !this.digs.has(r); }

  step() {
    const { race } = this, { me } = race, z = me.dig > 0 ? null : this.zone(me.y), t = race.t;
    if (z !== this.at) { this.at = z; if (z && t > 0) race.ev('mine:enter', me, z.n); }
    // On the strand, the whole pack climbs together: some in front, some behind.
    const near = me.dig <= 0 && me.y > this.strand.y0 - 2600 && me.y < this.strand.y1 - 1500; let i = 0;
    for (const r of race.racers) if (r.bot) { if (!this.gaps.has(r)) this.gaps.set(r, r.ai.gap); const g = this.gaps.get(r)!; r.ai.gap = near ? [330, -150, 620, 180, -420][i % 5] : g; i++; }
    // The golden drop lasts as long as the field does.
    if (this.gold > 0 && me.dig <= 0 && me.y < this.field.y1) me.mega = max(me.mega, 1.5);
    // A giant does not have to aim: whatever stands near its feet bursts.
    if (this.gold > 0 && me.mega > 0 && !me.hop && me.y < this.field.y1 + 300) race.level.near(me.y - 40, me.y + 230, (e) => { if (e.k !== 'pillar' || e.dead || abs(e.x - me.x) > e.r + 82 || e.y - me.y > e.r + 24) return; e.dead = true; race.gain(me, 0.015); race.ev('pop', me, e.r, 'pillar', e.x, e.y); });
    if (this.stems.length) this.stems = this.stems.filter((s) => (s.r ? !!s.r.hop : t - s.t < 5 && s.y > me.y - 1200));
    for (const s of this.stems) if (s.r) { s.x = s.r.x; s.y = s.r.y; s.z = s.r.z; if (!s.r.hop || s.y >= s.y1 - 24) { s.t = t; s.r = null; } }
  }
  /** The slope of the strand. And rivals who have been left behind find their second wind: nobody should cross such a meadow alone. */
  ground(r: Racer) { const z = this.strand, me = this.race.me, k = r.bot && me.dig <= 0 ? 1 + clamp((me.y + r.ai.gap - r.y) / 1300, 0, 0.5) : 1; return r.y < z.y0 || r.y >= z.y1 ? k : k * slope(r.y - z.y0); }

  carry(r: Racer, dt: number): boolean {
    const d = this.digs.get(r), { race } = this;
    if (d) { // through the canal, straight under everything
      r.v = SLIDE; r.y = min(d.y1, r.y + SLIDE * dt); const L = race.level; r.x = r.tx = r.px = L.cx(r.y) + d.x * L.hw(r.y) * (1 - 0.35 * ease((r.y - d.y0) / 700)) + sin((r.y - d.y0) / 130) * 14; r.inv = max(r.inv, 0.3); r.lean = cos((r.y - d.y0) / 130) * 0.5;
      if (r.y >= d.y1) { this.digs.delete(r); r.hop = { y0: r.y, y1: r.y + 420, h: 110, v: 1250, vx: 0, k: 'fly' }; r.boost = max(r.boost, 1.2); race.gain(r, 0.25); race.ev('mine:out', r); } return true;
    }
    const z = this.strand; if (!r.hop && r.y >= z.y1 - 24 && r.y < z.y1 + 400 && !this.jumped.has(r) && r.dig <= 0) { this.jumped.add(r); r.brake = r.dash = 0; r.strike = null; r.rail = null; const to = this.field.y0; r.hop = { y0: r.y, y1: to + (r === race.me ? 0 : 60 * (r.ai.nerve - 0.5)), h: 290, v: 1320, vx: 0, k: 'fly' }; race.ev('mine:jump', r); }
    if (r === race.me && r.hop && this.gold < 0 && this.jumped.has(r) && r.y > r.hop.y0 + (r.hop.y1 - r.hop.y0) * GOLDEN) { this.gold = race.t; r.mega = 3; race.gain(r, 0.2); race.ev('mine:gold', r); }
    return false;
  }

  touch(r: Racer, e: Ent) {
    const { race } = this, { me } = race, d = hypot(r.x - e.x, r.y - e.y), rad = r.st.radius; if (race.t <= 0) return;
    if (e.a === COLONY) { if (r !== me || e.tt || d > e.r + rad + 10 || r.hop) return; e.tt = race.t; const full = r.babies >= 10; if (!full) r.babies++; race.gain(r, 0.05); r.boost = max(r.boost, 0.35); race.ev('mine:colony', r, full ? 11 : r.babies, String(++this.opened), e.x, e.y); return; }
    if (e.a === SPORE) {
      if (!this.free(r) || r.brake > 0 || r.strike || d > e.r + rad + 14 || r.y > e.y + 26) return; const run = race.t - this.bed < 0.75, y1 = r.y + e.b; if (r === me) { this.bloom = run ? this.bloom + 1 : 1; this.bed = race.t + e.b / 1000; e.tt = race.t; race.gain(r, 0.05 + 0.015 * min(5, this.bloom)); r.boost = max(r.boost, 0.7 + 0.1 * min(6, this.bloom)); }
      r.dash = 0; const v = max(980, r.v * 1.07); if (r === me) this.bed = race.t + e.b / v; r.hop = { y0: r.y, y1, h: 118, v, vx: 0, k: 'fly' }; this.stems.push({ x0: e.x, y0: e.y, y1, r, x: r.x, y: r.y, z: 0, t: race.t, n: r === me ? this.bloom : 0, id: e.id + Math.round(race.t) }); race.ev('mine:sprout', r, r === me ? this.bloom : 0, '', e.x, e.y); return;
    }
    if (e.a === CRYPT && r === me && this.free(r) && d < e.r + rad) { r.brake = r.dash = 0; r.strike = null; r.rail = null; const L = race.level; this.digs.set(r, { y0: r.y, y1: r.y + CANAL, x: (e.x - L.cx(e.y)) / L.hw(e.y), t: race.t }); race.ev('mine:dive', r, 0, '', e.x, e.y); }
  }
  scout(r: { x: number; y: number; v: number }, look: number, n: number, line: (i: number, y: number) => number, cost: number[]) {
    const { me } = this.race, mine = r === (me as unknown) || !(r as Racer).bot; this.race.level.near(r.y + 6, r.y + look, (e) => {
      if (e.k !== 'own' || (e.a === CRYPT ? !mine || !this.sly : e.a === COLONY ? !mine || !!e.tt : e.a !== SPORE)) return; const w = e.a === CRYPT ? 2.4 : e.a === SPORE ? 0.9 : 0.4;
      for (let i = 0; i < n; i++) { const d = abs(line(i, e.y) - e.x); cost[i] -= d < e.r + 12 ? w : 0; if (e.a === CRYPT) cost[i] += min(2.6, d / 230); }
    });
  }
  /** Only those who know the place by heart look behind the cilia. */
  hand(_inp: Input, sk: Hand): boolean { this.sly = sk.react < 0.12; return false; }
}

// ------------------------------------------------------------------ the track
/** Three lights: a morning in the meadow, the bottom of a fold, and the golden hour among the round ones. */
const light = (k: number): Look => ({ ...looksAt(FLORA)[k], id: `l02.${k}` }), DAY = light(0), FOLD = light(1), GOLD = light(2);

function lay(t: Tale) {
  const lit = (l: Look, y = t.y) => t.zone('mood', y, y + 60, { look: l });
  const flow = (g: G, r: number, a = 0, n = 1, dy0 = 30, dy1 = g.room - 30) => g.band('flow', dy0, dy1, r, weave(a, n)), strand = (g: G, a: number, n: number, dy0 = 60, dy1 = g.room - 40) => g.band('rail', dy0, dy1, 24, weave(a, n));
  const sign = (g: G, b: number, u: number, dy: number) => mine(g, SIGN, u, dy, 40, b), tufts = (g: G, dy: number, step: number, n: number) => { for (let i = 0; i < n; i++) mine(g, TUFT, i % 2 ? 1 : -1, dy + i * step, 60, i); };
  /** A row of spores, each one a leap away from the next. */
  const spores = (g: G, dy: number, us: number[], step = 800, far = 560) => us.forEach((u, i) => mine(g, SPORE, u, dy + i * step, 38, far));
  /** Big round bacteria in rows, with wide gaps between them. */
  const cocci = (g: G, dy: number, rows: number, step: number, r = 48, us = [[-0.6, -0.2, 0.2, 0.6], [-0.42, 0, 0.42]]) => { for (let i = 0; i < rows; i++) for (const u of us[i % 2]) one(g, 'pillar', u, dy + i * step, r + ((i * 7 + Math.round(u * 5)) % 3) * 5); };

  // The gate. A spring wells up right behind it: go with the flow.
  t.part(250, 700, (g) => sign(g, S_NAME, 0, 430));
  t.part(250, 2900, (g) => { mine(g, SPRING, 0, 70, 90); flow(g, 118, 0, 1, 60); rings(g, [0, 0], 700, 800); letters(g, [0, 2350]); tufts(g, 500, 330, 7); });
  t.curve(280, 250, 1900, (g) => { flow(g, 104, 0.3, 1, 0); tufts(g, 200, 380, 5); });
  // Little ones shelter in the colonies: go past one, and it opens. A strand holds them together.
  t.part(330, 2900, (g) => { kids(g, 0, 260, 3); mine(g, COLONY, -0.45, 850, 46); mine(g, COLONY, 0.1, 1220, 46); mine(g, COLONY, 0.55, 1590, 46); mine(g, COLONY, 0.1, 1960, 46); mine(g, COLONY, -0.4, 2330, 46); letters(g, [0.1, 2650]); });
  // Spores. One alone, right in the way; then a string of them.
  { const y0 = t.y; t.part(280, 5000, (g) => { mine(g, SPORE, 0, 320, 44, 520); spores(g, 1350, [-0.25, 0.2, -0.3, 0.3]); letters(g, [0, 4560]); }); t.own(BED, y0, t.y); }
  // The strand: almost straight at first. Then a fold, narrow and dead fast.
  t.part(240, 1700, (g) => { strand(g, 0.12, 0.5); });
  lit(FOLD, t.y + 200); t.grow(92); t.curve(230, 92, 900, (g) => flow(g, 60, 0, 1, 0, g.room)); t.curve(-420, 92, 1100, (g) => flow(g, 60, 0, 1, -310, g.room)); t.curve(380, 92, 1100, (g) => flow(g, 60, 0, 1, -310, g.room)); t.curve(-220, 92, 900, (g) => flow(g, 60, 0, 1, -310, g.room));
  lit(DAY);
  // Three ways, and a sign in front of each: the current, the strand, the colonies. Then spores, or a letter.
  t.web(430, [
    { len: 1350, veins: [{ w: 0.85, f: (g, l) => { sign(g, S_FLUID, 0, -190); flow(g, 62, 0.12, 1, 0, l); } }, { f: (g, l) => { sign(g, S_STRAND, 0, -190); strand(g, 0.34, 1.5, 0, l); } }, { w: 1.15, f: (g, l) => { sign(g, S_COLONY, 0, -190); for (let i = 0; i < 4; i++) mine(g, COLONY, i % 2 ? 0.3 : -0.3, l * (0.12 + i * 0.25), 42); } }] },
    { len: 1300, veins: [{ w: 1.1, f: (g, l) => { sign(g, S_SPORES, 0, -190); mine(g, SPORE, 0, 60, 38, 520); mine(g, SPORE, 0, l * 0.62, 38, 460); } }, { f: (g, l) => { sign(g, S_FLUID, 0, -190); flow(g, 62, -0.1, 1, 0, l); } }] },
  ], { gap: 440, wall: 40 });
  // The wide meadow. The fourth letter, and round ones to try it on. And over there, those cilia are shaking: a crypt.
  t.part(500, 3400, (g) => { letters(g, [0, 160]); mine(g, CRYPT, -0.86, 1050, 60); cocci(g, 620, 6, 430, 42); kids(g, -0.2, 3050, 3); });
  // The current gathers, and everything points the same way: up.
  t.part(245, 2300, (g) => { flow(g, 92, 0, 1, 80, 2300); sign(g, S_UP, -0.58, 900); sign(g, S_UP, 0.58, 1500); rings(g, [0], 1300, 0); });
  // The giant strand.
  t.grow(128); { const y0 = t.y; t.part(128, RIDE_LEN, (g) => {
    g.band('rail', SPIRAL - 60, CREST + 60, 24, weave(0.5, 1.75)); rings(g, [0], 420, 0); kids(g, -0.4, TOP + 120, 3, 0.4); rings(g, [0, 0], DROP + 200, 700); rings(g, [0, 0, 0], LOOP + 350, 700); flow(g, 60, 0.35, 1.5, HELIX, SKI + 300); rings(g, [0], SKI + 380, 0);
  }); t.own(STRAND, y0, t.y); }
  // Off the end of it, high above the flora. A golden drop hangs in the air, and it cannot be missed.
  { const y0 = t.y; t.grow(560); t.go(max(200, y0 + FLIGHT - t.y)); t.own(SKY, y0, t.y); lit(GOLD, y0 + 500); }
  // What was tiny from up there comes up to one's ankles now.
  { const y0 = t.y; t.part(600, 4100, (g) => { cocci(g, 240, 15, 270, 50, [[-0.8, -0.4, 0, 0.4, 0.8], [-0.6, -0.2, 0.2, 0.6]]); });
  // The biggest of them all stands right in the neck. Then the last current runs straight to the Egg.
  t.curve(260, 150, 1700, (g) => { one(g, 'pillar', 0, -560, 180); t.own(FIELD, y0, g.y - 400); flow(g, 92, 0, 1, 0, g.room); }); } t.done();
}

const spores: Step = { m: 'pop', n: 3, t: 3.4 };
export const flora: Chapter = {
  name: ['La Flore intime', 'The Inner Flora'], line: ['Suis les filaments nacrés.', 'Follow the pearly strands.'], news: ['flow', 'rail', 'baby'],
  theme: 10, dress: FLORA, tune: 'garden', score: 'jar', len: 62900, diff: 0, egg: 'plain', shell: 0.8, hp: 1.5,
  host: { n: ['L’Ovule fleuri', 'The Blossom Egg'] },
  how: ['Esquive les jets et tape les spores.', 'Dodge the jets and tap the spores.'],
  fight: { first: 1.6, gain: 1, layers: [
    { calm: [1.7, 2.1], combos: [['goL'], ['goR']] },
    { calm: [1.6, 2], combos: [[spores], ['goR', 'goL']] },
    { calm: [1.3, 1.6], combos: [['goL', spores], [spores, 'goR']] },
  ], words: { goL: ['À GAUCHE !', 'GO LEFT!'], goR: ['À DROITE !', 'GO RIGHT!'], pop: ['LES SPORES !', 'THE SPORES!'] } },
  foes: { n: 5, hard: 0, gap: [-1300, 380], wrist: [2, 3.7], tie: 1, pace: 0 },
  poster: 'rail', toys: [], signs: true, lay, act: (race) => new Flora(race),
};
