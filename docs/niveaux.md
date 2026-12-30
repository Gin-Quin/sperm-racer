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
- `t.zone(...)` : `mirror`, `flip`, `chase`, `belly`, `dark`, `tube`… `t.mood(1)` change les couleurs, `t.tune(n)` change de partie de la musique.
- `t.own(n, y0, y1)` marque une zone à toi, `mine(g, a, u, dy, r, b, ph)` pose un objet à toi (`kind: 'own'`) : à toi de dire ce qu'ils font (`act`) et à quoi ils ressemblent (`art`).
- Finis par `t.done()`.

## Les règles propres au niveau : `act(race)`

Voir `src/acts.ts`, chaque champ y est expliqué. En bref : `step` (à chaque pas), `control` et `carry` (prendre la main sur le pouce ou sur le mouvement), `ground` (facteur de vitesse), `touch` (contact avec un objet `own`), `scout` (dit aux rivaux où est le danger), `shuts` (dit à `open` ce qui est fermé), `arrive` (remplacer l'Ovule), `brawl` (combat propre au niveau), `hand` (ce que fait un joueur simulé). `race.ev('mine:nom', racer, nombre)` prévient l'affichage. `race.lose('raison')` : défaite de tout le monde, réservée au niveau 11.

Tout ce qui bouge suit `race.t`. Les rivaux doivent savoir jouer ton niveau (`scout`) et les joueurs simulés aussi (`hand`, si ton idée demande un geste que `scripts/balance.ts` ne connaît pas).

## Le combat : `fight`

L'Ovule a trois couches. Pour chacune, un temps calme pour frétiller, puis un **enchaînement** de coups. Vocabulaire (`MoveKind` dans `src/boss.ts`) :

| Coup | Le pouce doit |
|---|---|
| `pop` | taper les boutons |
| `beat` | taper chaque cercle pendant qu’il est vert |
| `back` | reculer jusqu'à ce que les pics rentrent |
| `charge` | reculer pour prendre son élan, puis lâcher |
| `turn` | tourner pour dévisser |
| `freeze` | ne plus bouger |
| `up`, `upL`, `upR` | coup sec vers le haut, en haut à gauche, en haut à droite |
| `mash` | frétiller à fond |
| `goL`, `goR` | glisser d'un côté pour éviter le gant |

Pour `beat`, le jeu prévient 1 s avant le premier coup d’un enchaînement ou 0,8 s entre deux coups. La première cible arrive à son temps de référence après 1,15 s. Les suivantes sont espacées de 0,8 s, quelle que soit la couche. Le vert indique toute la fenêtre de frappe, de 0,35 s avant à 0,35 s après le temps de référence.

```ts
fight: { first: 1.6, layers: [
  { calm: [1.8, 2.4], combos: [['up', 'goL'], ['goR', 'up']] },
  { calm: [1.5, 2], combos: [['goL', 'goR', 'charge'], [['mash', 8], 'up']] },
  { calm: [1.1, 1.6], pace: 0.85, combos: [['goL', 'goR', 'goL', 'upR', 'charge']] },
] }, how: ['…', '…'], shell: 1.4
```

- **Chaque Ovule a son caractère et ses enchaînements**, jamais ceux d'un autre niveau. `words` change ce qu'il crie, `Art.move` dessine un coup à ta façon. `shell` règle ses points de vie.
- Pour compter les gestes, regroupe les deux esquives et les trois directions de frappe. Le frétillement entre deux attaques est commun à tous les niveaux. Seul un `mash` demandé dans un enchaînement compte comme geste. L'immobilisation est réservée au niveau 7.
- La première couche présente les coups, la deuxième les enchaîne, la troisième accélère et surprend. Environ la moitié des dégâts vient des enchaînements réussis.
- Durée visée pour le joueur « moyen » : niveau 1 : 12 à 15 s, 2 : 18 s, 3 : 20 à 22 s, 4 : 28 s, 5 : 30 s, 6 : 35 s, 7 : 40 s, 8 : 42 s, 9 : 48 s, 10 : 50 s, 11 : capote 35 s puis Ovule 45 s. Au niveau 12, le combat précède le vol plané. Seule la course bonus se termine sans Ovule.
- Longueur des enchaînements : 1 ou 2 coups aux niveaux 1 et 2, 2 ou 3 aux niveaux 3 à 5, 3 ou 4 aux niveaux 6 à 8, 4 à 6 ensuite.

| Niveau | Scénario | Ovule | Nombre | Gestes demandés |
|---|---|---|---:|---|
| 1 | Le Petit Bain | L’Ovule Stagiaire | 1 | Frétillement |
| 2 | Le Potager de Tante Odile | L’Ovule jardinier | 2 | Esquive, bourgeons à taper |
| 3 | Le Goûter à Ressorts | L’Ovule gourmand | 3 | Esquive, frappe, frétillement |
| 4 | Le Sous-bois des Grincheux | L’Ovule délégué | 3 | Esquive, frappe, charge |
| 5 | Le Marais Mal Luné | L’Ovule Lunatique | 3 | Esquive, rythme, frétillement |
| 6 | Le Glacier à Tiroirs | L’Ovule du guichet | 4 | Esquive, frappe, rythme, frétillement |
| 7 | L’Orbite des Objets Perdus | Sa Majesté le Soleil | 4 | Esquive, rotation, frétillement, immobilisation |
| 8 | L’Heure de Trompe | L’Ovule de pointe | 4 | Esquive, rythme, frétillement, charge |
| 9 | Les Dents du Globule Blanc | L’Ovule hérisson | 5 | Esquive, frappe, recul, frétillement, charge |
| 10 | La Foire aux Reflets | L’Ovule forain | 5 | Esquive, frappe, rotation, rythme, charge |
| 11 | La Fournaise sans Frein | L’Ovule soleil | 5 | Esquive, frappe, recul, frétillement, charge |
| 12 | Les Flèches de l’amour | L’Ovule Cupidon | 6 | Esquive, frappe, rotation, rythme, frétillement, charge |

`bun scripts/story.ts plan` vérifie les gestes des trois couches de chaque Ovule. Au niveau 11, la capote reste un combat séparé. Au niveau 12, `act.afterEgg` déclenche le décollage de chaque concurrent et le classement se joue à la distance parcourue en vol.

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
node scripts/level.mjs <niveau> http://localhost:$PORT/ race --y=8000,8600,9200 --out=essai
```

- **Regarde les images** après chaque changement visible : c'est la seule façon de juger. Prends des photos serrées de ton événement.
- `npx` n'existe pas ici. Lance les vérifications indépendantes en même temps, deux au plus à la fois : la machine est partagée.
- Une vérification lancée par un script doit finir en une minute environ.

## Travailler à plusieurs

- Tu travailles uniquement dans ta copie de travail, sur ta branche. Tu n'écris rien dans les autres copies ni dans le dépôt principal, tu ne publies rien (`git push`, `pnpm run deploy`) et tu n'utilises pas `git stash`.
- Reste dans tes deux fichiers. Un ajout utile à un fichier commun est permis s'il est petit, ne change rien aux autres niveaux, et figure dans ton compte rendu.
- Enregistre ton travail par étapes sur ta branche (`git add` des fichiers voulus seulement). Le message est en français et finit par `Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>`.
