# Sperm Racer

Jeu de course pour mobile, en solo ou de 2 à 8 joueurs en ligne : https://sperm.run

Chaque podium ajoute une évolution à ta créature, et c'est toi qui la poses. On court sur des pistes tirées au sort, jamais deux fois les mêmes, ou sur cinq circuits dessinés à la main. En course libre, on affronte l'un des cinq Ovules. Dans le scénario, onze combats précèdent le dernier vol du niveau 12.

## Lancer

- `pnpm install`
- `pnpm dev` : jeu, salons et vitrines sur http://localhost:8787
- `pnpm run deploy` : vérifie, compile et met en ligne sur Cloudflare (compte Shiny Lokum)

Le Worker dessert aussi https://sperm-racer.loukoum.digital pour conserver l’accès aux sauvegardes locales de cette adresse. Les deux domaines partagent les salons et les vitrines. Sur la zone Cloudflare de `sperm.run`, une règle de redirection 308 renvoie les requêtes HTTP et celles de `www.sperm.run` vers `https://sperm.run` en conservant le chemin et les paramètres.

## Installation du jeu

Le jeu, les cinématiques et les liens d’invitation ou de vitrine passent par `src/start.ts`. Un onglet affiche uniquement l’installation. Pour jouer, ouvrir l’app depuis son icône. Sur iPhone, choisir « Partager », puis « Sur l’écran d’accueil » et garder « Ouvrir comme app web » activé. Les sauvegardes locales d’un onglet et d’une app iOS peuvent être séparées.

Sur Android, le bouton « Installer » sollicite la confirmation du navigateur quand elle est disponible. L’événement `appinstalled` peut arriver avant la fin de l’installation. Le jeu vérifie la disponibilité de l’app avant de tenter de l’ouvrir. Si Android exige un nouveau geste, toucher « Ouvrir » ou l’icône du jeu. Pour une invitation, le code du salon reste affiché dans l’onglet.

Pour tester sur ordinateur, installer le jeu depuis Chrome ou Edge sur localhost, puis le lancer dans sa propre fenêtre. `pnpm test:install` vérifie le blocage et les parcours d’installation simulés. Les autres tests de jeu simulent le lancement depuis l’icône.

## Se repérer

| Fichier | Rôle |
|---|---|
| `src/world.ts` | Tirage d'une piste : lieu, forme, règle spéciale, nom |
| `src/generate.ts` | Construction de la piste : rives, îles, chemins, obstacles, bonus |
| `src/tracks.ts` | Les cinq circuits, dessinés à la main avec les outils de `generate.ts` |
| `docs/plaisir.md`, `docs/niveaux.md` | Ce qui donne du plaisir à jouer, et comment fabriquer un niveau du scénario : à lire avant d'y toucher |
| `src/levels/` | Le scénario : un fichier par niveau (piste, rivaux, Ovule, règles propres), leurs images dans `art/`, les outils communs dans `kit.ts`, les explications dans `lessons.ts` |
| `src/acts.ts`, `src/draw/acts.ts` | Points d'accroche des règles et des images propres à un seul niveau |
| `src/story.ts` | Tirage des rivaux d'un niveau, et ce qui doit être expliqué avant la première course |
| `src/ui/stats.ts` | Les chiffres de la fiche d'une créature |
| `src/ui/story.ts` | Le choix d'un niveau et l'explication de ses nouveautés |
| `src/intro/` | Les deux cinématiques, `marks.ts` (voix et sous-titres de l’introduction), `ending.ts` (plan final et sous-titres), `film.ts` (dessin des plans), `score.ts` (sons et musique) |
| `src/ui/intro.ts` | Lecteur commun, bouton Passer, raccords avec l’éclosion et les résultats |
| `src/level.ts` | Géométrie de la piste, utilisée par la course et le dessin |
| `src/race.ts` | Simulation d'une course, sans affichage |
| `src/stunts.ts` | Ce que seuls les circuits ont : sauts, canons, habitants des trompes, Josiane, piste de danse, double, pièces |
| `src/boss.ts` | Les attaques des cinq Ovules et la bonne réponse à chacune |
| `src/solo.ts` | Règles du solo : destinations, difficulté, rivaux |
| `src/stage.ts` | Boucle de jeu, caméra, effets, affichage en course |
| `src/draw/` | Dessin des pistes et des nageurs |
| `src/beast/` | Les 237 morceaux de créature, leur placement et leur dessin |
| `src/beast/forms.ts` | Créature et spermatozoïde : ce que chacun porte |
| `src/beast/sperm.ts` | Ce que seul le spermatozoïde a : le flagelle et les mutations |
| `src/ui/forms.ts` | L'interrupteur entre les deux vues, et ce que l'accueil et la vitrine montrent |
| `src/ui/` | Écrans : atelier, vitrine, courses, entraînement (`training.ts`), salons, partage. Les icônes des boutons sont dans `icons.ts` |
| `src/draw/trail.ts` | La traînée d'une créature : forme et couleur, dans un seul nombre |
| `src/input.ts` | Reconnaissance des gestes du pouce |
| `src/back.ts` | Le « retour » du téléphone, sans effet pendant une course |
| `src/draw/egg.ts`, `src/draw/siege.ts` | L'Ovule, et l'affichage du combat contre lui |
| `src/audio.ts`, `src/music/` | Musiques, bruitages et [répartition des morceaux du scénario](docs/musiques.md) |
| `src/beat.ts` | La musique de La Montée des hormones, calée sur l'horloge de la course |
| `shared/beast.ts` | Une créature en texte court : 8 caractères par évolution |
| `shared/genes.ts` | Les mutations, gagnées aux niveaux 10, 20, 30 et 40 |
| `worker/index.ts` | Salons (`Room`) et vitrines publiques (`Showcase`), un Durable Object chacun |

## Bon à savoir

- Personne ne reçoit de créature : un nouveau joueur en a zéro et fait éclore un œuf avant d'arriver à l'accueil. L'écran de l'œuf n'a pas de bouton Fermer tant que la collection est vide (`create` dans `src/ui/workshop.ts`). Les sauvegardes des deux premières versions ne sont plus converties en créatures.
- La cinématique d’introduction passe une seule fois, juste après « Touche l'écran », chez qui n'a aucune créature (`save.intro`). On la revoit depuis les Réglages.
  - `/?intro` la joue en boucle, avec le temps, le nom du plan et une barre pour s'y déplacer ; `/?intro=36` commence à la 36e seconde. Le film joue `src/music/intro.mp3` d'un bout à l'autre, puis `outro.mp3`.
  - La blague de l'espèce : quand la lumière s'allume (`LIGHT` dans `marks.ts`), la musique s'arrête net ; la dernière repart avec le podium (`SHOW`), 2,4 s plus tard : le temps de dire « … Une espèce, en tout cas. », puis une seconde où l'on n'entend que le chapeau tomber (`HAT` dans `finale.ts`).
  - La goutte est `src/intro/goutte.mp3`, un [montage de prises de son de Freesound](src/intro/SOURCES.md).
  - Les percussions du logo (`src/intro/logo.mp3`) sont jouées telles qu'enregistrées, volume mis à part (`BLOWS` dans `score.ts`) : « Sperm » (`LOGO`) tombe sur la première frappe, « Racer » (`RACER`) sur la troisième ; après la quatrième, le son s'éteint en 0,6 s (`HUSH`), puis revient pour l'aspiration et le dernier coup, quand l'œuf s'ouvre (`GASP`).
  - Tout est dessiné en direct, sans vidéo. Les images suivent la voix, jamais l'inverse.
  - Le jeu et les lecteurs `/?intro` et `/?ending` chargent la narration et les sous-titres dans la langue choisie dans les réglages. Les voix anglaises sont dans `src/intro/voices/intro-en.mp3` et `ending-en.mp3`. La voix du commentateur laisse la place à une commentatrice pendant la course.
  - Les deux narrations françaises utilisent le traitement Radio. L’introduction commence par « Le sperme » variante 3, puis utilise la prise 5. La prise 4 intervient sur « Il est prêt », « Il ne lui manque plus… », « Pour son créateur… » et « Mais pour lui… ». La prise 1 prend le relais de « Et toi… » à la fin. La narration finale utilise la prise 3.
  - Les écrans de comparaison sont réservés au développement et à `pnpm dev:test`. Les voix françaises se comparent avec `/?intro&voix=4` (prises 1, 2, 4 et 5) et `/?ending&voix=1` (prises 1 à 3). Changer la voix ou le traitement relance la phrase à l’écran. « Voix seule » coupe les bruitages et la musique.
  - Le sélecteur « Le sperme » remplace uniquement la première réplique de la prise choisie. Les variantes 1 à 10 suivent l’ordre du fichier de variantes. Les essais 4A et 4B sont les deux premiers départs de la prise 4, dont le troisième sert d’original. Les choix restent dans l’URL, sans modifier la sauvegarde. Ainsi, `/?intro&voix=5&effet=radio&debut5=3` joue la voix 5 avec la variante 3 et le traitement Radio.
  - Pour refaire les pistes françaises, placer les WAV mono 24 bits à 44,1 kHz dans un dossier en conservant les silences initiaux. Il faut les prises `Intro - 1.wav`, `Intro - 2.wav`, `Intro - 4.wav`, `Intro - 5.wav`, `Final - 1.wav` à `Final - 3.wav` et `Le Sperme - Variantes.wav`. Lancer `python3 scripts/narration.py dossier-des-prises` avec NumPy, SciPy, pyloudnorm et FFmpeg.
  - Le script atténue les coups de souffle sur le micro, les sifflantes et le bruit entre les mots. Les trois traitements (`chaud`, `radio`, `cinema`) ont chacun leur égalisation, leur compression et leur réverbération, avec une cible commune de −19 LUFS. Les WAV sont dans `archives/voix-annonceur/` et les MP3 dans `src/intro/voices/`. Pour mesurer un montage précis, lancer par exemple `node scripts/mix.mjs intro 5 cinema 8` avec Vite sur le port 5199.
  - `python3 scripts/narration.py --assemble` reconstruit uniquement le montage de l’intro à partir des WAV Radio. Avec Vite sur le port 5199, `node scripts/mix.mjs intro` et `node scripts/mix.mjs ending` mesurent le mixage du jeu. Préfixer la commande par `L=en` pour les pistes anglaises. Ajouter un numéro de prise pour mesurer un essai français.
  - `pnpm test:film` vérifie le parcours. Avec `pnpm dev:test`, `pnpm test:i18n` vérifie aussi la langue des écrans, des cinématiques, des liens et des salons bilingues. Le paramètre `lang` des liens partagés fixe la langue de leur aperçu. Chaque joueur conserve sa langue en ouvrant le jeu. `node scripts/intro.mjs 10 20 1` produit une planche d’images avec Vite sur le port 5199.
- La créature et le spermatozoïde sont le même être sous deux formes (`Form` dans `src/beast/forms.ts`). La créature porte toutes les évolutions. Le spermatozoïde est la créature avec un flagelle à la place des pattes, et lui seul montre les mutations.
  - Seule la créature est enregistrée. Le spermatozoïde s'en déduit toujours : ajouter une évolution, c'est l'ajouter à la créature.
  - `isLeg` décide de ce qui compte comme des pattes : toute la catégorie `legs`, roues, pot et ressort compris. Une queue n'en est pas une, elle va aux deux.
  - `drawCreature` dessine l'une, `drawSperm` l'autre, `drawBody` ce qu'elles ont en commun. En course, `drawSwimmer` ne dessine que des spermatozoïdes.
  - Chaque portrait a son interrupteur (`formSwitch`) et commence par la créature. Le choix fait à l'accueil ou dans la vitrine tient jusqu'au retour à l'accueil. À l'atelier, choisir des pattes ramène la créature.
- Un podium donne exactement une évolution, en solo comme en ligne, jusqu'au niveau 50. Elle attend dans `beast.todo` tant qu'elle n'est pas posée.
- Une créature gagne une mutation aux niveaux 10, 20, 30 et 40 (`MILESTONES`), une pour chaque place de son spermatozoïde, et la garde : aucun don ni échange entre créatures. La mutation est définitive et rangée dans `beast.genes`. Celles qui restent à choisir se déduisent du niveau et des places vides (`mutationsDue` dans `src/store.ts`). Les rivaux en reçoivent aux mêmes niveaux (`rivalGenes` dans `src/solo.ts`).
- Le niveau 50 (`MAX_LEVEL`) est le dernier. Il porte toutes les mutations de la créature à leur puissance maximale, ★★★ (`peak` dans `shared/genes.ts`). Ensuite, un podium ne donne plus d'évolution (`maxed`). Une créature qui avait dépassé ce niveau garde toutes ses évolutions.
- Le jeu n'a aucun pouvoir ni colis : en pleine course, personne n'a le temps de les regarder. Les deux derniers caractères de `beast.genes`, l'ancienne place du pouvoir, restent à `--`. Une créature qui avait choisi un pouvoir récupère son choix de mutation (`src/store.ts`).
- Cinq Ovules (`EGGS` dans `src/world.ts`, `Duel` dans `src/boss.ts`) : `plain` (frétiller à fond), `spots` (taper ses boutons), `urchin` (pouce vers le bas quand il se hérisse), `jar` (dessiner des ronds pour dévisser le couvercle), `guard` (ne plus bouger quand il regarde). Chaque attaque s'annonce avant de frapper. La réussir perce la coquille, la rater coûte un peu d'avance, jamais la course. Les deux premières courses gardent l'Ovule simple. En ligne, tous les téléphones ont le même Ovule, et chacun dirige son propre combat.
- Le scénario compte douze niveaux, puis une course bonus, qu'on feuillette du pouce, un par page. Seul le premier est ouvert au départ.
  - Finir un niveau, quelle que soit la place, révèle le suivant. Les niveaux verrouillés affichent un « ? ». Dans la course bonus, le sprint mène à l’Ovule classique. Il faut percer ses trois couches pour finir (`src/levels/bonus.ts` et `src/levels/art/bonus.ts`). Un niveau peut encore être réservé avec `locked`.
  - Chaque niveau a ses propres règles (`Act`) et ses images (`Art`). Au niveau 1, il suffit de frétiller pour percer l’Ovule nouveau-né. Les enchaînements de coups (`fight`) commencent au niveau 2. On perd seulement au niveau 11, contre la capote, si le temps s'écoule (`race.lost`).
  - Les onze Ovules et la capote ont chacun leur musique. [Le lecteur local](docs/ecoute-ovules.html) donne accès aux courses et aux boucles de combat. Les changements suivent la position du joueur grâce à `t.tune(n)` et aux repères de `src/music/story.ts`. Au niveau 9, par exemple, chaque poursuite du globule blanc déclenche un passage différent de *Runaway Furnace*.
  - Au niveau 12, « Les Flèches de l’amour », le sprint se termine par un envol sans Ovule. La vitesse et l’ordre de décollage donnent l’élan initial. Frétiller en vol allonge le saut (`src/levels/l12-sky.ts`). La distance détermine le classement et le point de chute sur la peau du personnage bleu et vert. La fiche affiche le meilleur vol (`save.feats[11].fly`).
  - Dès l’atterrissage, le jeu enregistre le résultat et lance la cinématique de fin. Après les deux bulles du héros, les autres nageurs tombent du haut de l’écran, tête la première, et parlent tous à la fois. Le dézoom les fond en trois taches blanches translucides (`src/levels/art/l12-crowd.ts`), puis révèle le couple de l’introduction. Les quatre sous-titres en français ou en anglais (`src/intro/ending.ts`) accompagnent la narration et la valse instrumentale *The Splash and the Waltz* (`src/intro/music/the-splash-and-the-waltz.mp3`, 58 secondes). `/?ending` permet de revoir la scène en boucle et `/?ending=40` commence à la 40e seconde. Le [prompt Suno et les repères de montage](docs/suno-final-12.md) couvrent le vol et la cinématique.
  - Une piste peut se diviser en petits chemins (`cut`, `web`). À partir du niveau 4, leurs panneaux affichent « ? » jusqu'à ce qu'on les ait explorés ; la fiche compte les chemins découverts (`save.feats[i].ways`).
  - Les anciens résultats sont conservés. Si un niveau a été sauté, il faut le terminer pour retrouver la suite.
  - Les niveaux ouverts proposent chacun une catégorie d'évolution différente. Le dernier niveau ouvert a la priorité sur les morceaux de base qui manquent à la créature.
  - Le piquet de grève (`picket`, dessiné dans `src/draw/picket.ts`) est une chaîne d'oursins sans aucun trou, à partir du niveau 4 : il faut esquiver (marche arrière) au moment de passer, sinon l'élan s'envole. Le coup de boule ne passe pas et les ricochets s'arrêtent devant ; un géant ou un bouclier passent. Personne n'est jamais arrêté. Un pouce fantôme montre le geste jusqu'à la première esquive réussie de la course. En poser un demande une ligne droite dégagée et 1400 unités avant le suivant (`pnpm story plan` le vérifie).
  - Trois nouveautés par niveau, expliquées avant la première course (`LESSONS`), puis à la demande.
  - `save.feats` garde pour chacun la part parcourue au mieux (90 % pour la piste, 10 % pour l'Ovule), la meilleure place et le meilleur temps.
  - Un podium y donne une évolution comme ailleurs. Les rivaux dépendent du niveau, jamais des résultats passés du joueur, et une course du scénario ne change pas la difficulté des courses libres.
  - Les pistes au hasard et les circuits sont derrière « Courses libres ».
- Cinq circuits (`CIRCUITS` dans `src/world.ts`), toujours les mêmes, avec chacun ses nouveautés :
  - Dans **Les Jeux olympiques du flagelle**, des tremplins et des canons propulsent les nageurs à travers les anneaux du stade. Les cibles indiquent où atterrir. Les dessins sont dans `src/draw/flagelle.ts`.
  - La Grande Transhumance : les trompes et leurs habitants, dans les deux sens. Les couleurs chaudes vont avec le joueur, les froides arrivent en face. Le mastodonte sert de tremplin, une grosse glande dort au milieu de chaque rond-point, des muscles se serrent, un chronométreur relance au-dessus de 140 km/h. Les dessins sont dans `src/draw/tubes.ts`. Le niveau 8 emprunte ce décor (`dress` dans `src/story.ts`) mais garde la musique et la récompense de son thème ;
  - Josiane a faim : un gros globule blanc plein de dents poursuit la course et bondit, une plongée dans le noir, puis un passage à l'intérieur de sa gelée. Le niveau 9 se passe dans un ganglion, avec le même globule blanc, mais sans nom (`NODE` dans `src/world.ts`). Être avalé fait perdre un peu de temps, jamais la course ;
  - Dans **La Montée des hormones**, les cellules des parois se contractent en rythme et les dalles lumineuses accélèrent les nageurs. Les spectateurs suivent la même pulsation (`BEAT`, 128 temps par minute).
  - Dans **L’Incubateur**, les sas verts ouvrent un passage entre les cuves. Un scanner crée un clone qui nage en miroir, un autre inverse l'image. Les dessins sont dans `src/draw/cloning.ts`.
- Chaque circuit a sa musique, et elle suit la piste : `t.tune(n)` dans `src/tracks.ts` fait sauter à la partie `n` à l'endroit exact où quelque chose arrive. Le grand plongeon des Jeux, le lever du jour sur la Grande Transhumance, Josiane qui chasse, le noir, l'intérieur de Josiane (une musique à lui), le rot, la finale du laboratoire. Les instants sont dans `SCENES` (`src/audio.ts`).
- Un circuit garde sa musique jusqu'au bout, l'Ovule n'y a pas de thème à lui. Dès que le premier spermatozoïde touche la coquille, elle saute à son final (`FINALES` dans `src/audio.ts`), sauf si elle y est déjà arrivée d'elle-même. Le final tourne tant que le combat dure, puis les vrais derniers accords du morceau sonnent quand le joueur passe, et la musique du menu attend qu'ils soient finis
- La musique de **La Montée des hormones** suit l'horloge de la course (`src/beat.ts`), au centième de seconde près, retard des haut-parleurs compris. L'enregistrement dérivait de 127 à 130 temps par minute : `scripts/tunes.py` l'étire sur 128 exactement et le découpe en six parties qui bouclent, plus les derniers accords. Un clic caché au tout début du fichier donne le décalage propre à chaque navigateur (Safari démarre 23 ms plus tard).
- Une zone de circuit (`Zone` dans `src/level.ts`) couvre un bout de piste : `mood` y change les couleurs et la partie musicale. Tout ce qui bouge dépend de la seule horloge de la course, donc tous les téléphones voient la même chose. Seule Josiane est propre à chaque joueur.
- Un podium sur un circuit ouvre son premier décor de vitrine, ses trois pièces ouvrent le second (`ownsHome` dans `src/store.ts`). Une pièce trouvée est gardée même si la course est perdue.
- En ligne, l'hôte choisit entre pistes au hasard et circuits. Les thèmes 12 à 16 désignent les circuits, et l'Ovule de chacun est recopié dans `HOSTS` (`worker/index.ts`).
- L'entraînement ne compte pas comme une course et ne rapporte rien, sauf quelques nucléotides quand un record de vitesse tombe (`bounty`). Il garde des records :
  - la vitesse (`drill` dans `src/race.ts`) : une ligne droite sans fin, sans dash ni marche arrière. La vitesse y monte comme en course, et suit en plus la cadence du moment. Records et kilomètres sont rangés par créature (`beast.speed`) ;
  - les Ovules déjà vaincus, seul à seul. Chacun des onze premiers niveaux déverrouille son propre combat une fois terminé, quel que soit le classement. Les records des onze combats (`save.feats[i].eggTime`) sont distincts de ceux des cinq Ovules classiques (`save.eggs`).
  - la capote apparaît dans la cellule d'entraînement dès le premier contact avec la paroi au niveau 11. Le peloton commence sur place. `save.feats[CAPOTE_LEVEL].capoteTime` vaut zéro à la rencontre puis conserve le meilleur temps, du début de la poussée à la rupture. Sur les anciennes sauvegardes, avoir atteint l’Ovule du niveau 11 suffit.
- La traînée appartient à chaque créature (`beast.trail`) : la couleur est libre, les formes s'achètent une fois pour toute la vitrine. En ligne, chacun voit le ruban de ses amis.
- Pouce tranquille (`lazy` dans la sauvegarde, `auto` dans `src/race.ts`) : la créature frétille tant que l'écran est pressé (ou la barre d'espace), le pouce ne fait que la diriger ; levé, elle ralentit. L'option s'arrête à l'Ovule : là, tout le monde frétille et répond aux attaques, sans mode facile. Se règle dans les réglages, en pause ou pendant l'échauffement.
- La vitesse n'a pas de plafond (`ease` et `gain` dans `src/race.ts`). L'élan (`rush`) monte à chaque frétillement, de moins en moins passé 80 % de `rushMax`, sans jamais s'arrêter : à 7 frétillements par seconde sans choc, environ 195 km/h en 20 s, 265 en 1 min, 330 en 2 min. Il tient tant que le pouce bouge, et retombe dès qu'il s'arrête.
- Aller en diagonale coûte du temps (`askew` dans `src/race.ts`) : traverser longtemps le courant ralentit l'avance, de 15 % au plus, pour le joueur comme pour les rivaux. Une petite esquive et le frétillement ne coûtent presque rien, suivre un virage ou un rail rien du tout. Le compteur montre l'avance réelle (`onward`).
- Marche arrière (`reverse`, `relaunch`) : pouce tiré vers le bas ou immobile. La créature tourne sur elle-même, ralentit et devient intouchable. Pouce levé, ou frétillement repris, elle repart avec une petite poussée. Son flagelle freine au passage les rivaux juste derrière, au plus toutes les 3 s. Elle remplace la vrille en cercle, le coup de flagelle et l'ancien frein. Reculer ne doit jamais faire gagner de vitesse.
- Un bouclier au plus par nageur (`shield`, un oui ou non) : en ramasser un second ne change rien. Il encaisse un choc ou un coup d'épaule, puis laisse une seconde de répit. La bulle et son éclatement sont dans `src/draw/shield.ts`, qui se fie au seul état du nageur : les boucliers des amis se brisent donc pareil.
- Aucune fatigue. Après un dash (coup de boule ou élan dans le vide), 1 s d'attente avant le suivant (`butt` dans `src/race.ts`) ; après une marche arrière, 1 s avant la suivante (`dodge`). Les deux attentes sont séparées et ne courent qu'une fois la figure finie. Elles sont les mêmes pour tous : aucune mutation ne les raccourcit. Une série de ricochets tient 0,9 s après l'attente.
- Un frétillement est un mouvement du pouce dans un sens, d'au moins 5 % de la largeur de l'écran : un aller-retour en fait deux. Le compteur, la cadence affichée et la vitesse se servent tous du même (`stroke`).
- La vie d'une créature (`beast.life`, rempli par `logged` dans `src/store.ts`) ne compte que les courses, sauf les frétillements, qui comptent aussi à l'entraînement. Le record de cadence ignore les courses en pouce tranquille.
- Contre l'Ovule, la vitesse de frétillement perce la coquille entre deux attaques (`siege` et `headbutt` dans `src/race.ts`). Les couches percées le restent. Chaque rival y alterne au hasard sprints, allure normale et coups de mou (`shift`), sans jamais dépasser 12,6 frétillements par seconde (`BOT_TOP`). Le joueur, lui, est compté jusqu'à 48 (`TOP_RATE`), bien au-delà d'un pouce humain, et le cadran se resserre vers le haut pour que l'aiguille ait toujours de la place. Une course sur cinq, et la dernière d'une coupe, a un Ovule en or : plus épais, cartes plus chanceuses.
- Sur les pistes au hasard, chaque Ovule a son thème (`SCORES` dans `src/audio.ts`), chargé pendant la course et lancé à l'alarme. La musique suit le combat : elle saute à son temps fort au choc contre la coquille, puis à chaque couche percée, accélère avec le pouce, s'étouffe quand l'Ovule surveille ou que la créature est sonnée, et garde ses derniers accords pour l'arrivée. Si elle n'est pas encore chargée, celle de la course continue.
- Les cinq fichiers de ces thèmes sont préparés pour cela : le raccord de la boucle est fondu dans le mp3 juste avant `loop[1]`, et la fin est rangée après, à `end`. Pour en remplacer un, repérer ses instants, les inscrire dans `scripts/tunes.py` et relancer ce script, puis recopier ce qu'il affiche dans `SCORES` et `scripts/music.mjs`. Même méthode pour les circuits, avec `SCENES` et `REEL`.
- La sauvegarde reste dans le navigateur. Une vitrine n'est publiée que si son propriétaire partage un lien, et il peut la refermer.
- Chaque morceau a son numéro, de 0 à 255, et ce numéro est enregistré dans les créatures : ne jamais en réutiliser un.
- Connexion (`src/net.ts`, `settle` dans `worker/index.ts`) : un téléphone parle toutes les 1,5 s. Sans réponse pendant 4,5 s, il ouvre une nouvelle ligne et reprend sa course là où il en est. Après 8 s de silence, le serveur le note absent. Les autres l'attendent 15 s, sa place reste gardée 60 s au départ d'une course et 3 min dans le salon.
- L'hôte fait courir les bots. S'il décroche ou masque son écran, un autre téléphone les reprend, et il redevient hôte après la course.
- Les rivaux d'une course vont du traînard au redoutable (`strength` dans `shared/beast.ts`, `train` dans `src/solo.ts`). Les plus forts ont aussi la créature la plus évoluée.
- Une page web ne peut pas désactiver le geste « retour » d'Android. Au départ d'une course, `src/back.ts` ajoute donc quatre étapes à l'historique : un « retour » n'en consomme qu'une, aussitôt remise. Elles disparaissent avec les résultats, ou à la fin de la coupe en salon. L'adresse se change toujours avec `address()`, jamais avec `history` directement.
- Une même graine donne la même piste partout. Changer `src/generate.ts` change donc toutes les pistes, sans gêner les sauvegardes.

## Vérifier

Mesures sans navigateur :

- `pnpm open` : chaque piste laisse toujours un passage, à toutes les vitesses
- `pnpm circuits` : la même chose sur les cinq circuits, puis des joueurs simulés dessus, à côté des mêmes joueurs sur des pistes au hasard
- `pnpm density` : objets par piste, et longueur des vides
- `pnpm balance [créatures] [courses]` : podiums, durée et rythme obtenus par des joueurs simulés
- `pnpm rivals [frétillements par seconde] [courses] [copie du projet à comparer]` : vitesse des rivaux contre l'Ovule, sprints et coups de mou
- `pnpm field [courses] [copie du projet à comparer]` : écart entre rivaux faibles, moyens et forts, et qui bat qui selon la vitesse du pouce
- `pnpm story [plan|open|play|all] [courses] [niveau]` : le scénario : chaque nouveauté expliquée avant d'apparaître, un passage toujours ouvert, et les podiums de joueurs simulés
- `pnpm gestures` : reconnaissance des gestes

Parties complètes dans un téléphone simulé, après `pnpm dev:test` :

- `pnpm test:net` : trois téléphones dont on coupe, gèle ou ralentit le réseau, dans toutes les phases du jeu (`node scripts/net.mjs http://localhost:8787/ muet,gel` pour choisir)
- `pnpm test:bosses` : les cinq combats, avec les bons gestes, sans y répondre, puis avec l'option pouce tranquille, qui s'arrête à l'Ovule (`node scripts/bosses.mjs http://localhost:8787/ jar,easy-jar` pour choisir), avec une planche dans `shots/`
- `pnpm test:easy` : le pouce tranquille en course (rien sans appuyer, frétille quand on appuie, en dirigeant, coup sec, marche arrière, pause), puis l'Ovule, qui exige de frétiller
- `pnpm test:shield` : un seul bouclier à la fois, le répit d'une seconde quand il se brise, et une planche de son éclatement dans `shots/`
- `pnpm test:picket` : le piquet de grève, tout droit, au coup de boule, esquivé, en pouce tranquille, aux niveaux 4, 5 et 6, avec une planche dans `shots/`
- `pnpm test:mutations` : la marche arrière, les mutations des niveaux 10, 20, 30 et 40, le niveau 50, et l'absence de pouvoirs
- `pnpm test:story-music` vérifie les changements de musique du scénario, les boucles de combat, les victoires et les revanches dans le navigateur
- `pnpm test:beat` : écoute la musique de La Montée des hormones et vérifie que chaque partie tombe sur les temps de la course, même après une pause
- `pnpm test:solo`, `pnpm test:multi`, `pnpm test:tuto`, `pnpm test:siege`, `pnpm test:music`, `pnpm test:sound`, `pnpm test:back`
- `pnpm test:story` vérifie le déblocage des niveaux, les explications, les récompenses, une victoire, une arrivée hors podium, une défaite et un abandon
- `pnpm test:responsive` vérifie en français et en anglais que les boutons, les noms longs et les cartes de niveau restent lisibles sur petits écrans et après redimensionnement.
- `pnpm test:training` : le menu, la traînée de chaque créature et les entraînements (`node scripts/training.mjs http://localhost:8787/ speed,eggs,rematches,capote` pour choisir)
- `pnpm test:safari [solo|multi|net|prod]` : la même chose dans le moteur de Safari, avec Docker
- `pnpm perf` : temps de calcul et de dessin par image (`node scripts/perf.mjs http://localhost:8787/ incubateur` pour choisir)
- `pnpm test:prod` : contrôle rapide du site en ligne

Dessins, après `pnpm exec vite --port 5199` :

- `/play.html?seed=3&theme=5&twist=night&shape=open` : une piste au choix (`&at=70000` pour partir près de l'Ovule, `&gold=1` pour l'Ovule en or, `&egg=jar` pour choisir l'Ovule, `&lazy=1` pour le pouce tranquille)
- `/play.html?story=0` à `11` : un niveau du scénario ; `12` : la course bonus
- `/play.html?circuit=0` à `4` : un circuit. Dans la console, `G.at(20000, 2)` y avance un robot de 2 secondes à partir de la hauteur 20000, puis fige l'image
- `/zoo.html` : des créatures au hasard (`?form=sperm&genes=0121------` pour leurs spermatozoïdes, avec ces mutations)
- `pnpm test:forms` : chaque morceau sur la créature et sur le spermatozoïde, puis l'interrupteur sur chaque écran
- `pnpm test:siege http://127.0.0.1:5199/ 7` : le combat contre l'Ovule à 7 frétillements par seconde, en images
- `pnpm shots` : planches de tous les écrans et de tous les mondes, dans `shots/`
- `pnpm art` : l'image des liens partagés
- `pnpm variants` : les modèles vraiment différents de chaque morceau, à recopier dans `src/beast/variants.ts`
