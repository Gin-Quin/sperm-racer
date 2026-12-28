// When each sentence of the opening film is spoken, in seconds of the recording. The pictures, the music and the subtitles all hang on these:
// for a new recording, replace voice.mp3 (see scripts/voice.sh) and these figures, nothing else.
import type { Bi } from '../i18n';

export const M = {
  /** "Le sperme." */ title: 1.3, /** "On en vient tous." */ all: 3.14, /** "Cette substance…" */ pearl: 5.4, /** "…une piscine d'entraînement" */ pool: 11.32,
  /** "Un homme adulte produit…" */ count: 16.46, /** "Mais ces légionnaires…" */ raw: 25.54, /** "Ils suivent une période…" */ drill: 29.34, /** "de 2,5 à 3 mois" */ months: 32.3, /** "auprès des instructeurs…" */ stern: 33.22,
  /** "N'importe qui…" */ samurai: 36.1, /** "Enfin…" */ ripe: 40.88, /** "Prêt… */ ready: 45.98, /** …à être éjaculé." */ wink: 47.14, /** "Il ne lui manque plus…" */ love: 49.3, /** "…et c'est parti !" */ go: 52.56,
  /** "Pour son créateur…" */ done: 55.12, /** "Mais pour lui…" */ fight: 57.7, /** "Tout au bout : l'Ovule." */ egg: 61.3, /** "Des millions de candidats…" */ crowd: 63.66,
  /** "Une seule chose à faire…" */ wiggle: 66.32, /** "Frétiller car sa vie en dépend." */ drone: 68.72, /** "Le vainqueur donnera…" */ heir: 70.92, /** "…magnifique." */ grand: 72.82, /** "Une espèce, en tout cas." */ anyway: 74.78,
  /** "Et toi, qui nous regardes…" */ you: 76.76, /** "cette course…" */ won: 78.54, /** "Voyons si c'était de la chance." */ luck: 81.54, /** The last word is over. */ over: 82.85,
};
/** The end is not spoken: the logo, then the egg. */
export const LOGO = M.over + 0.75, EGG = LOGO + 2.1, END = EGG + 3.5;

/** What is said, for those who watch without sound or do not speak French. From, to, text. */
export const LINES: [number, number, Bi][] = [
  [1.2, 2.6, ['Le sperme.', 'Sperm.']],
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
  [74.6, 76.3, ['… Une espèce, en tout cas.', '… Well, a species, anyway.']],
  [76.6, 81.1, ['Et toi, qui nous regardes : cette course, tu l’as déjà gagnée une fois.', 'And you, watching us: you have already won this race once.']],
  [81.4, 83.3, ['Voyons si c’était de la chance.', 'Let’s see if it was luck.']],
];
