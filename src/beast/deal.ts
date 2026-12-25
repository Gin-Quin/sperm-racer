// Evolution cards: what a win puts on the table.
import type { Body, Layer } from '../../shared/beast';
import { mulberry, type Rng } from '../../shared/rng';
import { settle } from './draw';
import { CATS, type Cat, type Part } from './kit';
import { ofCat, partOf, PARTS } from './parts';

export interface Todo { cat: Cat; stars: 1 | 2 | 3; seed: number; /** Won in first place: one more card, and luckier ones. */ first?: boolean; /** A capsule was found on the track. */ gift?: boolean; /** Finished at the Egg. */ egg?: boolean; roll?: number }
export interface Card { part: Part; layer: Layer }

export function deal(b: Body, t: Todo, seen: ReadonlySet<number>): Card[] {
  const r = mulberry((t.seed + (t.roll ?? 0) * 7717) >>> 0), out: Part[] = [], luck = t.stars + (t.first ? 1 : 0) + (t.egg ? 1.5 : 0), had = new Set(b.layers.map((l) => l.p));
  const draw = (pool: Part[], boost: number) => {
    const w = pool.map((p) => out.includes(p) ? 0 : [0, 1, 0.24 + 0.17 * (luck + boost), 0.03 + 0.085 * (luck + boost)][p.rare] * (seen.has(p.id) ? 1 : 1.7) * (had.has(p.id) ? 0.3 : 1));
    let x = r() * w.reduce((a, v) => a + v, 0); for (const [i, p] of pool.entries()) if ((x -= w[i]) <= 0) { out.push(p); return; }
  };
  const other = () => { const c = CATS.filter((k) => k !== t.cat && k !== 'aura'); return ofCat(c[(r() * c.length) | 0]); };
  draw(ofCat(t.cat), t.egg ? 5 : 0); draw(ofCat(t.cat), 0); draw(other(), 0); if (t.first) draw(ofCat(t.cat), 2);
  if (t.gift || t.egg) draw(PARTS.filter((p) => p.rare > 1), 3);
  return out.map((part, i) => ({ part, layer: settle(b, part, Math.floor(r() * 1e9) + i) }));
}

/** Rewards on offer at three destinations: the basics first, then anything goes. */
const BASIC: Cat[] = ['eyes', 'mouth', 'legs', 'arms'], WEIGHT: Partial<Record<Cat, number>> = { aura: 0.45, skin: 0.8, body: 0.9, thing: 1.2 };
export function prizes(b: Body, r: Rng, n: number): Cat[] {
  const has = new Set(b.layers.map((l) => partOf(l.p).cat)), last = b.layers.length ? partOf(b.layers[b.layers.length - 1].p).cat : null, need = b.layers.length < 6 ? BASIC.filter((c) => !has.has(c)) : [], out: Cat[] = [];
  while (out.length < n) {
    const first = need.filter((c) => !out.includes(c)); if (first.length && out.length < 2) { out.push(first[(r() * first.length) | 0]); continue; }
    const pool = CATS.filter((c) => !out.includes(c) && c !== last), w = pool.map((c) => (WEIGHT[c] ?? 1) * (has.has(c) ? 1 : 1.5)); let x = r() * w.reduce((a, v) => a + v, 0), k = 0; while ((x -= w[k]) > 0 && k < pool.length - 1) k++; out.push(pool[k]);
  }
  return out;
}
