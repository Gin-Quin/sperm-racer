// The story: twelve levels in a fixed order, from a paddling pool to a furnace. Finishing one opens the next (`ui/story.ts`).
// Each level brings three new things, first alone and harmless, then in company, then all at once. The tracks are in `chapters.ts`.
// The twelfth level is only a slot: its owner has plans for it.
import { mulberry, shuffle } from '../shared/rng';
import { levelOfPack, rivalLevel, strength } from '../shared/beast';
import { rivalPack } from './beast/wild';
import { LAYS } from './chapters';
import type { Bi } from './i18n';
import type { Kind, Level, ZoneKind } from './level';
import { makeRacer, type Racer } from './race';
import { NAMES, rivalGenes, train } from './solo';
import { looksAt, NODE, type EggKind, type World } from './world';

// ------------------------------------------------------------------ what has to be explained
export const LESSONS = {
  bank: { n: ['Rives, îlots, rochers', 'Banks, islands, rocks'], d: ['Rien ne mord ici. Mais frotter ralentit : passe au large.', 'Nothing bites here. But rubbing slows you down: steer clear.'] },
  ring: { n: ['Le cerceau', 'The hoop'], d: ['Passe dedans : ça accélère. Et vise aussi les suivants !', 'Go through it for a burst of speed. Then aim for the next ones!'] },
  letters: { n: ['Les lettres', 'Letters'], d: ['À la quatrième, tu deviens géant et tu renverses tout.', 'The fourth one makes you a giant, and you flatten everything.'] },
  flow: { n: ['Le courant', 'The current'], d: ['Reste dans les flèches : il te porte un tiers plus vite.', 'Stay on the arrows: it carries you a third faster.'] },
  rail: { n: ['Le rail', 'The rail'], d: ['Suis le fil de près. Jusqu’au bout, il te propulse.', 'Stick to the thread. Follow it to the end and it launches you.'] },
  baby: { n: ['Les petits', 'The little ones'], d: ['Ils te suivent, et chacun te rend un peu plus rapide.', 'They tag along, and each one makes you a little faster.'] },
  bubble: { n: ['La bulle', 'The bubble'], d: ['Coup sec du pouce vers elle : tu ricoches dessus, et sur la suivante.', 'Flick your thumb towards it: you ricochet off it, then off the next one.'] },
  bumper: { n: ['Le champignon', 'The bumper'], d: ['Cogne-toi dedans exprès : il te renvoie plus vite.', 'Bump into it on purpose: it sends you off faster.'] },
  tramp: { n: ['Le trampoline', 'The trampoline'], d: ['Il te fait voler par-dessus tout. Vise la cible pour atterrir.', 'It sends you flying over everything. Aim for the target to land.'] },
  fork: { n: ['La fourche', 'The fork'], d: ['Un panneau dit ce que cache chaque chemin. Penche du côté choisi.', 'A sign says what each path holds. Lean towards the one you want.'] },
  spike: { n: ['L’oursin', 'The urchin'], d: ['Il pique : tu perds presque tout ton élan. Il ne bouge pas, toi si.', 'It stings: most of your momentum is gone. It stays put. You do not have to.'] },
  shield: { n: ['Le bouclier', 'The shield'], d: ['Il encaisse le prochain choc à ta place.', 'It takes the next hit for you.'] },
  bact: { n: ['La bactérie', 'The germ'], d: ['Elle traverse la piste. Vise derrière elle, ou ricoche dessus.', 'It crosses the track. Aim behind it, or ricochet off it.'] },
  reverse: { n: ['La marche arrière', 'Reverse gear'], d: ['Pouce vers le bas : tu tournes, plus lent, mais rien ne te touche.', 'Thumb down: you spin, slower, but nothing can touch you.'] },
  acid: { n: ['La flaque', 'The puddle'], d: ['Elle colle et mange ton élan. Contourne, ou saute par-dessus.', 'It is sticky and eats your momentum. Go round, or jump over.'] },
  gate: { n: ['La porte coulissante', 'The sliding door'], d: ['Jamais fermée. Vise là où l’ouverture va être, pas là où elle est.', 'It never shuts. Aim for where the opening will be, not where it is.'] },
  boulder: { n: ['Le rocher qui roule', 'The rolling boulder'], d: ['Il descend droit sur toi. Choisis ton côté tôt.', 'It comes straight down at you. Pick your side early.'] },
  sealed: { n: ['Le passage secret', 'The secret passage'], d: ['Une peau le ferme. Fonce dedans à pleine vitesse, ou d’un coup sec.', 'A skin shuts it. Hit it at full speed, or with a flick.'] },
  whirl: { n: ['Le tourbillon', 'The whirlpool'], d: ['Le bord te lance, l’œil t’assomme. Frôle-le.', 'The rim slings you, the eye stuns you. Skim it.'] },
  rotor: { n: ['L’hélice', 'The propeller'], d: ['Suis le sens de ses pales, ou passe au large.', 'Follow its blades round, or keep your distance.'] },
  cannon: { n: ['Le canon', 'The cannon'], d: ['Entre dedans. Coup sec pour tirer quand il vise juste.', 'Climb in. Flick to fire once it points the right way.'] },
  folk: { n: ['Les habitants', 'The locals'], d: ['Colle-toi derrière pour l’aspiration. Ceux qui ont fait demi-tour arrivent en face.', 'Tuck in behind one for a tow. Those who turned back come straight at you.'] },
  giant: { n: ['Le mastodonte', 'The big softy'], d: ['Son dos est un matelas. Prends-le par l’arrière : tu décolles.', 'Its back is a mattress. Come up from behind and you take off.'] },
  pipe: { n: ['Le tuyau', 'The pipe'], d: ['Il t’avale et te recrache bien plus loin. Prends-le toujours.', 'It swallows you and spits you out much further on. Always take it.'] },
  chase: { n: ['Josiane', 'Josiane'], d: ['Ce globule blanc te prend pour un microbe, et parfois bondit. Avalé, tu perds du temps, pas la course.', 'This white blood cell takes you for a germ, and sometimes pounces. Being swallowed costs time, not the race.'] },
  dark: { n: ['Le noir', 'The dark'], d: ['Les yeux blancs sont des dangers. Ce qui brille se ramasse.', 'White eyes mean danger. Whatever glows is for you.'] },
  worm: { n: ['Le ver géant', 'The giant worm'], d: ['Il traverse tout le lac. Passe derrière sa queue.', 'It crosses the whole lake. Pass behind its tail.'] },
  pane: { n: ['Les miroirs', 'Mirrors'], d: ['La porte est le cadre où tu ne te vois pas.', 'The way out is the frame that does not show your face.'] },
  juggle: { n: ['Les balles', 'Juggled balls'], d: ['Passe dessous quand elles montent.', 'Go under while they are on their way up.'] },
  double: { n: ['Ton double', 'Your double'], d: ['Il nage en miroir et ramasse pour toi. S’il se cogne, il disparaît.', 'It mirrors you and picks things up for you. If it hits something, it is gone.'] },
  drift: { n: ['La dérive', 'Drifting'], d: ['Plus tu vas vite, plus un virage te jette dehors. Un coup de frein, et tu t’accroches.', 'The faster you go, the more a bend throws you out. A touch of reverse, and you grip.'] },
  against: { n: ['Le contre-courant', 'The counter-current'], d: ['Il te freine de moitié. L’autre moitié de la piste est libre.', 'It nearly halves your speed. The other half of the track is free.'] },
  timer: { n: ['Le chronométreur', 'The timekeeper'], d: ['Passe devant lui à plus de 140 km/h : il s’emballe et te relance.', 'Go past it above 140 km/h: it gets excited and gives you a boost.'] },
} satisfies Record<string, { n: Bi; d: Bi }>;
export type Lesson = keyof typeof LESSONS;

// ------------------------------------------------------------------ the levels
/** The pack: from the straggler to the strongest. `gap`: where they like to swim, ahead (+) or behind (-) the player. `wrist`: strokes per second against the Egg. `tie`: 1 if they wait for the player, 0 if they run their own race. `pace`: extra base speed. */
export interface Foes { n: number; hard: number; gap: [number, number]; wrist: [number, number]; tie: number; pace: number }
export interface Chapter {
  name: Bi; /** What awaits there, in one breath. */ line: Bi;
  /** What this level adds: explained before the first race on it. */ news: Lesson[];
  theme: number; /** Another place lends its scenery and its colours; the tune and the prize stay those of `theme`. */ dress?: number; len: number; diff: number; egg: EggKind; /** Thickness of the Egg, 1 for the usual one. */ shell: number; /** This Egg never blows. */ calm?: boolean; foes: Foes;
  /** Kept for later: no track, no Egg, no rivals. */ locked?: boolean;
}
export const STORY: Chapter[] = [
  // Easy: nothing on the track can hurt.
  { name: ['Le Petit Bain', 'The Paddling Pool'], line: ['On a pied partout.', 'You can touch the bottom everywhere.'], news: ['bank', 'ring', 'letters'], theme: 0, len: 41000, diff: 0, egg: 'plain', shell: 0.5, calm: true, foes: { n: 4, hard: 0, gap: [-1900, -500], wrist: [1.6, 2.6], tie: 1, pace: 0 } },
  { name: ['Le Potager de Tante Odile', 'Aunt Odile’s Vegetable Patch'], line: ['Suis la ficelle, pas les limaces.', 'Follow the string, not the slugs.'], news: ['flow', 'rail', 'baby'], theme: 10, len: 51000, diff: 0, egg: 'plain', shell: 0.65, foes: { n: 5, hard: 0, gap: [-1900, -300], wrist: [1.8, 3.1], tie: 1, pace: 0 } },
  { name: ['Le Goûter à Ressorts', 'The Bouncy Snack'], line: ['Même le flan rebondit.', 'Even the custard bounces.'], news: ['bubble', 'bumper', 'tramp'], theme: 6, len: 52000, diff: 0, egg: 'plain', shell: 0.8, foes: { n: 6, hard: 0, gap: [-2000, -100], wrist: [2, 3.6], tie: 1, pace: 0 } },
  // Challenging: one kind of danger at a time.
  { name: ['Le Sous-bois des Grincheux', 'Grumpy Undergrowth'], line: ['On regarde, on ne touche pas.', 'Look, but do not touch.'], news: ['fork', 'spike', 'shield'], theme: 2, len: 52000, diff: 0.1, egg: 'spots', shell: 0.75, foes: { n: 7, hard: 0.05, gap: [-2200, 150], wrist: [2.2, 4.4], tie: 1, pace: 0 } },
  { name: ['Le Marais Mal Luné', 'The Moody Marsh'], line: ['Quelque chose a bougé.', 'Something moved.'], news: ['bact', 'reverse', 'acid'], theme: 1, len: 56000, diff: 0.18, egg: 'urchin', shell: 0.85, foes: { n: 8, hard: 0.12, gap: [-2200, 350], wrist: [2.6, 5.5], tie: 1, pace: 0 } },
  { name: ['Le Glacier à Tiroirs', 'The Sliding Glacier'], line: ['Prière de fermer la porte.', 'Kindly shut the door.'], news: ['gate', 'boulder', 'sealed'], theme: 5, len: 60500, diff: 0.26, egg: 'jar', shell: 0.9, foes: { n: 9, hard: 0.2, gap: [-2300, 450], wrist: [2.7, 5.6], tie: 1, pace: 0 } },
  // The bridge to the big ones.
  { name: ['L’Orbite des Objets Perdus', 'The Lost Property Orbit'], line: ['Ce qui monte redescend ailleurs.', 'What goes up comes down elsewhere.'], news: ['whirl', 'rotor', 'cannon'], theme: 4, len: 64000, diff: 0.33, egg: 'guard', shell: 1, foes: { n: 9, hard: 0.3, gap: [-2300, 700], wrist: [3.2, 7.0], tie: 1, pace: 0 } },
  // As hard as the circuits.
  { name: ['L’Heure de Trompe', 'Rush Hour Tube'], line: ['Tout le monde est pressé. Pour aller où ?', 'Everybody is in a hurry. Where to?'], news: ['folk', 'giant', 'pipe'], theme: 3, dress: 13, len: 68500, diff: 0.4, egg: 'spots', shell: 1, foes: { n: 9, hard: 0.42, gap: [-2300, 750], wrist: [3.2, 7.05], tie: 1, pace: 0 } },
  { name: ['Les Dents du Globule Blanc', 'Jaws of the White Blood Cell'], line: ['Ici, le microbe, c’est toi.', 'In here, you are the germ.'], news: ['chase', 'dark', 'worm'], theme: 7, dress: NODE, len: 71500, diff: 0.48, egg: 'urchin', shell: 1, foes: { n: 9, hard: 0.5, gap: [-2200, 850], wrist: [3.3, 7.2], tie: 1, pace: 0 } },
  { name: ['La Foire aux Reflets', 'The Fair of Reflections'], line: ['Lequel de vous deux a payé ?', 'Which one of you two has paid?'], news: ['pane', 'juggle', 'double'], theme: 11, len: 71000, diff: 0.55, egg: 'jar', shell: 1, foes: { n: 9, hard: 0.58, gap: [-2100, 1050], wrist: [3.8, 8.7], tie: 1, pace: 0 } },
  // Extreme: learn it by heart.
  { name: ['La Fournaise sans Frein', 'The Brakeless Furnace'], line: ['Apprends-la par cœur, ou apprends à perdre.', 'Learn it by heart, or learn to lose.'], news: ['drift', 'against', 'timer'], theme: 8, len: 90500, diff: 0.8, egg: 'guard', shell: 1.1, foes: { n: 9, hard: 0.9, gap: [-600, 900], wrist: [6.4, 10.8], tie: 0, pace: 0.09 } },
  { name: ['???', '???'], line: ['Pas encore.', 'Not yet.'], news: [], theme: 9, len: 0, diff: 1, egg: 'plain', shell: 1, foes: { n: 9, hard: 1, gap: [0, 0], wrist: [5, 9], tie: 0, pace: 0 }, locked: true },
];
/** Whether there is a track, independently of the player's progress. */
export const playable = (i: number) => !!STORY[i] && !STORY[i].locked;

/** `seed`: who turns up. The track itself never changes. */
export function makeStory(i: number, seed: number): World {
  const c = STORY[i]; if (!playable(i)) throw new Error(`level ${i + 1} has no track yet`);
  return { seed, theme: c.theme, dress: c.dress, look: { ...looksAt(c.dress ?? c.theme)[0], id: `s${i}.0` }, name: c.name, len: c.len, diff: c.diff, gold: false, egg: c.egg, shape: 'mixed', twist: 'none', mix: ['bubbles', 'pillars'], letters: 0, racers: c.foes.n + 1, story: { id: i, line: c.line, lay: (l) => LAYS[i](l), shell: c.shell, calm: !!c.calm } };
}
/** The rivals of a level: as strong as the level says, whatever the player has won or lost before. `looks`: how evolved they look. */
export function storyBots(i: number, seed: number, looks = 2 + i * 3): Racer[] {
  const { foes: f, diff } = STORY[i], r = mulberry(seed ^ 0x57a9), at = (q: [number, number], s: number) => q[0] + (q[1] - q[0]) * s;
  return shuffle(r, NAMES).slice(0, f.n).map(([name, kind], k) => {
    const s = strength(k, f.n), pack = rivalPack(name, rivalLevel(looks, s)), b = makeRacer('b' + k, 'bot', name, { pack, trail: 0 }, rivalGenes(r, levelOfPack(pack))), ai = train(b, kind, f.hard, s, r).ai;
    ai.gap = at(f.gap, s); ai.wrist = at(f.wrist, s); ai.tie = f.tie; ai.base *= 1 + f.pace; ai.skill = Math.min(0.95, ai.skill + diff * 0.1); return b;
  });
}
/** What to explain before a level: everything new in it, the first time only. */
export const lessonsFor = (i: number, played: boolean): Lesson[] => (played ? [] : STORY[i]?.news ?? []);

/** What each thing on a track is called in the lessons. Whatever is not listed explains itself, or goes with something that is. */
export const TAUGHT: { ent: Partial<Record<Kind, Lesson>>; band: Record<'flow' | 'against' | 'rail' | 'pipe', Lesson>; zone: Partial<Record<ZoneKind, Lesson>> } = {
  ent: { nuc: 'letters', shield: 'shield', ring: 'ring', bumper: 'bumper', whirl: 'whirl', baby: 'baby', bubble: 'bubble', pillar: 'bank', spike: 'spike', bact: 'bact', gate: 'gate', rotor: 'rotor', acid: 'acid', boulder: 'boulder', worm: 'worm', tramp: 'tramp', bull: 'tramp', hoop: 'cannon', cannon: 'cannon', juggle: 'juggle', timer: 'timer', pane: 'pane' },
  band: { flow: 'flow', against: 'against', rail: 'rail', pipe: 'pipe' }, zone: { tube: 'folk', mirror: 'double', chase: 'chase', dark: 'dark' },
};
/** Where a level shows something for the first time, for the picture on its card. */
export function sight(l: Level, k: Lesson): [number, number] | null {
  const spots: [number, number][] = []; for (const e of l.ents) if (TAUGHT.ent[e.k] === k) spots.push([e.x, e.y]);
  for (const b of l.bands) if (TAUGHT.band[b.k] === k) spots.push([b.xs[Math.min(b.xs.length - 1, 16)], b.y0 + (b.k === 'pipe' ? 30 : 320)]);
  for (const z of l.zones) if (TAUGHT.zone[z.k] === k || (k === 'giant' && z.lanes.some((q) => q.ramps > 0.5))) spots.push([l.cx(z.y0 + 700), z.y0 + 700]);
  for (const h of l.holes) if (k === 'bank' ? h.islet : k === 'sealed' && h.seal) spots.push([h.lo[0] + h.seal * 60, h.y0 - (h.seal ? 120 : -60)]);
  if (k === 'fork') for (const f of l.forks) spots.push([l.cx(f.y), f.y + 500]);
  if (k === 'reverse') for (const e of l.ents) if (e.k === 'spike' && e.a) spots.push([e.x, e.y]);
  if (k === 'drift') { let best = 0; for (let y = 1500; y < l.len * 0.3; y += 100) { const d = Math.abs(l.bend(y + 400) - l.bend(y - 400)); if (d > best) { best = d; spots.splice(0, 9, [l.cx(y), y]); } } }
  return spots.sort((a, b) => a[1] - b[1])[0] ?? null;
}
