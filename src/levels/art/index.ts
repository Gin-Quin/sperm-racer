// What each level draws, plays and says by itself, in order. Only the display imports this: see `draw/acts.ts`.
import type { Art } from '../../draw/acts';
import { art as l01 } from './l01';
import { art as l02 } from './l02';
import { art as l03 } from './l03';
import { art as l04 } from './l04';
import { art as l05 } from './l05';
import { art as l06 } from './l06';
import { art as l07 } from './l07';
import { art as l08 } from './l08';
import { art as l09 } from './l09';
import { art as l10 } from './l10';
import { art as l11 } from './l11';
import { art as l12 } from './l12';
import { art as bonus } from './bonus';

export const ART: Art[] = [l01, l02, l03, l04, l05, l06, l07, l08, l09, l10, l11, l12, bonus];
