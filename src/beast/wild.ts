// Creatures nobody designed: rivals, visitors and the crowd. The same seed always grows the same way.
import { MAX_LAYERS, packBody, unpackBody, type Body } from '../../shared/beast';
import { hash, mulberry } from '../../shared/rng';
import { plainEgg, settle } from './draw';
import { CATS, type Cat } from './kit';
import { ofCat } from './parts';

const FIRST: Cat[][] = [['eyes', 'mouth', 'legs', 'arms', 'top', 'skin', 'tail', 'hat'], ['mouth', 'eyes', 'skin', 'legs', 'wings', 'hat', 'arms', 'tail'], ['eyes', 'hat', 'mouth', 'arms', 'legs', 'wear', 'tail', 'skin']];
export function wild(seed: number, level: number): Body {
  const R = mulberry(seed), b: Body = { ...plainEgg((seed * 977) >>> 0), layers: [] }, first = FIRST[(R() * 3) | 0];
  for (let i = 0; i < Math.min(level, MAX_LAYERS); i++) {
    const cat = first[i] ?? CATS[(R() * CATS.length) | 0], l = ofCat(cat), p = l[(R() * l.length) | 0], s = (R() * 1e9) | 0;
    if (p.cat === 'aura' && b.layers.some((x) => x.p >= 238) && R() < 0.8) continue;
    b.layers.push(settle(b, p, s));
  }
  return unpackBody(packBody(b));
}
const known = new Map<string, string>();
/** A rival keeps its looks from one race to the next, and evolves along with everybody else. */
export function rivalPack(name: string, level: number): string { const k = `${name}|${level}`; let p = known.get(k); if (!p) known.set(k, (p = packBody(wild(hash(name), level)))); return p; }
