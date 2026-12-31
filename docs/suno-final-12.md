# Un léger contretemps · Cinématique de fin du niveau 12

## De la course à la cinématique

La vidéo de test `final-12-bois.mp4` commence sur les dernières flèches. Sur 20 courses simulées avec le profil « moyen » de `scripts/balance.ts`, *Flying Toward the Light* atteint en moyenne 2 min 30,7 s à cet endroit et 2 min 41,9 s au début du sprint. En jouant le niveau depuis le départ, le temps passé sur les obstacles et la vitesse du nageur font varier ces repères.

| Temps dans cette vidéo | Image et son |
|---:|---|
| 0:10,88 | Début du sprint sur *Flying Toward the Light* |
| 0:19,64 | Décollage dans le blanc. Le tempo et la hauteur suivent la vitesse du nageur |
| 0:28,24 | Impact tête la première, arrêt de la musique en 35 ms, puis deux bulles sans musique |
| 0:34,56 | Première chute du groupe |
| 0:35,06 | Reprise des bois de *The Splash and the Waltz* avec un fondu de 120 ms |
| 0:35,20 | Premier impact du groupe sur l’accent de la valse |
| 0:43,54 | Début de la voix off |
| 1:01,24 | Premier sourire de la créature bleue |
| 1:26,24 | Fin du film |

## Comparer les trois musiques sur la scène finale

En local, lancer `pnpm dev:test`, ouvrir `/?ending&musique=1` et toucher Lecture ou le nom d’un morceau. En cours de lecture, un changement de morceau conserve la position, les bruitages et la prise 3 Radio. « Musique seule » coupe la voix et les bruitages. La musique garde le même volume et la même égalisation dans les deux modes. Les boutons de passage permettent de revenir au même moment pour chaque écoute. Par exemple, `/?ending=14.7&musique=3` commence juste avant la voix.

Le film dure 58 s à partir du premier choc. Le jeu et la relecture `/?ending` utilisent le montage 3, *The Splash and the Waltz*. Les bois reprennent 500 ms après le début de la première chute du groupe. Les deux autres montages font entrer la musique à 0,63 s.

| Choix | Fichier WAV | Montage |
|---|---|---|
| 1 | A Distant Two-Note Call.wav | Départ à 6,74 s du fichier. L’accent à 59,04 s accompagne le cœur à 52,30 s. |
| 2 | A Shy Answer.wav | Départ à 1,91 s. Reprise de huit mesures sous la narration, avec un fondu de 105 ms au raccord. |
| 3 | The Splash and the Waltz.wav | Le montage commence à 11,84 s du WAV et garde 6,82 s de silence. À la reprise à 18,66 s du WAV, un filtre atténue la fin de la note aiguë de clarinette. L’accent à 18,80 s tombe sur le premier choc du groupe à 6,96 s du film. |

Pour refaire les MP3, réunir les trois WAV et lancer `python3 scripts/ending-music.py dossier-des-wav`. Avec Vite sur le port 5199, `MUSIC=2 node scripts/mix.mjs ending` mesure la deuxième version et `node scripts/film.mjs http://127.0.0.1:5199/ music` vérifie le sélecteur.

## Trois versions électro pour le dernier vol

Chaque bloc se copie seul dans Suno en mode instrumental. Les temps sont en secondes depuis le décollage dans la vidéo de référence. Le vol dure 9,08 s dans cette prise et varie en jeu. Garder le milieu du vol en boucle et recaler le silence sur le premier impact. Les 58,00 s suivantes sont fixes. Les minutages sont des cibles à vérifier au montage.

### 1. Le drop qui ne vient pas · French touch

Le filtre s’ouvre comme pour annoncer un énorme drop. Au choc, on entend seulement le « splatch » du jeu. Le morceau attend la révélation du visage pour enfin lâcher le groove.

```text
[Original instrumental French touch cartoon finale, 67.08 seconds, 120 BPM. Funky, glossy, utterly sincere. No vocals, sampling, orchestra or SFX.]
[0.00–2.10 A tiny three-note synth hook emerges from a bright filtered chord.]
[2.10–8.63 Four-on-the-floor kick, rubbery octave bass, chopped disco synth chords. Loopable. Open the filter toward a huge drop.]
[8.63–9.08 Pitch dives. Cut everything.]
[9.08–10.34 Total silence. The drop never comes.]
[10.34–13.20 One dry synth pluck asks a question.]
[13.20–16.04 A low bent bass note answers late.]
[16.04–23.98 More synth plucks interrupt each other in syncopated bursts.]
[23.98–24.38 Pull the filter shut.]
[24.38–39.01 Quiet warm pulsing chords under narration, no lead.]
[39.01–40.23 Freeze on a suspended chord.]
[40.23–44.06 Skip a beat. Let the joke breathe.]
[44.06–53.08 Finally drop the full disco groove.]
[53.08–61.38 Two synths flirt in stereo.]
[61.38–64.73 Big joyful hook, warm major ninth.]
[64.73–67.08 Filter closes to silence.]
```

### 2. Panique en apesanteur · Breakbeat et drum & bass

Les batteries donnent une impression de vitesse pendant le vol. À l’arrivée du groupe, les notes se bousculent comme les bulles. La voix entre sur un rythme deux fois plus lent.

```text
[Original instrumental electronic comedy score, 67.08 seconds. 168 BPM liquid drum and bass, nimble arcade synths, warm sub. No vocals, orchestra or SFX.]
[0.00–2.10 Floating glassy chords, rapid ticking hi-hats.]
[2.10–8.63 Fast rolling breakbeats, elastic bass, one fearless rising synth riff. Loopable chase.]
[8.63–9.08 Compress the riff into a frantic stutter, hard cut.]
[9.08–10.34 Silence for impact.]
[10.34–13.20 A tiny square-wave melody gets stuck halfway up.]
[13.20–16.04 It tries again an octave lower and gives up.]
[16.04–23.98 Overlapping micro-riffs pile up in a playful stereo frenzy.]
[23.98–24.38 Drop the drums.]
[24.38–39.01 Half-time at 84 BPM. Deep soft pulse, hazy pads under narration, no lead.]
[39.01–40.23 Suspend the pulse.]
[40.23–44.06 One offbeat pluck, then space.]
[44.06–53.08 Breakbeat returns with warm, wide chords.]
[53.08–61.38 Two racing riffs finally lock together.]
[61.38–64.73 Euphoric chord bloom.]
[64.73–67.08 Let the last note drift into silence.]
```

### 3. Deux cœurs en orbite · Électro cosmique et synth-pop

On traite le vol comme une expédition spatiale. Le petit signal perdu après le choc trouve enfin une réponse quand le deuxième personnage apparaît.

```text
[Original instrumental space synth-pop, 67.08 seconds, 96 BPM. Dreamy analog electronics, deadpan sci-fi romance. No vocals, orchestra or SFX.]
[0.00–2.10 A distant two-note synth call in a vast white space.]
[2.10–8.63 Loopable double-time arpeggios, deep pulsing bass, widening stereo. A tiny hero crossing the universe.]
[8.63–9.08 Bend the pitch down, stop dead.]
[9.08–10.34 Silence.]
[10.34–13.20 Repeat the call, small and dry.]
[13.20–16.04 Leave it unanswered. A faint pad sinks in pitch.]
[16.04–23.98 Dozens of little FM bells echo the call at odd intervals.]
[23.98–24.38 Let the echoes dissolve.]
[24.38–39.01 Soft slow analog pads under narration. Keep the center clear.]
[39.01–40.23 Hold a suspended chord.]
[40.23–44.06 A single shy bass pulse.]
[44.06–53.08 Warm synth-pop backbeat, chords open wide.]
[53.08–61.38 A second synth finally answers the call. Tender duet.]
[61.38–64.73 Both synths unite in a radiant love theme.]
[64.73–67.08 One glowing chord fades to silence.]
```

## Version orchestrale · 1 min 07,08 s

La référence vidéo commence au décollage. Le premier impact arrive à **9,08 s** dans cette prise. En jeu, la vitesse et les frétillements modifient la durée du vol. Garder la partie au galop en boucle, lancer la descente à 0,45 s du contact, puis caler les **58,00 s** de la cinématique sur l’impact. Dans `/?ending`, le compteur commence au choc du héros.

Générer en instrumental. La musique joue l’aventure au premier degré. Le basson reprend le motif héroïque comme s’il cherchait son chemin. Garder le vent, les bruitages et la voix Radio sur leurs pistes séparées.

```text
[Original instrumental cartoon film score, 67.08 seconds. D major. One brave three-note oboe motif becomes a love waltz. Play the absurdity completely straight. No vocals, choir, speech or SFX.]
[0.00–2.10 White sky. Harp rush, weightless high strings.]
[2.10–8.63 Heroic oboe over galloping 6/8 strings. Loopable middle.]
[8.63–9.08 Fast downward slide. Hard stop on impact.]
[9.08–10.34 Silence for the splash.]
[10.34–13.20 Bassoon asks the motif as a question.]
[13.20–16.04 One lonely plucked reply. Wait.]
[16.04–23.98 Pizzicato strings and reeds tumble over each other, then duck.]
[23.98–24.38 Thin to a hush.]
[24.38–39.01 Under narration, quiet 3/4, muted strings and harp, no lead.]
[39.01–40.23 Hold the harmony.]
[40.23–44.06 One sly bassoon note. Let the punchline land.]
[44.06–53.08 Widen into a lush waltz.]
[53.08–61.38 Oboe and violin duet, warm horns.]
[61.38–64.73 Heart blooms. Full motif, tender cadence.]
[64.73–67.08 Celesta sparkle, decay to silence.]
```

## Repères de montage et arrangement de la version orchestrale

Temps en secondes, arrondis au centième. Les quatre plages de voix suivent les sous-titres du film. Le jeu conserve la dynamique du morceau pendant la narration. Vérifier les points de synchronisation au montage après génération.

| Vidéo | Film | Durée | Image ou voix | Musique |
|---:|---:|---:|---|---|
| 0,00–1,45 | Vol | 1,45 | Décollage dans le blanc | Harpes et cordes suspendues |
| 1,45–2,10 | Vol | 0,65 | Les couleurs apparaissent | Montée des cordes |
| 2,10–4,12 | Vol | 2,02 | « Je peux le faire ! » | Motif héroïque au hautbois |
| 4,12–8,63 | Vol | 4,51 | Vol au-dessus de la peau | Galop à 6/8, boucle possible |
| 8,63–9,08 | Vol | 0,45 | Piqué | Glissando descendant et coupure nette |
| 9,08–10,34 | 0,00–1,26 | 1,26 | Impact du héros | Silence musical, laisser le bruitage seul |
| 10,34–12,96 | 1,26–3,88 | 2,62 | « Mais… Où est l’ovule ? » | Le basson pose la question |
| 12,96–13,20 | 3,88–4,12 | 0,24 | Pause | Respiration |
| 13,20–15,71 | 4,12–6,63 | 2,51 | « J’ai échoué ? » | Une corde pincée, puis attente |
| 15,71–16,04 | 6,63–6,96 | 0,33 | Premier arrivant en plein vol | Silence jusqu’au choc |
| 16,04–23,98 | 6,96–14,90 | 7,94 | Premiers chocs du groupe et brouhaha | Entrées décalées des bois et des cordes pincées |
| 23,98–24,38 | 14,90–15,30 | 0,40 | Place à la voix | Conserver le niveau musical |
| 24,38–28,25 | 15,30–19,17 | 3,87 | « Contemplant… le grand ciel bleu » | Valse discrète à 3/4, sourdines |
| 28,25–31,90 | 19,17–22,82 | 3,65 | « qui se découpait… » enchaîné sans pause | Harmoniques de harpe, sans mélodie au premier plan |
| 31,90–33,27 | 22,82–24,19 | 1,37 | Pause | Tenir la pulsation en sourdine |
| 33,27–39,01 | 24,19–29,93 | 5,74 | « nos spermatozoïdes… apporter la vie » | Élargir doucement les cordes graves |
| 39,01–40,23 | 29,93–31,15 | 1,22 | Suspension avant la chute | Tenir l’accord, sans relance |
| 40,23–44,06 | 31,15–34,98 | 3,83 | « avait subi un léger contretemps », la créature bleue sourit à 33 s du film | Une note de basson très douce en fin de phrase |
| 44,06–50,08 | 34,98–41,00 | 6,02 | Le visage se dévoile | Ouvrir progressivement la valse |
| 50,08–53,08 | 41,00–44,00 | 3,00 | Les premiers cœurs apparaissent | Poursuivre la valse |
| 53,08–59,08 | 44,00–50,00 | 6,00 | Les partenaires se rapprochent | Hautbois et violon se répondent |
| 59,08–61,38 | 50,00–52,30 | 2,30 | Plan large sur le couple | Les cors rejoignent le duo |
| 61,38–64,73 | 52,30–55,65 | 3,35 | Grand cœur et yeux étoilés | Reprise ample du motif, cadence tendre |
| 64,73–66,33 | 55,65–57,25 | 1,60 | Fermeture en cœur | Célesta, laisser résonner |
| 66,33–67,08 | 57,25–58,00 | 0,75 | Fondu au noir | Extinction complète |
