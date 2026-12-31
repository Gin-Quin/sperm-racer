# Les musiques du scénario

Les 13 morceaux ajoutés figurent en gras. Les onze premiers niveaux ont chacun une musique de combat différente. Le bonus reprend celle du premier niveau. La capote a aussi la sienne. Pour écouter les extraits, ouvrir [le lecteur du scénario](ecoute-ovules.html) dans le navigateur depuis le dossier du jeu.

| Niveau | Course | Combat | Durée de la boucle de combat |
|---|---|---|---:|
| 1 · La Pouponnière | Starting Line Stampede | Final Boss · Nouveau-né | 19,2 s |
| 2 · La Flore intime | **The Beanstalk Sprint** | The Final Hour · Ovule fleuri | 18,5 s |
| 3 · Le Goûter à Ressorts | **Jelly Jump Racers** | Final de Flying Circus · Gourmand | 19,2 s |
| 4 · Le Sous-bois des Grincheux | **The Grand Chase** | **The Final Lap** · Délégué | 17,5 s |
| 5 · Le Marais Mal Luné | Toxic Marsh Energy et Marsh Race Mayhem, en alternance | Angry Egg Chase 2 · Lunatique | 20,8 s |
| 6 · Le Glacier à Tiroirs | Drum Machine | Final de Drum Machine · Guichet | 18,8 s |
| 7 · L’Orbite des Objets Perdus | **Orbital Velocity** | The Final Hour 2 · Sa Majesté le Soleil | 13,3 s |
| 8 · L’Heure de Trompe | Ring Road | **Subway Station Master** · Ovule de pointe | 21,5 s |
| 9 · Les Dents du Globule Blanc | **Phagocytosis Protocol** et **Runaway Furnace** | Final de Josiane · Hérisson | 33,3 s |
| 10 · Le Laboratoire de clonage | **Infinite Mirror Madness** | Final de Hall of Mirrors · Généticien | 12,6 s |
| 11 · La Fournaise sans Frein | **Furnace Finish Line** | Angry Egg Chase · Capote | 15,7 s |
| 11 · Après la rupture | Dès la sortie de la paroi, le thème du dernier Ovule commence | **D Minor Final Boss** · Ovule soleil | 17,7 s |
| 12 · Les Flèches de l’amour | **Flying Toward the Light** | Sprint et envol, puis cinématique de fin | — |
| Bonus · La Dernière Ligne Droite | **1996 Seaside Racer 2** | Final Boss · Ovule classique | 19,2 s |

## Les changements en course

Les temps indiquent où reprend la lecture dans les MP3 du jeu. La position du joueur détermine quand le changement se produit.

- **Niveau 4.** Le piano de *The Grand Chase* passe à 25,955 s au réveil des Grincheux, puis à 78,16 s pour la grande marche.
- **Niveau 6.** Les tiroirs des archives, le couloir silencieux, le dégel et le retour au matin ont chacun leur partie de *Drum Machine*. Le sol de la piste de danse s’éclaire à 128 BPM. Le premier concurrent à atteindre l’Ovule déclenche le final.
- **Niveau 8.** *Ring Road* passe à 84,928 s quand les voies changent de sens.
- **Niveau 9.** Le globule blanc se lance trois fois à nos trousses. À chaque départ, *Runaway Furnace* reprend plus loin dans le morceau, à 14,275 s, 63,985 s puis 106,815 s. Quand il reste coincé, *Phagocytosis Protocol* revient à 26,24 s puis à 80,125 s.
- **Niveau 10.** *Hall of Mirrors* entre à 87,85 s à l’alarme. On entend un peu plus de 43 s avant que le passage final se répète.
- **Niveau 11.** Quand tous les concurrents fuient en sens inverse, *Furnace Finish Line* passe à 125,31 s. La musique s’éteint au choc. Après le silence, *Angry Egg Chase* accompagne l’assaut collectif. La rupture lance *D Minor Final Boss* jusqu’à la victoire sur l’Ovule. En entraînement contre la capote seule, la rupture déclenche les derniers accords d’*Angry Egg Chase*.
- **Niveau 12.** *Flying Toward the Light* passe à 115,96 s quand le peloton se rassemble derrière les flèches. À l’entrée dans le blanc, le tempo et la hauteur suivent la vitesse en vol, sans bruitage de vent. La musique s’arrête au choc du héros. Après ses deux questions, les bois de *The Splash and the Waltz* entrent à 6,82 s, juste avant le premier impact du groupe. La valse garde son volume pendant la narration.

## Modifier le montage

Les WAV d’origine restent hors du jeu. Le fichier fourni sous le nom *Orital Velocity.wav* donne *orbital-velocity.mp3*.

1. Renseigner les temps dans [scripts/tunes.py](../scripts/tunes.py), puis exécuter `python3 scripts/tunes.py <dossier-des-wav> src/music` avec NumPy, SciPy et FFmpeg. Seuls les morceaux présents dans le dossier sont traités.
2. Reporter les temps affichés dans [src/music/story.ts](../src/music/story.ts) et le lecteur local. Chaque boucle de combat réserve les derniers accords à la sortie du joueur. Les extraits des anciens circuits sont définis dans [src/audio.ts](../src/audio.ts) et [src/beat.ts](../src/beat.ts).
3. Dans [le fichier du niveau](../src/levels/), choisir la course avec `tune`, poser les changements avec `t.tune(n, y)`, puis choisir le thème de combat avec `score`. La valeur `null` conserve le final du circuit. Sans ce champ, l’Ovule utilise son thème habituel.
4. Mettre à jour les attentes dans [le test du scénario](../scripts/story-music.mjs) puis exécuter `pnpm test:story-music` avec le serveur de test actif.

Les [prompts Suno initiaux](prompts-suno.md) restent disponibles pour de futures variantes.
