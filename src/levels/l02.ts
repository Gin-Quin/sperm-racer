// 2. The Vegetable Patch. Everything here grows under whoever goes by: seeds, cabbages, pumpkins, and one bean that should never have been watered.
// Things to follow, too: the thumb learns to hold a line. Nothing stings, nothing attacks.
import type { Act, Hand } from '../acts';
import type { Step } from '../boss';
import type { G } from '../generate';
import type { Ent, Zone } from '../level';
import type { Input, Race, Racer } from '../race';
import { looksAt, type Look } from '../world';
import { kids, letters, mine, one, rings, weave, type Chapter, type Tale } from './kit';

/** Things of this level: cabbages (a little one lives in each), seeds that shoot up under the nose, the way into the mole's tunnel, and what is only there to be looked at
 *  (signs, the squashes on the banks, the watering cans, the clogs, the stork who has the wrong address). `b` tells the variants apart. */
export const CABBAGE = 1, SEED = 2, BURROW = 3, SIGN = 4, SQUASH = 5, CAN = 6, CLOG = 7, STORK = 8;
/** Signs. */
export const S_WATER = 0, S_STRING = 1, S_KIDS = 2, S_SEEDS = 3, S_BEAN = 4, S_NAME = 5;
/** Its zones: the seed bed, the bean, the flight that follows, and the field where one is a giant. */
export const BED = 1, BEAN = 2, SKY = 3, FEAST = 4;
/** The move of the last layer: pulling up the root. */
export const ROOT = 0.62;

const { sin, cos, min, max, abs, PI, hypot } = Math, clamp = (v: number, a = 0, b = 1) => min(b, max(a, v)), ease = (f: number) => { const q = clamp(f); return q * q * (3 - 2 * q); };

// ------------------------------------------------------------------ the bean
/** The ride, piece by piece: length, slope at the end of it, turn to the right, and how much it leans. A unit of track is a unit of stalk, so the race goes on as usual: only the picture climbs. */
const RIDE: { len: number; to: number; yaw?: number; bank?: number; loop?: boolean }[] = [
  { len: 700, to: 0.68 }, { len: 3600, to: 0.68, yaw: -8.2, bank: -0.42 }, { len: 500, to: 0.05, yaw: -0.25 }, { len: 850, to: 0 },
  { len: 380, to: -1.16 }, { len: 1250, to: -1.16 }, { len: 520, to: 0 }, { len: 2100, to: 0, loop: true }, { len: 260, to: 0 }, { len: 2500, to: -0.3, yaw: 7, bank: 0.42 }, { len: 540, to: 0.42 },
];
export const RIDE_LEN = RIDE.reduce((s, p) => s + p.len, 0), RS = 20;
/** Where each piece starts. */
export const [LIFT_OFF, SPIRAL, CREST, TOP, TIP, DROP, PULL, LOOP, OUT, HELIX, SKI] = RIDE.map((_, i) => RIDE.slice(0, i).reduce((s, p) => s + p.len, 0));
export type V3 = [number, number, number];
/** One point of the stalk: place, slope, and its three directions: ahead, up, and to the right. */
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
interface Dig { y0: number; y1: number; x: number; t: number }
const HOLE = 2700, MOLE = 1750;
/** The jump at the end of the bean: how long it is, and where the golden bean hangs. */
export const FLIGHT = 2250, GOLDEN = 0.76;

export class Garden implements Act {
  stems: Stem[] = []; digs = new Map<Racer, Dig>(); readonly zones: Zone[]; readonly bean: Zone; readonly feast: Zone;
  /** Seeds in a row without letting go, and pumpkins squashed. */ bouquet = 0; bed = -9; soup = 0; soupT = -9;
  /** Magic beans eaten: when. */ magic = -1; dugAt = -9; private gaps = new Map<Racer, number>(); private jumped = new Set<Racer>(); private at: Zone | null = null; private sly = false; private opened = 0;
  constructor(readonly race: Race) { this.zones = race.level.zones.filter((z) => z.k === 'own'); this.bean = this.zones.find((z) => z.n === BEAN)!; this.feast = this.zones.find((z) => z.n === FEAST)!; }
  zone(y: number): Zone | null { for (const z of this.zones) if (y >= z.y0 && y < z.y1) return z; return null; }
  private free(r: Racer) { return !r.hop && !r.pipe && !r.gun && r.dig <= 0 && r.fin === null && !this.digs.has(r); }

  step() {
    const { race } = this, { me } = race, z = me.dig > 0 ? null : this.zone(me.y), t = race.t;
    if (z !== this.at) { this.at = z; if (z && t > 0) race.ev('mine:enter', me, z.n); }
    // On the bean, the whole pack climbs together: some in front, some behind.
    const near = me.dig <= 0 && me.y > this.bean.y0 - 2600 && me.y < this.bean.y1 - 1500; let i = 0;
    for (const r of race.racers) if (r.bot) { if (!this.gaps.has(r)) this.gaps.set(r, r.ai.gap); const g = this.gaps.get(r)!; r.ai.gap = near ? [330, -150, 620, 180, -420][i % 5] : g; i++; }
    // The magic bean lasts as long as the field does.
    if (this.magic > 0 && me.dig <= 0 && me.y < this.feast.y1) me.mega = max(me.mega, 1.5);
    // A giant does not have to aim: whatever stands near its feet is soup.
    if (this.magic > 0 && me.mega > 0 && !me.hop && me.y < this.feast.y1 + 300) race.level.near(me.y - 40, me.y + 230, (e) => { if (e.k !== 'pillar' || e.dead || abs(e.x - me.x) > e.r + 82 || e.y - me.y > e.r + 24) return; e.dead = true; race.gain(me, 0.015); race.ev('pop', me, e.r, 'pillar', e.x, e.y); });
    if (this.stems.length) this.stems = this.stems.filter((s) => (s.r ? !!s.r.hop : t - s.t < 5 && s.y > me.y - 1200));
    for (const s of this.stems) if (s.r) { s.x = s.r.x; s.y = s.r.y; s.z = s.r.z; if (!s.r.hop || s.y >= s.y1 - 24) { s.t = t; s.r = null; } }
  }
  /** The slope of the bean. And rivals who have been left behind find their second wind: nobody should cross such a garden alone. */
  ground(r: Racer) { const z = this.bean, me = this.race.me, k = r.bot && me.dig <= 0 ? 1 + clamp((me.y + r.ai.gap - r.y) / 1300, 0, 0.5) : 1; return r.y < z.y0 || r.y >= z.y1 ? k : k * slope(r.y - z.y0); }

  carry(r: Racer, dt: number): boolean {
    const d = this.digs.get(r), { race } = this;
    if (d) { // underground, straight through everything
      r.v = MOLE; r.y = min(d.y1, r.y + MOLE * dt); const L = race.level; r.x = r.tx = r.px = L.cx(r.y) + d.x * L.hw(r.y) * (1 - 0.35 * ease((r.y - d.y0) / 700)) + sin((r.y - d.y0) / 130) * 14; r.inv = max(r.inv, 0.3); r.lean = cos((r.y - d.y0) / 130) * 0.5;
      if (r.y >= d.y1) { this.digs.delete(r); this.dugAt = race.t; r.hop = { y0: r.y, y1: r.y + 420, h: 110, v: 1250, vx: 0, k: 'fly' }; r.boost = max(r.boost, 1.2); race.gain(r, 0.25); race.ev('mine:out', r); } return true;
    }
    const z = this.bean; if (!r.hop && r.y >= z.y1 - 24 && r.y < z.y1 + 400 && !this.jumped.has(r) && r.dig <= 0) { this.jumped.add(r); r.brake = r.dash = 0; r.strike = null; r.rail = null; const to = this.feast.y0; r.hop = { y0: r.y, y1: to + (r === race.me ? 0 : 60 * (r.ai.nerve - 0.5)), h: 290, v: 1320, vx: 0, k: 'fly' }; race.ev('mine:jump', r); }
    if (r === race.me && r.hop && this.magic < 0 && this.jumped.has(r) && r.y > r.hop.y0 + (r.hop.y1 - r.hop.y0) * GOLDEN) { this.magic = race.t; r.mega = 3; race.gain(r, 0.2); race.ev('mine:magic', r); }
    return false;
  }

  touch(r: Racer, e: Ent) {
    const { race } = this, { me } = race, d = hypot(r.x - e.x, r.y - e.y), rad = r.st.radius; if (race.t <= 0) return;
    if (e.a === CABBAGE) { if (r !== me || e.tt || d > e.r + rad + 10 || r.hop) return; e.tt = race.t; const full = r.babies >= 10; if (!full) r.babies++; race.gain(r, 0.05); r.boost = max(r.boost, 0.35); race.ev('mine:cabbage', r, full ? 11 : r.babies, String(++this.opened), e.x, e.y); return; }
    if (e.a === SEED) {
      if (!this.free(r) || r.brake > 0 || r.strike || d > e.r + rad + 14 || r.y > e.y + 26) return; const run = race.t - this.bed < 0.75, y1 = r.y + e.b; if (r === me) { this.bouquet = run ? this.bouquet + 1 : 1; this.bed = race.t + e.b / 1000; e.tt = race.t; race.gain(r, 0.05 + 0.015 * min(5, this.bouquet)); r.boost = max(r.boost, 0.7 + 0.1 * min(6, this.bouquet)); }
      r.dash = 0; const v = max(980, r.v * 1.07); if (r === me) this.bed = race.t + e.b / v; r.hop = { y0: r.y, y1, h: 118, v, vx: 0, k: 'fly' }; this.stems.push({ x0: r.x, y0: r.y, y1, r, x: r.x, y: r.y, z: 0, t: race.t, n: r === me ? this.bouquet : 0, id: e.id + Math.round(race.t) }); race.ev('mine:sprout', r, r === me ? this.bouquet : 0, '', e.x, e.y); return;
    }
    if (e.a === BURROW && r === me && this.free(r) && d < e.r + rad) { r.brake = r.dash = 0; r.strike = null; r.rail = null; const L = race.level; this.digs.set(r, { y0: r.y, y1: r.y + HOLE, x: (e.x - L.cx(e.y)) / L.hw(e.y), t: race.t }); race.ev('mine:dive', r, 0, '', e.x, e.y); }
  }
  scout(r: { x: number; y: number; v: number }, look: number, n: number, line: (i: number, y: number) => number, cost: number[]) {
    const { me } = this.race, mine = r === (me as unknown) || !(r as Racer).bot; this.race.level.near(r.y + 6, r.y + look, (e) => {
      if (e.k !== 'own' || (e.a === BURROW ? !mine || !this.sly : e.a === CABBAGE ? !mine || !!e.tt : e.a !== SEED)) return; const w = e.a === BURROW ? 2.4 : e.a === SEED ? 0.9 : 0.4;
      for (let i = 0; i < n; i++) { const d = abs(line(i, e.y) - e.x); cost[i] -= d < e.r + 12 ? w : 0; if (e.a === BURROW) cost[i] += min(2.6, d / 230); }
    });
  }
  /** Only those who know the garden by heart look under the leaves. */
  hand(_inp: Input, sk: Hand): boolean { this.sly = sk.react < 0.12; return false; }
}

// ------------------------------------------------------------------ the track
/** Three lights: a morning in the garden, the bottom of a furrow, and the golden hour in the pumpkin field. */
const light = (k: string, o: Partial<Look>): Look => ({ ...looksAt(10)[0], ...o, id: 'l02.' + k });
const DAY = light('day', { bg: '#e4f7c4', bg2: '#d8f0ae', deco: '#bfe193', deco2: '#ffe7a0', wall: '#c98a55', wall2: '#b2743f', accent: '#ffef6e' }), SOIL = light('soil', { bg: '#f3d9a4', bg2: '#ebcc8e', deco: '#dfba78', deco2: '#cbdc8c', wall: '#7cc653', wall2: '#64ad3e', accent: '#ffef6e' }), GOLD = light('gold', { bg: '#ffeab5', bg2: '#ffdf9a', deco: '#f5c987', deco2: '#d3e08e', wall: '#d98549', wall2: '#c26f35', accent: '#ffef6e' });

function lay(t: Tale) {
  Object.assign(t.w.look, DAY); const lit = (l: Look, y = t.y) => t.zone('mood', y, y + 60, { look: l });
  const flow = (g: G, r: number, a = 0, n = 1, dy0 = 30, dy1 = g.room - 30) => g.band('flow', dy0, dy1, r, weave(a, n)), string = (g: G, a: number, n: number, dy0 = 60, dy1 = g.room - 40) => g.band('rail', dy0, dy1, 24, weave(a, n));
  const sign = (g: G, b: number, u: number, dy: number) => mine(g, SIGN, u, dy, 40, b), squash = (g: G, dy: number, step: number, n: number) => { for (let i = 0; i < n; i++) mine(g, SQUASH, i % 2 ? 1 : -1, dy + i * step, 60, i); };
  /** A row of seeds, each one a leap away from the next. */
  const seeds = (g: G, dy: number, us: number[], step = 800, far = 560) => us.forEach((u, i) => mine(g, SEED, u, dy + i * step, 38, far));
  /** Pumpkins in rows, with wide gaps between them. */
  const pumpkins = (g: G, dy: number, rows: number, step: number, r = 48, us = [[-0.6, -0.2, 0.2, 0.6], [-0.42, 0, 0.42]]) => { for (let i = 0; i < rows; i++) for (const u of us[i % 2]) one(g, 'pillar', u, dy + i * step, r + ((i * 7 + Math.round(u * 5)) % 3) * 5); };

  // The gate, and a stork who is lost. The biggest watering can in the world has just been knocked over: go with the flow.
  t.part(250, 700, (g) => { sign(g, S_NAME, 0, 430); mine(g, STORK, 0.7, 640, 50, 0); });
  t.part(250, 2900, (g) => { mine(g, CAN, -0.6, 120, 90, 0); flow(g, 118, 0, 1, 60); rings(g, [0, 0], 700, 800); letters(g, [0, 2350]); squash(g, 500, 330, 7); });
  t.curve(280, 250, 1900, (g) => { flow(g, 104, 0.3, 1, 0); squash(g, 200, 380, 5); mine(g, CLOG, 0.75, 1600, 40, 0); });
  // Everybody knows where little ones come from: one goes past a cabbage, and there it is. The string holds them together.
  t.part(330, 2900, (g) => { kids(g, 0, 260, 3); mine(g, CABBAGE, -0.45, 850, 46); mine(g, CABBAGE, 0.1, 1220, 46); mine(g, CABBAGE, 0.55, 1590, 46); mine(g, CABBAGE, 0.1, 1960, 46); mine(g, CABBAGE, -0.4, 2330, 46); letters(g, [0.1, 2650]); });
  // Seeds. One alone, right in the way; then a string of them.
  { const y0 = t.y; t.part(280, 5000, (g) => { mine(g, SEED, 0, 320, 44, 520); seeds(g, 1350, [-0.25, 0.2, -0.3, 0.3]); letters(g, [0, 4560]); }); t.own(BED, y0, t.y); }
  // The string: almost straight at first. Then a furrow, narrow and dead fast.
  t.part(240, 1700, (g) => { string(g, 0.12, 0.5); });
  lit(SOIL, t.y + 200); t.grow(92); t.curve(230, 92, 900, (g) => flow(g, 60, 0, 1, 0, g.room)); t.curve(-420, 92, 1100, (g) => flow(g, 60, 0, 1, -310, g.room)); t.curve(380, 92, 1100, (g) => flow(g, 60, 0, 1, -310, g.room)); t.curve(-220, 92, 900, (g) => flow(g, 60, 0, 1, -310, g.room));
  lit(DAY);
  // Three ways, and a sign in front of each: the water, the string, the cabbages. Then seeds, or a letter.
  t.web(430, [
    { len: 1350, veins: [{ w: 0.85, f: (g, l) => { sign(g, S_WATER, 0, -190); flow(g, 62, 0.12, 1, 0, l); } }, { f: (g, l) => { sign(g, S_STRING, 0, -190); string(g, 0.34, 1.5, 0, l); } }, { w: 1.15, f: (g, l) => { sign(g, S_KIDS, 0, -190); for (let i = 0; i < 4; i++) mine(g, CABBAGE, i % 2 ? 0.3 : -0.3, l * (0.12 + i * 0.25), 42); } }] },
    { len: 1300, veins: [{ w: 1.1, f: (g, l) => { sign(g, S_SEEDS, 0, -190); mine(g, SEED, 0, 60, 38, 520); mine(g, SEED, 0, l * 0.62, 38, 460); } }, { f: (g, l) => { sign(g, S_WATER, 0, -190); flow(g, 62, -0.1, 1, 0, l); } }] },
  ], { gap: 440, wall: 40 });
  // The big patch. The fourth letter, and pumpkins to try it on. And over there, that leaf is shaking.
  t.part(500, 3400, (g) => { letters(g, [0, 160]); mine(g, BURROW, -0.86, 1050, 60); pumpkins(g, 620, 6, 430, 42); kids(g, -0.2, 3050, 3); mine(g, CLOG, 0.85, 3000, 40, 1); });
  // DO NOT WATER. Which is precisely where the water goes.
  t.part(245, 2300, (g) => { flow(g, 92, 0, 1, 80, 2300); sign(g, S_BEAN, -0.58, 900); sign(g, S_BEAN, 0.58, 1500); rings(g, [0], 1300, 0); });
  // The bean.
  t.grow(128); { const y0 = t.y; t.part(128, RIDE_LEN, (g) => {
    g.band('rail', SPIRAL - 60, CREST + 60, 24, weave(0.5, 1.75)); rings(g, [0], 420, 0); kids(g, -0.4, TOP + 120, 3, 0.4); rings(g, [0, 0], DROP + 200, 700); rings(g, [0, 0, 0], LOOP + 350, 700); flow(g, 60, 0.35, 1.5, HELIX, SKI + 300); rings(g, [0], SKI + 380, 0);
  }); t.own(BEAN, y0, t.y); }
  // Off the end of it, high above the garden. Something golden hangs in the air, and it cannot be missed.
  { const y0 = t.y; t.grow(560); t.go(max(200, y0 + FLIGHT - t.y)); t.own(SKY, y0, t.y); lit(GOLD, y0 + 500); }
  // What was tiny from up there comes up to one's ankles now.
  { const y0 = t.y; t.part(600, 4100, (g) => { pumpkins(g, 240, 15, 270, 50, [[-0.8, -0.4, 0, 0.4, 0.8], [-0.6, -0.2, 0.2, 0.6]]); });
  // The pride of the show stands right in the neck. Then the last ditch runs straight to the Egg.
  t.curve(260, 150, 1700, (g) => { one(g, 'pillar', 0, -560, 180); t.own(FEAST, y0, g.y - 400); flow(g, 92, 0, 1, 0, g.room); mine(g, CLOG, -0.9, 900, 40, 0); }); } t.done();
}

const pull: Step = { m: 'charge', n: ROOT, t: 3.2, w: 0.8 };
export const garden: Chapter = {
  name: ['Le Potager de Tante Odile', 'Aunt Odile’s Vegetable Patch'], line: ['Suis la ficelle, pas les limaces.', 'Follow the string, not the slugs.'], news: ['flow', 'rail', 'baby'],
  theme: 10, len: 62900, diff: 0, egg: 'plain', shell: 0.8,
  host: { n: ['L’Ovule jardinier', 'The Gardener Egg'], say: [['Pas sur mes semis !', 'Not on my seedlings!'], ['Je prends racine.', 'I am putting down roots.'], ['Doucement, ça pousse !', 'Gently, it is growing!'], ['Qui a arrosé le haricot ?', 'Who watered the bean?']] },
  how: ['Frétille. Et fais ce que dit le jardin.', 'Wiggle. And do as the garden says.'],
  fight: { first: 1.6, gain: 1, layers: [
    { calm: [1.7, 2.1], combos: [['goL'], ['goR']] },
    { calm: [1.6, 2], combos: [[{ m: 'pop', n: 3, t: 3.4 }], ['goR', 'goL']] },
    { calm: [1.3, 1.6], combos: [[pull], ['goL', pull]] },
  ], words: { goL: ['À GAUCHE !', 'GO LEFT!'], goR: ['À DROITE !', 'GO RIGHT!'], pop: ['LES BOURGEONS !', 'THE BUDS!'], charge: ['TIRE !', 'PULL!'] } },
  foes: { n: 5, hard: 0, gap: [-1300, 380], wrist: [2, 3.7], tie: 1, pace: 0 },
  poster: 'rail', toys: [], signs: true, lay, act: (race) => new Garden(race),
};
