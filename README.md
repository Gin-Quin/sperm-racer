# Sperm Racer

Jeu de course pour mobile, en solo ou de 2 à 8 joueurs en ligne : https://sperm-racer.loukoum.digital

Chaque podium ajoute une évolution à ta créature, et c'est toi qui la poses. Les pistes sont tirées au sort, il n'y en a jamais deux pareilles, et toutes finissent face à l'un des cinq Ovules, qui se combattent chacun à leur manière.

## Lancer

- `pnpm install`
- `pnpm dev` : jeu, salons et vitrines sur http://localhost:8787
- `pnpm run deploy` : vérifie, compile et met en ligne sur Cloudflare (compte Shiny Lokum)

## Se repérer

| Fichier | Rôle |
|---|---|
| `src/world.ts` | Tirage d'une piste : lieu, forme, règle spéciale, nom |
| `src/generate.ts` | Construction de la piste : rives, îles, chemins, obstacles, bonus |
| `src/level.ts` | Géométrie de la piste, utilisée par la course et le dessin |
| `src/race.ts` | Simulation d'une course, sans affichage |
| `src/boss.ts` | Les attaques des cinq Ovules et la bonne réponse à chacune |
| `src/solo.ts` | Règles du solo : destinations, difficulté, rivaux |
| `src/stage.ts` | Boucle de jeu, caméra, effets, affichage en course |
| `src/draw/` | Dessin des pistes et des nageurs |
| `src/beast/` | Les 237 morceaux de créature, leur placement et leur dessin |
| `src/ui/` | Écrans : atelier, vitrine, courses, salons, partage |
| `src/input.ts` | Reconnaissance des gestes du pouce |
| `src/back.ts` | Le « retour » du téléphone, sans effet pendant une course |
| `src/draw/egg.ts`, `src/draw/siege.ts` | L'Ovule, et l'affichage du combat contre lui |
| `src/audio.ts`, `src/music/` | Musiques et bruitages |
| `src/anthem.ts` | Thème de l'Ovule (Grieg, domaine public), joué note à note par le jeu |
| `shared/beast.ts` | Une créature en texte court : 8 caractères par évolution |
| `shared/genes.ts` | Les mutations, gagnées aux niveaux 10, 25 et 50 |
| `worker/index.ts` | Salons (`Room`) et vitrines publiques (`Showcase`), un Durable Object chacun |

## Bon à savoir

- Un podium donne exactement une évolution, en solo comme en ligne. Elle attend dans `beast.todo` tant qu'elle n'est pas posée.
- Une créature qui atteint le niveau 10, 25 ou 50 (`MILESTONES`) offre une mutation, à elle-même ou à une autre. La mutation est définitive et rangée dans `beast.genes` ; `beast.given` compte celles que la créature a déjà offertes. Les rivaux en reçoivent aux mêmes niveaux (`rivalGenes` dans `src/solo.ts`).
- Le jeu n'a aucun pouvoir ni colis : en pleine course, personne n'a le temps de les regarder. Les deux derniers caractères de `beast.genes`, l'ancienne place du pouvoir, restent à `--`. Une créature qui avait choisi un pouvoir récupère son choix de mutation (`src/store.ts`).
- Cinq Ovules (`EGGS` dans `src/world.ts`, `Duel` dans `src/boss.ts`) : `plain` (frétiller à fond), `spots` (taper ses boutons), `urchin` (pouce vers le bas quand il se hérisse), `jar` (dessiner des ronds pour dévisser le couvercle), `guard` (ne plus bouger quand il regarde). Chaque attaque s'annonce avant de frapper. La réussir perce la coquille, la rater coûte un peu d'avance, jamais la course. Les deux premières courses gardent l'Ovule simple. En ligne, tous les téléphones ont le même Ovule, et chacun dirige son propre combat.
- Pouce tranquille (`lazy` dans la sauvegarde, `auto` dans `src/race.ts`) : la créature nage seule, le pouce ne fait que la diriger. Face à l'Ovule, une tape par seconde suffit. Se règle dans les réglages, en pause ou pendant l'échauffement.
- Marche arrière (`reverse`, `relaunch`) : pouce tiré vers le bas ou immobile. La créature tourne sur elle-même, ralentit et devient intouchable. Pouce levé, ou frétillement repris, elle repart avec une petite poussée. Son flagelle freine au passage les rivaux juste derrière, au plus toutes les 3 s. Elle remplace la vrille en cercle, le coup de flagelle et l'ancien frein. Reculer ne doit jamais faire gagner de vitesse.
- Contre l'Ovule, la vitesse de frétillement perce la coquille entre deux attaques (`siege` et `headbutt` dans `src/race.ts`). Les couches percées le restent. Chaque rival y alterne au hasard sprints, allure normale et coups de mou (`shift`), sans jamais dépasser de plus de 5 % le maximum du joueur (`BOT_TOP`). Une course sur cinq, et la dernière d'une coupe, a un Ovule en or : plus épais, cartes plus chanceuses.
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
- `pnpm density` : objets par piste, et longueur des vides
- `pnpm balance [créatures] [courses]` : podiums, durée et rythme obtenus par des joueurs simulés
- `pnpm rivals [frétillements par seconde] [courses] [copie du projet à comparer]` : vitesse des rivaux contre l'Ovule, sprints et coups de mou
- `pnpm field [courses] [copie du projet à comparer]` : écart entre rivaux faibles, moyens et forts, et qui bat qui selon la vitesse du pouce
- `pnpm gestures` : reconnaissance des gestes

Parties complètes dans un téléphone simulé, après `pnpm dev:test` :

- `pnpm test:net` : trois téléphones dont on coupe, gèle ou ralentit le réseau, dans toutes les phases du jeu (`node scripts/net.mjs http://localhost:8787/ muet,gel` pour choisir)
- `pnpm test:bosses` : les cinq combats, avec les bons gestes, sans y répondre, puis en pouce tranquille (`node scripts/bosses.mjs http://localhost:8787/ jar,easy-jar` pour choisir), avec une planche dans `shots/`
- `pnpm test:mutations` : la marche arrière, les mutations des niveaux 10, 25 et 50, et l'absence de pouvoirs
- `pnpm test:solo`, `pnpm test:multi`, `pnpm test:tuto`, `pnpm test:siege`, `pnpm test:music`, `pnpm test:sound`, `pnpm test:fullscreen`, `pnpm test:back`
- `pnpm test:safari [solo|multi|net|prod]` : la même chose dans le moteur de Safari, avec Docker
- `pnpm perf` : temps de calcul et de dessin par image
- `pnpm test:prod` : contrôle rapide du site en ligne

Dessins, après `pnpm exec vite --port 5199` :

- `/play.html?seed=3&theme=5&twist=night&shape=open` : une piste au choix (`&at=70000` pour partir près de l'Ovule, `&gold=1` pour l'Ovule en or, `&egg=jar` pour choisir l'Ovule, `&lazy=1` pour le pouce tranquille)
- `/zoo.html` : des créatures au hasard
- `pnpm test:siege http://127.0.0.1:5199/ 7` : le combat contre l'Ovule à 7 frétillements par seconde, en images
- `pnpm shots` : planches de tous les écrans et de tous les mondes, dans `shots/`
- `pnpm art` : l'image des liens partagés
- `pnpm variants` : les modèles vraiment différents de chaque morceau, à recopier dans `src/beast/variants.ts`
