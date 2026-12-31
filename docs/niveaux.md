# Fabriquer un niveau du scénario

Lis d'abord [plaisir.md](plaisir.md). Ce guide dit où sont les choses et comment les vérifier.

## Un niveau, deux fichiers

- `src/levels/lNN.ts` : la piste (`lay`), les rivaux, l'Ovule et son combat, et les règles propres au niveau (`act`). **N'importe jamais de code d'affichage** : les vérifications tournent sans écran.
- `src/levels/art/lNN.ts` : ses images, ses sons, ses mots (`Art`, défini dans `src/draw/acts.ts`).

Les fichiers communs utiles : `src/levels/kit.ts` (outils de piste et champs de `Chapter`), `src/levels/lessons.ts` (ce qui s'explique avant la première course), `src/acts.ts` (points d'accroche des règles), `src/boss.ts` (les combats), `src/tracks.ts` et `src/generate.ts` (outils de construction), `src/stunts.ts` (trampolines, canons, habitants, globule blanc, miroirs…), `src/race.ts` (la course), `src/draw/ink.ts` (dessin : `Pen`, `sprite`), `src/draw/things.ts` (`View`, `X`, `Y`, `put`), `src/audio.ts` (`fx.*`).

Lis la piste et l'`act` d'un ou deux autres niveaux avant de commencer.

## La piste

- `y` monte de 0 à `len` (la vitesse courante est de 500 à 900 unités par seconde). `u` va de −1 (rive gauche) à 1 (rive droite). `dy` se compte depuis le début du tronçon. Une créature fait une quarantaine d'unités de large ; l'écran en montre 420 à 740.
- `t.part(h, len, g => …)` : tronçon de demi-largeur `h`. De 70 (on passe à peine à deux) à 620 (immense). L'usuel est 200 à 300 : **évite d'y rester**. `t.curve(d, h, len, …)` : virage. `t.bare(len)` : rien.
- `t.cut(loin, longueur, [chemins], virage)` : 2 à 5 chemins séparés, avec panneau. Un chemin = `{ k, h, f, n? }`, `n` remplace le mot du panneau. `shut(t, côté, nombre)` en ferme un derrière une peau que seule la vitesse perce.
- `t.web(h, [{ len, veins: [{ w, f }, …] }, …], { gap, wall, bend })` : réseau de petits passages côte à côte, tous visibles, avec un carrefour après chaque rangée. Garde au moins 110 unités de large par passage.
- `t.leap`, `t.tramps`, `t.cannon`, `t.lanes`, `t.gland`, `t.dance`, `t.walls`, `t.panes`, `t.valves`, `g.pipe`, `g.band('flow' | 'rail' | 'against' …)` : voir `src/tracks.ts`, avec des exemples dans les cinq circuits.
- `t.zone(...)` : `mirror`, `flip`, `chase`, `belly`, `dark`, `tube`… `t.mood(1)` change les couleurs, `t.tune(n)` change de partie de la musique. Dans le chapitre, `tune` choisit la course et `score` le combat. Voir [les morceaux et les repères de montage](musiques.md).
- `t.own(n, y0, y1)` marque une zone à toi, `mine(g, a, u, dy, r, b, ph)` pose un objet à toi (`kind: 'own'`) : à toi de dire ce qu'ils font (`act`) et à quoi ils ressemblent (`art`).
- Finis par `t.done()`.

## Les règles propres au niveau : `act(race)`

Voir `src/acts.ts`, chaque champ y est expliqué. En bref : `step` (à chaque pas), `control` et `carry` (prendre la main sur le pouce ou sur le mouvement), `ground` (facteur de vitesse), `touch` (contact avec un objet `own`), `scout` (dit aux rivaux où est le danger), `shuts` (dit à `open` ce qui est fermé), `arrive` (remplacer l'Ovule), `brawl` (combat propre au niveau), `hand` (ce que fait un joueur simulé). `race.ev('mine:nom', racer, nombre)` prévient l'affichage. `race.lose('raison')` : défaite de tout le monde, réservée au niveau 11.

Tout ce qui bouge suit `race.t`. Les rivaux doivent savoir jouer ton niveau (`scout`) et les joueurs simulés aussi (`hand`, si ton idée demande un geste que `scripts/balance.ts` ne connaît pas).

## Le combat : `fight`

L’Ovule a trois couches. Contre l’Ovule nouveau-né, on frétille du début à la fin, avec le même cadran de cadence. Il utilise `plain` et `calm: true`, sans `fight`. Dès le niveau 2, chaque couche alterne entre un temps calme pour frétiller et un **enchaînement** de coups. Vocabulaire (`MoveKind` dans `src/boss.ts`) :

| Coup | Le pouce doit |
|---|---|
| `pop` | taper les boutons |
| `beat` | taper les cibles numérotées dans l’ordre dès leur apparition |
| `back` | reculer jusqu'à ce que les pics rentrent |
| `charge` | reculer pour prendre son élan, puis lâcher |
| `turn` | tracer le nombre de cercles indiqué, dans un sens ou dans l’autre |
| `freeze` | ne plus bouger |
| `up` | donner un coup de boule en glissant vers le haut |
| `mash` | frétiller à fond |
| `goL`, `goR` | glisser d'un côté pour éviter le gant |

Pour `beat`, l’annonce dure 1 s en début d’enchaînement et 0,8 s ensuite. La première cible apparaît dès la fin de l’annonce. Une nouvelle cible arrive toutes les 0,8 s et chacune reste disponible 1,5 s. Le numéro suivant à taper est en jaune. Quand deux cibles sont visibles, on peut les taper à la suite sans attendre. Une frappe dans le désordre est ignorée. Si une cible expire, la série échoue.

Pour `turn`, le compteur indique les tours restants. Garde le même sens pendant toute la série. Les séries longues demandent de tourner plus vite.

```ts
fight: { first: 1.6, layers: [
  { calm: [1.8, 2.4], combos: [['up', 'goL'], ['goR', 'up']] },
  { calm: [1.5, 2], combos: [['goL', 'goR', 'charge'], [['mash', 8], 'up']] },
  { calm: [1.1, 1.6], pace: 0.85, combos: [['goL', 'goR', 'goL', ['turn', 3], 'charge']] },
] }, how: ['…', '…'], shell: 1.4
```

- **Chaque Ovule a son caractère et ses enchaînements**. Le bandeau sous le joueur montre le geste, le temps restant et la suite de l'enchaînement. `words` personnalise l'annonce et `Art.badge` peut remplacer le pictogramme ou la consigne d'un geste. Laisse le visage libre.
- `shell` règle la résistance aux frétillements. `hp` multiplie les points de vie face à tous les coups, y compris les cibles et les enchaînements. Le multiplicateur vaut 1,50 aux niveaux 1 et 2, 1,30 au niveau 3 et 1,35 aux niveaux 5 et 6. Les autres Ovules utilisent la valeur par défaut de 1,25 (`EGG_HP` dans `src/race.ts`), comme en course libre. L'entraînement applique les mêmes valeurs.
- Pour compter les gestes, regroupe les deux directions d’esquive. Le frétillement est l’unique geste du niveau 1. Ensuite, il compte dans la liste des gestes seulement lorsqu’un enchaînement demande un `mash`. L'immobilisation est réservée au niveau 7.
- La première couche présente les coups, la deuxième les enchaîne, la troisième accélère et surprend. Environ la moitié des dégâts vient des enchaînements réussis.
- La durée dépend de la cadence et des séries réussies. Le combat collectif contre la capote au niveau 11 garde sa propre résistance. Seul le niveau 12 se termine sans Ovule. Dans la course bonus, le sprint mène à l’Ovule classique, qui souffle pour repousser les concurrents.
- Longueur des enchaînements : 1 ou 2 coups au niveau 2, 2 ou 3 aux niveaux 3 à 5, 3 ou 4 aux niveaux 6 à 8, 4 à 6 ensuite.

| Niveau | Scénario | Ovule | Nombre | Gestes demandés |
|---|---|---|---:|---|
| 1 | La Pouponnière | L’Ovule nouveau-né | 1 | Frétillement |
| 2 | La Flore intime | L’Ovule fleuri | 2 | Esquive, spores à taper |
| 3 | Le Goûter à Ressorts | L’Ovule gourmand | 3 | Esquive, coup de boule, frétillement |
| 4 | Le Sous-bois des Grincheux | L’Ovule délégué | 3 | Esquive, cercles (1 à 3 tours), charge |
| 5 | Le Marais Mal Luné | L’Ovule Lunatique | 3 | Esquive, numéros à taper dans l’ordre, frétillement |
| 6 | Le Glacier à Tiroirs | L’Ovule du guichet | 4 | Esquive, cercles (2 à 4 tours), numéros à taper dans l’ordre, frétillement |
| 7 | L’Orbite des Objets Perdus | Sa Majesté le Soleil | 4 | Esquive, cercles (2 à 4 tours), frétillement, immobilisation |
| 8 | L’Heure de Trompe | L’Ovule de pointe | 4 | Esquive, numéros à taper dans l’ordre, frétillement, charge |
| 9 | Les Dents du Globule Blanc | L’Ovule hérisson | 5 | Esquive, cercles (3 à 6 tours), recul, frétillement, charge |
| 10 | Le Laboratoire de clonage | L’Ovule généticien | 5 | Esquive, coup de boule, cercles (3 à 8 tours), numéros à taper dans l’ordre, charge |
| 11 | La Fournaise sans Frein | L’Ovule soleil | 5 | Esquive, cercles (3 à 9 tours), recul, frétillement, charge |
| 12 | Les Flèches de l’amour | Aucun | 0 | Frétiller en vol pour aller le plus loin possible |
| Bonus | La Dernière Ligne Droite | L’Ovule | 1 | Frétiller plus vite quand il souffle |

`bun scripts/story.ts plan` vérifie les gestes des trois couches de chaque Ovule. Au niveau 11, la capote reste un combat séparé. Au niveau 12, `act.arrive` déclenche le décollage à la sortie du sprint. Le classement se joue à la distance parcourue en vol. L’atterrissage du joueur déclenche la cinématique, quelle que soit sa place.

## Les nouveautés expliquées : `news`

Trois au plus par niveau, avec texte dans `lessons.ts`. Une nouveauté d'un niveau ne peut pas apparaître dans un niveau précédent. Pour une nouveauté à toi : ajoute sa leçon, et `where(l, k)` dans le niveau pour dire où la photographier. `poster` choisit celle qui illustre la page du niveau. **Ne gâche pas la grande surprise du niveau : ne l'annonce pas.**

## Dessiner

- Tout passe par `Pen` et `sprite` (mis en cache par nom : préfixe les tiens par `lNN`). Traits épais, couleur `INK`, aplats, yeux ronds. Regarde `src/draw/world.ts` et `src/draw/circuit.ts`.
- Garde 60 images par seconde sur un téléphone moyen : pas de `filter`, pas de flou, pas de dégradé recréé à chaque image, rien d'alloué par centaines.
- Lisible en 390 × 844 et en 360 × 620.

## Vérifier

Un serveur par copie de travail, sur ton propre port (jamais 5199, 8787 ni 5210) :

```sh
(setsid node_modules/.bin/vite --port $PORT --strictPort > /tmp/vite-$PORT.log 2>&1 &)
node_modules/.bin/tsc --noEmit
bun scripts/story.ts plan
JOBS=2 bun scripts/story.ts open 24 <niveau>
JOBS=2 bun scripts/story.ts play 24 <niveau>          # podiums, durées, chocs, combat
node scripts/level.mjs <niveau> http://localhost:$PORT/ card,race,egg,end   # planche d'images dans shots/level-<niveau>.png
node scripts/level.mjs 12 http://localhost:$PORT/ glide   # du sprint aux résultats
node scripts/level.mjs <niveau> http://localhost:$PORT/ race --y=8000,8600,9200 --out=essai
```

- **Regarde les images** après chaque changement visible : c'est la seule façon de juger. Prends des photos serrées de ton événement.
- `npx` n'existe pas ici. Lance les vérifications indépendantes en même temps, deux au plus à la fois : la machine est partagée.
- Une vérification lancée par un script doit finir en une minute environ.

## Travailler à plusieurs

- Tu travailles uniquement dans ta copie de travail, sur ta branche. Tu n'écris rien dans les autres copies ni dans le dépôt principal, tu ne publies rien (`git push`, `pnpm run deploy`) et tu n'utilises pas `git stash`.
- Reste dans tes deux fichiers. Un ajout utile à un fichier commun est permis s'il est petit, ne change rien aux autres niveaux, et figure dans ton compte rendu.
- Enregistre ton travail par étapes sur ta branche (`git add` des fichiers voulus seulement). Le message est en français et finit par `Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>`.
