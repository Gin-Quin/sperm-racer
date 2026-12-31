// The twelve levels of the story, in order, then the bonus race. Each one lives in its own file, with its track, its rivals, its Egg and its rules; its pictures are in `art/`.
import type { Chapter } from './kit';
import { nursery } from './l01';
import { flora } from './l02';
import { snack } from './l03';
import { woods } from './l04';
import { marsh } from './l05';
import { glacier } from './l06';
import { orbit } from './l07';
import { tube } from './l08';
import { node } from './l09';
import { lab } from './l10';
import { furnace } from './l11';
import { arrows } from './l12';
import { sprint } from './bonus';

export const STORY: Chapter[] = [nursery, flora, snack, woods, marsh, glacier, orbit, tube, node, lab, furnace, arrows, sprint];
export const CAPOTE_LEVEL = STORY.indexOf(furnace);
