// 8. Rush Hour Tube. The whole tube is on its way somewhere, and there is always room for a small one: brush past, hop from back to back, and mind the Queen.
import { n2 } from '../../shared/rng';
import type { Act, Hand } from '../acts';
import type { Beat, Duel, Step } from '../boss';
import type { G } from '../generate';
import { at, DS, laneRun, type Ent, type Lane, type Zone } from '../level';
import type { Input, Race, Racer } from '../race';
import { WILD, letters, mine, needle, one, pipeway, rings, weave, type Chapter, type Tale } from './kit';

/** Things of this level: a back to bounce on in the middle of the jam, the Queen, and those who blow their trumpets for her (`b`: which note). */
export const BACK = 1, QUEEN = 2, TRUMPET = 3;
/** Its zones: the jam everybody hops over, the Queen's own carpet, the lanes that change their mind, the small galleries, the big squeeze, the small alley, and the hour when everybody goes home. */
export const JAM = 1, CARPET = 2, SWING = 3, WEB = 4, SURGE = 5, ALLEY = 6, HOME = 7;
/** Moves of the Egg, told by their `n`: doors with a gap on one side, and doors that change their mind at the last moment. */
export const DOOR = 2, SHIFT = 3;
export const special = (b: Beat | null | undefined) => (b && (b.m === 'goL' || b.m === 'goR') && b.n > 1 ? b.n : 0);
/** Which side the gap is on right now. */
export const gapSide = (d: Duel, b: Beat) => (b.m === 'goL' ? -1 : 1) * (b.n === SHIFT && d.phase === 'warn' ? -1 : 1);

/** The big squeeze: how fast it goes, and how far apart two of them are. */
export const SPEED = 1190, APART = 1700;
/** How far the racer is ahead of the nearest squeeze behind (a little below zero: just about to be caught by it). */
export const ahead = (y: number, t: number) => { const d = (((y - SPEED * t) % APART) + APART) % APART; return d > APART - 260 ? d - APART : d; };
/** The lanes that change their mind: every so many seconds, after a warning. */
const TURN = 2.7; export const SOON = 0.9;

interface Way { v: number; gap: number; ramps?: number; /** Where the lane runs, from -1 to 1, along its own length. */ u?(q: number): number; flip?: number; seed?: number }

function lay(t: Tale) {
  /** A tube whose lanes may wander. */
  const crowd = (h: number, len: number, ways: Way[], f?: (g: G) => void) => {
    const y0 = t.lanes(h, len, ways, f), z = t.l.zones.find((q) => q.k === 'tube' && q.y0 === y0)!; z.lanes.forEach((q, k) => { const w = ways[k]; if (w.u) q.xs = q.xs.map((_, i) => t.bend(y0 + i * DS) + t.half(y0 + i * DS) * w.u!((i * DS) / len)); if (w.flip) q.flip = w.flip; if (w.seed) q.seed = w.seed; }); return y0;
  };

  // The first tube of the morning. Everybody goes your way: brush past them, one after the other.
  t.bare(500, 240);
  crowd(300, 3700, [{ v: 230, gap: 760 }, { v: 300, gap: 820 }, { v: 250, gap: 700 }, { v: 330, gap: 900 }], (g) => { letters(g, [0, 2500]); });
  // Downhill, with nobody about.
  t.curve(360, 330, 1700, (g) => { g.band('flow', 40, 1700, 105, weave(0.28, 0.5)); rings(g, [0.2, 0.3], 500, 560); }); t.curve(-420, 330, 1700, (g) => { g.band('flow', 0, 1660, 105, weave(-0.28, 0.5)); rings(g, [-0.2, -0.3], 400, 560); });
  // Big softies in single file. Come down on the next one, and the floor is never touched.
  crowd(320, 4900, [{ v: 250, gap: 670, ramps: 1, u: (q) => -0.5 + 0.22 * Math.sin(q * 13) }, { v: 330, gap: 1050, u: (q) => 0.02 + 0.1 * Math.sin(q * 13) }, { v: 250, gap: 670, ramps: 1, u: (q) => 0.52 + 0.2 * Math.sin(q * 13 + 2.4) }], (g) => { for (let i = 0; i < 3; i++) t.hoop(g, 1300 + i * 1300, i % 2 ? 0.5 : -0.5, 110); });
  // A quick way, a back way, and the way everybody avoids.
  t.cut(560, 2700, [
    { k: 'wrong', h: 175, f: (g, len) => { g.band('flow', 40, len - 40, 58, weave(0.42, 1.5)); for (let i = 0; 420 + i * 560 < len; i++) one(g, 'spike', i % 2 ? -0.5 : 0.5, 420 + i * 560, 19, 26, 1.1, i * 2); } },
    pipeway(t),
    { k: 'pinball', h: 185, f: (g, len) => { for (let i = 0; 160 + i * 330 < len; i++) one(g, 'bumper', i % 2 ? 0.46 : -0.46, 160 + i * 330, 35); g.give('nuc', 0, len * 0.55); } },
  ], -240);
  // A small alley between two folds. There is just room for two.
  t.grow(96); let a = t.y; for (const [i, d] of [190, -300, 260, -170].entries()) { t.bend2(d, 950); crowd(96, 1000, [{ v: 190, gap: 480, u: (q) => 0.3 * Math.sin(q * 6.3 + i * 2) }]); } t.own(ALLEY, a - 200, t.y + 40);
  // Out into the great tube: six lanes, and all of them full.
  crowd(470, 2500, [150, 110, 180, 120, 170, 130].map((v) => ({ v, gap: 600 })), (g) => { letters(g, [0.42, 900]); g.give('shield', -0.72, 1700); });

  // Nobody moves any more. Over the top, then: from back to back, all the way to whoever is holding everybody up.
  const us = [0, 0.3, 0, -0.32, -0.05, 0.28, 0.5, 0.2, -0.1, 0.22, 0.45, 0.12, -0.12, -0.42, -0.1, 0.2, 0], quick = (i: number) => i > 4 && i < 13, far = us.reduce((q, _, i) => q + (quick(i) ? 440 : 640), 760);
  t.bare(200, 340); t.part(340, far + 3140, (g) => {
    let y = 0; for (let i = -3; i <= 3; i++) mine(g, BACK, i * 0.29, y, 46);
    us.forEach((u, i) => { y += quick(i) ? 440 : 640; mine(g, BACK, u, y, 46); if (i === 3 || i === 15) mine(g, BACK, u + 0.62 * (u < 0 ? 1 : -1), y, 46); });
    mine(g, QUEEN, 0, far, 200); t.own(JAM, g.y - 60, g.y + far + 160); t.bulls(g, far + 3000, [-0.55, 0, 0.55], 84);
  });
  // In front of her, there is nobody at all.
  { const y0 = t.y; t.part(420, 4300, (g) => { g.band('flow', 60, 4250, 150, weave(0.12, 1)); for (let i = 0; i < 14; i++) for (const s of [-1, 1]) mine(g, TRUMPET, s * 0.79, 260 + i * 285, 30, s > 0 ? 99 : i); rings(g, [0, 0, 0, 0], 700, 1100); }); t.own(CARPET, y0 - 1900, t.y); }

  // Evening. Ding dong: this lane now goes the other way.
  t.mood(1); a = crowd(350, 6000, [{ v: 260, gap: 1100, flip: TURN }, { v: 330, gap: 1250, flip: TURN }, { v: -260, gap: 1100, flip: TURN }, { v: -330, gap: 1250, flip: TURN }], (g) => { rings(g, [-0.45, 0.45, -0.45, 0.45], 900, 1300); letters(g, [0, 2850]); }); t.own(SWING, a, t.y);
  // The small galleries. Every one of them has something to say for itself.
  a = galleries(t); t.own(WEB, a, t.y);
  // Everybody goes home, and you do not live there.
  a = crowd(330, 3300, [{ v: -260, gap: 1050 }, { v: -330, gap: 1250 }, { v: -280, gap: 1050 }, { v: -330, gap: 1250 }, { v: -260, gap: 1050 }], (g) => { rings(g, [-0.36, 0.36, 0, -0.72], 600, 700); }); t.own(HOME, a, t.y);
  // Big softies, two by two, and they are fond of each other.
  const pair = (s: number) => (q: number) => s * (0.27 + 0.2 * (0.5 + 0.5 * Math.cos(q * 18.8)));
  crowd(330, 3600, [{ v: -260, gap: 1300, u: () => -0.84 }, { v: 210, gap: 760, ramps: 1, u: pair(-1), seed: 77 }, { v: 210, gap: 760, ramps: 1, u: pair(1), seed: 77 }, { v: -260, gap: 1300, u: () => 0.84 }], (g) => { rings(g, [0, 0, 0], 850, 1000); });
  // The fourth letter, and right behind it the densest crowd of the day.
  t.part(300, 900, (g) => { letters(g, [0, 560]); }); crowd(440, 3500, [220, 160, 250, 180, 240, 170].map((v) => ({ v, gap: 560 })), (g) => { needle(g, 0, 3150, 170); });
  // The tube squeezes, and squeezes, and pushes everybody all the way to the door.
  a = t.y; t.curve(420, 330, 1700, (g) => rings(g, [0.2], 900, 1)); t.curve(-520, 330, 1700); t.curve(380, 330, 1700, (g) => rings(g, [-0.2], 900, 1)); t.own(SURGE, a, t.l.len - 260);
  t.done();
}

/** Three rows of small paths. Quick and against the flow, wide and jammed, thin with a thread to follow… */
function galleries(t: Tale) {
  const rows: { y0: number; y1: number; lanes: Lane[] }[] = [];
  /** One lane of locals in a small path. Every path needs its share, even with nobody in it (`gap` 0). */
  const lane = (row: number, g: G, len: number, v: number, gap: number, ramps = 0, u = 0) => {
    const r = (rows[row] ??= { y0: g.y, y1: g.y + len, lanes: [] }), xs = new Float32Array(Math.ceil(len / DS) + 1); for (let i = 0; i < xs.length; i++) xs[i] = g.X(u, g.y + i * DS); r.lanes.push({ xs, v, gap, seed: row * 40 + r.lanes.length * 3 + 9, ramps });
  };
  const y = t.web(540, [
    { len: 1700, veins: [
      { f: (g, l) => { lane(0, g, l, 200, 0); g.band('rail', 0, l, 24, weave(0.3, 1.5)); one(g, 'spike', -0.62, l * 0.55, 17); } },
      { f: (g, l) => { lane(0, g, l, 130, 380); one(g, 'ring', 0, l - 80, 40); } },
      { w: 2, f: (g, l) => { lane(0, g, l, 240, 700, 1, -0.5); lane(0, g, l, 240, 640, 0, 0.5); } },
      { f: (g, l) => { lane(0, g, l, -300, 800); g.band('flow', 0, l, 62, () => 0); } },
    ] },
    { len: 1500, veins: [
      { f: (g, l) => { lane(1, g, l, -280, 700); g.band('flow', 0, l, 54, () => 0); } },
      { f: (g, l) => { lane(1, g, l, 200, 0); for (let i = 0; 140 + i * 300 < l; i++) one(g, 'bumper', i % 2 ? 0.62 : -0.62, 140 + i * 300, 26); } },
      { f: (g, l) => { lane(1, g, l, 240, 0); g.band('rail', 0, l, 24, weave(0.35, 2)); for (let i = 0; i < 3; i++) one(g, 'spike', i % 2 ? -0.2 : 0.2, 210 + i * 330, 16, 44, 1.5, i * 2); } },
      { w: 2, f: (g, l) => { lane(1, g, l, 120, 400, 0, -0.5); lane(1, g, l, 160, 420, 0, 0.5); g.give('shield', 0, l * 0.6); } },
    ] },
    { len: 1700, veins: [
      { w: 2, f: (g, l) => { lane(2, g, l, 250, 670, 1, -0.5); lane(2, g, l, 250, 670, 1, 0.5); } },
      { f: (g, l) => { lane(2, g, l, -330, 760); g.band('flow', 0, l, 62, () => 0); } },
      { f: (g, l) => { lane(2, g, l, 230, 0); g.band('rail', 0, l, 24, weave(-0.3, 1.5)); one(g, 'spike', 0.6, l * 0.5, 17); } },
      { f: (g, l) => { lane(2, g, l, 150, 420); one(g, 'ring', 0, 60, 40); one(g, 'ring', 0, l - 60, 40); } },
    ] },
  ], { gap: 440, wall: 36, bend: 160 });
  for (const r of rows) t.zone('tube', r.y0, r.y1, { lanes: r.lanes, n: 1 }); return y;
}

/** Somebody just brushed past: how close it was, and on which side. */
interface Brush { gap: number; side: number; k: string; x: number; y: number; v: number; seen: number }

export class Rush implements Act {
  readonly own: Zone[]; private rows: { y: number; l: Ent[] }[] = []; private horns: Ent[]; private here: Zone | null = null;
  /** Near misses in a row, and the time left to find another one. */ chain = 0; left = 0; private near = new Map<number, Brush>(); private done = new Map<number, number>();
  /** Backs bounced on in a row, and where the last bounces came down (for the pictures): the place, the time, and whether it was a back. */ backs = 0; bumps: { x: number; y: number; t: number; ok: boolean }[] = [];
  /** Who is hopping over the jam: the row they are heading for, and how many good ones in a row. */ private hops = new Map<Racer, { i: number; n: number }>();
  /** When the Queen was last bounced on. */ ouch = -9; private surfing = new Map<Racer, number>(); /** When the player last caught a squeeze. */ caught = -9;
  /** When the crowd turned up behind, at the Egg. */ mob = -9; private last = 0; private swing = -9; private key = -1; private wait = 0; private wrong = false; private shown = 0;
  constructor(readonly race: Race) {
    const L = race.level, by = new Map<number, Ent[]>(); this.own = L.zones.filter((z) => z.k === 'own'); this.horns = L.ents.filter((e) => e.k === 'own' && e.a === TRUMPET && e.b < 99).sort((a, b) => a.y - b.y);
    // Some days everybody is in more of a hurry than others.
    const day = 2 * n2(L.world.seed, 808) - 1; this.crush = 0.95 + 0.7 * day; for (const r of race.racers) if (r.bot) r.ai.wrist *= 1 + 0.25 * day;
    for (const e of L.ents) if (e.k === 'own' && (e.a === BACK || e.a === QUEEN)) by.set(e.y, [...(by.get(e.y) ?? []), e]); this.rows = [...by].map(([y, l]) => ({ y, l })).sort((a, b) => a.y - b.y);
  }
  zone(y: number, n?: number) { for (const z of this.own) if (y >= z.y0 && y < z.y1 && (!n || z.n === n)) return z; return null; }

  step() {
    const { race } = this, { me, t } = race; if (t <= 0) return; const z = me.dig > 0 ? null : this.zone(me.y);
    if (z !== this.here) { const was = this.here; this.here = z; if (was) race.ev('mine:leave', me, was.n); if (z) race.ev('mine:enter', me, z.n); }
    for (const r of race.racers) if (r.kind !== 'net' && r.fin === null) { this.hop(r); this.relay(r); this.surf(r, t); if (r.bot && r.dig > 0 && r.open <= 0 && (t * 0.27 + r.ai.nerve) % 1 < this.crush) r.open = 0.3; }
    this.brush(t); while (this.horns.length && me.dig <= 0 && me.y > this.horns[0].y) { const e = this.horns.shift()!; e.tt = t; if (me.y - e.y < 200) race.ev('mine:toot', me, e.b, '', e.x, e.y); }
    if (z?.n === SWING) { const k = Math.floor((t + SOON) / TURN); if (k !== this.swing) { if (this.swing >= 0) race.ev('mine:soon', me); this.swing = k; } const q = t % TURN; if (q < 0.02 && this.turned !== k) { this.turned = k; race.ev('mine:turn', me); } } else this.swing = -9;
    const d = race.duel; if (d.heat < 2 || !d.on) this.last = t; if (this.mob < 0 && t - this.last > 2.6 && me.fin === null) { this.mob = t; race.ev('mine:mob', me); }
  }
  private turned = -9; /** How much of the time the crowd leans on the rivals who dig: their blows count more. */ private crush = 0;

  // ---------------------------------------------------------------- brushing past
  /** Everything that goes by within a hair of the player counts, once it is behind. Touching it ends the run. */
  private brush(t: number) {
    const { race } = this, { me, level: L } = race; if (this.left > 0 && t > this.left) { this.left = 0; if (this.chain > 2) race.ev('mine:over', me, this.chain); this.chain = 0; }
    if (me.dig > 0) return; if (me.inv > 1.2 && this.chain) { this.chain = 0; this.left = 0; } const rad = me.st.radius * 0.72;
    if (!me.hop && !me.pipe && L.zone('tube', me.y)) L.traffic(me.y - 200, me.y + 200, t, (c) => {
      if (c.on < 0.6 || race.stunts!.wrecks.has(c.id) || (this.done.get(c.id) ?? -9) > t - 5) return; const dx = me.x - c.x, dy = me.y - c.y, s = Math.sin(c.a), q = Math.cos(c.a), lx = dx * q - dy * s, ly = dx * s + dy * q, gap = Math.abs(lx) - c.w - rad;
      if (Math.abs(ly) > c.l + 6) return; if (gap <= 0) { this.done.set(c.id, t); this.near.delete(c.id); if (this.chain > 2) race.ev('mine:over', me, this.chain); this.chain = 0; this.left = 0; return; }
      if (gap > 46) return; const b = this.near.get(c.id); this.near.set(c.id, { gap: Math.min(gap, b?.gap ?? 99), side: Math.sign(dx) || 1, k: c.k, x: c.x, y: c.y, v: c.v, seen: t });
    });
    // Between two of them at once: the best squeeze there is.
    const now = [...this.near.values()].filter((b) => b.seen === t); if (now.length > 1 && now.some((b) => b.side > 0) && now.some((b) => b.side < 0)) { for (const [id, b] of this.near) if (b.seen === t) { this.near.delete(id); this.done.set(id, t); } this.chain += 2; this.left = t + 2.6; race.gain(me, 0.26); me.boost = Math.max(me.boost, 1.1); race.ev('mine:sandwich', me, this.chain); return; }
    for (const [id, b] of this.near) if (b.seen < t) {
      this.near.delete(id); this.done.set(id, t); if (me.hop || t - b.seen > 0.2) continue; const face = b.v < 0; this.chain += face ? 2 : 1; this.left = t + 2.4; race.gain(me, 0.03 + 0.01 * Math.min(6, this.chain)); me.boost = Math.max(me.boost, face ? 0.5 : 0.35); race.ev('mine:graze', me, this.chain, b.k, b.x, me.y);
    }
  }

  // ---------------------------------------------------------------- from back to back
  /** Coming down on another big softy sends you straight up again. */
  private relay(r: Racer) {
    const { race } = this, { me, level: L, t } = race, h = r.hop; if (!h || h.k !== 'ramp' || r.y < h.y1 - 70 || this.hops.has(r)) { if (r === me && !h && t - this.touched > 0.5) this.backs = 0; return; }
    if (r === me) this.touched = t; let got = false; if (L.zone('tube', r.y)) L.traffic(r.y - 130, r.y + 130, t, (c) => { if (c.k === 'giant' && c.v > 0 && c.on > 0.6 && Math.abs(r.x - c.x) < c.w + 14 && r.y - c.y < c.l && r.y - c.y > -c.l - 40) got = true; }); if (!got) return;
    if (r === me) { this.backs++; race.gain(r, 0.07 + 0.02 * Math.min(5, this.backs)); this.bumps.push({ x: r.x, y: r.y, t, ok: true }); race.ev('mine:back', r, this.backs); }
    r.hop = { y0: r.y, y1: r.y + 900, h: 125, v: Math.max(1080, Math.min(1500, h.v + 70)), vx: 0, k: 'ramp' }; r.z = 0;
  }
  private touched = -9;
  /** Over the jam, nobody ever stops bouncing: on a good back, higher and quicker; on somebody's head, slower. */
  private hop(r: Racer) {
    const { race } = this, { me, t } = race, z = r.dig > 0 ? null : this.zone(r.y, JAM); if (!z) { if (this.hops.size && !r.hop) this.hops.delete(r); return; } if (r.hop || r.pipe || r.strike || r.gun || r.gulp > 0) return;
    const s = this.hops.get(r), i = s ? s.i : this.rows.findIndex((q) => q.y > r.y + 200) - 1, row = this.rows[i], next = this.rows[i + 1]; if (!row) return;
    const e = row.l.reduce((a, b) => (Math.abs(b.x - r.x) < Math.abs(a.x - r.x) ? b : a)), off = Math.abs(e.x - r.x), ok = off < e.r + 10 || !s, n = ok ? (s?.n ?? 0) + 1 : 0; this.hops.set(r, { i: i + 1, n }); r.brake = r.dash = 0; r.z = 0;
    if (r === me) { this.bumps = this.bumps.filter((b) => t - b.t < 2); this.bumps.push({ x: r.x, y: r.y, t, ok }); }
    if (e.a === QUEEN) { this.ouch = t; if (r === me) { race.gain(r, 0.35); race.freeze = 0.16; race.ev('mine:queen', r, 0, '', e.x, e.y); } r.boost = Math.max(r.boost, 1.6); r.hop = { y0: r.y, y1: e.y + 3000, h: 300, v: 1700, vx: 0, k: 'ramp' }; return; }
    if (r === me) { if (ok) { race.gain(r, 0.06 + 0.012 * Math.min(8, n)); race.ev('mine:back', r, n, off < 16 ? 'middle' : ''); } else { r.rush *= 0.86; race.ev('mine:head', r); } this.backs = n; }
    r.hop = { y0: r.y, y1: next ? next.y : r.y + 640, h: ok ? 105 + 6 * Math.min(8, n) : 62, v: ok ? 1010 + 62 * Math.min(9, n) + 45 * Math.min(3, r.rush) : 800, vx: 0, k: 'ramp' };
  }

  // ---------------------------------------------------------------- the big squeeze
  /** Whoever wiggles when it comes is carried along, as long as nothing gets in the way. */
  private surf(r: Racer, t: number) {
    const z = r.dig > 0 ? null : this.zone(r.y, SURGE), { race } = this, { me } = race, was = this.surfing.get(r) ?? 0; if (!z || r.hop || r.pipe || r.strike) { this.surfing.delete(r); return; }
    const d = ahead(r.y, t), ok = d > -110 && d < 190 && r.drive > 0.45 && r.brake <= 0 && r.stun <= 0 && !r.rubbing; if (!ok) { if (was) { this.surfing.delete(r); r.boost = Math.max(r.boost, 0.8); } return; }
    if (!was) { this.surfing.set(r, t); if (r === me) { race.gain(r, 0.18); race.ev('mine:surf', r); this.caught = t; } } r.v = Math.max(r.v, SPEED + (d < 20 ? 90 : d > 110 ? -40 : 0)); r.drive = Math.max(r.drive, 0.6);
  }
  /** Is the player riding it? */
  get riding() { return this.surfing.has(this.race.me); }

  ground(r: Racer) {
    const L = this.race.level, z = this.zone(r.y), tube = L.zone('tube', r.y); let k = z?.n === CARPET ? 1.14 : 1;
    if (tube) { let q = tube.lanes[0], near = 1e9; for (const l of tube.lanes) { const d = Math.abs(at(l.xs, r.y - tube.y0) - r.x); if (d < near) { near = d; q = l; } } const with_ = q.v * laneRun(q, this.race.t)[1] > 0, hard = z?.n === SWING; k *= with_ ? (hard ? 1.16 : 1.05) : hard ? 0.86 : 0.95; }
    if (r === this.race.me && this.chain > 1) k *= 1 + 0.02 * Math.min(8, this.chain); return k;
  }
  touch() { /* the crowd is only hopped over, see `hop` */ }
  scout(r: { x: number; y: number; v: number }, look: number, n: number, line: (i: number, y: number) => number, cost: number[]) {
    const { race } = this, L = race.level;
    if (this.zone(r.y, JAM)) { const row = this.rows.find((q) => q.y > r.y + 40); if (row) for (let i = 0; i < n; i++) { const x = line(i, row.y), d = Math.min(...row.l.map((e) => Math.abs(e.x - x))); cost[i] += d < 26 ? -1.5 : Math.min(2, d / 90); } return; }
    // On which lanes the lashes push the right way by the time one gets there.
    const y = r.y + Math.min(look, 420), tube = L.zone('tube', y); if (tube) { const t = race.t + (y - r.y) / Math.max(200, r.v), hard = this.zone(y, SWING) ? 0.8 : 0.3; for (let i = 0; i < n; i++) { const x = line(i, y); let q = tube.lanes[0], near = 1e9; for (const l of tube.lanes) { const d = Math.abs(at(l.xs, y - tube.y0) - x); if (d < near) { near = d; q = l; } } if (q.v * laneRun(q, t)[1] < 0) cost[i] += hard; } }
  }
  /** Doors that change their mind catch whoever has already made up theirs. */
  hand(inp: Input, sk: Hand, dt: number, rng: () => number): boolean {
    const d = this.race.duel, b = d.on ? d.beat : null; if (!b || special(b) !== SHIFT || (d.phase === 'act' && !d.asks)) { this.key = -1; return false; }
    const k = d.n * 32 + d.at - (d.phase === 'act' ? 32 : 0); if (k !== this.key) { this.key = k; this.wrong = rng() < sk.blunder * 0.7 + 0.03; this.wait = 0; this.shown = 0; } const side = gapSide(d, b); if (side !== this.shown && (this.wait += dt) > sk.react + 0.1) { this.shown = this.wrong && this.shown ? this.shown : side; this.wait = 0; }
    if (this.shown) inp.dx = Math.max(-7, Math.min(7, (this.shown * 0.85 - d.side) * 95)); return false;
  }
}

const door = (m: 'goL' | 'goR', t = 1.1): Step => ({ m, n: DOOR, t, w: 0.6 }), shift = (m: 'goL' | 'goR', t = 1.45): Step => ({ m, n: SHIFT, t, w: 1.15 });

export const tube: Chapter = {
  name: ['L’Heure de Trompe', 'Rush Hour Tube'], line: ['Tout le monde est pressé. Pour aller où ?', 'Everybody is in a hurry. Where to?'], news: ['folk', 'giant', 'pipe'],
  theme: 3, dress: 13, len: 86600, diff: 0.4, egg: 'plain', shell: 3,
  host: { n: ['L’Ovule de pointe', 'The Rush Hour Egg'], say: [['Laissez descendre !', 'Let them off first!'], ['Avancez dans le fond !', 'Move right down inside!'], ['On ne pousse pas !', 'No pushing!'], ['Je ferme !', 'Doors closing!'], ['Prenez le suivant !', 'Take the next one!']] },
  how: ['Ses portes se ferment : passe du côté ouvert.', 'Its doors are closing: go for the gap.'],
  fight: { first: 1.6, gain: 0.7, layers: [
    { calm: [1.8, 2.3], combos: [[door('goL'), door('goR'), 'up'], ['freeze', ['mash', 7], 'charge'], [door('goR'), 'freeze', 'upL']] },
    { calm: [1.5, 1.9], combos: [[shift('goR'), 'up', door('goL')], ['back', ['mash', 8], shift('goL'), 'charge'], ['freeze', door('goR'), shift('goR'), 'upR'], [['beat', 3], shift('goL'), 'up']] },
    { calm: [1.2, 1.6], pace: 0.88, combos: [[['beat', 3], shift('goL'), ['mash', 9], 'charge'], [shift('goR'), shift('goL'), 'freeze', ['mash', 9]], [door('goL'), shift('goL'), ['beat', 4], 'up']] },
  ], words: { freeze: ['PERSONNE NE BOUGE !', 'NOBODY MOVE!'], back: ['DERRIÈRE LA LIGNE !', 'BEHIND THE LINE!'], mash: ['POUSSEZ !!!', 'PUSH!!!'], beat: ['HO… HISSE !', 'HEAVE… HO!'], charge: ['Prends ton élan…', 'Wind up…'] } },
  foes: { n: 9, hard: 0.62, gap: [-700, 2600], wrist: [6.5, 11], tie: 1, pace: 0.05 },
  poster: 'folk', where: (l, k) => (k === 'folk' ? [l.cx(4330), 4330] : null), toys: WILD, lay, act: (race) => new Rush(race),
};
