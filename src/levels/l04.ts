// 4. Grumpy Undergrowth. Everybody is asleep, and somebody is about to touch the alarm clock. From then on the whole wood is on strike: picket lines, burrows, and the Great March, torn through banner after banner.
import { DS, type Ent, type Zone } from '../level';
import { ease, G } from '../generate';
import type { Act } from '../acts';
import type { Duel, Step } from '../boss';
import type { Race, Racer } from '../race';
import { WILD, hedge, kids, letters, mine, needle, one, picket, rings, row, weave, type Chapter, type Tale } from './kit';

/** Things of this level: a big sleeper on a bank (`b`: its side), the alarm clock, the bush in front of the secret path, and a sign on a bank (`b`: which one). */
export const SNORER = 1, CLOCK = 2, BUSH = 3, SIGN = 4;
/** Its zones: hush, the way out once everybody is up, the secret path, the Great March, and the clearing. */
export const HUSH = 1, UP = 2, SECRET = 3, MARCH = 4, GLADE = 5;

// ------------------------------------------------------------------ the Great March
/** One rank of strikers from bank to bank, arm in arm around a paper banner. `u`: where the banner is, `at`: how far behind the tail of the march, `n`: number of its slogan, `last`: the one that ends it. The head of the march is one single banner, from bank to bank. */
export interface Rank { u: number; at: number; w: [string, string]; n: number; last: boolean; head: boolean }
/** Half width of a banner, how far the march goes in all, and from how far off it sets out. */
export const PAPER = 78, STROLL = 2000, SIGHT = 2400;
export const RANKS: Rank[] = (() => {
  const out: Rank[] = []; let at = 0, n = 0;
  const slogan = (words: [string, string][], us: number[], step: number, rest: number) => { words.forEach((w, i) => { out.push({ u: us[i], at, w, n, last: i === words.length - 1, head: false }); at += step; }); at += rest; n++; };
  slogan([['MOINS', 'LESS'], ['DE', 'OF THE'], ['COURSE', 'RACING'], ['PLUS DE', 'MORE'], ['SIESTE !', 'NAPPING!']], [0, 0.22, 0.44, 0.22, 0], 390, 330);
  slogan([['300', '300'], ['MILLIONS', 'MILLION'], ['DE CANDIDATS', 'APPLICANTS'], ['UN SEUL', 'ONE'], ['POSTE !', 'JOB!']], [-0.3, -0.52, -0.2, 0.12, 0.4], 350, 470);
  slogan([['NON', 'NO'], ['NON', 'NO'], ['NON', 'NO'], ['NON', 'NO'], ['NON', 'NO'], ['ET NON !', 'AND NO!']], [0.24, 0.02, -0.2, -0.34, -0.3, -0.12], 205, 520);
  out.push({ u: 0, at, w: ['TOUS ENSEMBLE, MAIS DEMAIN !', 'ALL TOGETHER, BUT TOMORROW!'], n, last: true, head: true }); return out;
})();
const LONG = RANKS[RANKS.length - 1].at, TAIL = 420;
/** What a player covers from the moment it sets out to the moment its head is torn, at the very edge of the clearing. The march keeps step with that: however fast one goes, each rank is met at the same place. */
const SPAN = SIGHT + TAIL + LONG + STROLL;

function lay(t: Tale) {
  // Night. Nobody is up. Tiptoe, then.
  t.bare(300, 250);
  t.part(255, 1500, (g) => { one(g, 'ring', 0, 200, 40); one(g, 'spike', -0.8, 60, 18); one(g, 'spike', 0.8, 330, 18); one(g, 'spike', 0, 660, 20); needle(g, 0, 1180, 230); mine(g, SIGN, -0.78, 380, 30, 0); });
  // The first fork: a thread between two rows of beds, or letters in the middle of the dormitory.
  t.cut(440, 1250, [
    { k: 'turbo', h: 150, f: (g, len) => { const u = weave(0.3, len / 1500); g.band('rail', 40, len - 40, 24, u); for (let i = 0; 260 + i * 330 < len; i++) one(g, 'spike', u((220 + i * 330) / (len - 80)) + (i % 2 ? 0.66 : -0.66), 260 + i * 330, 18); } },
    { k: 'letters', h: 185, f: (g, len) => { row(g, 'spike', [0.42, -0.42, 0.42], 260, 470, 19); letters(g, [-0.42, 260], [0.42, 730]); one(g, 'ring', -0.3, len - 120, 40); } },
  ], 160);
  // The big dormitory. Beds in rows, and an aisle wherever you look.
  t.part(500, 2700, (g) => { for (let i = 0; i < 7; i++) for (const u of i % 2 ? [-0.88, -0.44, 0, 0.44, 0.88] : [-0.66, -0.22, 0.22, 0.66]) one(g, 'spike', u, 260 + i * 360, 19); letters(g, [0.22, 1340]); });
  // Downhill, past the heavy sleepers: every snore is one more push.
  const snore = (g: G, len: number, s: number) => { for (let i = 0; 330 + i * 620 < len; i++) { const q = i % 2 ? s : -s; mine(g, SNORER, q * 1.02, 330 + i * 620, 84, q); } };
  t.curve(340, 310, 1500, (g) => { g.band('flow', 0, 1500, 112, weave(0.24, 0.5)); rings(g, [0.2], 760, 1); snore(g, 1500, 1); });
  t.curve(-430, 310, 1600, (g) => { g.band('flow', 0, 1560, 112, weave(-0.24, 0.5)); rings(g, [-0.2], 780, 1); snore(g, 1600, 1); });
  // Hush. A tiny path, and what hangs at the end of it.
  let a = t.y + 200; t.curve(170, 86, 560); t.curve(-220, 80, 640, (g) => mine(g, SIGN, -1.1, 60, 30, 1)); t.part(290, 850, (g) => { mine(g, CLOCK, 0, 640, 66); for (const s of [-1, 1]) { one(g, 'spike', s * 0.62, 470, 19); one(g, 'spike', s * 0.78, 640, 19); one(g, 'spike', s * 0.62, 810, 19); } }); t.own(HUSH, a, t.y - 210);

  // Who did that? Everybody is up, and nobody is happy. Run!
  t.mood(1, t.y - 180); a = t.y - 210; t.curve(330, 300, 2300, (g) => { g.band('flow', 60, 2250, 116, weave(0.26, 0.7)); rings(g, [0.26, -0.1, -0.24], 420, 640); for (let i = 0; i < 6; i++) one(g, 'spike', i % 2 ? 0.86 : -0.86, 260 + i * 330, 19); }); t.own(UP, a, t.y);
  // On strike! The first line stands alone, at the end of a straight.
  t.part(235, 1900, (g) => { rings(g, [0, 0], 200, 450); picket(g, 1330); });
  // Three ways round the trouble: straight through it, asleep on one's feet, or letters among the thorns.
  t.cut(560, 1500, [
    { k: 'wrong', n: ['Piquet', 'Picket'], h: 165, f: (g, len) => { picket(g, 700); g.band('flow', 820, len + 500, 76, () => 0); rings(g, [0, 0], 1100, 600); } },
    { k: 'calm', h: 190, f: (g, len) => { for (let i = 0; 160 + i * 560 < len - 200; i++) { kids(g, i % 2 ? 0.4 : -0.4, 160 + i * 560); one(g, 'bumper', i % 2 ? -0.5 : 0.5, 240 + i * 560, 34); } } },
    { k: 'letters', h: 160, f: (g, len) => { for (let i = 0; i < 4; i++) needle(g, i % 2 ? 0.22 : -0.22, i ? 780 + i * 440 : 190, 156); letters(g, [-0.22, 190], [0.22, 1220]); } },
  ], -220);
  // Hedges, then a line. Or whatever that sign has to hide.
  hidden(t);
  // Four letters in a row, and a whole meeting to walk through.
  t.part(300, 700, (g) => { g.band('flow', 0, 700, 70, () => 0); letters(g, [0, 60], [0, 230], [0, 400], [0, 570]); });
  t.part(540, 2700, (g) => {
    const block = (u: number, dy: number, w: number, d: number) => { for (let i = 0; i < d; i++) for (let k = 0; k < w; k++) one(g, 'spike', u + ((k - (w - 1) / 2) * 62) / 540, dy + i * 74, 19); };
    block(0, 330, 4, 3); block(-0.68, 660, 3, 3); block(0.68, 660, 3, 3); block(0, 1000, 5, 3); block(-0.7, 1370, 3, 3); block(0.7, 1370, 3, 3); block(-0.2, 1700, 3, 3); block(0.36, 1880, 3, 2); block(0, 2240, 5, 3); block(-0.76, 2140, 2, 3); block(0.8, 2300, 2, 2);
  });
  // Their burrows. Every one of them has something to say for itself.
  t.web(430, [
    { len: 1050, veins: [
      { f: (g, l) => { g.band('flow', 0, l, 56, () => 0); one(g, 'spike', 0.62, l * 0.6, 17); } },
      { w: 1.35, f: (g, l) => { for (let i = 0; 60 + i * 270 < l; i++) one(g, 'bumper', i % 2 ? 0.55 : -0.55, 60 + i * 270, 28); } },
      { f: (g, l) => { g.band('rail', 0, l, 22, weave(0.35, 1)); } },
      { w: 1.2, f: (g, l) => { letters(g, [0, l * 0.5]); needle(g, 0, l * 0.5 - 170, 132, 17); } },
    ] },
    { len: 1050, veins: [
      { w: 1.2, f: (g, l) => { g.band('rail', 0, l, 22, weave(-0.3, 1)); one(g, 'spike', -0.66, l * 0.75, 17); one(g, 'spike', 0.66, l * 0.25, 17); } },
      { w: 1.4, f: (g, l) => { kids(g, 0, l * 0.2, 5); one(g, 'ring', 0, l * 0.9, 38); } },
      { f: (g, l) => { g.band('flow', 0, l, 54, () => 0); one(g, 'spike', -0.6, l * 0.5, 17); } },
    ] },
  ], { gap: 420, wall: 34, bend: 200 });
  // Drums. Somewhere ahead, behind the next bend, and there is hardly room for one.
  t.curve(190, 78, 620); t.curve(-260, 74, 760, (g) => one(g, 'ring', 0, 380, 32));
  // The Great March.
  t.grow(292); a = t.y; t.part(292, TAIL + LONG + STROLL, () => {}); t.own(MARCH, a, t.y); t['full'].push([a - 700, a]);
  // Through. Not a soul ahead, and the sun is up.
  t.zone('mood', t.y, t.y + 60, { look: DAWN }); a = t.y; t.part(600, 3300, (g) => { const u = COURSE; g.band('flow', 0, 3250, 210, u); for (let i = 0; i < 6; i++) one(g, 'ring', u((i * 500 + 300) / 3250), 300 + i * 500, 46); letters(g, [u(0.66), 2150]); }); t.own(GLADE, a, t.y);
  // One last word: no gap, a small gap, no gap.
  t.part(235, 2500, (g) => { picket(g, 520); needle(g, 0.1, 1230, 165); one(g, 'ring', 0.1, 1230, 38); picket(g, 1960); });
  t.done();
}

/** Where the current goes in the clearing. */
export const COURSE = weave(0.2, 0.8);
/** The wood in the first light of the morning. */
const DAWN = { id: 's3.2', dark: false, bg: '#fff0b8', bg2: '#ffe08c', deco: '#ffd06a', deco2: '#fff8dc', wall: '#5fc06a', wall2: '#3f9f56', line: '#20123f', accent: '#ff9a3c', danger: '#e8447a', danger2: '#ffc4d8', soft: '#d6fff2' };

/** Hedges and a picket line for everybody, and along the left bank a small path that a bush does its best to hide: two letters, a thread, and no line at all. */
function hidden(t: Tale) {
  const H = 300, w = 58, D = 420, T = 150, y0 = Math.ceil((t.grow(H) + 260) / DS) * DS, y1 = y0 + Math.ceil(2700 / DS) * DS; t.y = y0;
  const p = (y: number) => ease((y - y0) / D) * ease((y1 - y) / D), small = { c: (y: number) => t.bend(y) - H + w - T * p(y), h: () => w }, wide = { c: (y: number) => t.bend(y) + w, h: () => H - w };
  t.split(y0, y1, [small, wide]); const s = new G(t, small, y0, y1 - y0, t.w.diff), g = new G(t, wide, y0, y1 - y0, t.w.diff);
  mine(s, BUSH, 0, -40, 92); mine(s, SIGN, -0.35, -330, 30, 2); s.band('rail', 380, 2400, 22, weave(0.2, 1.5)); letters(s, [0.2, 900], [-0.2, 1500]); rings(s, [0], 2560, 1); t.own(SECRET, y0 + 260, y1 - 200);
  for (let i = 0; i < 2; i++) hedge(g, i % 2 ? 1 : -1, 420 + i * 620, 0.44); rings(g, [0.45, -0.45], 420, 620); picket(g, 1920);
  t.y = y1; t.keys.push([y1, H]); t['full'].push([y0 - 500, y1]);
}

// ------------------------------------------------------------------ the rules
/** How much a rival's pace against the Egg depends on who is ahead. */
const HAGGLE = 3, DENIED = 5, PITY = 5.6, UPP = 0.4;
export class Strike implements Act {
  readonly own: Zone[]; readonly clock: Ent; readonly bush: Ent; /** Wooden signs. */ readonly boards: Ent[]; private march: Zone; private spikes: Ent[]; private snorers: Ent[]; private bed = 0; private snore = 0; private lastBed = -999; /** Notes of the lullaby so far. */ private notes = 0; private here: Zone | null = null;
  /** When the alarm clock went off, and thanks to whom. */ rang = -1; who: Racer | null = null;
  /** As far as the player has been. */ private best = 0; /** When the march set out, and where each rank was torn or shoved (`ok`: right through the banner). */ off = -1; torn: ({ t: number; x: number; ok: boolean } | undefined)[] = [];
  /** Which rank comes next for each racer. */ private next = new Map<Racer, number>();
  /** Banners torn in a row by the player, and whether the head of the march is behind. */ rips = 0; through = -1; private clean = 0; private lines = 0; private found = false;
  constructor(readonly race: Race) {
    const L = race.level, own = L.ents.filter((e) => e.k === 'own').sort((a, b) => a.y - b.y); this.own = L.zones.filter((z) => z.k === 'own'); this.clock = own.find((e) => e.a === CLOCK)!; this.bush = own.find((e) => e.a === BUSH)!; this.boards = own.filter((e) => e.a === SIGN); this.march = this.own.find((z) => z.n === MARCH)!;
    this.snorers = own.filter((e) => e.a === SNORER); this.spikes = L.ents.filter((e) => e.k === 'spike' && e.y < this.clock.y).sort((a, b) => a.y - b.y);
  }
  /** Bad answers of the player so far. */ private slips = 0; private told = '';
  /** Usual strokes per second of each rival against the Egg, and whether its answer to the combo under way has been judged. */ private arms = new Map<Racer, { w: number; judged: boolean }>();
  /** The steward haggles longest with whoever is ahead, and turns down more of their papers: nobody runs away with this fight, and nobody is out of it either. */
  private haggle() {
    const { me, racers, duel } = this.race; if (me.dig <= 0) return; if (duel.result !== this.told) { this.told = duel.result; if (duel.result === 'lost') this.slips++; } const pity = Math.min(1, this.slips / PITY);
    for (const r of racers) if (r.bot && r.dig > 0 && r.fin === null) {
      let q = this.arms.get(r); if (!q) this.arms.set(r, q = { w: r.ai.wrist, judged: false }); const d = me.dig - r.dig; r.ai.wrist = q.w * Math.exp(HAGGLE * Math.max(-0.4, Math.min(UPP, d))) * (1 - 0.45 * pity);
      if (r.trial <= 0) q.judged = false; else if (!q.judged) { q.judged = true; if (r.pass ? Math.random() < Math.max(d < 0.1 ? 0.95 * pity : 0, (-d - 0.12) * DENIED) : Math.random() < d * 6 - pity) r.pass = !r.pass; }
    }
  }
  zone(y: number, n?: number) { for (const z of this.own) if (y >= z.y0 && y < z.y1 && (!n || z.n === n)) return z; return null; }
  /** Is this one still asleep? */
  asleep(y: number, t: number) { return this.rang < 0 ? y < this.clock.y + 1500 : t - this.rang < 0.5 && y < this.clock.y + 1500; }

  step() {
    const { race } = this, { me, t } = race; if (t <= 0) return; this.haggle();
    const z = me.dig > 0 ? null : this.zone(me.y); if (z !== this.here) { this.here = z; if (z && !(z.n === SECRET)) race.ev('mine:enter', me, z.n); }
    if (this.rang < 0) this.night(t);
    if (z?.n === SECRET && !this.found && me.x < race.level.cx(me.y) - 215) { this.found = true; race.gain(me, 0.12); me.boost = Math.max(me.boost, 0.9); race.ev('mine:found', me); }
    if (race.slipped > this.lines) { this.lines = race.slipped; me.boost = Math.max(me.boost, 1.1); race.gain(me, 0.14); race.ev('mine:slip', me, this.lines); }
    this.best = Math.max(this.best, me.y); if (this.off < 0 && me.y > this.march.y0 - SIGHT) { this.off = t; race.ev('mine:march', me); }
    if (this.off >= 0) for (const r of race.racers) if (r.kind !== 'net' && r.dig <= 0 && r.y < this.march.y1 + 60) this.cross(r, t);
  }
  /** Before the alarm: a lullaby, one note for each sleeper passed, puffs of air from the heavy ones, and somebody clumsy. */
  private night(t: number) {
    const { race } = this, { me } = race;
    while (this.bed < this.spikes.length && me.y > this.spikes[this.bed].y) { const e = this.spikes[this.bed++]; if (Math.abs(e.x - me.x) < 230 && e.y - this.lastBed > 90) { this.lastBed = e.y; race.ev('mine:note', me, this.notes++, '', e.x, e.y); } }
    while (this.snore < this.snorers.length && me.y > this.snorers[this.snore].y - 120) { const e = this.snorers[this.snore++]; e.tt = t; me.boost = Math.max(me.boost, 0.8); race.gain(me, 0.05); race.ev('mine:snore', me, this.snore, '', e.x, e.y); }
    if (me.y < this.clock.y - 620) return; if (me.y > this.clock.y + 80) { this.rang = t - 5; this.who = me; return; }
    for (const r of race.racers) if (r.y > this.clock.y - 46 && r.y < this.clock.y + 80) { this.rang = t; this.who = r; r.tx = r.x + (Math.sign(r.x - this.clock.x) || 1) * 50; if (r === me) race.freeze = 0.12; race.ev('mine:ring', me, r === me ? 1 : 0, r.name, this.clock.x, this.clock.y); return; }
  }

  // ---------------------------------------------------------------- the march
  /** How far a rank has come, for a player at that height. */
  rankY(i: number, y = this.best) { return this.march.y0 + TAIL + RANKS[i].at + STROLL * Math.max(0, Math.min(1, (y - this.march.y0 + SIGHT) / SPAN)); }
  /** Middle of its banner. */
  rankX(i: number, y: number) { const L = this.race.level; return L.cx(y) + RANKS[i].u * L.hw(y); }
  /** The rank this racer comes to next. */
  ahead(r: Racer) { return this.next.get(r) ?? 0; }
  private cross(r: Racer, t: number) {
    const { race } = this, me = r === race.me; let i = this.next.get(r) ?? 0; if (!i) while (i < RANKS.length - 1 && r.y > this.rankY(i) + 160) i++; if (i >= RANKS.length) return; const y = this.rankY(i); if (r.y < y - 30) return; this.next.set(r, ++i); i--;
    const q = RANKS[i], x = this.rankX(i, y), off = r.x - x, ok = q.head || Math.abs(off) < PAPER - 2, old = this.torn[i];
    if (!old || me || t - old.t > 1.2) this.torn[i] = { t, x: r.x, ok };
    if (q.head) { r.boost = Math.max(r.boost, 1.6); if (me) { this.through = t; race.gain(r, 0.4); race.freeze = 0.2; race.ev('mine:through', r, 0, '', x, y); } return; }
    if (ok) { r.boost = Math.max(r.boost, 0.45); if (!me) return; this.rips++; this.clean = q.at && RANKS[i - 1].n === q.n ? this.clean + 1 : 1; race.gain(r, 0.05 + 0.008 * Math.min(8, this.rips)); const all = q.last && this.clean >= RANKS.filter((k) => k.n === q.n).length; if (all) { race.gain(r, 0.16); r.boost = Math.max(r.boost, 1.2); } race.ev('mine:rip', r, i, all ? 'all' : '', x, y); return; }
    if (r.mega > 0) { if (me) { race.gain(r, 0.03); race.ev('mine:bowl', r, i, '', r.x, y); } return; }
    if (r.spin > 0 || r.inv > 0 || r.strike) { if (me) race.ev('mine:dodge', r, i, '', r.x, y); return; }
    // Shoved about, never stung: they are marching, not fighting. And towards the banner, so that the next one can be reached.
    r.v *= 0.6; r.rush *= 0.74; r.tx = r.x - Math.sign(off) * 46; r.inv = Math.max(r.inv, 0.42); if (me) { this.rips = this.clean = 0; r.hits++; race.ev('mine:shove', r, i, '', r.x, y); }
  }

  ground(r: Racer) { const z = this.zone(r.y); return z?.n === GLADE ? 1.1 : z?.n === MARCH && r === this.race.me ? 1 + 0.012 * Math.min(10, this.rips) : 1; }
  scout(r: { x: number; y: number; v: number }, look: number, n: number, line: (i: number, y: number) => number, cost: number[]) {
    const b = this.own.find((z) => z.n === SECRET)!; if (r !== this.race.me && r.y > b.y0 - 900 && r.y < b.y0) for (let i = 0; i < n; i++) if (line(i, b.y0 - 200) < this.race.level.cx(b.y0 - 200) - 190) cost[i] += 2;
    if (r.y < this.march.y0 - 300 || r.y > this.march.y1 || this.off < 0) return; let k = 0;
    for (let j = 0; j < RANKS.length && k < 2; j++) {
      const q = RANKS[j], now = this.rankY(j); if (q.head || now < r.y + 20) continue; const y = this.rankY(j, this.best + (now - r.y) * 1.24); if (y > r.y + look * 1.5) break;
      const x = this.rankX(j, y); for (let i = 0; i < n; i++) { const d = Math.abs(line(i, y) - x); cost[i] += (d < PAPER - 16 ? -0.6 : 1 + Math.min(1.6, d / 160)) * (k ? 0.45 : 1); } k++;
    }
  }
  shuts(y: number): [number, number][] {
    const m = this.march, out: [number, number][] = []; if (y < m.y0 || y > m.y1) return out;
    for (let i = 0; i < RANKS.length - 1; i++) if (Math.abs(this.rankY(i, y) - y) < 12) { const x = this.rankX(i, y), [a, b] = this.race.level.span(x, y); out.push([a - 60, x - PAPER], [x + PAPER, b + 60]); } return out;
  }
}

// ------------------------------------------------------------------ the fight
/** The small print: in the last layer, the last move of a combo stays an asterisk until it is asked for. */
export const small = (d: Duel, i: number) => d.heat === 2 && d.combo.length > 2 && i === d.combo.length - 1;
/** Pages of a contract to be signed: there is no hurry, for once. */
const sign = (n: number): Step => ({ m: 'pop', n, t: 0.7 + n });
/** A handshake, up and down. */
const shake = (n: number): Step => ({ m: 'mash', n, t: 0.6 + n / 4.8 });

export const woods: Chapter = {
  name: ['Le Sous-bois des Grincheux', 'Grumpy Undergrowth'], line: ['On regarde, on ne touche pas.', 'Look, but do not touch.'], news: ['fork', 'spike', 'picket'],
  theme: 2, len: 65000, diff: 0.1, egg: 'plain', shell: 1.8,
  host: { n: ['L’Ovule délégué', 'The Shop Steward'], say: [['On n’entre pas !', 'Nobody gets in!'], ['Ma réponse est non.', 'The answer is no.'], ['C’est quoi, la question ?', 'What was the question?'], ['Je consulte la base.', 'I must ask the members.'], ['Pause syndicale !', 'Tea break!']] },
  how: ['Il refuse, il signe, puis il change d’avis. Méfie-toi de l’astérisque.', 'It refuses, it signs, then it changes its mind. Beware of the asterisk.'],
  fight: { first: 1.7, layers: [
    { calm: [1.8, 2.3], combos: [['goL', 'goR'], [['blow', 1.4], 'up'], ['goR', sign(2)]] },
    { calm: [1.5, 2], combos: [[sign(3), shake(7)], ['freeze', 'upL'], ['goL', sign(2), 'upR']] },
    { calm: [1.3, 1.7], combos: [['charge', shake(8), 'goR'], [sign(3), shake(8), 'back'], ['freeze', 'goL', 'upR']] },
  ], words: { goL: ['REFUSÉ ! À GAUCHE !', 'DENIED! GO LEFT!'], goR: ['REFUSÉ ! À DROITE !', 'DENIED! GO RIGHT!'], blow: ['SLOGAN ! TIENS BON !', 'SLOGAN! HOLD ON!'], pop: ['SIGNE ICI !', 'SIGN HERE!'], mash: ['SERRE-LUI LA MAIN !', 'SHAKE ITS HAND!'], freeze: ['CHUT, IL RÉFLÉCHIT !', 'HUSH, IT IS THINKING!'], back: ['IL PIQUE UNE COLÈRE !', 'PRICKLY TEMPER!'], charge: ['Prends ton élan…', 'Wind up…'], up: ['ARGUMENT CHOC !', 'STRIKING ARGUMENT!'], upL: ['OBJECTION !', 'OBJECTION!'], upR: ['OBJECTION !', 'OBJECTION!'] } },
  foes: { n: 8, hard: 0.95, gap: [200, 4400], wrist: [13, 17], tie: 1, pace: 0.02 },
  poster: 'picket', toys: WILD, lay, act: (race) => new Strike(race),
};
