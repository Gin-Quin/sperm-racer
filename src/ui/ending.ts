// The same player, once at touchdown or from the review page at /?ending=40.
import { unpackGenome } from '../../shared/genes';
import { NAKED } from '../draw/swimmer';
import { makeRacer, type Race } from '../race';
import { current, save } from '../store';
import { FINALE } from '../story';
import { film, review } from './intro';

export function ending(race: Race, next: () => void) {
  film({ finish: { me: race.me, metres: race.flown }, next });
}

export function reviewEnding(ask: URLSearchParams) {
  const b = current(), skin = { pack: b?.pack ?? NAKED, trail: 0 };
  const me = makeRacer('me', 'me', '', skin, b ? unpackGenome(b.genes) : {});
  review(ask, { me, metres: save.feats[FINALE].fly || 1100 });
}
