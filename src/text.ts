import { SLOTS, packGenome, type Clade, type Genome, type Slot } from '../shared/genes';
import type { Gift } from '../shared/gifts';
import { hash, n2 } from '../shared/rng';
import { bi, tr, type Bi } from './i18n';
import type { LaneKind } from './level';
import type { Shape, Twist } from './world';

export const SLOT_NAME: Record<Slot, Bi> = {
  head: ['Tête', 'Head'], tail: ['Flagelle', 'Tail'], skin: ['Membrane', 'Membrane'], core: ['Noyau', 'Nucleus'], power: ['Pouvoir', 'Power'],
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
    power: { n: ['Jet d’encre', 'Ink jet'], d: ['Aveugle tous ceux qui te suivent et te propulse.', 'Blinds everyone behind you and pushes you forward.'] },
  },
  frog: {
    head: { n: ['Langue élastique', 'Elastic tongue'], d: ['Gobe les lettres d’ADN à distance.', 'Slurps up DNA letters from afar.'] },
    tail: { n: ['Cuisses de championne', 'Champion thighs'], d: ['Ton dash va plus loin et vise des cibles plus éloignées.', 'Your dash goes further and locks on to more distant targets.'] },
    skin: { n: ['Peau rebond', 'Bouncy skin'], d: ['Toucher une paroi te propulse au lieu de te freiner.', 'Walls launch you instead of slowing you down.'] },
    core: { n: ['Sang-froid', 'Cold blood'], d: ['Une réserve d’énergie en plus, pleine dès le départ.', 'Extra energy storage, full from the start.'] },
    power: { n: ['Méga-bond', 'Mega leap'], d: ['Saute au-dessus de tout. Absolument tout.', 'Leap over everything. Absolutely everything.'] },
  },
  hen: {
    head: { n: ['Crête aérodynamique', 'Aerodynamic comb'], d: ['Plus rapide, et l’aspiration derrière les rivaux est renforcée.', 'Faster, with a stronger slipstream behind rivals.'] },
    tail: { n: ['Pattes paniquées', 'Panic legs'], d: ['Un choc te fait paniquer : grosse accélération.', 'A crash makes you panic: big burst of speed.'] },
    skin: { n: ['Plumage', 'Plumage'], d: ['Un bouclier de plumes repousse régulièrement et absorbe un choc.', 'A feather shield regrows regularly and absorbs one crash.'] },
    core: { n: ['Cerveau de poulet', 'Chicken brain'], d: ['Tu ne réfléchis plus : la vitesse monte même si tu perds le rythme.', 'No more thinking: speed builds up even when you lose the beat.'] },
    power: { n: ['Ponte d’urgence', 'Emergency egg'], d: ['Lâche des œufs piégés derrière toi.', 'Drops trapped eggs behind you.'] },
  },
  cactus: {
    head: { n: ['Casque à épines', 'Spiky helmet'], d: ['Ton dash pulvérise les obstacles, et tu peux ricocher sur les oursins.', 'Your dash smashes obstacles, and you can ricochet off urchins.'] },
    tail: { n: ['Racine pivot', 'Taproot'], d: ['Les courants contraires ne te font presque plus rien.', 'Head currents barely bother you.'] },
    skin: { n: ['Cuir piquant', 'Prickly hide'], d: ['Tout rival qui te touche est sonné. Pas de câlins.', 'Any rival touching you gets stunned. No hugs.'] },
    core: { n: ['Réserve d’eau', 'Water tank'], d: ['Tu glisses très longtemps sans frétiller. Pouce reposé.', 'You glide for ages without wiggling. Rested thumb.'] },
    power: { n: ['Salve d’épines', 'Spine volley'], d: ['Tire des épines qui nettoient tout devant toi.', 'Fires spines that clear everything ahead.'] },
  },
  eel: {
    head: { n: ['Museau conducteur', 'Conductive snout'], d: ['Frétiller recharge ton énergie bien plus vite.', 'Wiggling recharges your energy much faster.'] },
    tail: { n: ['Flagelle 220 volts', '220-volt tail'], d: ['Ta marche arrière électrocute les rivaux autour de toi.', 'Reversing electrocutes nearby rivals.'] },
    skin: { n: ['Peau isolante', 'Insulated skin'], d: ['La glaire et l’encre glissent sur toi.', 'Slime and ink slide right off you.'] },
    core: { n: ['Pile au lithium', 'Lithium battery'], d: ['Ta vitesse maximale grimpe encore plus haut.', 'Your top speed climbs even higher.'] },
    power: { n: ['Court-circuit', 'Short circuit'], d: ['La foudre sonne les rivaux juste devant toi.', 'Lightning stuns the rivals just ahead.'] },
  },
  tardi: {
    head: { n: ['Casque intégral', 'Full helmet'], d: ['L’acide ne te fait plus rien, et rebondir sur une bulle ne te ralentit plus.', 'Acid does nothing to you, and bumping into bubbles no longer slows you.'] },
    tail: { n: ['Six petites pattes', 'Six tiny legs'], d: ['Une maniabilité de scooter, avec un peu de vitesse en plus.', 'Scooter-like handling, with a little extra speed.'] },
    skin: { n: ['Cuticule blindée', 'Armoured cuticle'], d: ['Un choc te coûte beaucoup moins de vitesse.', 'A crash costs you far less speed.'] },
    core: { n: ['Cryptobiose', 'Cryptobiosis'], d: ['Le premier choc de la course ? Même pas senti.', 'The first crash of the race? Didn’t feel a thing.'] },
    power: { n: ['Boule de survie', 'Survival ball'], d: ['Tu roules, invincible, sur tout ce qui bouge.', 'You roll, invincible, over anything that moves.'] },
  },
  bread: {
    head: { n: ['Tête de croissant', 'Croissant head'], d: ['Départ canon à chaque course, avec de l’énergie en plus.', 'Rocket start every race, plus bonus energy.'] },
    tail: { n: ['Flagelle baguette', 'Baguette tail'], d: ['En marche arrière, ton flagelle frappe plus loin, et tu repars plus fort.', 'Your tail hits further as you reverse, and you set off again faster.'] },
    skin: { n: ['Croûte dorée', 'Golden crust'], d: ['Chaque lettre rapporte plus et t’offre un bouclier.', 'Every letter pays more and gives you a shield.'] },
    core: { n: ['Levure', 'Yeast'], d: ['Chaque lettre attrapée te rend plus rapide jusqu’à l’arrivée.', 'Every letter you grab makes you faster until the finish.'] },
    power: { n: ['Pâte levée', 'Risen dough'], d: ['Tu gonfles d’un coup : géant pendant deux secondes, rien ne t’arrête.', 'You puff up at once: a giant for two seconds, nothing stops you.'] },
  },
};
/** The same effects in a few words. */
const SHORT: Record<Clade, Record<Slot, Bi>> = {
  octo: { head: ['Tête plus petite', 'Smaller head'], tail: ['Vitesse monte plus vite', 'Speed builds faster'], skin: ['Presque invisible', 'Nearly invisible'], core: ['Garde ton élan', 'Keeps your momentum'], power: ['Aveugle derrière toi', 'Blinds those behind'] },
  frog: { head: ['Attire les lettres', 'Pulls letters in'], tail: ['Dash très long', 'Very long dash'], skin: ['Rebondit sur les murs', 'Bounces off walls'], core: ['Plus d’énergie', 'More energy'], power: ['Saute par-dessus tout', 'Leaps over everything'] },
  hen: { head: ['Plus rapide', 'Faster'], tail: ['Accélère si on te cogne', 'Speeds up when hit'], skin: ['Bouclier régulier', 'Regular shield'], core: ['Rythme facile', 'Easy rhythm'], power: ['Pond des œufs piégés', 'Lays trapped eggs'] },
  cactus: { head: ['Dash qui casse tout', 'Dash smashes all'], tail: ['Ignore les courants', 'Ignores currents'], skin: ['Sonne qui te touche', 'Stuns on contact'], core: ['Glisse longtemps', 'Long glide'], power: ['Tire des épines', 'Fires spines'] },
  eel: { head: ['Recharge rapide', 'Fast recharge'], tail: ['Marche arrière électrique', 'Electric reverse'], skin: ['Rien ne colle', 'Nothing sticks'], core: ['Vitesse max en hausse', 'Higher top speed'], power: ['Foudroie devant toi', 'Zaps those ahead'] },
  tardi: { head: ['Insensible à l’acide', 'Acid-proof'], tail: ['Tourne au quart de tour', 'Razor-sharp turns'], skin: ['Chocs amortis', 'Softer crashes'], core: ['Un choc gratuit', 'One free crash'], power: ['Boule invincible', 'Invincible ball'] },
  bread: { head: ['Turbo immédiat', 'Instant turbo'], tail: ['Claque plus loin', 'Longer slap'], skin: ['Lettre = bouclier', 'Letter = shield'], core: ['Lettre = vitesse', 'Letter = speed'], power: ['Te rend géant', 'Makes you a giant'] },
};
export const geneShort = (c: Clade, s: Slot) => bi(SHORT[c][s]);
export const geneName = (c: Clade, s: Slot) => bi(GENE[c][s].n);
export const geneDesc = (c: Clade, s: Slot) => bi(GENE[c][s].d);

/** The special rule of a place, and how to make the most of it. */
export const TWIST_TXT: Record<Twist, { n: Bi; d: Bi }> = {
  none: { n: ['Tout est calme', 'All quiet'], d: ['Rien de spécial. C’est louche.', 'Nothing special. Suspicious.'] },
  night: { n: ['Nuit noire', 'Pitch dark'], d: ['On ne voit que toi. Et des yeux. Beaucoup d’yeux.', 'You can only see yourself. And eyes. Lots of eyes.'] },
  tide: { n: ['Grandes vagues', 'Big waves'], d: ['Frétille quand la vague arrive : tu la surfes.', 'Wiggle as a wave comes in and you will surf it.'] },
  spring: { n: ['Murs élastiques', 'Rubber walls'], d: ['Cogne-toi aux murs, ils te relancent.', 'Bump into the walls: they launch you.'] },
  wind: { n: ['Coups de vent', 'Gusts of wind'], d: ['Un frisson annonce la rafale. Penche-toi.', 'A shiver comes before the gust. Lean in.'] },
  feast: { n: ['Pluie de lettres', 'Letters galore'], d: ['Des lettres partout : deviens géant plusieurs fois.', 'Letters everywhere: go giant again and again.'] },
  party: { n: ['Jour d’anniversaire', 'Birthday'], d: ['Deux fois plus de surprises.', 'Twice as many surprises.'] },
  crowd: { n: ['Heure de pointe', 'Rush hour'], d: ['Quinze candidats, zéro politesse.', 'Fifteen applicants, zero manners.'] },
  soap: { n: ['Sol savonné', 'Soapy floor'], d: ['Ça glisse. Prévois tes virages.', 'It is slippery. Plan your turns.'] },
};
export const SHAPE_TXT: Record<Shape, Bi> = { mixed: ['un peu de tout', 'a bit of everything'], maze: ['chemins multiples', 'many paths'], open: ['grands lacs', 'wide lakes'], gut: ['virages serrés', 'tight bends'] };
/** Powers that come out of a parcel: a name to shout, and what it does in a breath. */
export const GIFT_TXT: Record<Gift, { n: Bi; d: Bi }> = {
  beans: { n: ['Haricots magiques !', 'Magic beans!'], d: ['Trois gaz, trois turbos', 'Three toots, three boosts'] },
  duck: { n: ['Bouée canard !', 'Rubber duck!'], d: ['Tout te fait rebondir', 'You bounce off everything'] },
  rocket: { n: ['Suppo-fusée !', 'Suppository rocket!'], d: ['Elle connaît le chemin', 'It knows the way'] },
  disco: { n: ['Boule disco !', 'Disco ball!'], d: ['L’élan monte à toute allure', 'Your speed soars'] },
  coffee: { n: ['Triple café !', 'Triple espresso!'], d: ['Énergie sans fin : enchaîne les dashs', 'Endless energy: chain your dashes'] },
  hop: { n: ['Ressorts aux fesses !', 'Springs on your bum!'], d: ['Trois bonds par-dessus tout', 'Three leaps over everything'] },
  mini: { n: ['Lavé à 90° !', 'Shrunk in the wash!'], d: ['Minuscule, vif et rapide', 'Tiny, nimble and fast'] },
  nursery: { n: ['Sortie de crèche !', 'Nursery outing!'], d: ['Les petits te poussent', 'The little ones push you along'] },
  horn: { n: ['Klaxon de camion !', 'Truck horn!'], d: ['Devant, on s’écarte poliment', 'Everybody ahead steps aside'] },
  magnet: { n: ['Moustache aimantée !', 'Magnetic moustache!'], d: ['Elle attrape tout pour toi', 'It grabs everything for you'] },
};
/** What waits at the end of each path of a fork. */
export const LANE_TXT: Record<LaneKind, Bi> = { gifts: ['Surprises', 'Surprises'], letters: ['Lettres', 'Letters'], turbo: ['Turbo', 'Turbo'], capsule: ['Capsule', 'Capsule'], shield: ['Bouclier', 'Shield'], pinball: ['Flipper', 'Pinball'], pipe: ['Tuyau', 'Pipe'], calm: ['Tranquille', 'Quiet'], sealed: ['Passage secret', 'Secret passage'] };

/** The Egg has opinions. */
export const EGG_LINES: Record<'cross' | 'furious' | 'panic' | 'love' | 'late', Bi[]> = {
  cross: [['C’est pour quoi ?', 'What is it?'], ['On est fermé !', 'We are closed!'], ['Vous avez rendez-vous ?', 'Do you have an appointment?'], ['Il y a une sonnette !', 'There is a doorbell!'], ['Un par un, enfin !', 'One at a time, please!'], ['Encore un sondage ?', 'Is this another survey?']],
  furious: [['Ça chatouille, arrêtez !', 'Stop it, that tickles!'], ['Doucement, c’est fragile !', 'Careful, that is fragile!'], ['Je vais souffler, hein !', 'I will blow, I mean it!'], ['Essuyez-vous la tête !', 'Wipe your heads first!'], ['J’appelle le syndic !', 'I am calling the landlord!'], ['Qui a invité tout ce monde ?', 'Who invited this crowd?']],
  panic: [['Pas la dernière couche !', 'Not the last layer!'], ['Et si on en parlait ?', 'Can we talk about this?'], ['Il n’y a personne !', 'Nobody is home!'], ['Revenez dans neuf mois !', 'Come back in nine months!'], ['Je venais de tout ranger !', 'I had just tidied up!']],
  love: [['Bon… entre.', 'Fine… come in.'], ['Toi, tu as du rythme.', 'You have got rhythm.']],
  late: [['Pousse-toi, il y a du monde.', 'Move over, it is crowded.'], ['Encore quelqu’un ?', 'Somebody else?']],
};
/** Introducing the last boss. */
export const BOSS_CARD: Bi[] = [['Taille : énorme. Humeur : pareil.', 'Size: huge. Temper: same.'], ['Dormait très bien, merci.', 'Was sleeping very well, thank you.'], ['Ne reçoit que sur rendez-vous.', 'By appointment only.'], ['N’a jamais perdu contre un têtard.', 'Never lost to a tadpole.'], ['Trois couches, zéro patience.', 'Three layers, zero patience.']];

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
    name: SYL[k('head')].a + (k('skin') === k('head') && k('head') !== 'none' ? '' : SYL[k('skin')].m) + SYL[k('tail')].z, adj: bi(SYL[k('power')].adj),
    habitat: bi(HAB[k('skin')]), behaviour: bi(BEH[k('head')]), diet: bi(DIET[k('core')]), cry: CRY[k('head')], fate: bi(FATE[Math.floor(n2(h, 9) * FATE.length)]),
    size: cm > 99 ? `${(cm / 100).toFixed(2)} m`.replace('.', tr(',', '.')) : `${cm} cm`, iq: Math.round(2 + n2(h, 4) * 150), charm: Math.min(10, Math.round(2 + n2(h, 5) * 6 + lv * 0.2)),
  };
}
