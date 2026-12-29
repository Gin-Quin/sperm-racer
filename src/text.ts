import { SLOTS, packGenome, type Clade, type Genome, type Slot } from '../shared/genes';
import { hash, n2 } from '../shared/rng';
import { bi, tr, type Bi } from './i18n';
import type { MoveKind } from './boss';
import type { LaneKind } from './level';
import { CIRCUITS, type EggKind, type Shape, type Twist, type World } from './world';

export const SLOT_NAME: Record<Slot, Bi> = {
  head: ['Tête', 'Head'], tail: ['Flagelle', 'Tail'], skin: ['Membrane', 'Membrane'], core: ['Noyau', 'Nucleus'],
};
export const CLADE_NAME: Record<Clade, Bi> = {
  octo: ['Poulpe', 'Octopus'], frog: ['Grenouille', 'Frog'], hen: ['Poulet', 'Chicken'], cactus: ['Cactus', 'Cactus'], eel: ['Anguille', 'Eel'], tardi: ['Tardigrade', 'Tardigrade'], bread: ['Boulangerie', 'Bakery'],
};

export const GENE: Record<Clade, Record<Slot, { n: Bi; d: Bi }>> = {
  octo: {
    head: { n: ['Crâne mou', 'Squishy skull'], d: ['Tu te faufiles partout : ta tête prend beaucoup moins de place.', 'You squeeze through anything: your head takes far less room.'] },
    tail: { n: ['Triple flagelle', 'Triple tail'], d: ['Trois fouets valent mieux qu’un : ta vitesse monte plus vite quand tu frétilles.', 'Three whips beat one: your speed builds up faster as you wiggle.'] },
    skin: { n: ['Peau caméléon', 'Chameleon skin'], d: ['Les mauvais coups des rivaux te ratent souvent, et la marche arrière te ralentit moins.', 'Rivals often miss you with their dirty tricks, and reversing slows you less.'] },
    core: { n: ['Trois cœurs', 'Three hearts'], d: ['Tu gardes ton élan bien plus longtemps quand le pouce se repose.', 'You keep your momentum far longer while your thumb rests.'] },
  },
  frog: {
    head: { n: ['Langue élastique', 'Elastic tongue'], d: ['Gobe les lettres d’ADN à distance.', 'Slurps up DNA letters from afar.'] },
    tail: { n: ['Cuisses de championne', 'Champion thighs'], d: ['Ton dash va plus loin et vise des cibles plus éloignées.', 'Your dash goes further and locks on to more distant targets.'] },
    skin: { n: ['Peau rebond', 'Bouncy skin'], d: ['Toucher une paroi te propulse au lieu de te freiner.', 'Walls launch you instead of slowing you down.'] },
    core: { n: ['Sang-froid', 'Cold blood'], d: ['Esquiver au dernier moment devient plus facile, et te fait bondir en avant.', 'Dodging at the last moment gets easier, and sends you leaping ahead.'] },
  },
  hen: {
    head: { n: ['Crête aérodynamique', 'Aerodynamic comb'], d: ['Plus rapide, et l’aspiration derrière les rivaux est renforcée.', 'Faster, with a stronger slipstream behind rivals.'] },
    tail: { n: ['Pattes paniquées', 'Panic legs'], d: ['Un choc te fait paniquer : grosse accélération.', 'A crash makes you panic: big burst of speed.'] },
    skin: { n: ['Plumage', 'Plumage'], d: ['Un bouclier de plumes repousse régulièrement et absorbe un choc.', 'A feather shield regrows regularly and absorbs one crash.'] },
    core: { n: ['Cerveau de poulet', 'Chicken brain'], d: ['Tu ne réfléchis plus : la vitesse monte même si tu perds le rythme.', 'No more thinking: speed builds up even when you lose the beat.'] },
  },
  cactus: {
    head: { n: ['Casque à épines', 'Spiky helmet'], d: ['Ton dash pulvérise les obstacles, et tu peux ricocher sur les oursins.', 'Your dash smashes obstacles, and you can ricochet off urchins.'] },
    tail: { n: ['Racine pivot', 'Taproot'], d: ['Les courants contraires ne te font presque plus rien.', 'Head currents barely bother you.'] },
    skin: { n: ['Cuir piquant', 'Prickly hide'], d: ['Tout rival qui te touche est sonné. Pas de câlins.', 'Any rival touching you gets stunned. No hugs.'] },
    core: { n: ['Réserve d’eau', 'Water tank'], d: ['Tu glisses très longtemps sans frétiller. Pouce reposé.', 'You glide for ages without wiggling. Rested thumb.'] },
  },
  eel: {
    head: { n: ['Museau foudroyant', 'Lightning snout'], d: ['Contre l’Ovule, tes coups de tête percent la coquille plus vite.', 'Against the Egg, your headbutts break the shell faster.'] },
    tail: { n: ['Flagelle 220 volts', '220-volt tail'], d: ['Ta marche arrière électrocute les rivaux autour de toi.', 'Reversing electrocutes nearby rivals.'] },
    skin: { n: ['Peau isolante', 'Insulated skin'], d: ['La glaire et l’encre glissent sur toi.', 'Slime and ink slide right off you.'] },
    core: { n: ['Pile au lithium', 'Lithium battery'], d: ['Même à très grande vitesse, chaque frétillement te fait encore bien accélérer.', 'Even at very high speed, every wiggle still speeds you up nicely.'] },
  },
  tardi: {
    head: { n: ['Casque intégral', 'Full helmet'], d: ['L’acide ne te fait plus rien, et rebondir sur une bulle ne te ralentit plus.', 'Acid does nothing to you, and bumping into bubbles no longer slows you.'] },
    tail: { n: ['Six petites pattes', 'Six tiny legs'], d: ['Une maniabilité de scooter, avec un peu de vitesse en plus.', 'Scooter-like handling, with a little extra speed.'] },
    skin: { n: ['Cuticule blindée', 'Armoured cuticle'], d: ['Un choc te coûte beaucoup moins de vitesse.', 'A crash costs you far less speed.'] },
    core: { n: ['Cryptobiose', 'Cryptobiosis'], d: ['Le premier choc de la course ? Même pas senti.', 'The first crash of the race? Didn’t feel a thing.'] },
  },
  bread: {
    head: { n: ['Tête de croissant', 'Croissant head'], d: ['Départ canon à chaque course.', 'Rocket start every race.'] },
    tail: { n: ['Flagelle baguette', 'Baguette tail'], d: ['En marche arrière, ton flagelle frappe plus loin, et tu repars plus fort.', 'Your tail hits further as you reverse, and you set off again faster.'] },
    skin: { n: ['Croûte dorée', 'Golden crust'], d: ['Chaque lettre te donne un bouclier.', 'Every letter gives you a shield.'] },
    core: { n: ['Levure', 'Yeast'], d: ['Chaque lettre attrapée te rend plus rapide jusqu’à l’arrivée.', 'Every letter you grab makes you faster until the finish.'] },
  },
};
/** The same effects in a few words. */
const SHORT: Record<Clade, Record<Slot, Bi>> = {
  octo: { head: ['Tête plus petite', 'Smaller head'], tail: ['Vitesse monte plus vite', 'Speed builds faster'], skin: ['Presque invisible', 'Nearly invisible'], core: ['Garde ton élan', 'Keeps your momentum'] },
  frog: { head: ['Attire les lettres', 'Pulls letters in'], tail: ['Dash très long', 'Very long dash'], skin: ['Rebondit sur les murs', 'Bounces off walls'], core: ['Esquives de maître', 'Masterful dodges'] },
  hen: { head: ['Plus rapide', 'Faster'], tail: ['Accélère si on te cogne', 'Speeds up when hit'], skin: ['Bouclier régulier', 'Regular shield'], core: ['Rythme facile', 'Easy rhythm'] },
  cactus: { head: ['Dash qui casse tout', 'Dash smashes all'], tail: ['Ignore les courants', 'Ignores currents'], skin: ['Sonne qui te touche', 'Stuns on contact'], core: ['Glisse longtemps', 'Long glide'] },
  eel: { head: ['Perce l’Ovule plus vite', 'Breaks the Egg faster'], tail: ['Marche arrière électrique', 'Electric reverse'], skin: ['Rien ne colle', 'Nothing sticks'], core: ['Accélère plus longtemps', 'Speeds up for longer'] },
  tardi: { head: ['Insensible à l’acide', 'Acid-proof'], tail: ['Tourne au quart de tour', 'Razor-sharp turns'], skin: ['Chocs amortis', 'Softer crashes'], core: ['Un choc gratuit', 'One free crash'] },
  bread: { head: ['Turbo immédiat', 'Instant turbo'], tail: ['Claque plus loin', 'Longer slap'], skin: ['Lettre = bouclier', 'Letter = shield'], core: ['Lettre = vitesse', 'Letter = speed'] },
};
export const geneShort = (c: Clade, s: Slot) => bi(SHORT[c][s]);
export const geneName = (c: Clade, s: Slot) => bi(GENE[c][s].n);
export const geneDesc = (c: Clade, s: Slot) => bi(GENE[c][s].d);

/** The special rule of a place, and how to make the most of it. */
/** The one thing to know about a place before the start. */
export const ruleOf = (w: World) => bi(w.story ? w.story.line : w.circuit === undefined ? TWIST_TXT[w.twist].d : CIRCUITS[w.circuit].line);
export const TWIST_TXT: Record<Twist, { n: Bi; d: Bi }> = {
  none: { n: ['Tout est calme', 'All quiet'], d: ['Rien de spécial. C’est louche.', 'Nothing special. Suspicious.'] },
  night: { n: ['Nuit noire', 'Pitch dark'], d: ['On ne voit que toi. Et des yeux. Beaucoup d’yeux.', 'You can only see yourself. And eyes. Lots of eyes.'] },
  tide: { n: ['Grandes vagues', 'Big waves'], d: ['Frétille quand la vague arrive : tu la surfes.', 'Wiggle as a wave comes in and you will surf it.'] },
  spring: { n: ['Murs élastiques', 'Rubber walls'], d: ['Cogne-toi aux murs, ils te relancent.', 'Bump into the walls: they launch you.'] },
  wind: { n: ['Coups de vent', 'Gusts of wind'], d: ['Un frisson annonce la rafale. Penche-toi.', 'A shiver comes before the gust. Lean in.'] },
  feast: { n: ['Pluie de lettres', 'Letters galore'], d: ['Des lettres partout : deviens géant plusieurs fois.', 'Letters everywhere: go giant again and again.'] },
  crowd: { n: ['Heure de pointe', 'Rush hour'], d: ['Quinze candidats, zéro politesse.', 'Fifteen applicants, zero manners.'] },
  soap: { n: ['Sol savonné', 'Soapy floor'], d: ['Ça glisse. Prévois tes virages.', 'It is slippery. Plan your turns.'] },
};
export const SHAPE_TXT: Record<Shape, Bi> = { mixed: ['un peu de tout', 'a bit of everything'], maze: ['chemins multiples', 'many paths'], open: ['grands lacs', 'wide lakes'], gut: ['virages serrés', 'tight bends'] };
/** What waits at the end of each path of a fork. */
export const LANE_TXT: Record<LaneKind, Bi> = { letters: ['Lettres', 'Letters'], turbo: ['Turbo', 'Turbo'], capsule: ['Capsule', 'Capsule'], shield: ['Bouclier', 'Shield'], pinball: ['Flipper', 'Pinball'], pipe: ['Tuyau', 'Pipe'], calm: ['Tranquille', 'Quiet'], air: ['Par les airs', 'Through the air'], guns: ['Canons', 'Cannons'], wrong: ['À contresens', 'Wrong way'], floor: ['Rebonds', 'Bounces'], glass: ['Miroirs', 'Mirrors'],
  sealed: ['Passage secret', 'Secret passage'] };

/** The Egg has opinions. */
export const EGG_LINES: Record<'cross' | 'furious' | 'panic' | 'love' | 'late', Bi[]> = {
  cross: [['C’est pour quoi ?', 'What is it?'], ['On est fermé !', 'We are closed!'], ['Vous avez rendez-vous ?', 'Do you have an appointment?'], ['Il y a une sonnette !', 'There is a doorbell!'], ['Un par un, enfin !', 'One at a time, please!'], ['Encore un sondage ?', 'Is this another survey?']],
  furious: [['Ça chatouille, arrêtez !', 'Stop it, that tickles!'], ['Doucement, c’est fragile !', 'Careful, that is fragile!'], ['Je vais souffler, hein !', 'I will blow, I mean it!'], ['Essuyez-vous la tête !', 'Wipe your heads first!'], ['J’appelle le syndic !', 'I am calling the landlord!'], ['Qui a invité tout ce monde ?', 'Who invited this crowd?']],
  panic: [['Pas la dernière couche !', 'Not the last layer!'], ['Et si on en parlait ?', 'Can we talk about this?'], ['Il n’y a personne !', 'Nobody is home!'], ['Revenez dans neuf mois !', 'Come back in nine months!'], ['Je venais de tout ranger !', 'I had just tidied up!']],
  love: [['Bon… entre.', 'Fine… come in.'], ['Toi, tu as du rythme.', 'You have got rhythm.']],
  late: [['Pousse-toi, il y a du monde.', 'Move over, it is crowded.'], ['Encore quelqu’un ?', 'Somebody else?']],
};
/** Who waits at the end, how to beat it, and what it has to say about the matter. */
export const EGG_TXT: Record<EggKind, { n: Bi; how: Bi; say: Bi[] }> = {
  plain: { n: ['L’Ovule', 'The Egg'], how: ['Frétille à fond. Quand il souffle, encore plus.', 'Wiggle like mad. When it blows, even more.'], say: [['Trois couches, zéro patience.', 'Three layers, zero patience.']] },
  spots: { n: ['L’Ovule à boutons', 'The Pimply Egg'], how: ['Tape sur ses boutons avant qu’ils ne giclent.', 'Tap its pimples before they burst on you.'], say: [['C’est hormonal !', 'It is hormonal!'], ['On ne touche pas !', 'No touching!'], ['Je sors d’un peeling !', 'I have just had a peel!']] },
  urchin: { n: ['L’Ovule hérisson', 'The Hedgehog Egg'], how: ['Pouce vers le bas quand il se hérisse. Lâche dès que ça rentre.', 'Thumb down when it bristles. Let go once the spikes are in.'], say: [['Qui s’y frotte…', 'Look, do not touch…'], ['Câlin ?', 'Hug?'], ['Je suis à fleur de peau.', 'I am a bit prickly today.']] },
  jar: { n: ['L’Ovule en bocal', 'The Pickle Jar Egg'], how: ['Quand le couvercle claque, dessine des ronds pour le dévisser.', 'When the lid slams shut, draw circles to unscrew it.'], say: [['À conserver au frais !', 'Keep refrigerated!'], ['Demande à ton père.', 'Go and ask your dad.'], ['Je suis sous vide !', 'I am vacuum-packed!']] },
  guard: { n: ['L’Ovule soleil', 'The Red Light Egg'], how: ['Un, deux, trois, soleil ! Quand il regarde, ne bouge plus.', 'Red light, green light! When it looks, freeze.'], say: [['Un, deux…', 'One, two…'], ['Je t’ai entendu.', 'I heard that.'], ['Quelqu’un a bougé ?', 'Did somebody move?']] },
};

/** The moves of a fight: as they are announced, and as they are shouted. */
export const MOVE_TXT: Record<MoveKind, [Bi, Bi]> = {
  pop: [['Ça gonfle…', 'It is swelling…'], ['CRÈVE-LES !', 'BURST THEM!']], beat: [['En rythme…', 'On the beat…'], ['TAPE EN RYTHME !', 'TAP ON THE BEAT!']],
  back: [['RECULE !', 'BACK OFF!'], ['RECULE !', 'BACK OFF!']], charge: [['Prends ton élan…', 'Wind up…'], ['Prends ton élan…', 'Wind up…']],
  turn: [['Le couvercle !', 'The lid!'], ['DÉVISSE !', 'UNSCREW!']], freeze: [['Attention…', 'Careful…'], ['SOLEIL !', 'FREEZE!']],
  up: [['COUP DE BOULE !', 'HEADBUTT!'], ['COUP DE BOULE !', 'HEADBUTT!']], upL: [['CROCHET GAUCHE !', 'LEFT HOOK!'], ['CROCHET GAUCHE !', 'LEFT HOOK!']], upR: [['CROCHET DROIT !', 'RIGHT HOOK!'], ['CROCHET DROIT !', 'RIGHT HOOK!']],
  mash: [['FRÉTILLE !!!', 'WIGGLE!!!'], ['FRÉTILLE !!!', 'WIGGLE!!!']], goL: [['À GAUCHE !', 'GO LEFT!'], ['À GAUCHE !', 'GO LEFT!']], goR: [['À DROITE !', 'GO RIGHT!'], ['À DROITE !', 'GO RIGHT!']],
  blow: [['Il prend son souffle…', 'It takes a deep breath…'], ['TIENS BON !', 'HOLD ON!']],
};
/** Who waits at the end of a world: a level of the story may have an Egg like no other. */
export const hostOf = (w: Pick<World, 'egg'> & { story?: { host?: { n: Bi; say: Bi[] } } }) => w.story?.host ?? EGG_TXT[w.egg];
/** How to beat the Egg of a world. The very first one never blows. */
export const howOf = (w: Pick<World, 'egg'> & { story?: { calm: boolean; how?: Bi } }) => (w.story?.how ? bi(w.story.how) : w.story?.calm ? tr('Frétille à fond, et c’est tout.', 'Wiggle like mad, and that is all.') : bi(EGG_TXT[w.egg].how));

export const LATE: Bi[] = [
  ['Trop tard. Le buffet était déjà vide.', 'Too late. The buffet was already empty.'], ['Pas assez vite. L’évolution ne rembourse pas.', 'Not fast enough. Evolution offers no refunds.'],
  ['Courait pour le plaisir. L’espèce, moins.', 'Was racing for fun. The species was not.'], ['À un flagelle près. Un très long flagelle.', 'Missed it by a tail. A very long tail.'],
];

/** What two genes of a family awaken, and what a third one adds. */
export const INSTINCT: Record<Clade, [Bi, Bi]> = {
  octo: [['tes ricochets touchent aussi les voisins', 'your ricochets also hit the neighbours'], ['tes ricochets balaient toute la zone', 'your ricochets sweep the whole area']],
  frog: [['tu vises plus loin et enchaînes plus facilement', 'you aim further and chain more easily'], ['tu enchaînes les ricochets presque sans fin', 'you can chain ricochets almost forever']],
  hen: [['chaque ricochet pond un œuf piégé', 'every ricochet lays a trapped egg'], ['chaque ricochet pond un œuf piégé', 'every ricochet lays a trapped egg']],
  cactus: [['chaque ricochet tire des épines', 'every ricochet fires spines'], ['chaque ricochet tire une gerbe d’épines', 'every ricochet fires a burst of spines']],
  eel: [['chaque ricochet foudroie une cible de plus', 'every ricochet zaps one more target'], ['chaque ricochet foudroie deux cibles de plus', 'every ricochet zaps two more targets']],
  tardi: [['un bouclier tous les 3 ricochets d’affilée', 'a shield every 3 ricochets in a row'], ['un bouclier tous les 2 ricochets d’affilée', 'a shield every 2 ricochets in a row']],
  bread: [['ta vitesse monte 30 % plus vite', 'your speed builds up 30% faster'], ['ta vitesse monte 60 % plus vite', 'your speed builds up 60% faster']],
};

export const PASS: Bi[] = [
  ['Tu dépasses {n}. Ambiance tendue.', 'You overtake {n}. Things get tense.'], ['{n} découvre sa propre lenteur.', '{n} is discovering the word “slow”.'],
  ['{n} fait semblant de n’avoir rien vu.', '{n} pretends not to have noticed.'], ['Au revoir, {n}.', 'Goodbye, {n}.'], ['{n} appellera sa mère ce soir.', '{n} will be calling mum tonight.'],
];
export const PASSED: Bi[] = [
  ['{n} te passe devant en ricanant.', '{n} slips past, snickering.'], ['{n} te salue de la queue.', '{n} waves a tail at you.'], ['{n} n’a même pas tourné la tête.', '{n} did not even look round.'],
];
export const LEAD: Bi[] = [['Tu es en tête ! Ne regarde pas derrière.', 'You are in the lead! Do not look back.'], ['Premier. Le documentaire parle enfin de toi.', 'First place. The documentary is finally about you.']];

export const BOT_LINE: Bi[] = [
  ['part comme une fusée, finit comme un pneu', 'starts like a rocket, ends like a flat tyre'], ['a étudié la trajectoire pendant neuf mois', 'has studied the racing line for nine months'], ['confond course et auto-tamponneuse', 'thinks this is bumper cars'],
  ['dort au départ, se réveille à l’arrivée', 'asleep at the start, awake at the finish'], ['est surtout venu pour les photos', 'mostly came for the photos'], ['n’a pas lu le règlement, mais l’a mangé', 'did not read the rules, just ate them'],
];

// ------------------------------------------------------------------ species
const SYL: Record<Clade | 'none', { a: string; m: string; z: string; adj: Bi }> = {
  none: { a: 'Homo', m: 'nor', z: 'male', adj: ['ordinaire', 'ordinary'] },
  octo: { a: 'Octo', m: 'pulpo', z: 'pode', adj: ['encreur', 'inky'] },
  frog: { a: 'Greno', m: 'batra', z: 'ouille', adj: ['bondissant', 'leaping'] },
  hen: { a: 'Coco', m: 'galli', z: 'poulette', adj: ['pondeur', 'egg-laying'] },
  cactus: { a: 'Cacto', m: 'pico', z: 'pine', adj: ['susceptible', 'touchy'] },
  eel: { a: 'Volta', m: 'ampéro', z: 'guille', adj: ['électrique', 'electric'] },
  tardi: { a: 'Tardi', m: 'blindo', z: 'grade', adj: ['increvable', 'unkillable'] },
  bread: { a: 'Briocho', m: 'crousti', z: 'baguette', adj: ['du petit matin', 'of the early morning'] },
};
const HAB: Record<Clade | 'none', Bi> = {
  none: ['Vit en appartement et se plaint du chauffage.', 'Lives in a flat and complains about the heating.'], octo: ['Vit dans les fonds marins et les placards à épices.', 'Lives on the sea floor and in spice cupboards.'],
  frog: ['Peuple les mares, les piscines et les éviers bouchés.', 'Found in ponds, pools and blocked sinks.'], hen: ['Niche dans les couettes. Surtout la tienne.', 'Nests in duvets. Mostly yours.'],
  cactus: ['Prospère dans le désert et les open spaces.', 'Thrives in deserts and open-plan offices.'], eel: ['Habite les prises électriques mal fixées.', 'Lives in badly fitted power sockets.'],
  tardi: ['Survit partout : volcan, espace, réunion de famille.', 'Survives anywhere: volcanoes, space, family gatherings.'], bread: ['Se trouve au fond des sacs, toujours un peu tiède.', 'Found at the bottom of bags, always slightly warm.'],
};
const BEH: Record<Clade | 'none', Bi> = {
  none: ['Réfléchit beaucoup, pour un résultat décevant.', 'Thinks a lot, with disappointing results.'], octo: ['Résout des puzzles, puis cache les pièces.', 'Solves puzzles, then hides the pieces.'],
  frog: ['Attrape les mouches et les conversations au vol.', 'Catches flies and other people’s conversations.'], hen: ['Panique avant même d’avoir une raison.', 'Panics well before there is a reason to.'],
  cactus: ['Aime les câlins. Personne n’ose lui dire.', 'Loves hugs. Nobody dares to tell it.'], eel: ['Raconte des blagues qui font dresser les cheveux.', 'Tells hair-raising jokes.'],
  tardi: ['Se met en boule dès qu’on parle d’impôts.', 'Curls into a ball whenever taxes come up.'], bread: ['Se lève à quatre heures et tient à ce que ça se sache.', 'Gets up at 4 a.m. and makes sure you know it.'],
};
const DIET: Record<Clade | 'none', Bi> = {
  none: ['pâtes au beurre', 'buttered pasta'], octo: ['crabes et mots croisés', 'crab and crosswords'], frog: ['moucherons, tisanes', 'gnats, herbal tea'], hen: ['graines, clés, télécommandes', 'seeds, keys, remote controls'],
  cactus: ['un verre d’eau par an', 'one glass of water a year'], eel: ['piles usagées', 'used batteries'], tardi: ['de la mousse, et le temps qui passe', 'moss, and the passage of time'], bread: ['beurre demi-sel', 'salted butter'],
};
const CRY: Record<Clade | 'none', string> = { none: '« Euh… »', octo: '« Blblblp »', frog: '« Croâ ? »', hen: '« COT ! »', cactus: '« … Aïe. »', eel: '« Bzzzt »', tardi: '« Mmmh. »', bread: '« Crounch »' };
const FATE: Bi[] = [
  ['Sera élu maire d’une commune de 340 habitants.', 'Will be elected mayor of a village of 340.'], ['Inventera la chaise, 6 000 ans trop tard.', 'Will invent the chair, 6,000 years too late.'], ['Gagnera un concours de danse sans le vouloir.', 'Will win a dance contest by accident.'],
  ['Classée « préoccupation mineure », ce qui la vexe.', 'Listed as “least concern”, which hurts its feelings.'], ['Ouvrira un podcast. Hélas.', 'Will start a podcast. Alas.'], ['Finira en peluche, avec des royalties.', 'Will become a plush toy, with royalties.'],
  ['Dominera la Terre pendant onze minutes.', 'Will rule the Earth for eleven minutes.'], ['Aura raison trop tôt, à propos de tout.', 'Will be right too early, about everything.'], ['Traversera la Manche à la nage pour un pari.', 'Will swim the Channel on a dare.'],
];

export interface Species { name: string; adj: string; habitat: string; behaviour: string; diet: string; cry: string; fate: string; size: string; iq: number; charm: number }
export function speciesOf(g: Genome): Species {
  const k = (s: Slot) => g[s]?.c ?? 'none', h = hash(packGenome(g)), lv = SLOTS.reduce((a, s) => a + (g[s]?.lv ?? 0), 0);
  const cm = Math.round(12 + n2(h, 1) * 240);
  return {
    name: SYL[k('head')].a + (k('skin') === k('head') && k('head') !== 'none' ? '' : SYL[k('skin')].m) + SYL[k('tail')].z, adj: bi(SYL[k('core')].adj),
    habitat: bi(HAB[k('skin')]), behaviour: bi(BEH[k('head')]), diet: bi(DIET[k('core')]), cry: CRY[k('head')], fate: bi(FATE[Math.floor(n2(h, 9) * FATE.length)]),
    size: cm > 99 ? `${(cm / 100).toFixed(2)} m`.replace('.', tr(',', '.')) : `${cm} cm`, iq: Math.round(2 + n2(h, 4) * 150), charm: Math.min(10, Math.round(2 + n2(h, 5) * 6 + lv * 0.2)),
  };
}
