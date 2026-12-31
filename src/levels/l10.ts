// 10. The Cloning Lab. Every few seconds a machine changes the rules, and one of the clones gets out of its tank.
import type { Act, Hand } from '../acts';
import type { Beat, Step } from '../boss';
import type { G } from '../generate';
import type { Ent, Kind, Zone } from '../level';
import { makeRacer, type Input, type Race, type Racer } from '../race';
import { looksAt, type Look } from '../world';
import { cross, door, mine, needle, one, rings, shut, weave, type Chapter, type Tale } from './kit';

/** Things of this level: a chromosome, two halves held together in the middle (`b`: which pack, `ph`: its place in it), and a tank right across a small path (`b`: where that path begins). */
export const CHROMO = 1, TANK = 2;
/** Its zones: the glass coil, the growth bath that makes everybody huge, the pipette that makes them tiny, the tank that cracks, the airlocks that change sides, the racks of test tubes, the centrifuge, the double helix. */
export const COIL = 1, BIG = 2, SMALL = 3, CRACK = 4, TRICK = 5, RACKS = 6, SPIN = 7, HELIX = 8;
/** Moves of the Egg, told by their `n`: shown on its pink screen (do the opposite), or aimed at whichever of its two halves holds the nucleus. */
export const SLY = 2, REAL = 3;
export const special = (b: Beat | null | undefined) => (b && (b.m === 'goL' || b.m === 'goR') && b.n > 1 ? b.n : 0);

/** The coil and the helix go up and down: one hill is that long, that high. */
const HILL = 1800, HIGH = 84;
export const hill = (z: Zone, y: number) => { const q = (y - z.y0) / HILL, n = Math.round((z.y1 - z.y0) / HILL); return q < 0 || q > n ? 0 : HIGH * (1 - Math.cos(q * Math.PI * 2)) / 2; };
/** From 1 (straight up) to -1 (straight down). */
export const slope = (z: Zone, y: number) => (hill(z, y) > 0 ? Math.sin(((y - z.y0) / HILL) * Math.PI * 2) : 0);
/** The double helix: its two strands (`s`: -1 or 1) cross once every `TURN` units. Shares of the half width. */
const TURN = 1500, REACH = 0.42;
const turn = (d: number, s: number) => s * REACH * Math.cos((d / TURN) * Math.PI);
export const strand = (z: Zone, y: number, s: number) => turn(y - z.y0, s);
/** The strand being copied is the green one: it carries a little faster. The helix is that long. */
export const COPIED = 1, HELIX_LEN = 3 * TURN;

/** Its own three lights, over the scenery of the fifth circuit: the culture medium, the alarm once the clone is out, and the inside of a nucleus. */
const light = (k: string, o: Partial<Look>): Look => ({ ...looksAt(16)[0], ...o, id: 'l10.' + k });
const CULTURE = light('culture', { bg: '#ffe6e6', bg2: '#ffd5d8', deco: '#ffc2ca', deco2: '#fff6f0', wall: '#17808c', wall2: '#0f6470', line: '#20123f', accent: '#ffb02e', danger: '#5b2fd0', danger2: '#d6c8ff', soft: '#c8fff0' });
const ALERT = light('alert', { dark: true, bg: '#2a1145', bg2: '#210c38', deco: '#3b1b5c', deco2: '#54297a', wall: '#ffb238', wall2: '#ea9420', line: '#140726', accent: '#5dffd6', danger: '#ff4f6d', danger2: '#ffd2dc', soft: '#ffe9b8' });
const CORE = light('core', { dark: true, bg: '#0c2b63', bg2: '#09214f', deco: '#164082', deco2: '#2a62ad', wall: '#ff7fb8', wall2: '#e85f9c', line: '#06142f', accent: '#ffe45c', danger: '#ff5a3c', danger2: '#ffdccc', soft: '#a8fff0' });

function lay(t: Tale) {
  Object.assign(t.w.look, CULTURE); const lit = (l: Look, y = t.y) => t.zone('mood', y, y + 60, { look: l });
  const both = (g: G, k: Kind, u: number, dy: number, r: number, a = 0, b = 0) => { one(g, k, u, dy, r, a, b); one(g, k, -u, dy, r, a, -b); };
  let set = 0;
  /** Ten chromosomes in a triangle. Hit the first one squarely and they all split. */
  const pack = (g: G, u: number, dy: number) => { const s = set++, h = g.f.h(g.y + dy); let i = 0; for (let k = 0; k < 4; k++) for (let j = 0; j <= k; j++) mine(g, CHROMO, u + ((j - k / 2) * 62) / h, dy + k * 58, 17, s, i++); };
  /** A tank from one side of a small path to the other. */
  const glass = (g: G, dy: number) => { mine(g, TANK, 0, dy, g.f.h(g.y + dy) - 2, g.y - 119); };
  const hills = (n: number, y0: number) => t.own(n, y0, y0 + Math.round((t.y - y0) / HILL) * HILL);

  // Rows of tanks, with your clone in them: the way out is the green airlock.
  t.bare(700, 235);
  t.part(245, 2300, (g) => { t.panes(g, 450, 3, [1]); t.panes(g, 1150, 3, [0]); t.panes(g, 1850, 3, [2]); });
  // The scanner makes a clone. For now it does everything you do.
  let a = t.y; t.part(320, 3000, (g) => { both(g, 'ring', 0.45, 300, 38); both(g, 'baby', 0.6, 800, 15); one(g, 'pillar', 0, 1050, 52); both(g, 'pillar', 0.42, 1650, 44); both(g, 'baby', 0.75, 1900, 15); both(g, 'ring', 0.4, 2400, 38); }); t.zone('mirror', a + 200, t.y);
  // The glass coil: up, down, up, down, and out over the culture basin.
  t.grow(270); a = t.y; t.curve(300, 270, 1500, (g) => { g.band('flow', 700, 1480, 84, () => 0.25); }); t.curve(-460, 270, 1500, (g) => { g.band('flow', 700, 1480, 84, () => -0.25); one(g, 'ring', 0, 380, 42); }); t.curve(420, 270, 1500, (g) => { g.band('flow', 700, 1480, 84, () => 0.25); one(g, 'ring', 0, 380, 42); }); hills(COIL, a);
  t.leap(1700, 210, 1300, 0, [0, -0.35, 0.35]);
  // The pipettes: each one lifts a nucleus and puts it down again.
  t.part(260, 2300, (g) => { t.balls(g, 300, 3, 5, 420, 1.6); });
  // The growth bath makes you huge: packs of chromosomes to split.
  t.bare(300, 300); a = t.part(500, 4100, (g) => { [0, 0.42, 0, -0.42, 0].forEach((u, i) => pack(g, u, 350 + i * 760)); }); t.own(BIG, a - 420, t.y);
  // The scanner turns the picture over. The thumb does not.
  a = t.part(240, 3000, (g) => { for (let i = 0; i < 4; i++) one(g, 'pillar', i % 2 ? 0.45 : -0.45, 620 + i * 480, 42); one(g, 'spike', 0, 2500, 20); one(g, 'spike', -0.62, 2680, 20); one(g, 'spike', 0.62, 2680, 20); }); t.zone('flip', a + 120, t.y - 60);
  // Two tanks side by side, one body in each, and not the same dangers on both sides. Then the glass gives way.
  const half = (s: number) => (g: G) => {
    one(g, 'ring', 0, 120, 40); one(g, 'spike', s * 0.45, 650, 20);
    if (s < 0) { one(g, 'pillar', 0.42, 1150, 44); one(g, 'spike', -0.52, 1650, 20); one(g, 'spike', 0, 2150, 20); one(g, 'ring', 0.55, 2150, 34); }
    else { one(g, 'spike', -0.52, 1650, 20); one(g, 'ring', -0.55, 2150, 34); }
  };
  t.web(345, [{ len: 3900, veins: [{ f: half(-1) }, { f: half(1) }] }], { gap: 500, wall: 26 }); { const y1 = t.y - 500; t.zone('mirror', y1 - 3860, y1); t.own(CRACK, y1 - 1150, y1 - 20); lit(ALERT, y1 + 10); }
  // Tanks again, but the clone moves the airlocks.
  a = t.part(265, 3700, (g) => { [0, 2, 1, 0].forEach((d, i) => t.panes(g, 700 + i * 900, 3, [d])); }); t.own(TRICK, a, t.y);
  // The micropipette makes you tiny: hardly room to squeeze through, and urchins as big as houses.
  t.grow(92); a = t.y; [150, -260, 240, -150].forEach((d, i) => t.curve(d, 92, 800, (g) => { const s = i % 2 ? 1 : -1; one(g, 'spike', s * 0.72, 330, 27); one(g, 'ring', -s * 0.3, 640, 34); })); t.own(SMALL, a - 240, t.y + 60);
  // The centrifuge. Nothing to think about.
  a = t.y + 200; t.curve(420, 400, 1500, (g) => g.band('flow', 60, 1480, 125, (q) => 0.3 * Math.sin(q * 3.1))); t.curve(460, 330, 1500, (g) => { g.band('flow', 0, 1480, 120, (q) => 0.35 * Math.sin(q * 3.1)); rings(g, [0.3, 0.3], 500, 480); }); t.curve(-420, 300, 1500, (g) => { g.band('flow', 0, 1480, 115, (q) => -0.35 * Math.sin(q * 3.1)); rings(g, [-0.3, -0.3], 500, 480); }); t.own(SPIN, a, t.y); t.leap(1900, 230, 1350, 0, [0, 0.35, -0.35]);
  // The racks of test tubes: many small ways. The ones with a tank across are shut, unless you break it.
  a = t.y; t.web(430, [
    { len: 860, veins: [{ f: (g) => { glass(g, 380); } }, { f: (g) => { one(g, 'ring', 0, 380, 42); } }, { f: (g) => { glass(g, 380); } }] },
    { len: 1000, veins: [{ f: (g, l) => { needle(g, 0, 300, 110, 17); g.band('flow', 330, l - 20, 60, () => 0); } }, { f: (g) => glass(g, 420) }, { f: (g, l) => { glass(g, 420); g.band('rail', 460, l, 24, () => 0); } }, { f: (g) => { one(g, 'pillar', 0, 420, 34); } }] },
    { len: 940, veins: [{ f: (g) => glass(g, 400) }, { w: 1.25, f: (g) => { one(g, 'rotor', 0.12, 420, 42, 0, 1.3); } }, { w: 0.8, f: (g, l) => { glass(g, 400); g.band('flow', 0, l, 50, () => 0); } }, { f: (g) => glass(g, 400) }, { f: (g) => { one(g, 'spike', 0.45, 260, 18); one(g, 'spike', -0.45, 560, 18); one(g, 'ring', 0, 760, 36); } }] },
    { len: 1100, veins: [{ f: (g) => { one(g, 'ring', 0, 250, 40); one(g, 'spike', 0, 640, 18); } }, { w: 1.3, f: (g, l) => { glass(g, 260); glass(g, 640); g.band('rail', 0, l, 24, () => 0); } }, { f: (g) => { glass(g, 460); g.give('shield', 0, 700); } }] },
  ], { gap: 420, wall: 38 }); t.own(RACKS, a, t.y);
  // Upside down again, with moving parts.
  a = t.part(280, 3100, (g) => { one(g, 'rotor', 0, 620, 72, 0, 1.2); door(g, 1250, 82, 0.8); cross(g, 'spike', 1800, 0.5, 1); one(g, 'pillar', -0.4, 2350, 46); one(g, 'spike', 0.35, 2700, 20); }); t.zone('flip', a + 60, t.y - 60);
  // Huge, then tiny, before anybody has had time to get used to it.
  a = t.part(500, 1900, (g) => { pack(g, -0.3, 300); pack(g, 0.2, 1150); }); t.own(BIG, a - 380, t.y);
  t.grow(90); a = t.y; [170, -170].forEach((d, i) => t.curve(d, 90, 850, (g) => { const s = i ? 1 : -1; one(g, 'spike', s * 0.72, 330, 27); one(g, 'spike', -s * 0.74, 700, 25); })); t.own(SMALL, a - 420, t.y + 60);
  t.cut(560, 2500, [
    { k: 'sealed', h: 165, f: (g, len) => { g.band('rail', 40, len - 40, 24, weave(0.34, 1.5)); } },
    { k: 'glass', h: 178, f: (g, len) => { [[1], [0], [2], [1]].forEach((d, i) => { if (250 + i * 640 < len - 80) t.panes(g, 250 + i * 640, 3, d); }); rings(g, [0, -0.6], 560, 640); } },
    { k: 'guns', n: ['Canon à gènes', 'Gene gun'], h: 168, f: (g, len) => { t.cannon(g, 0, 80, 1250, 110); t.hoop(g, 705, 0, 130); t.cannon(g, 0, 1356, 1250, 110, 2); t.hoop(g, 1980, 0, 130); t.bulls(g, Math.min(len - 60, 2606), [0]); } },
  ], 200); shut(t, -1, 3);
  // The double helix: a strand for you, a strand for the other one, and they cross.
  lit(CORE); t.grow(300); a = t.y; [340, -520, 420].forEach((d, i) => t.curve(d, 300, 1500, (g) => { const from = i ? 0 : 80; for (const s of [-1, 1]) g.band('rail', from, 1500, 24, (q) => turn(i * 1500 + from + q * (1500 - from), s)); })); hills(HELIX, a);
  t.leap(1500, 190, 1350, 0, [-0.4, 0.4]);
  // The exam: everything that lies, one after the other.
  a = t.part(275, 4300, (g) => { t.panes(g, 500, 4, [1]); t.balls(g, 1050, 3, 2, 420, 1.4); t.panes(g, 2100, 3, [0]); door(g, 2750, 76, 0.9); t.panes(g, 3300, 3, [2]); needle(g, -0.2, 3900, 150); }); t.own(TRICK, a, t.y);
  t.done();
}

/** How much the pack changes from one race to the next. */
const FORM = 0.3;
/** How much rivals at the Egg keep to the player's own progress. */
const PULL = 4, DRAG = 0.6;
const sizeOf = (n: number) => (n === BIG ? 1.35 : n === SMALL ? 0.5 : 1);

export class Lab implements Act {
  /** How big everybody is right now. */ size = new Map<Racer, number>(); private wide = new Map<Racer, number>();
  /** The clone, once it has got out of its tank. */ twin: Racer | null = null; /** When it did, and where. */ since = 0; from: [number, number] = [0, 0];
  /** How hard each rival digs when nobody is looking. */ private arm = new Map<Racer, number>();
  /** Knocks on the glass so far, and how far it has got, from 0 to 1. */ knocks = 0; crack = 0;
  readonly wall: Zone | null; readonly own: Zone[]; private here: Zone | null = null;
  /** Rows of tanks whose airlock moves, and when each of them did. */ rows: { y: number; l: Ent[]; to: number; t: number }[] = [];
  private last = 9; private slips = 0; private split = false; private crest = false;
  private key = -1; private wait = 0; private wrong = false;
  constructor(readonly race: Race) {
    const L = race.level; this.own = L.zones.filter((z) => z.k === 'own'); this.wall = L.zones.filter((z) => z.k === 'mirror')[1] ?? null; for (const r of race.racers) this.wide.set(r, r.st.radius);
    const form = 1 + FORM * (Math.random() * 2 - 1); for (const r of race.racers) if (r.kind === 'bot') { r.ai.wrist *= form; r.ai.gap += 900 * (form - 1) / FORM; }
    let first = true; for (const z of this.own) if (z.n === TRICK) { const by = new Map<number, Ent[]>(); for (const e of L.ents) if (e.k === 'pane' && e.y > z.y0 && e.y < z.y1) by.set(e.y, [...(by.get(e.y) ?? []), e]); for (const [y, l] of by) { const d = l.findIndex((e) => e.a), n = l.length; if (!first) this.rows.push({ y, l, to: d === (n - 1) / 2 ? 0 : n - 1 - d, t: 0 }); first = false; } }
  }
  private zone(y: number) { for (const z of this.own) if (y >= z.y0 && y < z.y1) return z; return null; }
  sizeOf(r: Racer) { return this.size.get(r) ?? 1; }

  step(dt: number) {
    const { race } = this, { me, t } = race; if (t <= 0) return; const z = me.dig > 0 ? null : this.zone(me.y);
    if (z !== this.here) { const was = this.here; this.here = z; if (was) race.ev('mine:leave', me, was.n); if (z) race.ev('mine:enter', me, z.n); }
    for (const r of race.racers) {
      if (r.kind === 'net') continue; const q = r.dig > 0 ? null : this.zone(r.y), n = q?.n ?? 0, s0 = this.sizeOf(r), s = s0 + (sizeOf(n) - s0) * (1 - Math.exp(-7 * dt));
      this.size.set(r, Math.abs(s - 1) < 0.01 ? 1 : s); if (!this.wide.has(r)) this.wide.set(r, r.st.radius); r.st.radius = this.wide.get(r)! * (n === BIG ? 1.7 : Math.min(1, s)); if (n === BIG) r.mega = Math.max(r.mega, 0.34);
      if (!r.hop && r.dig <= 0) r.z = q && (n === COIL || n === HELIX) ? hill(q, r.y) : 0;
    }
    if (z && (z.n === COIL || z.n === HELIX)) { const s = slope(z, me.y); if (s < -0.3 && !this.crest) { this.crest = true; race.ev('mine:down', me); } else if (s > 0) this.crest = false; }
    if (!race.eggPractice) { this.glass(z); this.doors(t); this.rival(dt); } this.heads();
  }

  // ---------------------------------------------------------------- the clone
  /** It stops copying, comes up to the glass, knocks three times, and gets out. */
  private glass(z: Zone | null) {
    const { race } = this, { me } = race, w = race.stunts?.twin, end = this.wall?.y1 ?? 0; if (this.twin || !w || !end) return;
    if (z?.n === CRACK) {
      const q = this.crack = (me.y - z.y0) / (z.y1 - z.y0), L = race.level, cx = L.cx(me.y), s = Math.sign(w.x - cx) || 1, k = Math.min(1, q * 5), hit = Math.max(0, 1 - Math.abs(((q * 4) % 1) - 0.5) * 6); w.on = true; w.t = 0;
      w.x += (cx + s * (58 - 26 * (q > 0.2 ? hit : 0)) - w.x) * k; const n = Math.floor(q * 4 - 0.5 + 1e-6); if (n >= 0 && n + 1 > this.knocks && n < 3) { this.knocks = n + 1; race.ev('mine:knock', me, this.knocks, '', cx + s * 14, me.y); }
      if (q > 0.965) this.out(w.x);
    } else if (me.y > end) this.out(race.level.cx(me.y), true); // the race began further on, or was picked up again
  }
  private out(x: number, quiet = false) {
    const { race } = this, { me, level: L } = race, w = race.stunts!.twin, r = makeRacer('twin', 'bot', `${me.name || '?'} 2`, me.skin, me.genome); w.on = false; w.t = 99;
    Object.assign(r, { star: true, x, tx: x, px: x, y: me.y, v: Math.max(700, me.v * 1.15), rush: Math.max(1.6, me.rush), drive: 1, phase: me.phase, inv: 1.5, freeHits: 0, shield: false }); r.st.radius = this.wide.get(me) ?? r.st.radius; r.st.vmax = 405;
    Object.assign(r.ai, { kind: 1, gap: 300, tie: 1, base: 1.12, cap: 2.7, skill: 0.92, wrist: 6, nerve: 0.4, cd: 4 });
    race.racers.push(r); race.order.push(r); this.twin = r; this.since = race.t; this.from = [L.cx(me.y), me.y]; if (quiet) { r.y += 260; return; }
    const y1 = r.y + 760, v = Math.max(950, me.v * 1.3), to = L.cx(y1) + (me.x - L.cx(me.y)) * 0.4; r.hop = { y0: r.y, y1, h: 125, v, vx: ((to - L.bend(y1)) - (x - L.bend(r.y))) / (760 / v), k: 'fly' }; me.boost = Math.max(me.boost, 0.6); race.freeze = 0.5; race.ev('mine:out', me, 0, r.name, L.cx(me.y), me.y);
  }
  /** Never far ahead, never far behind, and it jumps over whatever it does not feel like going round. */
  private rival(dt: number) {
    const { race, twin: r } = this, { me, level: L, t } = race; if (!r) return; const age = t - this.since;
    if (me.fin !== null) { if (r.dig > 0 && r.fin === null && t - me.fin > 0.25) { r.dig = Math.max(r.dig, 0.996); r.trial = 0; r.ai.wrist = 12; } return; }
    if (r.dig <= 0) {
      r.ai.gap = me.y > L.len - 7000 ? 520 : 130 + 330 * Math.sin(age * 0.42 + 1); if (r.hop || r.stun > 0) return;
      let jump = false; L.near(r.y + 20, r.y + 130, (e) => { if (e.k === 'pane' && !e.a && Math.abs(e.x - r.x) < e.r + 20) jump = true; }); if (jump) r.hop = { y0: r.y, y1: r.y + 260, h: 70, v: Math.max(760, r.v), vx: 0, k: 'fly' };
      return;
    }
    // At the Egg it digs exactly as well as the player, a little better after each slip, a little worse after a clean run.
    const d = race.duel; if (d.since < this.last && d.result) { if (d.result === 'lost') this.slips = Math.min(3, this.slips + 1); else if (!d.beat) this.slips = Math.max(-2, this.slips - 0.7); } this.last = d.since;
    if (me.dig > 0) for (const o of race.racers) if (o.kind === 'bot' && o !== r) { const w = this.arm.get(o) ?? o.ai.wrist; this.arm.set(o, w); o.ai.wrist = w * Math.max(0.5, Math.min(1.6, 1 + PULL * (me.dig - o.dig))); if (o.dig > 0 && o.fin === null && o.stun <= 0 && o.dig < me.dig) o.dig = Math.min(o.dig + Math.min(0.027, DRAG * (me.dig - o.dig)) * dt, Math.floor(o.dig * 3 + 1) / 3 - 0.004); } // nobody gets far ahead of the player, nobody stays far behind
    if (me.dig > 0) { const want = me.dig + 0.015 + 0.028 * this.slips; r.ai.wrist = Math.max(1.5, Math.min(11, 6 + (want - r.dig) * 90)); }
  }

  // ---------------------------------------------------------------- the lab
  /** The way out of some walls moves while you are on your way. In plain sight, and with time to change your mind. */
  private doors(t: number) {
    if (!this.twin) return; const { me } = this.race; for (const r of this.rows) if (!r.t && me.y > r.y - 1150 && me.y < r.y - 500) { r.t = t; for (const e of r.l) e.a = 0; const e = r.l[r.to]; e.a = 1; e.dead = false; this.race.ev('mine:swap', me, 0, '', e.x, e.y); }
  }
  /** In its last layer, the Egg turns out to be two. Between two combos, never in the middle of one. */
  private heads() { const { race } = this; if (!this.split && race.duel.on && race.duel.heat === 2 && race.duel.phase === 'calm') { this.split = true; race.ev('mine:split', race.me); } }

  ground(r: Racer) {
    const z = this.zone(r.y); if (!z) return 1;
    if (z.n === HELIX) return 1.08 - 0.2 * slope(z, r.y) + (this.reads(z, r) ? 0.08 : 0);
    return z.n === COIL ? 1.08 - 0.2 * slope(z, r.y) : z.n === SMALL ? 1.06 : z.n === SPIN ? 1.12 : 1;
  }
  /** Is it on the strand being copied? */
  reads(z: Zone, r: { x: number; y: number }) { const L = this.race.level; return r.y < z.y0 + HELIX_LEN && Math.abs(L.cx(r.y) + strand(z, r.y, COPIED) * L.hw(r.y) - r.x) < 34; }
  touch(r: Racer, e: Ent, dt: number) {
    const { race } = this, { me } = race, dx = r.x - e.x, dy = r.y - e.y;
    if (e.a === TANK) {
      if (Math.abs(dy) > 20 || Math.abs(dx) > e.r + 6) return; if (r === this.twin) { e.tt = race.t; return; }
      const p: Ent = { ...e, k: 'pane', a: 0 }, hard = r.dash > 0 || r.spin > 0 || !!r.strike; race.stunts!.touch(r, p, dt); if (p.dead) { e.dead = true; if (hard && r === me) { r.boost = Math.max(r.boost, 1.1); race.ev('mine:smash', r, 0, '', e.x, e.y); } } return;
    }
    if (e.a !== CHROMO || Math.hypot(dx, dy) > e.r + r.st.radius + 6) return;
    if (r !== me) { e.tt = race.t; return; }
    // Right in the middle of the first one: the whole pack splits. Anywhere else, only what is in the way.
    if (!e.ph && Math.abs(dx) < 30) { let n = 0; race.level.near(e.y - 10, e.y + 260, (q) => { if (q.k === 'own' && q.a === CHROMO && q.b === e.b) { q.dead = true; n++; race.ev('mine:part', r, dx, '', q.x, q.y); } }); if (n > 6) { race.gain(r, 0.28); r.boost = Math.max(r.boost, 1.3); race.ev('mine:all', r, n, '', e.x, e.y); } return; }
    e.dead = true; race.gain(r, 0.02); race.ev('mine:part', r, dx, '', e.x, e.y);
  }
  scout(r: { x: number; y: number; v: number }, look: number, n: number, line: (i: number, y: number) => number, cost: number[]) {
    const y1 = r.y + look * 0.6, z = this.zone(y1); if (z?.n === HELIX) for (let i = 0; i < n; i++) if (this.reads(z, { x: line(i, y1), y: y1 })) cost[i] -= 0.3;
    this.race.level.near(r.y + 6, r.y + look + 460, (e) => {
      if (e.k !== 'own') return;
      if (e.a === TANK) { const y = e.b - 16; if (r.y < y && y < r.y + look) for (let i = 0; i < n; i++) if (Math.abs(line(i, y) - e.x) < e.r + 12) cost[i] += 1.7; }
      else if (!e.ph && e.y < r.y + look) for (let i = 0; i < n; i++) { const d = Math.abs(line(i, e.y) - e.x); cost[i] += d < 26 ? -1 : Math.min(0.5, d / 700); }
    });
  }
  /** Reading the pink screen takes a moment longer, and one gets it wrong more often. */
  hand(inp: Input, sk: Hand, dt: number, rng: () => number): boolean {
    const d = this.race.duel, b = d.on ? d.beat : null, n = special(b); if (!b || !n) { this.key = -1; return false; }
    const k = d.n * 32 + d.at - (d.phase === 'act' ? 32 : 0); if (k !== this.key) { this.key = k; this.wrong = rng() < sk.blunder * (n === SLY ? 0.8 : 0.4) + 0.025; this.wait = sk.react * (n === SLY ? 1.9 : 1.3) + 0.12; }
    if ((this.wait -= dt) > 0) return n === SLY; if (!this.wrong) return false;
    inp.dx = Math.max(-7, Math.min(7, ((b.m === 'goL' ? 0.85 : -0.85) - d.side) * 95)); return true;
  }
}

const sly = (m: 'goL' | 'goR', t = 1.3): Step => ({ m, n: SLY, t, w: 0.75 }), real = (m: 'goL' | 'goR', t = 1.7): Step => ({ m, n: REAL, t, w: 1.1 });

export const lab: Chapter = {
  name: ['Le Laboratoire de clonage', 'The Cloning Lab'], line: ['Ici, on te copie.', 'Here, they make copies of you.'], news: ['pane', 'juggle', 'double'],
  theme: 16, tune: 'fair', score: 'mirrors', len: 90500, diff: 0.55, egg: 'jar', shell: 1.5,
  host: { n: ['L’Ovule généticien', 'The Geneticist Egg'] },
  how: ['Son écran rose montre l’inverse : va de l’autre côté.', 'Its pink screen shows the opposite: go the other way.'],
  fight: { first: 1.6, gain: 0.4, layers: [
    { calm: [1.7, 2.2], combos: [['goL', ['turn', 3], 'goR', sly('goR', 1.9)], [['turn', 4], 'up', ['beat', 8], 'charge'], ['goR', sly('goR'), 'goL', 'up']] },
    { calm: [1.5, 1.9], combos: [[sly('goL'), sly('goR'), ['turn', 5], 'goL', 'up'], [['turn', 4], 'up', 'goL', sly('goL'), 'charge'], ['goR', 'goL', sly('goL'), ['beat', 8], ['turn', 5]], [['turn', 5], 'up', sly('goR'), 'goL']] },
    { calm: [1.2, 1.6], pace: 0.86, combos: [[real('goL', 2.2), ['turn', 8], real('goR'), 'up', 'charge'], [real('goR'), sly('goL'), ['turn', 6], real('goR'), ['beat', 9], 'up'], ['goL', 'goR', real('goR'), ['turn', 8], real('goL')], [['turn', 6], real('goR'), real('goL'), sly('goR'), 'charge']] },
  ], words: { charge: ['Prends ton élan…', 'Wind up…'] } },
  foes: { n: 9, hard: 0.95, gap: [-400, 1700], wrist: [10.3, 15.3], tie: 1, pace: 0.15 },
  poster: 'pane', toys: ['hoops', 'babies', 'drift'], lay, act: (race) => new Lab(race),
};
