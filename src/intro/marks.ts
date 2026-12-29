// When each sentence of the opening film is spoken. The pictures, the music and the subtitles all hang on these:
// for a new recording, replace voice.mp3 (see scripts/voice.sh) and the figures of this file, nothing else. They are all in seconds of the recording.
import type { Bi } from '../i18n';

/** Silences the film adds to the recording, for the pictures to breathe: where, and how long. Short ones, and between two sentences: in the middle of one, it sounds wrong. */
const HOLDS: [number, number][] = [
  [0, 1.9], /* the drop gathers */ [2.6, 2], /* it spreads */ [28.8, 0.3], [35.6, 0.3], [48.7, 0.5], /* that look */ [57.4, 0.25], [60.85, 1], /* the horizon */ [62.12, 0.6], /* "Tout au bout…" */ [63.35, 1.2], /* the Egg */ [66.1, 0.25], [70.6, 1.7], /* the great ride over the pack */ [74.3, 0.3], [75.9, 0.8], /* so that was it */ [78, 0.5], [81.2, 0.9], /* the memory */
];
/** From the clock of the recording to the clock of the film. */
const film = (r: number) => HOLDS.reduce((t, [a, d]) => (r >= a ? t + d : t), r);
/** The recording, cut at its silences: from, to, and when each piece is heard in the film. */
export const PIECES: [number, number, number][] = HOLDS.map(([a], i) => [a, HOLDS[i + 1]?.[0] ?? 1e3, film(a)]);

const SAID = {
  /** "Le sperme." */ title: 1.3, /** The first sentence is over: the drop lands, the music starts. */ hush: 2.1, /** "On en vient tous." */ all: 3.14, /** "Cette substance…" */ pearl: 5.4, /** "…une piscine d'entraînement" */ pool: 11.32,
  /** "Un homme adulte produit…" */ count: 16.46, /** "Mais ces légionnaires…" */ raw: 25.54, /** "Ils suivent une période…" */ drill: 29.34, /** "formation intensive," */ pages: 30.3, /** "de 2,5 à 3 mois": the last word */ months: 32.92, /** "…des instructeurs" */ stern: 33.65,
  /** "N'importe qui…" */ samurai: 36.1, /** "Enfin…" */ ripe: 40.88, /** "Prêt… */ ready: 45.98, /** …à être *éjaculé*." */ sly: 47.48, /** "Il ne lui manque plus…" */ love: 49.3, /** "…et c'est parti !" */ go: 52.56,
  /** "Pour son créateur…" */ done: 55.12, /** "Mais pour lui…" */ fight: 57.7, /** "Tout au bout :" */ egg: 61.3, /** "l'Ovule." */ ovule: 62.4, /** "Des millions de candidats…" */ crowd: 63.66,
  /** "Une seule chose à faire…" */ wiggle: 66.32, /** "Frétiller car sa vie en dépend." */ drone: 68.72, /** "Le vainqueur donnera…" */ heir: 70.92, /** "…magnifique." */ stage: 72.85, /** "Une espèce, en tout cas." */ anyway: 74.78,
  /** "Et toi, qui nous regardes…" */ you: 76.7, /** "cette course…" */ won: 78.54, /** "Voyons si c'était de la chance." */ luck: 81.54, /** The last word is over. */ over: 82.85,
};
export const M = Object.fromEntries(Object.entries(SAID).map(([k, r]) => [k, film(r)])) as typeof SAID;
/** The joke: the light comes on, the music stops dead, the species is named, a second of nothing but a hat, and the last tune bursts in with the podium. */
export const LIGHT = M.anyway - 0.46, SHOW = M.you - 0.7;
/** The end is not spoken: the logo, on a beat of the last tune, then the egg. */
export const LOGO = M.over + 1.32, /** Its second word, on the third stroke of the drums. */ RACER = LOGO + 0.29, EGG = LOGO + 2.1, END = EGG + 3.5;

/** What is said, for those who watch without sound or do not speak French. From, to, text. */
export const LINES = ([
  [1.2, 2.55, ['Le sperme.', 'Sperm.']],
  [3, 4.7, ['On en vient tous.', 'It’s where we all come from.']],
  [5.3, 10.8, ['Cette substance crémeuse, gluante, tiède, un peu transparente…', 'This creamy, sticky, lukewarm, slightly see-through substance…']],
  [11.1, 15.1, ['…n’est rien de moins qu’une piscine d’entraînement pour les plus grands guerriers de l’évolution.', '…is nothing less than a training pool for the greatest warriors of evolution.']],
  [16.3, 20.6, ['Un homme adulte produit entre 1 000 et 2 000 spermatozoïdes par seconde,', 'A grown man makes between 1,000 and 2,000 sperm cells per second,']],
  [20.8, 24.6, ['soit de 85 à 170 millions par jour.', 'that is 85 to 170 million a day.']],
  [25.3, 28.6, ['Mais ces légionnaires d’élite ne sont pas prêts tout de suite.', 'But these elite legionaries are not ready straight away.']],
  [29.1, 31.6, ['Ils suivent une période de formation intensive,', 'They go through intensive training,']],
  [31.8, 35.4, ['de 2,5 à 3 mois, auprès des instructeurs les plus sévères.', 'two and a half to three months of it, under the harshest instructors.']],
  [35.9, 40, ['N’importe qui ne devient pas un samouraï du code génétique.', 'Not just anyone becomes a samurai of the genetic code.']],
  [40.6, 44.4, ['Enfin, le spermatozoïde est mature.', 'At last, the sperm cell is mature.']],
  [44.8, 45.7, ['Il est prêt.', 'It is ready.']],
  [45.9, 48.5, ['Prêt… à être éjaculé.', 'Ready… to be ejaculated.']],
  [49.1, 52.1, ['Il ne lui manque plus qu’une histoire d’amour…', 'All it needs now is a love story…']],
  [52.3, 54.4, ['…et c’est parti !', '…and off we go!']],
  [54.9, 57.3, ['Pour son créateur, le travail est terminé.', 'For its maker, the work is done.']],
  [57.5, 60.7, ['Mais pour lui, le combat de sa vie vient de commencer !', 'But for this one, the fight of a lifetime has just begun!']],
  [61.1, 63.3, ['Tout au bout : l’Ovule.', 'At the very end: the Egg.']],
  [63.5, 66, ['Des millions de candidats, une seule place.', 'Millions of candidates, a single seat.']],
  [66.2, 68.4, ['Et une seule chose à faire : frétiller.', 'And only one thing to do: wiggle.']],
  [68.6, 70.5, ['Frétiller, car sa vie en dépend.', 'Wiggle, for dear life.']],
  [70.8, 74.1, ['Le vainqueur donnera naissance à une espèce magnifique.', 'The winner will give birth to a magnificent species.']],
  [74.5, 75.85, ['… Une espèce, en tout cas.', '… Well, a species, anyway.']],
  [76.6, 81.1, ['Et toi, qui nous regardes : cette course, tu l’as déjà gagnée une fois.', 'And you, watching us: you have already won this race once.']],
  [81.4, 83.3, ['Voyons si c’était de la chance.', 'Let’s see if it was luck.']],
] as [number, number, Bi][]).map(([a, b, l]): [number, number, Bi] => [film(a), film(b), l]);
