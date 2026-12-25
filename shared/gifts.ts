// Surprises: a few rows of parcels across the track. Whoever touches one carries a silly power, one at a time, and sets it off with a tap on the creature.
// They help whoever picks them up. None of them ever stops a rival.
export const GIFTS = ['beans', 'duck', 'rocket', 'disco', 'coffee', 'hop', 'mini', 'nursery', 'horn', 'magnet'] as const;
export type Gift = (typeof GIFTS)[number];
/** How long each power lasts, in seconds. */
export const GIFT_TIME: Record<Gift, number> = { beans: 2.7, duck: 6, rocket: 2.5, disco: 5.5, coffee: 5.5, hop: 3, mini: 6, nursery: 1.4, horn: 2.7, magnet: 7 };
/** What rivals run by the game may pull out: nothing that bothers the player. */
const PLAIN: Gift[] = ['beans', 'duck', 'mini', 'hop'];
/** `back`: from 0 for the leader to 1 for the last one. The rocket is for those left behind. */
export function drawGift(rnd: () => number, back: number, bot: boolean, last: Gift | null): Gift {
  const pool = (bot ? PLAIN : GIFTS).filter((g) => g !== last), w = (g: Gift) => (g === 'rocket' ? (back > 0.55 ? 2.4 : 0) : g === 'magnet' || g === 'duck' || g === 'nursery' ? 1.3 - 0.5 * back : 1);
  let t = pool.reduce((a, g) => a + w(g), 0) * rnd(); for (const g of pool) if (w(g) && (t -= w(g)) <= 0) return g; return pool[0];
}
