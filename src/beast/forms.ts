// One being, two forms.
// The creature is what the player grows: every evolution is added to it, and it is the only one that gets saved.
// The sperm is what races: the same creature, with a flagellum in place of everything to do with legs. It is never saved, always worked out from the creature.
// Mutations (shared/genes.ts) are the other way round: they only ever change the sperm.
import type { Layer } from '../../shared/beast';
import type { Part } from './kit';
import { partOf } from './parts';

export const FORMS = ['creature', 'sperm'] as const;
export type Form = (typeof FORMS)[number];

/** Whatever a creature stands on, from trainers to tank tracks: the flagellum takes its place on the sperm. */
export const isLeg = (p: Part) => p.cat === 'legs';
/** Does this evolution show on that form? The creature wears them all. */
export const wears = (form: Form, l: Layer) => form === 'creature' || !isLeg(partOf(l.p));
