// 6. The Sliding Glacier. A frozen sperm bank: drawers as far as the eye can see, ancestors asleep inside, a ticket to take.
// One idea: every drawer moves on the same beat. Then the noise wakes the ancestors up, and their dancing brings the whole glacier down.
import type { Act } from '../acts';
import type { Fight } from '../boss';
import type { G } from '../generate';
import { DS, type Band, type Ent, type Zone } from '../level';
import type { Race, Racer } from '../race';
import type { Look } from '../world';
import { cross, door, letters, mine, needle, one, picket, rings, row, shut, weave, type Chapter, type Tale } from './kit';

/** Things of this level (`a` of an `own` thing).
 *  `DRAWER`: slides out of a bank. `b`: its side, times the share of the width it takes. `ph`: tenths of a second for a whole turn, plus where it starts (0 to 1). Without a turn, it opens with the thaw and stays open.
 *  `SLICK`: black ice, `r` wide and `b` long, both halved. `TUBE`: the pneumatic post, which swallows racers and spits them out `b` further on. `TICKET`: take a number. */
export const DRAWER = 1, SLICK = 2, TUBE = 3, TICKET = 4;
/** Stretches of its own: drawers that count as one series, slippery ground, the corridor where one keeps quiet, the thaw, the avalanche, the slides down which everything goes faster. */
export const RUN = 1, ICE = 2, HUSH = 3, THAW = 4, SLIDE = 5, CHUTE = 6;
/** Seconds a drawer takes to slide, and how long it sulks once it has been slammed shut. */
const GO = 0.3, SULK = 1.8;
/** Drawers in a row for a perfect series. */
export const SERIES = 8;
/** The avalanche stays that far behind at most. How long one rolls in its snowball, and how fast. */
const REACH = 480, BALL = 1.25, ROLLING = 640;
/** The number of the player, and the one being served when it all begins. */
export const NUMBER = 4812, SERVED = 37;

/** How much rivals wait for the player at the Egg, how much they catch up, and the seconds an average player needs there. */
const WAIT = 4, PULL = 8, PACE = 36;
const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v), soft = (f: number) => { const q = clamp(f, 0, 1); return q * q * (3 - 2 * q); };
/** Seconds for a whole turn of a drawer. */
export const turnOf = (e: Ent) => Math.floor(e.ph) / 10;

/** An ancestor out of its drawer, on its way to its own race. */
export interface Oldie { id: number; x: number; y: number; z: number; v: number; u: number; side: number; born: number; five: number; from: number }
export interface Bank extends Act {
  zones: Zone[]; at(n: number, y: number): Zone | null;
  /** How far out a drawer is, from 0 to 1, and where its front stands. */ out(e: Ent, t: number): number; front(e: Ent, t: number): number;
  /** Drawers passed in a row without a touch. */ series: number;
  /** When the ancestors woke up, and those who are about. */ thaw: number; oldies: Oldie[]; fives: number;
  /** The avalanche: its edge, its pace, since when, and when it came to rest. */ snow: { y: number; v: number; t: number; gone: number } | null;
  /** Those rolling in a snowball, since when. */ balls: Map<Racer, number>;
  tubes: Map<number, Band>; ticket: boolean;
  /** When the Egg thawed in its turn. */ disco: number;
  /** The number on the boards right now. */ served(): number;
}

function act(race: Race): Bank {
  const L = race.level, me = race.me, zones = L.zones.filter((z) => z.k === 'own'), grip = me.st.handling, passed = new Set<number>(), bumped = new Set<number>(), jumped = new Set<number>(), tubes = new Map<number, Band>(), balls = new Map<Racer, number>();
  let slick = 0, rest = 0, hushed = false, chain = -9;
  for (const e of L.ents) if (e.k === 'own' && e.a === TUBE) { // from its mouth to the middle of the path further on, straight over the walls
    const n = Math.ceil(e.b / DS) + 1, xs = new Float32Array(n), to = L.cx(e.y + e.b); for (let i = 0; i < n; i++) { const f = i / (n - 1); xs[i] = e.x + (to - e.x) * soft(f) + Math.sin(f * Math.PI * 3) * 60 * Math.sin(f * Math.PI); }
    tubes.set(e.id, { id: 900 + e.id, k: 'pipe', y0: e.y, y1: e.y + e.b, r: 46, xs, got: 0 });
  }
  if (race.duel.plan) race.duel.plan.words = COLD;
  // Some days the whole pack is in great shape, some days it has slept badly.
  const day = 0.66 + 0.8 * Math.random(); for (const r of race.racers) if (r.bot) { r.ai.wrist *= day; r.ai.gap += (day - 1.06) * 900; } const arm = new Map(race.racers.map((r) => [r, [r.ai.wrist, r.ai.skill]]));
  const at = (n: number, y: number) => zones.find((z) => z.n === n && y >= z.y0 && y < z.y1) ?? null;
  const free = (r: Racer) => !r.hop && !r.pipe && r.dig <= 0 && r.fin === null && r.kind !== 'net';

  const out = (e: Ent, t: number) => {
    const P = turnOf(e); if (!P) return A.thaw ? soft((t - A.thaw) / 0.22) : 0; if (e.tt !== undefined && t - e.tt < SULK) return Math.max(0, 1 - (t - e.tt) / 0.1);
    const q = (((t / P - (e.ph % 1)) % 1) + 1) % 1, m = GO / P; return q < m ? soft(q / m) : q < 0.5 ? 1 : q < 0.5 + m ? 1 - soft((q - 0.5) / m) : 0;
  };
  const front = (e: Ent, t: number) => { const w = (e.hi - e.lo) * Math.abs(e.b) * out(e, t); return e.b < 0 ? e.lo + w : e.hi - w; };

  /** A drawer in the way: meet it head on and it hurts, be on its way out and it only shoves. */
  const meet = (r: Racer, e: Ent, dt: number) => {
    const t = race.t, dy = r.y - e.y, s = Math.sign(e.b), rad = r.st.radius * 0.8;
    if (r === me && dy > e.r && !passed.has(e.id)) { passed.add(e.id); clear(e, t); }
    if (Math.abs(dy) > e.r + rad) return; const o = out(e, t); if (o < 0.05) return; const f = front(e, t), deep = s < 0 ? f + rad - r.x : r.x - f + rad; if (deep <= 0) return;
    if (r.mega > 0) { e.dead = true; r.boost = Math.max(r.boost, 0.5); if (r === me) race.gain(r, 0.03); race.ev('mine:smash', r, 0, '', (f + (s < 0 ? e.lo : e.hi)) / 2, e.y); return; }
    if (r.dash > 0 && turnOf(e)) { if (e.tt !== undefined && t - e.tt < SULK) return; e.tt = t; if (r === me) { race.gain(r, 0.1); r.boost = Math.max(r.boost, 0.8); race.freeze = 0.05; } race.ev('mine:slam', r, 0, '', f, e.y); return; }
    if (r === me && !bumped.has(e.id)) { bumped.add(e.id); A.series = 0; race.ev('mine:shove', me, s, '', f, e.y); }
    if (dy < 30 - e.r && o > 0.7 && deep > 12) race.hit(r, r.x + s, 'drawer');
    r.x -= s * Math.min(deep, 900 * dt); r.tx = s < 0 ? Math.max(r.tx, r.x + 26) : Math.min(r.tx, r.x - 26);
  };
  /** One more drawer behind: each of them is a note, and the whole tune is worth something. */
  const clear = (e: Ent, t: number) => {
    const z = at(RUN, e.y); if (!z || bumped.has(e.id)) return; const near = Math.abs(front(e, t) - me.x) < 62 && out(e, t) > 0.05;
    A.series++; race.ev('mine:note', me, A.series, near ? 'near' : '', me.x, me.y); if (near) race.gain(me, 0.05);
    if (A.series % SERIES === 0) { race.gain(me, 0.3); me.boost = Math.max(me.boost, 1.4); race.ev('mine:series', me, A.series / SERIES); }
  };

  /** The noise has woken them up. Each of them jumps out of its drawer as the player comes near, and runs. */
  const wake = (dt: number) => {
    const t = race.t, z = zones.find((q) => q.n === THAW); if (!z) return;
    if (!A.thaw) { if (me.y > z.y0 && me.y < z.y1 + 8000 && free(me)) { A.thaw = t; race.freeze = 0.45; race.ev('mine:thaw', me); } return; }
    L.near(me.y - 100, me.y + 1050, (e) => { if (e.k === 'own' && e.a === DRAWER && !turnOf(e) && !jumped.has(e.id) && e.y < z.y1) { jumped.add(e.id); const s = Math.sign(e.b), x = front(e, t); A.oldies.push({ id: e.id, x, y: e.y, z: 0, v: 420 + ((e.id * 37) % 5) * 38, u: s * (0.08 + ((e.id * 53) % 7) * 0.09), side: s, born: t, five: -9, from: x }); } });
    for (const o of A.oldies) {
      const q = clamp((t - o.born) / 0.55, 0, 1); o.y += o.v * (0.4 + 0.6 * q) * dt; const to = L.cx(o.y) + (o.u + 0.2 * Math.sin(t * 2.1 + o.id)) * L.hw(o.y); o.x = q < 1 ? o.from + (to - o.from) * q : to; o.z = 150 * q * (1 - q);
      if (!free(me) || o.z > 30 || t - o.five < 1 || Math.abs(o.y - me.y) > 44 || Math.abs(o.x - me.x) > 46) continue;
      o.five = t; A.fives = t - chain < 1.6 ? A.fives + 1 : 1; chain = t; race.gain(me, 0.07); me.boost = Math.max(me.boost, 0.8); me.tx += (me.x > o.x ? 1 : -1) * 22; race.ev('mine:five', me, A.fives, '', o.x, o.y);
    }
    A.oldies = A.oldies.filter((o) => o.y > me.y - 1000 && !(A.snow && o.y < A.snow.y - 40));
  };

  /** The glacier comes down. Whoever is caught rolls along in a snowball for a moment: some speed lost, nothing else. */
  const collapse = (dt: number) => {
    const t = race.t, z = zones.find((q) => q.n === SLIDE); if (!z) return;
    if (!A.snow) { if (me.y > z.y0 && me.y < z.y1 && free(me)) { A.snow = { y: me.y - 800, v: 700, t, gone: 0 }; rest = 1; race.freeze = 0.25; race.ev('mine:slide', me); } return; }
    const w = A.snow; if (w.gone) return; if (w.y > z.y1 - 60 || me.y > z.y1 + 700 || me.dig > 0) { w.gone = t; race.ev('mine:settled', me); return; }
    const gap = me.y - w.y, f = clamp((me.y - z.y0) / (z.y1 - z.y0), 0, 1), want = balls.has(me) ? ROLLING : gap > REACH ? me.v + (gap - REACH) * 2.5 : (rest -= dt) > 0 ? Math.min(me.v, 520) : (640 + 110 * f) * (1 + 0.12 * Math.sin((t - w.t) * 1.9));
    w.v += (want - w.v) * (1 - Math.exp(-4 * dt)); w.y = Math.min(z.y1, w.y + w.v * dt);
    if (balls.has(me) || !free(me) || me.y > w.y + 30) return; if (me.mega > 0) { w.y = me.y - 60; return; }
    if (me.shield) { me.shield = false; me.shieldT = 0; me.inv = 1; me.boost = Math.max(me.boost, 1); w.y = me.y - 330; rest = 2; race.ev('shieldpop', me); return; }
    balls.set(me, t); me.dash = me.brake = me.spin = 0; me.strike = null; me.hits++; race.ev('mine:ball', me);
  };
  const roll = (r: Racer, dt: number): boolean => {
    const t = race.t, w = A.snow, b = balls.get(r);
    if (b === undefined) { // rivals left behind ride the crest as if nothing was the matter
      if (!w || w.gone || r === me || r.kind === 'net' || !free(r)) return false; const y = w.y - 36 - ((r.ai.nerve * 997) % 60); if (r.y > y) return false;
      r.y = r.y < y - 1500 ? y - 1500 : Math.min(y, r.y + Math.max(w.v, 900) * dt); r.v = w.v; const [a, c] = L.span(r.x, r.y), to = a + (c - a) * (0.12 + 0.76 * r.ai.nerve); r.x += (to - r.x) * (1 - Math.exp(-3 * dt)); r.tx = r.px = r.x; r.inv = Math.max(r.inv, 0.3); return true;
    }
    const [lo, hi] = L.span(r.x, r.y), f = L.flow(r.x, r.y); r.v = ROLLING; r.y += ROLLING * dt; r.x = clamp(r.x + f * ROLLING * dt + ((lo + hi) / 2 - r.x) * 1.4 * dt, lo + 40, hi - 40); r.tx = r.px = r.x; r.twirl += 11 * dt; r.inv = 0.4;
    if (t - b < BALL && r.y < L.len - 2600) return true;
    balls.delete(r); r.twirl = 0; r.rush *= 0.55; r.v = 600; r.inv = 1.6; r.boost = Math.max(r.boost, 0.9); if (w) w.y = Math.min(w.y, r.y - 420); rest = 2.6; race.ev('mine:unball', r); return false;
  };

  const A: Bank = {
    zones, at, out, front, series: 0, thaw: 0, oldies: [], fives: 0, snow: null, balls, tubes, ticket: false, disco: 0,
    served: () => (A.disco ? NUMBER : me.dig > 0 ? NUMBER - 1 : A.thaw ? Math.min(NUMBER - 1, SERVED + 2 + Math.floor((race.t - A.thaw) * 1500)) : SERVED + Math.floor(Math.max(0, me.y) / 21000)),
    step(dt) {
      // Slippery ground: the thumb is obeyed a little later.
      let on = false; L.near(me.y - 330, me.y + 330, (e) => { if (e.k === 'own' && e.a === SLICK && over(e, me)) on = true; }); if (on && !slick && free(me)) race.ev('mine:slick', me); slick = on ? 1 : 0;
      const want = grip * (on ? 0.5 : at(ICE, me.y) || at(CHUTE, me.y) ? 0.68 : 1); me.st.handling += (want - me.st.handling) * (1 - Math.exp(-7 * dt));
      if (!hushed && at(HUSH, me.y)) { hushed = true; race.ev('mine:hush', me); }
      if (race.t > 0) { wake(dt); collapse(dt); }
      // At a counter, one queues: nobody gets far ahead of the player, nobody stays far behind, and the slower the player, the slower the queue.
      if (race.woke !== null && me.fin === null) {
        const late = race.t - me.docked, flow = me.dig > 0 && late > 6 ? clamp(0.4 + (0.6 * me.dig * PACE) / late, 0.74, 1.2) : 0.95;
        for (const r of race.racers) if (r.kind === 'bot') { const q = me.dig - r.dig, [w, k] = arm.get(r)!; r.ai.wrist = w * clamp(1 + (q < 0 ? WAIT : PULL * clamp(flow - 0.6, 0, 1)) * q, 0.2, 2) * flow; if (r.dig > 0) r.ai.skill = clamp(k + 2 * q + 1.6 * (flow - 1), -0.7, 1.2); }
      }
      const d = race.duel; if (!A.disco && d.on && d.heat === 2 && d.phase === 'calm') { A.disco = race.t; d.plan!.words = DISCO; race.ev('mine:disco', me); }
    },
    carry: (r, dt) => roll(r, dt),
    ground(r) { let k = at(CHUTE, r.y) ? 1.16 : at(HUSH, r.y) ? 1.1 : at(ICE, r.y) ? 1.05 : 1; L.near(r.y - 330, r.y + 330, (e) => { if (e.k === 'own' && e.a === SLICK && over(e, r)) k = 1.36; }); return r.kind === 'bot' ? k * clamp(1.2 - (r.y - me.y) / 3500, 0.68, 1) : k; }, // whoever is far ahead stops to read the labels
    touch(r, e, dt) {
      if (e.a === DRAWER) meet(r, e, dt);
      else if (e.a === TICKET) { if (r === me && !A.ticket && r.y > e.y) { A.ticket = true; race.gain(me, 0.1); me.boost = Math.max(me.boost, 0.9); race.ev('mine:ticket', me, NUMBER, '', e.x, e.y); } }
      else if (e.a === TUBE && Math.abs(r.x - e.x) < e.r && Math.abs(r.y - e.y) < 26 && !r.strike) { r.pipe = tubes.get(e.id)!; r.dash = r.brake = 0; race.ev('pipe', r); }
    },
    scout(r, look, n, line, cost) {
      const t = race.t; L.near(r.y - 60, r.y + look + 160, (e) => {
        if (e.k !== 'own') return;
        if (e.a === DRAWER) { if (r.y > e.y + e.r) return; const eta = t + Math.max(0, e.y - e.r - r.y) / Math.max(200, r.v), k = Math.max(out(e, eta), out(e, eta + 0.14)); if (k < 0.1) return; const w = (e.hi - e.lo) * Math.abs(e.b) * k; for (let i = 0; i < n; i++) { const x = line(i, e.y), in_ = e.b < 0 ? e.lo + w + 24 - x : x - e.hi + w + 24; if (in_ > 0) cost[i] += 2.4 + in_ * 0.006; } }
        else if (e.a === SLICK) { for (let i = 0; i < n; i++) if (Math.abs(line(i, e.y) - e.x) < e.r) cost[i] -= 0.5; }
        else if (e.a === TUBE && e.y > r.y) { for (let i = 0; i < n; i++) if (Math.abs(line(i, e.y) - e.x) < e.r) cost[i] -= 1; }
      });
      if (r === me) for (const o of A.oldies) if (o.y > r.y + 20 && o.y < r.y + look && t - o.five > 1) for (let i = 0; i < n; i++) if (Math.abs(line(i, o.y) - o.x) < 40) cost[i] -= 0.7;
    },
    shuts(y, t) { const l: [number, number][] = []; L.near(y - 110, y + 110, (e) => { if (e.k !== 'own' || e.a !== DRAWER || Math.abs(y - e.y) > e.r + 8) return; const o = turnOf(e) ? out(e, t) : 1; if (o < 0.12) return; const w = (e.hi - e.lo) * Math.abs(e.b) * o; l.push(e.b < 0 ? [e.lo - 60, e.lo + w] : [e.hi - w, e.hi + 60]); }); return l; },
  };
  return A;
}
const over = (e: Ent, r: Racer) => ((r.x - e.x) / e.r) ** 2 + ((r.y - e.y) / e.b) ** 2 < 1;

// ------------------------------------------------------------------ the track
const look = (id: string, dark: boolean, c: string[]): Look => ({ id: 's5.' + id, dark, bg: c[0], bg2: c[1], deco: c[2], deco2: c[3], wall: c[4], wall2: c[5], line: c[6], accent: c[7], danger: c[8], danger2: c[9], soft: c[10] });
/** The archives, where nobody has turned the light on since 1974; the corridor where one keeps quiet; a certain Saturday night; and the morning after. */
const ARCHIVE = look('files', true, ['#27457f', '#1f3a6e', '#35589a', '#4f78bd', '#a9dcf2', '#7fbfe0', '#0f1f47', '#ffce3a', '#ff6f91', '#ffd0dc', '#8fe3ff']), QUIET = look('hush', true, ['#141d4d', '#101840', '#1f2b66', '#2c3b80', '#5f86c9', '#4a6db0', '#0a0f2e', '#ffce3a', '#ff6f91', '#ffd0dc', '#8fb4ff']),
  PARTY = look('party', true, ['#5c1a78', '#6f2389', '#8a339c', '#c24a8f', '#ffa63c', '#f27f2e', '#22083a', '#ffe45c', '#3fe0d0', '#c9fff6', '#ff9ad0']), MORNING = look('morning', false, ['#e9f6ff', '#d3ebfb', '#bfe0f6', '#ffffff', '#5b8fe0', '#4274c8', '#20123f', '#ff9a3c', '#e8447a', '#ffc4d8', '#c9f0ff']);

function lay(t: Tale) {
  const mood = (l: Look, y = t.y) => t.zone('mood', y, y + 60, { look: l });
  /** A drawer on one side. `turn`: seconds for a whole turn, 0 to wait for the thaw. `ph`: where in its turn it starts. */
  const drawer = (g: G, side: number, dy: number, share: number, turn: number, ph = 0, r = 72) => mine(g, DRAWER, side, dy, r, side * share, Math.round(turn * 10) + (((ph % 1) + 1) % 1) * 0.999);
  /** The dance of the drawers: all those on the left are out, then all those on the right. */
  const dance = (h: number, n: number, step: number, share: number, turn: number, f?: (g: G) => void, wave = 0) => { const y0 = t.part(h, 500 + n * step, (g) => { for (let i = 0; i < n; i++) drawer(g, i % 2 ? 1 : -1, 420 + i * step, share, turn, (i % 2 ? 0.5 : 0) + (wave ? (i * step) / wave / turn : 0)); f?.(g); }); t.own(RUN, y0 + 200, t.y, { v: turn }); };
  const slick = (g: G, u: number, dy: number, w = 62, l = 230) => mine(g, SLICK, u, dy, w, l);

  // The counter: take a number, like everybody else.
  t.bare(300, 240); t.part(300, 1500, (g) => { mine(g, TICKET, 0, 380, g.w); rings(g, [0, 0, 0], 620, 330); });
  // One drawer at a time, slow, with plenty of room.
  dance(320, 4, 760, 0.48, 3.6, (g) => { rings(g, [0.3, -0.3], 780, 760); });
  t.part(255, 1700, (g) => { door(g, 450, 90, 0.6); one(g, 'ring', 0, 800, 42); door(g, 1150, 84, 0.68, 2); });
  // Now they all move together: left, right, left, right.
  dance(330, 8, 400, 0.52, 2.8);
  // Down the ice slide, flat out.
  let y = t.y; t.curve(430, 122, 1900, (g) => { g.band('flow', 40, 1880, 66, () => 0); }); t.curve(-560, 112, 2100, (g) => { g.band('flow', 0, 1900, 66, () => 0); one(g, 'ring', 0, 1000, 44); }); t.own(CHUTE, y, t.y);
  // Behind a skin of frost: the staff corridor.
  t.cut(400, 1100, [
    { k: 'sealed', h: 120, n: ['Réservé au personnel', 'Staff only'], f: (g, len) => { for (let i = 0; 200 + i * 560 < len; i++) slick(g, 0, 300 + i * 560, 70, 250); g.give('shield', 0, len * 0.6); } },
    { k: 'calm', h: 185, n: ['Public', 'Public'], f: (g, len) => { one(g, 'boulder', 0.4, len * 0.75, 46); door(g, len * 0.3, 84, 0.7, 1); } }], -160); shut(t, -1);
  // The frozen lake: huge, slippery, and rocks of ice rolling across.
  mood(ARCHIVE, t.y + 200); y = t.y; t.part(600, 4500, (g) => {
    [[-0.4, 380], [0.05, 1000], [0.5, 1650], [0.1, 2350], [-0.45, 3000], [0.1, 3750]].forEach(([u, dy]) => slick(g, u, dy, 78, 270));
    g.isle(0.52, 900, 230, 105); g.isle(-0.5, 1700, 260, 120); g.isle(0.45, 2650, 230, 110); g.isle(-0.02, 3150, 200, 80); 
    [[-0.1, 1500], [-0.2, 2700], [-0.4, 3600]].forEach(([u, dy]) => one(g, 'boulder', u, dy, 56)); letters(g, [0.05, 1000], [-0.45, 3000], [0.1, 3700], [0, 4050], [0, 4350]);
  }); t.own(ICE, y, t.y);
  // The archives: a giant goes straight through them.
  dance(390, 9, 290, 0.5, 3, (g) => { letters(g, [0, 130], [0, 565], [0, 1145]); });
  // A crack in the ice, barely wide enough.
  t.part(80, 1500, (g) => { g.band('rail', 60, 1450, 22, weave(0.22, 2)); }); 
  // The giant filing cabinet: every open drawer is a way through.
  const narrow = (g: G, n: number, turn: number) => { for (let i = 0; i < n; i++) drawer(g, i % 2 ? 1 : -1, 160 + i * 330, 0.34, turn, i % 2 ? 0.5 : 0, 58); };
  t.web(560, [
    { len: 1100, veins: [{ f: (g, len) => g.band('rail', 20, len - 20, 22, weave(0.3, 1)) }, { f: (g) => { narrow(g, 2, 2.8); letters(g, [0, 650]); } }, { w: 1.4, f: (g) => { one(g, 'ring', 0, 260, 38); one(g, 'pillar', 0.35, 560, 36); } }, { f: (g) => { one(g, 'spike', -0.45, 260, 17); one(g, 'spike', 0.45, 620, 17); g.give('shield', 0, 460); } }, { w: 0.75, f: (g, len) => slick(g, 0, len * 0.5, 50, len * 0.44) }] },
    { len: 1200, veins: [{ w: 0.7, f: (g) => { mine(g, TUBE, 0, 420, 46, 3000); } }, { w: 1.3, f: (g) => { cross(g, 'bact', 220, 0.5, 1); cross(g, 'bact', 640, 0.5, 1.1, 2); letters(g, [0, 430]); } }, { f: (g, len) => { g.band('rail', 20, len - 20, 22, () => 0); one(g, 'spike', 0.62, 500, 16); } }, { w: 1.4, f: (g) => { narrow(g, 3, 2.6); } }] },
    { len: 1100, veins: [{ f: (g) => { narrow(g, 2, 2.4); } }, { w: 0.7, f: (g, len) => slick(g, 0, len * 0.5, 50, len * 0.44) }, { w: 1.3, f: (g) => { one(g, 'ring', 0, 200, 38); needle(g, 0, 620, 120, 16); } }, { f: (g, len) => { g.band('flow', 10, len - 10, 60, () => 0); one(g, 'bumper', 0.6, 430, 28); } }, { f: (g) => { letters(g, [0, 300]); one(g, 'spike', 0.3, 640, 17); } }] },
  ], { gap: 440 });
  // The staff is on strike.
  t.part(245, 2750, (g) => { picket(g, 820); door(g, 1290, 82, 0.72, 1); picket(g, 2380); });
  // Second slide.
  y = t.y; t.curve(-520, 150, 2300, (g) => { g.band('flow', 40, 2200, 80, () => 0); rings(g, [0.1, 0], 600, 900); }); t.own(CHUTE, y, t.y);
  // The drawers again, faster, one wave after the other.
  dance(350, 8, 340, 0.5, 2.2, (g) => { letters(g, [0, 590], [0, 1950]); }, 1500);
  // Quiet, please. (They are asleep.)
  mood(QUIET); y = t.y; t.part(215, 2700, (g) => { for (let i = 0; i < 3; i++) one(g, 'ring', 0, 500 + i * 700, 44); }); t.own(HUSH, y + 250, t.y);
  // Too much noise.
  mood(PARTY, t.y + 110); y = t.y; t.part(400, 4000, (g) => { for (let i = 0; i < 22; i++) drawer(g, i % 2 ? 1 : -1, 260 + i * 160, 0.13 + (i % 3) * 0.025, 0, 0, 58); letters(g, [-0.35, 1500], [0.35, 2300], [0, 3100]); }); t.own(THAW, y + 120, t.y);
  // And the whole glacier comes down.
  y = t.y; mood(MORNING); t.curve(480, 270, 2100, (g) => { g.band('flow', 300, 2050, 110, weave(0.25, 1)); });
  t.part(320, 2300, (g) => { for (let i = 0; i < 5; i++) drawer(g, i % 2 ? 1 : -1, 300 + i * 420, 0.44, 0); }); t.curve(-560, 210, 2300, (g) => { g.band('flow', 0, 2280, 90, weave(0.3, 1)); }); t.bare(700, 220);
  t.own(SLIDE, y + 200, t.y); t.leap(2000, 230, 1350);
  t.done();
}

// ------------------------------------------------------------------ the fight
/** A frozen clerk. Its shell freezes over again, it sneezes, it slams its drawers. Then it thaws, and it turns out it had been in there since 1978. */
const COLD: Fight['words'] = { mash: ['IL REGÈLE ! FRÉTILLE !', 'FREEZING OVER! WIGGLE!'], blow: ['ATCHOUM !', 'ACHOO!'], beat: ['TAMPONNE !', 'STAMP IT!'], turn: ['MONTE LE CHAUFFAGE !', 'TURN UP THE HEAT!'], charge: ['Recule et brise la glace…', 'Back up, break the ice…'], freeze: ['CONTRÔLE !', 'INSPECTION!'], goL: ['TIROIR ! À GAUCHE !', 'DRAWER! GO LEFT!'], goR: ['TIROIR ! À DROITE !', 'DRAWER! GO RIGHT!'] };
const DISCO: Fight['words'] = { mash: ['DANSE !!!', 'DANCE!!!'], beat: ['EN RYTHME !', 'FEEL THE BEAT!'], freeze: ['STATUE !', 'STRIKE A POSE!'], goL: ['PAS À GAUCHE !', 'STEP LEFT!'], goR: ['PAS À DROITE !', 'STEP RIGHT!'], up: ['DOIGT EN L’AIR !', 'POINT UP!'], upL: ['HAUT, À GAUCHE !', 'UP, TO THE LEFT!'], upR: ['HAUT, À DROITE !', 'UP, TO THE RIGHT!'], charge: ['Recule… moonwalk !', 'Back up… moonwalk!'] };
const fight: Fight = {
  first: 1.8, gain: 0.9, words: COLD, layers: [
    { calm: [2.2, 2.8], combos: [['goL', 'up', 'goR'], [['beat', 3], 'upL', 'upR'], ['goR', 'goL', 'charge']] },
    { calm: [1.9, 2.5], pace: 0.95, combos: [[['mash', 7], 'blow', 'up'], ['goL', 'goR', ['turn', 1.3], 'up'], ['blow', 'upR', 'upL', 'charge']] },
    { calm: [1.6, 2.1], pace: 0.9, combos: [['goL', 'goR', 'goL', 'up'], [['beat', 4], 'freeze', 'upR'], ['goR', 'upL', 'freeze', ['mash', 7]], ['upL', 'upR', 'goL', 'charge']] },
  ],
};

export const glacier: Chapter = {
  name: ['Le Glacier à Tiroirs', 'The Sliding Glacier'], line: ['Prière de fermer la porte.', 'Kindly shut the door.'], news: ['gate', 'boulder', 'sealed'],
  theme: 5, len: 74600, diff: 0.26, egg: 'jar', shell: 2.1, fight,
  host: { n: ['L’Ovule du guichet', 'The Counter Egg'], say: [['Vous avez pris un numéro ?', 'Did you take a number?'], ['Fermez, il y a un courant d’air !', 'Shut that, there is a draught!'], ['Il manque un formulaire.', 'There is a form missing.'], ['Atch… non, rien.', 'Ach… no, false alarm.']] },
  how: ['Brise la glace avant qu’elle ne regèle.', 'Break the ice before it freezes over.'],
  foes: { n: 9, hard: 0.6, gap: [-1300, 1500], wrist: [8, 13], tie: 1, pace: 0.08 },
  poster: 'gate', toys: [], lay, act,
};
