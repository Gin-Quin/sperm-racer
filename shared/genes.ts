// Genetics shared by the game and the server.
// A gene is one (clade, slot) pair: 7 clades x 5 slots = 35 mutations.
import type { Rng } from './rng';

export const SLOTS = ['head', 'tail', 'skin', 'core', 'power'] as const;
export type Slot = (typeof SLOTS)[number];
export const CLADES = ['octo', 'frog', 'hen', 'cactus', 'eel', 'tardi', 'bread'] as const;
export type Clade = (typeof CLADES)[number];

export interface Gene { c: Clade; lv: number }
export type Genome = Partial<Record<Slot, Gene>>;
export interface Offer { slot: Slot; c: Clade; lv: number }

export const MAX_LV = 3;

export interface Stats {
  vmax: number; accel: number; coast: number; handling: number; radius: number;
  energy: number; energyGain: number; startEnergy: number;
  /** Rush: the speed that builds up while you wiggle. Gain per stroke, ceiling, loss per second, share kept after a shock. */
  rushGain: number; rushMax: number; fade: number; shock: number;
  grooveGain: number; grooveTol: number;
  dashTime: number; dashSmash: boolean; panic: number;
  magnet: number; draft: number; nucMul: number; letterShield: boolean; yeast: number;
  wallBounce: number; currentRes: number; goo: number; acidProof: boolean; steady: boolean;
  thorns: number; spinZap: number; slapRange: number; slapBoost: number;
  featherCd: number; freeHits: number; startBoost: number; stealth: number;
  powerCd: number; power: Clade | null; powerLv: number;
  /** Ricochet: how far it aims, how wide it hits, how long you get to chain another. */
  reach: number; blast: number; rico: number; hitSpikes: boolean;
  /** Families with two genes or more, each with its own effect on ricochets. */
  inst: Partial<Record<Clade, number>>;
}

export const BASE: Stats = {
  vmax: 405, accel: 1.9, coast: 0.95, handling: 8, radius: 15,
  energy: 3, energyGain: 0.05, startEnergy: 1,
  rushGain: 0.022, rushMax: 3, fade: 0.3, shock: 0.4,
  grooveGain: 0.085, grooveTol: 0.3,
  dashTime: 0.45, dashSmash: false, panic: 0,
  magnet: 40, draft: 0.08, nucMul: 1, letterShield: false, yeast: 0,
  wallBounce: 0, currentRes: 0, goo: 0, acidProof: false, steady: false,
  thorns: 0, spinZap: 0, slapRange: 130, slapBoost: 0,
  featherCd: 0, freeHits: 0, startBoost: 0, stealth: 0,
  powerCd: 9, power: null, powerLv: 0,
  reach: 320, blast: 0, rico: 0.9, hitSpikes: false, inst: {},
};

type Fx = (s: Stats, lv: number) => void;
const by = (lv: number, ...v: number[]) => v[Math.min(v.length, lv) - 1];
const power = (c: Clade, ...cd: number[]): Fx => (s, l) => { s.power = c; s.powerLv = l; s.powerCd = by(l, ...cd); };

export const GENE_FX: Record<Clade, Record<Slot, Fx>> = {
  octo: {
    head: (s, l) => { s.radius *= by(l, 0.72, 0.6, 0.5); },
    tail: (s, l) => { s.accel *= by(l, 1.25, 1.45, 1.7); s.rushGain *= by(l, 1.2, 1.35, 1.5); },
    skin: (s, l) => { s.stealth = by(l, 0.5, 0.7, 0.9); },
    core: (s, l) => { s.fade *= by(l, 0.5, 0.35, 0.2); },
    power: power('octo', 14, 12.5, 10.5),
  },
  frog: {
    head: (s, l) => { s.magnet = by(l, 120, 160, 210); },
    tail: (s, l) => { s.dashTime *= by(l, 1.45, 1.75, 2.1); s.reach *= by(l, 1.3, 1.5, 1.7); },
    skin: (s, l) => { s.wallBounce = by(l, 0.5, 0.7, 0.9); },
    core: (s, l) => { s.energy += by(l, 1, 2, 3); s.startEnergy += by(l, 1, 2, 3); },
    power: power('frog', 14, 12.5, 10.5),
  },
  hen: {
    head: (s, l) => { s.vmax *= by(l, 1.05, 1.075, 1.1); s.draft += by(l, 0.06, 0.09, 0.12); },
    tail: (s, l) => { s.panic = by(l, 0.45, 0.6, 0.75); },
    skin: (s, l) => { s.featherCd = by(l, 13, 10, 7); },
    core: (s, l) => { s.grooveTol = by(l, 0.55, 0.75, 1); s.grooveGain *= by(l, 1.4, 1.7, 2); },
    power: power('hen', 11, 9.5, 8),
  },
  cactus: {
    head: (s, l) => { s.dashSmash = true; s.hitSpikes = true; s.dashTime *= by(l, 1.1, 1.3, 1.5); },
    tail: (s, l) => { s.currentRes = by(l, 0.75, 0.9, 1); s.vmax *= by(l, 1.03, 1.05, 1.07); },
    skin: (s, l) => { s.thorns = by(l, 0.9, 1.3, 1.7); },
    core: (s, l) => { s.coast *= by(l, 0.5, 0.35, 0.22); s.fade *= by(l, 0.7, 0.55, 0.4); },
    power: power('cactus', 12.5, 11, 9.5),
  },
  eel: {
    head: (s, l) => { s.energyGain *= by(l, 1.6, 2, 2.5); },
    tail: (s, l) => { s.spinZap = by(l, 130, 170, 210); },
    skin: (s, l) => { s.goo = by(l, 0.7, 0.85, 1); },
    core: (s, l) => { s.rushMax += by(l, 0.5, 0.8, 1.1); },
    power: power('eel', 17, 15.5, 13.5),
  },
  tardi: {
    head: (s) => { s.acidProof = true; s.steady = true; },
    tail: (s, l) => { s.handling *= by(l, 1.5, 1.8, 2.1); s.vmax *= by(l, 1.02, 1.035, 1.05); },
    skin: (s, l) => { s.shock = by(l, 0.72, 0.82, 0.92); s.vmax *= 0.985; },
    core: (s, l) => { s.freeHits = l; },
    power: power('tardi', 19, 17, 15),
  },
  bread: {
    head: (s, l) => { s.startBoost = by(l, 1, 1.4, 1.8); s.startEnergy += 2; },
    tail: (s, l) => { s.slapRange *= by(l, 1.5, 1.8, 2.1); s.slapBoost = by(l, 0.35, 0.5, 0.65); },
    skin: (s, l) => { s.nucMul = by(l, 1.5, 2, 2.5); s.letterShield = true; },
    core: (s, l) => { s.yeast = by(l, 0.02, 0.028, 0.036); },
    power: power('bread', 16, 14, 12),
  },
};

export function dominant(g: Genome): { c: Clade | null; n: number } {
  const count = new Map<Clade, number>();
  for (const s of SLOTS) { const x = g[s]; if (x) count.set(x.c, (count.get(x.c) ?? 0) + 1); }
  let c: Clade | null = null, n = 0;
  for (const [k, v] of count) if (v > n) { c = k; n = v; }
  return { c, n };
}

/** Two genes of a clade wake up its instinct, three strengthen it, five make a pure breed. */
export function statsOf(g: Genome): Stats {
  const s: Stats = { ...BASE, inst: {} };
  for (const slot of SLOTS) { const x = g[slot]; if (x) GENE_FX[x.c][slot](s, x.lv); }
  for (const c of CLADES) { const n = SLOTS.filter((x) => g[x]?.c === c).length; if (n >= 2) s.inst[c] = n >= 3 ? 2 : 1; }
  if (s.inst.octo) s.blast = s.inst.octo > 1 ? 150 : 95;
  if (s.inst.frog) { s.reach *= s.inst.frog > 1 ? 1.5 : 1.25; s.rico *= s.inst.frog > 1 ? 2 : 1.5; }
  if (s.inst.bread) s.rushGain *= s.inst.bread > 1 ? 1.6 : 1.3;
  if (dominant(g).n >= 5) { s.vmax *= 1.06; s.powerCd *= 0.7; }
  return s;
}

/** Levels at which a creature earns a mutation, to give to any creature of the collection. */
export const MILESTONES = [10, 25, 50];
export const mutationsAt = (level: number) => MILESTONES.filter((m) => level >= m).length;

/** Distinct offers that only ever add something: an empty slot, or a stronger version of what is already there. Empty once a creature has everything. */
export function rollOffers(rng: Rng, g: Genome, n: number): Offer[] {
  const pool: (Offer & { w: number })[] = [];
  for (const slot of SLOTS) for (const c of CLADES) {
    const own = g[slot]; if (own && (own.c !== c || own.lv >= MAX_LV)) continue;
    // Families like to stick together: two genes of the same one wake up its instinct.
    pool.push({ slot, c, lv: own ? own.lv + 1 : 1, w: (own ? 1.6 : 1.5) * (SLOTS.some((s) => s !== slot && g[s]?.c === c) ? 1.8 : 1) });
  }
  const out: Offer[] = [];
  const draw = (f: (o: Offer) => boolean) => {
    const c = pool.filter((o) => f(o) && !out.some((p) => p.slot === o.slot && p.c === o.c));
    let t = c.reduce((a, o) => a + o.w, 0) * rng();
    for (const o of c) if ((t -= o.w) <= 0) { out.push({ slot: o.slot, c: o.c, lv: o.lv }); return; }
  };
  // The active power is the most fun slot, so one is always on offer until it is taken.
  if (!g.power) draw((o) => o.slot === 'power');
  while (out.length < n) {
    const before = out.length;
    draw((o) => !out.some((p) => p.slot === o.slot || p.c === o.c));
    if (out.length === before) draw(() => true);
    if (out.length === before) break;
  }
  return out;
}

export function applyOffer(g: Genome, o: Offer): Genome {
  return { ...g, [o.slot]: { c: o.c, lv: o.lv } };
}

/** Mutations travel as ten characters, two per slot. */
export const BARE = '----------';
export const goodGenes = (s: unknown): s is string => typeof s === 'string' && /^(--|[0-6][1-3]){5}$/.test(s);
export function packGenome(g: Genome): string {
  return SLOTS.map((s) => (g[s] ? `${CLADES.indexOf(g[s]!.c)}${g[s]!.lv}` : '--')).join('');
}
export function unpackGenome(p: string): Genome {
  const g: Genome = {};
  SLOTS.forEach((s, i) => {
    const c = CLADES[Number(p[i * 2])], lv = Number(p[i * 2 + 1]);
    if (c && lv >= 1 && lv <= MAX_LV) g[s] = { c, lv };
  });
  return g;
}
