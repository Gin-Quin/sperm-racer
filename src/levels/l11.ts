// 11. The Brakeless Furnace. Every shortcut asks for speed, every bend asks to give some up. And at the bottom, a sheath of rubber that nobody has ever left.
import type { Act } from '../acts';
import type { G } from '../generate';
import { Duel, type Fight, type MoveKind } from '../boss';
import type { Input, Race, Racer } from '../race';
import { looksAt, type Look } from '../world';
import { cross, door, hedge, needle, one, picket, rings, row, shut, weave, type Chapter, type Tale } from './kit';

/** Zones of this level: inside the rubber, and the wall at its end. */
export const RUBBER = 1, WALL = 2;
/** Inside: the colours of the furnace, seen through latex. Outside: broad daylight at last. */
export const INSIDE: Look = { ...looksAt(8)[1], id: 's10.rub', dark: true, bg: '#46101f', bg2: '#380b18', deco: '#571729', deco2: '#6e2335', wall: '#a9dccf', wall2: '#8fc9bb', soft: '#e9fff7' };
export const OUTSIDE: Look = { ...looksAt(8)[0], id: 's10.out', bg: '#fff3c4', bg2: '#ffe79c', deco: '#ffd977', deco2: '#fffbe6', wall: '#ff7a4f', wall2: '#ea5a38', accent: '#ff4fa0', soft: '#ffd0a8' };

function lay(t: Tale) {
  /** The same choice, three times: a skin that only a full head of steam can burst, and a fast lane behind it. */
  const dare = (side: -1 | 1, far: number, core: number, fast: (g: G, len: number) => void, slow: (g: G, len: number) => void, turn: number, h = 118) => { const a = { k: 'sealed' as const, h, f: fast }, b = { k: 'wrong' as const, h: 170, f: slow }; t.cut(far, core, side < 0 ? [a, b] : [b, a], turn); shut(t, side); };
  /** Counter-current on one half, then on the other. */
  const tides = (g: G, dy: number, n: number, s: number, len = 520) => { for (let i = 0; i < n; i++) { const q = i % 2 ? -s : s; g.band('against', dy + i * (len + 110), dy + i * (len + 110) + len, g.w * 0.5, () => q * 0.52); } };
  const flow = (g: G, len: number, u: (q: number) => number = () => 0, r = 58) => g.band('flow', 30, len - 30, r, u), rail = (g: G, len: number, u: (q: number) => number = () => 0) => g.band('rail', 40, len - 40, 24, u);
  t.bare(400, 235);
  // Flat out past the timekeeper, then two bends lined with urchins on the outside. Nobody gets through all of it without slowing down.
  t.part(220, 1700, (g) => { rings(g, [0, 0, 0], 200, 420); one(g, 'timer', 0, 1450, 40); });
  t.curve(330, 205, 1600, (g) => { row(g, 'spike', [-0.86, -0.86, -0.86, -0.86], 450, 250, 18); rings(g, [0.45], 1400, 0); });
  t.curve(-330, 205, 1600, (g) => row(g, 'spike', [0.86, 0.86, 0.86, 0.86], 450, 250, 18));
  // The burning gut: barely room for two, and it pulls.
  t.bend2(260, 1200); t.part(80, 1300, (g) => flow(g, 1300)); t.bend2(-280, 1100); t.part(80, 1200, (g) => flow(g, 1200));
  // Then no banks at all: the lava lake. The current knows the way between the pools, and the worms know the current.
  t.part(600, 4000, (g) => {
    const way = [0, 0.3, -0.12, -0.42, -0.05, 0.3]; g.band('flow', 60, 3900, 62, (q) => { const p = (q * 3840 - 280) / 600, i = Math.max(0, Math.min(4, Math.floor(p))), f = Math.max(0, Math.min(1, p - i)), e = f * f * (3 - 2 * f); return way[i] + (way[i + 1] - way[i]) * e; });
    way.forEach((u, i) => { const y = 340 + i * 600; for (const [d, r] of [[-0.36, 126], [0.36, 126], [-0.82, 116], [0.82, 116]]) if (Math.abs(u + d) < 0.94) one(g, 'acid', u + d, y, r, 74); if (i % 2) one(g, 'worm', u, y + 300, 25, 240, 1); });
  });
  t.part(215, 1100, (g) => rings(g, [-0.2, -0.35, -0.5], 180, 380));
  dare(-1, 420, 1700, (g, len) => { flow(g, len, weave(0.2, 1)); }, (g, len) => { for (let i = 0; 250 + i * 520 < len; i++) hedge(g, i % 2 ? 1 : -1, 250 + i * 520, 0.5); }, 200);
  // Doors at a quick march. They follow the clock: whoever keeps the pace meets them open.
  t.part(290, 2200, (g) => { for (let i = 0; i < 3; i++) { door(g, 400 + i * 700, 74, 0.95, i * 1.9); if (i < 2) one(g, 'spike', i % 2 ? 0.42 : -0.42, 750 + i * 700, 19); } });
  // The chimneys: a dozen small ways up, one for each temper.
  t.web(430, [
    { len: 1150, veins: [{ f: (g, len) => rail(g, len, weave(0.3, 1)) }, { w: 1.5, f: (g, len) => { for (let i = 0; i < 3; i++) one(g, 'spike', i % 2 ? 0.5 : -0.5, len * (0.18 + i * 0.32), 18); rings(g, [0], len * 0.5, 0); } }, { w: 0.8, f: (g, len) => flow(g, len, () => 0, 50) }, { w: 1.1, f: (g, len) => g.band('against', 40, len - 40, 66, () => 0) }] },
    { len: 1050, veins: [{ w: 1.7, f: (g, len) => { one(g, 'pillar', 0, len * 0.3, 46); one(g, 'pillar', 0.2, len * 0.8, 46); } }, { w: 0.7, f: (g, len) => rail(g, len) }, { f: (g, len) => { flow(g, len, () => 0, 50); one(g, 'spike', -0.45, len * 0.35, 17); one(g, 'spike', 0.45, len * 0.75, 17); } }] },
    { len: 1200, veins: [{ w: 0.9, f: (g, len) => flow(g, len, () => 0, 50) }, { w: 1.1, f: (g, len) => g.band('against', 40, len - 40, 66, () => 0) }, { w: 0.8, f: (g, len) => rings(g, [0, 0], len * 0.25, len * 0.45) }, { w: 1.1, f: (g, len) => { hedge(g, 1, len * 0.3, 0.42); hedge(g, -1, len * 0.75, 0.42); } }, { w: 0.9, f: (g, len) => rail(g, len, weave(0.25, 1)) }] },
  ], { bend: 260 });
  // Two hops and a cannon, over a furnace mouth. Aim, and nothing else.
  t.part(310, 3300, (g) => { t.tramps(g, 180, [0.4], 640, 110, 44); for (const u of [-0.75, -0.4, 0, 0.36]) one(g, 'acid', u, 540, 82, 60); t.tramps(g, 880, [-0.35], 640, 110, 44); t.bulls(g, 820, [0.4], 58); for (const u of [-0.7, -0.35, 0, 0.35, 0.7]) one(g, 'spike', u, 1220, 18); t.bulls(g, 1520, [-0.35], 58); t.cannon(g, 0.1, 1860, 1150, 170, 1); t.hoop(g, 2420, 0.35, 130, 48); t.bulls(g, 3010, [0.5], 66); });
  t.mood(1);
  // The deep end. S bends at full tilt, in a gut that has shrunk again.
  t.curve(-330, 150, 1500, (g) => row(g, 'spike', [0.84, 0.84, 0.84], 420, 270, 17)); t.curve(350, 140, 1500, (g) => row(g, 'spike', [-0.84, -0.84, -0.84], 420, 270, 17)); t.curve(-330, 150, 1500, (g) => { row(g, 'spike', [0.84, 0.84], 420, 270, 17); one(g, 'timer', 0, 1300, 40); });
  // Two picket lines, on a slope that begs not to brake.
  t.part(250, 3700, (g) => { flow(g, 3700, weave(0.35, 1.5)); picket(g, 1300); picket(g, 3000); });
  // The gulf: as wide as it gets, and everything in it turns.
  t.part(560, 3500, (g) => { for (let i = 0; i < 4; i++) { const s = i % 2 ? 1 : -1; one(g, 'whirl', s * 0.3, 420 + i * 800, 170, -s); one(g, 'rotor', -s * 0.36, 420 + i * 800, 80, 0, 1.3 * s); one(g, 'rotor', s * 0.78, 820 + i * 800, 72, 0, -1.2 * s); needle(g, s * 0.12, 820 + i * 800, 140); } });
  dare(1, 420, 1700, (g, len) => { rail(g, len, weave(0.3, 1.5)); for (let i = 0; i < 2; i++) one(g, 'spike', i % 2 ? 0.6 : -0.6, len * (0.33 + i * 0.33), 16); }, (g, len) => { tides(g, 60, Math.floor(len / 640), 1, 520); for (let i = 0; i < 2; i++) one(g, 'pillar', i % 2 ? 0.05 : -0.05, 340 + i * 640, 40); }, 240);
  // The needles: six of them in a narrow gut, on a line that has to be known.
  t.part(148, 3000, (g) => [0.2, -0.3, -0.35, 0.15, 0.35, -0.2].forEach((u, i) => { needle(g, u, 260 + i * 490, 128 - i * 2, 17); }));
  // The chimneys again, tighter, and the good one is never where it was.
  t.web(470, [
    { len: 1000, veins: [{ f: (g, len) => g.band('against', 40, len - 40, 66, () => 0) }, { w: 0.75, f: (g, len) => rail(g, len) }, { w: 1.3, f: (g, len) => { needle(g, 0, len * 0.3, 128, 17); needle(g, 0.1, len * 0.75, 128, 17); } }, { f: (g, len) => rings(g, [0, 0], len * 0.25, len * 0.4) }, { w: 0.9, f: (g, len) => flow(g, len, () => 0, 50) }] },
    { len: 1000, veins: [{ w: 0.8, f: (g, len) => flow(g, len, () => 0, 50) }, { w: 1.3, f: (g, len) => cross(g, 'spike', len * 0.5, 0.5, 1.2) }, { w: 1.1, f: (g, len) => g.band('against', 40, len - 40, 66, () => 0) }, { w: 0.8, f: (g, len) => rail(g, len) }] },
  ], { bend: -280 });
  // Everybody is fleeing. From what? No time to ask.
  t.tune(2);
  t.lanes(330, 2700, [{ v: -330, gap: 1250 }, { v: -280, gap: 1500 }, { v: -330, gap: 1250 }, { v: -280, gap: 1500 }], (g) => rings(g, [-0.22, 0.22, -0.22], 600, 800));
  dare(1, 440, 1700, (g, len) => flow(g, len, weave(0.15, 1), 56), (g, len) => { for (let i = 0; 260 + i * 600 < len; i++) { door(g, 260 + i * 600, 76, 0.9, i * 2); cross(g, 'bact', 560 + i * 600, 0.5, 1.2, i * 2.3); } }, -240, 100);
  // The banks turn smooth, the light goes down, and nothing is in the way any more. It pulls, harder and harder.
  t.part(235, 700, () => {}); const rim = t.y; t.zone('mood', rim, rim + 60, { look: INSIDE });
  t.part(300, 1300, (g) => flow(g, 1300, () => 0, 90)); t.part(215, 1500, (g) => flow(g, 1500, () => 0, 90)); const y = t.part(320, 2400, () => {}), wall = y + 1300; t.own(RUBBER, rim, wall); t.own(WALL, wall, wall + 300);
  // On the other side: a flight that never seems to end, then a last run flat out to the Egg.
  t.part(420, 3700, (g) => [0.05, -0.18, 0.18, 0].forEach((u, i) => t.hoop(g, 200 + i * 900, u, [235, 262, 240, 150][i], 74))); t.zone('mood', wall + 700, wall + 760, { look: OUTSIDE });
  t.part(380, 1100, (g) => { t.bulls(g, 234, [-0.55, 0, 0.55], 90); t.bulls(g, 484, [-0.3, 0.3], 90); });
  t.curve(260, 230, 1900, (g) => { flow(g, 1900, weave(0.4, 1)); rings(g, [0.38, -0.38, 0], 450, 480); });
  t.done();
}

// ------------------------------------------------------------------ the capote
/** `road`: still on the way. `shock`: sinking in, then thrown back. `hush`: nobody says a word. `fight`: all together. `free`: on the other side. `lost`: nobody will ever know. */
export type Scene = 'road' | 'shock' | 'hush' | 'fight' | 'free' | 'lost';
/** A racer against the latex. `o`: how far it stretches it (above 0), or how far back it stands (below). `w`: how fast that changes. */
export interface Body { mode: 'run' | 'sink' | 'flung' | 'push'; o: number; w: number; spot: number; t: number; ram: boolean; ph: number }
/** Half the length of the dome, the reservoir at its tip, and how far ahead of its middle a racer's nose is. */
export const DOME = 230, TIP = { h: 96, w: 40 }, NOSE = 26;
/** Seconds of energy for the whole pack. Strokes of an ordinary thumb that the latex can take. What the last ounce of it is worth: it only gives way to a run-up of everybody at once. */
export const LIMIT = 39, TOUGH = 740, LAST = 0.04;
/** A slip: energy it costs, in seconds. Rivals: share of the work they do over the whole time. What a good answer is worth, compared with an Egg. */
const SLIP = 1.3, HELP = 0.17, WORTH = 0.95, BACK = 310;
/** Whoever has been through the wall fears nothing any more: how often the blows of the rivals count double against the Egg. Some days the whole pack is on fire, some days it has slept badly. */
const FORM = [0.1, 3.8];
const SPOTS = [-86, 86, -142, 142, -196, 196, -246, 246, -290, 290];
const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);

const CAPOTE: Fight = {
  gain: 1, first: 1.7,
  words: { mash: ['ÉTIRE-LA !', 'STRETCH IT!'], back: ['ELLE REVIENT ! RECULE !', 'SNAPBACK! BACK OFF!'], charge: ['Tout le monde recule…', 'Everybody back…'], goL: ['LE PLI ! À GAUCHE !', 'FOLD! GO LEFT!'], goR: ['LE PLI ! À DROITE !', 'FOLD! GO RIGHT!'], up: ['COUP SEC !', 'SHARP JAB!'] },
  layers: [
    { calm: [1.5, 2.1], combos: [['charge'], [['mash', 7], 'charge'], ['up', 'charge']] },
    { calm: [1.3, 1.8], combos: [['back', 'charge'], ['goL', 'charge'], [['beat', 8], 'charge'], ['goR', 'up', 'charge']] },
    { calm: [1, 1.5], pace: 0.9, combos: [['goL', 'goR', 'charge'], ['back', ['mash', 7], 'charge'], ['up', ['turn', 3], 'charge'], [['beat', 9], 'charge']] },
  ],
};
const FINAL: Fight = (() => { const l = { calm: [0.5, 0.7] as [number, number], combos: [[{ m: 'charge' as const, n: 1, t: 4.2, w: 1 }]] }; return { gain: 1, first: 0.5, words: { charge: ['TOUS EN ARRIÈRE !', 'EVERYBODY BACK!'] }, layers: [l, l, l] }; })();

export class Latex implements Act {
  scene: Scene = 'road'; /** When the scene began, on the clock of the race. */ since = -9; brawl = false;
  /** What is left of the latex, and of everybody's strength: 1 to 0. */ hp = 1; energy = 1; /** One last run-up, all together. */ last = false;
  /** Blows still travelling through the latex, for the picture: where, how hard, when. */ waves: { x: number; a: number; t: number }[] = [];
  /** The latex whipping back: how far, how fast, and which half (-1, 1, or 0 for all of it). */ snap = 0; private snapV = 0; snapX = 0;
  /** Combined effect of the pushes, evened out. */ sag = 0; /** How the last blow went, for the picture: 1 right after it. */ jolt = 0;
  readonly wall: number; readonly rim: number; readonly mid: number; readonly half: number; private readonly form: number;
  private bodies = new Map<Racer, Body>(); private egg: Duel | null = null; private peaked = false; private boom = false; /** How good the last run-up was. */ power = 0;
  /** Who touched the latex, first to last: the first ones in fly the furthest. */ private firsts: Racer[] = []; /** The order in which everybody falls asleep, the player last. */ private sleepers: Racer[] = [];
  constructor(private race: Race) {
    const L = race.level, z = (n: number) => L.zones.find((q) => q.k === 'own' && q.n === n)!; this.wall = z(WALL).y0; this.rim = z(RUBBER).y0; const [a, b] = L.span(L.cx(this.wall), this.wall); this.mid = (a + b) / 2; this.half = (b - a) / 2;
    this.form = FORM[0] + (FORM[1] - FORM[0]) * Math.random();
  }
  body(r: Racer): Body { let b = this.bodies.get(r); if (!b) this.bodies.set(r, (b = { mode: 'run', o: 0, w: 0, spot: 0, t: -9, ram: false, ph: 0 })); return b; }
  /** Stretched, wrinkled, cracked: 0 to 2. */
  get phase() { return this.hp > 2 / 3 ? 0 : this.hp > 1 / 3 ? 1 : 2; }
  /** Seconds of strength left. */
  get left() { return this.energy * LIMIT; }
  /** Who is there, pushing or getting back to it. */
  get crew() { return this.race.racers.filter((r) => this.body(r).mode !== 'run'); }

  /** Only timed in training, from the end of the opening bounce. */
  practiceStart?: number;
  /** In training the whole pack arrives together, just as the latex catches them. */
  practice() {
    const race = this.race; this.practiceStart = 0; race.t = 0.7; race.started = true;
    let i = 0;
    for (const r of race.racers) {
      r.x = r.tx = r.px = this.mid + (r === race.me ? 0 : SPOTS[i++]);
      r.y = this.touchY(r); r.v = 800; r.drive = 1;
    }
  }

  // ---------------------------------------------------------------- the shape
  /** The latex at rest, `x` units from the middle. */
  rest(x: number) { const q = clamp(x / this.half, -1, 1); return this.wall + DOME * Math.sqrt(1 - q * q) + this.sag * (1 - q * q); }
  /** Where it is right now: at rest, plus every nose in it, every wave through it, and its own temper. */
  at(x: number) {
    const q = clamp(x / this.half, -1, 1), hold = Math.sqrt(1 - q * q); let push = 0; for (const [r, b] of this.bodies) { if (b.o <= 0 || b.mode === 'run') continue; const s = 58 + b.o * 0.4, d = Math.abs(x - (r.x - this.mid)) / s; push += (b.o * Math.exp(-(d ** 2.7))) ** 4; }
    let o = push ** 0.25; for (const w of this.waves) { const a = this.race.t - w.t, d = Math.abs(x - w.x); if (a < 1.3) o += w.a * Math.exp(-3.2 * a) * Math.sin(a * 26 - d / 26) * Math.exp(-d / 190) * Math.min(1, a * 620 / (d + 1)); }
    const side = this.snapX ? clamp(0.5 + (x * this.snapX) / 120, 0, 1) : 1; return this.rest(x) + (o + this.snap * side) * hold;
  }

  // ---------------------------------------------------------------- the clock
  private is(s: Scene) { return this.scene === s; }
  private go(s: Scene) { this.scene = s; this.since = this.race.t; this.race.ev('mine:' + s, this.race.me); }
  step(dt: number) {
    const { race } = this, me = race.me, t = race.t; if (this.scene === 'road' && me.y > this.wall + 700) this.scene = 'free'; // dropped on the other side by a check
    this.jolt = Math.max(0, this.jolt - 3 * dt); this.snapV += (-190 * this.snap - 9 * this.snapV) * dt; this.snap += this.snapV * dt; this.waves = this.waves.filter((w) => t - w.t < 1.3); if (this.scene === 'free') for (const r of race.racers) if (r.bot && r.dig > 0 && r.fin === null && (r.ai.gear = Math.max(r.ai.gear, 0.45 + 0.32 * this.form)) && r.open <= 0 && 0.5 + 0.5 * Math.sin(t * 2.3 + r.ai.wob) < this.form * r.ai.skill) r.open = 0.12;
    if (this.scene === 'road' && me.y > this.rim) for (const r of race.racers) if (r.bot && r.y > this.rim) { r.ai.cd = 9; r.ai.back = 0; } // no dirty tricks in here: something is not right
    if (this.scene === 'free' || this.scene === 'road') return;
    let pull = 0, n = 0; for (const r of race.racers) { const b = this.body(r); if (r.bot && b.mode !== 'run') { r.ai.cd = 9; r.ai.think = 1; r.ai.back = 0; } if (b.mode !== 'run' && b.o > 0) { pull += b.o; n++; } }
    this.sag += (Math.min(60, n ? (pull / n) * 0.3 + (1 - this.hp) * 26 : 0) - this.sag) * (1 - Math.exp(-4 * dt)); const age = t - this.since;
    if (this.scene === 'shock' && this.peaked && race.freeze <= 0) this.fling();
    else if (this.scene === 'hush' && this.body(me).mode === 'push') {
      this.go('fight'); race.duel.reset();
      if (this.practiceStart !== undefined) this.practiceStart = this.since;
    } else if (this.scene === 'fight') {
      this.energy -= (dt / LIMIT) * (this.last ? 0.35 : 1); const work = (HELP / LIMIT) * dt * (this.crew.length - 1) / Math.max(1, race.racers.length - 1); if (!this.last) this.wear(work);
      race.duel.step(dt, this.phase);
      if (this.energy <= 0 && !this.boom) { this.energy = 0; this.brawl = false; this.sleepers = [...this.crew.filter((r) => r !== me).sort((a, b) => a.ai.nerve - b.ai.nerve), me]; for (const r of race.racers) { r.brake = r.stun = r.trial = r.slip = 0; } race.lose('capote'); this.go('lost'); }
    } else if (this.scene === 'lost' && age > 60) this.since = t - 60;
  }

  /** Everybody the latex has caught is thrown back at once. */
  private fling() {
    const { race } = this; for (const r of race.racers) { const b = this.body(r); if (b.mode === 'run' && r.y < this.wall - 700) continue; b.o = b.mode === 'run' ? r.y - this.touchY(r) : b.o; if (b.mode === 'run') this.seat(r, b); b.mode = 'flung'; b.t = race.t; b.w = -(1750 + (r === race.me ? 150 : 330 * Math.sin(r.ai.wob * 7))); r.boost = r.rush = 0; }
    this.snapV = -2600; this.snapX = 0; this.jolt = 1; this.egg = race.duel;
    race.duel = new Duel('plain', this.host(), CAPOTE); race.duel.reset(); this.go('hush');
  }
  private host() {
    const { race } = this; return { me: race.me, racers: race.racers, hold: 5, in: (r: Racer) => (this.scene === 'fight') && this.body(r).mode === 'push', bite: (r: Racer, a: number) => this.bite(r, a), ev: (k: string, r: Racer | null, a?: number, s?: string) => { this.answer(k, r, s as MoveKind); race.ev(k, r, a, s); } };
  }
  /** What a good or a bad answer does to it. Rivals help a little, the player makes the difference. */
  private bite(r: Racer, a: number) {
    if (this.last) return; if (r !== this.race.me) { if (a > 0) this.wear(a * 0.05); return; }
    if (a > 0) this.wear(a * WORTH * r.st.pierce); else { this.hp = Math.min(this.hp + 0.012, [1, 2 / 3, 1 / 3][this.phase]); this.energy -= SLIP / LIMIT; }
  }
  private wear(a: number) {
    const was = this.phase; this.hp = Math.max(LAST, this.hp - a); if (this.phase > was) { this.jolt = 1; this.race.freeze = 0.16; this.snapV -= 900; this.race.ev('mine:phase', this.race.me, this.phase); }
    if (this.hp <= LAST && !this.last && !this.race.duel.asks && this.race.duel.phase === 'calm') { this.last = true; this.race.duel = new Duel('plain', this.host(), FINAL); this.race.duel.reset(); this.race.ev('mine:last', this.race.me); }
  }
  /** The latex and the pack answer the fight too. */
  private answer(k: string, r: Racer | null, m: MoveKind) {
    const { race } = this, me = race.me; if (r !== me) return; const b = this.body(me), all = (w: number) => { for (const x of race.racers) { const q = this.body(x); if (q.mode === 'push' && x !== me && x.stun <= 0) q.w = Math.max(q.w, w * (0.75 + 0.25 * x.ai.nerve)); } };
    if (k === 'bossact' && m === 'back') { this.snapX = 0; this.snapV = -2300; } if (k === 'bossact' && (m === 'goL' || m === 'goR')) { this.snapX = m === 'goL' ? 1 : -1; this.snapV = -2100; }
    if (k === 'relaunch') { const p = race.duel.asks && race.duel.move === 'charge' ? clamp(-b.o / BACK, 0, 1) : 0.2; b.w = 1000 + 900 * p; b.ram = true; this.power = p; all(900 + 800 * p); for (const x of race.racers) if (x !== me) this.body(x).ram = true; }
    if (k === 'bosspop') { b.w += 520; all(620); this.jab(26); } if ((k === 'bossstep' || k === 'bosswin') && (m === 'up' || m === 'turn')) { b.w += 950; all(500); this.jab(34); }
    if (k === 'bosslose') { b.w = -1500; b.o = Math.min(b.o, -10); b.ram = false; }
    if (k === 'bosswin' && this.last) { this.boom = true; b.w = 2400; all(2300); }
  }
  private jab(a: number) { this.waves.push({ x: this.race.me.x - this.mid, a, t: this.race.t }); if (this.waves.length > 5) this.waves.shift(); this.jolt = Math.max(this.jolt, 0.5); }

  /** It gives way: the biggest bang of the game, and everybody flies. */
  private burst() {
    const { race } = this, me = race.me, far = this.wall + 5500; this.hp = 0; this.brawl = false; this.go('free'); if (this.egg) race.duel = this.egg; race.freeze = 0.6;
    for (const r of race.racers) {
      const b = this.body(r), near = b.mode !== 'run'; b.mode = 'run'; b.ram = false; r.brake = r.stun = r.trial = r.slip = r.open = r.twirl = r.spin = 0; r.tx = r.px = r.x; if (r.bot) { r.ai.cd = 4; r.ai.goal = 0.5; r.ai.base *= 0.94 + 0.09 * this.form; }
      if (!near && r.y < this.wall - 900) continue; const i = this.firsts.indexOf(r), q = 0.5 * (r === me ? this.power : r.ai.skill * (0.6 + 0.4 * r.ai.nerve)) + 0.5 * (i < 0 ? 0 : 1 - i / Math.max(1, race.racers.length - 1));
      r.hop = { y0: r.y, y1: far + 700 * q, h: 250, v: 2050 + 380 * q, vx: 0, k: 'burp' }; r.rush = Math.max(r.rush, r === me ? 2.4 : 1.2 + q); r.boost = 3.4; r.drive = 1; r.inv = 0.4;
    }
  }

  // ---------------------------------------------------------------- the thumb
  control(r: Racer, dt: number, inp: Input): boolean {
    if (!this.brawl) return false; const { race } = this, t = race.t, b = this.body(r), fight = this.scene === 'fight';
    for (const s of inp.strokes) {
      const f = clamp(s.amp / 55, 0.45, 1), iv = clamp(s.dt > 0 ? s.dt : t - r.lastStroke, 1 / 48, 1); race.wiggles++; r.drive = Math.min(1.12, r.drive + 0.275 * f); r.lastStroke = t; r.beat += (Math.min(iv, 0.7) - r.beat) * 0.24; race.ev('stroke', r, 1);
      if (!fight) continue; race.duel.moved(r); const a = ((0.75 + 0.05 * Math.min(48, r.rate)) * race.duel.worth(r) * r.st.pierce) / TOUGH; if (a && b.o > -30 && !this.boom) { if (!this.last) this.wear(a); race.ev('mine:push', r, r.rate); }
    }
    r.rate = 1 / Math.max(r.beat, t - r.lastStroke); r.drive *= Math.exp(-0.85 * dt); if (fight && !this.boom) race.duel.answer(r, dt, inp); return true;
  }

  // ---------------------------------------------------------------- moving
  /** Where the middle of a racer is when its nose touches the latex at rest. */
  private touchY(r: Racer) { return this.rest(r.x - this.mid) - NOSE; }
  private seat(r: Racer, b: Body) {
    if (r === this.race.me) { b.spot = 0; return; } let cost = 1e9; const taken = new Set<number>(); for (const [o, q] of this.bodies) if (o !== r && q.mode !== 'run') taken.add(q.spot);
    for (const s of SPOTS) { const c = Math.abs(s - (r.x - this.mid)); if (c < cost && !taken.has(s)) { cost = c; b.spot = s; } }
  }
  ground(r: Racer) { return this.brawl && r.y < this.wall ? 1.7 : r.y > this.rim && r.y < this.wall ? 1 + 0.35 * clamp((r.y - this.rim) / (this.wall - this.rim), 0, 1) : 1; }
  carry(r: Racer, dt: number): boolean {
    if (this.scene === 'free') return false; const { race } = this, me = race.me, t = race.t, b = this.body(r), k = (q: number) => 1 - Math.exp(-q * dt);
    if (b.mode === 'run') {
      if (this.scene === 'lost') { r.v *= Math.exp(-1.2 * dt); r.y = Math.min(r.y + r.v * dt, this.touchY(r)); r.drive = Math.min(r.drive, r.v / 600); return true; }
      if (r.y + r.v * dt < this.touchY(r) || r.y > this.wall + 700) return false;
      this.seat(r, b); b.mode = 'sink'; b.o = 0; if (!this.firsts.includes(r)) this.firsts.push(r); b.t = t; r.strike = null; r.hop = null; r.z = 0; r.stun = r.dash = r.brake = r.boost = r.spin = r.twirl = r.surf = 0; r.rail = null; r.rubbing = false; const mine = r === me; b.w = mine ? 900 : 560;
      if (mine) { this.brawl = true; this.go('shock'); } else race.ev('mine:bump', r);
    }
    r.spin = r.dash = r.twirl = r.skew = 0; r.rush = Math.max(0, r.rush - 2 * dt); r.lean += (clamp(((r.x - r.px) / dt) / 520, -1, 1) - r.lean) * k(10); r.px = r.x; if (r.open > 0 && r.brake <= 0) r.open -= dt; r.slip *= Math.exp(-4 * dt);
    const d = race.duel, fight = this.scene === 'fight', lean = r === me ? (fight ? d.lean : 0) * 110 : b.spot + (fight && d.phase === 'act' && (d.move === 'goL' || d.move === 'goR') ? (d.move === 'goL' ? -26 : 26) : 0); r.x += (this.mid + lean - r.x) * k(r === me ? 9 : 5); r.tx = r.x;
    if (b.mode === 'sink') {
      const w = this.race.me === r ? 2.15 : 3.4; if (!(r === me && this.peaked)) { b.w -= w * w * b.o * dt; b.o += b.w * dt; }
      if (r === me) { if (b.w <= 0 && !this.peaked) { this.peaked = true; race.freeze = 0.5; race.ev('mine:peak', r); } } else if (b.o <= 0) { b.mode = 'push'; b.w = -520; }
    } else if (b.mode === 'flung') {
      const a = t - b.t; b.o += b.w * dt; if (a < 1.5) { b.w *= Math.exp(-2.4 * dt); r.twirl = 12.566 * (1 - Math.exp(-3 * a)); r.drive = Math.min(r.drive, 0.15); } else { b.w += ((r === me ? 640 : 560 + 90 * r.ai.nerve) - b.w) * k(3.5); r.drive = Math.max(r.drive, 0.8); if (b.o >= -4) { b.o = -4; b.mode = 'push'; b.w = 260; } }
    } else if (this.scene === 'lost') {
      const i = this.sleepers.indexOf(r), a = t - this.since, end = this.restAt(r), left = clamp((end - a) / 1.1, 0, 1); b.o += (12 * left - (1 - left) * (26 + 5 * ((i * 7) % 5)) - b.o) * k(left ? 5 : 0.7); if (!b.ph) b.ph = r.phase; b.ph += dt * (0.6 + 13 * left * left); r.phase = b.ph; r.drive = 0.06 + 0.85 * left; r.rate = 6 * left;
      r.x += Math.sin(t * 0.8 + i) * 7 * (1 - left) * dt; r.lean = 0.12 * Math.sin(t * 0.7 + i * 2) * (1 - left);
    } else {
      // A spring: wiggling stretches it, backing up lets go of it, and coming back at full tilt is what it fears most.
      let to = 0; if (r === me) to = 16 + 12 * Math.min(12, r.rate) * (r.stun > 0 ? 0 : 1); else { r.drive = r.stun > 0 ? 0.2 : 0.45 + 0.55 * this.energy; to = r.stun > 0 ? -70 : 30 + 26 * r.ai.nerve + 16 * Math.sin(t * 5 + r.ai.wob) + Math.max(0, this.body(me).o) * (fight ? 0.2 : 0.42); if (r.trial > 0 && fight && (r.trial -= dt) <= 0) d.settle(r); }
      const m = fight ? d.move : null, away = r === me ? r.brake > 0 : fight && r.stun <= 0 && !b.ram && (m === 'back' ? r.pass || d.phase === 'warn' : m === 'charge' && (this.last || me.brake > 0 || d.phase === 'warn')) && d.phase !== 'calm';
      if (away) { const q = r === me ? clamp(r.brake / 0.75, 0, 1) : clamp(this.race.me.brake / 0.75, 0.45, 1); b.o += (-(r === me ? BACK : BACK * (0.7 + 0.35 * r.ai.nerve)) * q - b.o) * k(6); b.w = 0; b.ram = false; r.drive = Math.min(r.drive, 0.25); }
      else {
        const was = b.o; b.w += (84 * (to - b.o) - 9 * b.w) * dt; b.o += b.w * dt;
        if (was < 0 && b.o >= 0 && b.w > 620) { this.waves.push({ x: r.x - this.mid, a: r === me ? 20 + b.w / 50 : 12, t }); if (this.waves.length > 6) this.waves.shift(); if (r === me) { this.jolt = 1; race.ev('mine:ram', r, clamp((b.w - 700) / 1200, 0, 1)); if (this.boom) { this.burst(); return true; } } }
        if (b.o >= 0) b.ram = false;
      }
    }
    if (this.is('free')) return true; r.y = this.touchY(r) + b.o; r.v = clamp(Math.abs(b.w) * 0.5, 0, 700); return true;
  }

  // ---------------------------------------------------------------- the end
  /** Seconds after the defeat when a racer stops for good: one by one, the player last. */
  restAt(r: Racer) { const i = this.sleepers.indexOf(r), n = this.sleepers.length; return i < 0 ? 0 : i === n - 1 ? 3.6 : 0.4 + (i * 2.5) / Math.max(1, n - 2); }
  asleep(r: Racer) { return this.scene === 'lost' && this.race.t - this.since > this.restAt(r) + 0.25; }
}

// ------------------------------------------------------------------ the Egg
/** The most stubborn of all. It keeps warm, and it has kept a piece of the capote. */
const FURNACE: Fight = {
  gain: 0.48, first: 2.2, words: { back: ['ÇA BRÛLE ! RECULE !', 'IT BURNS! BACK OFF!'] },
  layers: [
    { calm: [1.7, 2.2], combos: [['goL', ['turn', 3], 'goR', 'back'], ['goR', ['mash', 7], 'back', 'charge']] },
    { calm: [1.4, 1.9], combos: [[['mash', 8], 'goL', ['turn', 5], 'goR'], ['goR', 'goL', 'back', 'charge', ['turn', 6]], [['turn', 5], 'back', 'goL', 'charge']] },
    { calm: [1.1, 1.5], pace: 0.85, combos: [['charge', ['mash', 8], 'charge', ['turn', 9], 'charge'], [['turn', 8], 'goL', 'goR', 'back', ['mash', 8], 'charge'], [['mash', 9], 'goR', 'goL', ['turn', 9], 'back', 'charge']] },
  ],
};
/** Is it hiding behind its piece of latex? */
export const hiding = (d: Duel) => d.heat === 2 && d.combo.length === 5 && d.combo[0].m === 'charge' && d.combo[2].m === 'charge';

export const furnace: Chapter = {
  name: ['La Fournaise sans Frein', 'Full Throttle Furnace'], line: ['Apprends-la par cœur, ou apprends à perdre.', 'Learn the track by heart or learn to lose.'], news: ['drift', 'against', 'timer'],
  theme: 8, tune: 'furnace', score: 'last', len: 90500, diff: 0.8, egg: 'guard', shell: 1.9, fight: FURNACE, how: ['Réagis vite à chaque attaque.', 'React quickly to each attack.'],
  foes: { n: 9, hard: 0.9, gap: [-600, 900], wrist: [11.5, 17], tie: 0, pace: 0.09 },
  poster: 'against', toys: [], lay, act: (race) => new Latex(race),
};
