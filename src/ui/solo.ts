// Alone against the crowd: where to race, the race itself, and what comes out of it.
import * as audio from '../audio';
import { close, coin, keepAwake, nav, party, screen, show, stage, ui } from '../app';
import { CAT_TXT } from '../beast/parts';
import { beastView, catView } from '../beast/view';
import { btn, h, live } from '../dom';
import { artOf } from '../draw/acts';
import { eggView } from '../draw/egg';
import { enterWorld } from '../draw/ink';
import { renderRace } from '../draw/world';
import { bi, ordinal, tr } from '../i18n';
import { Level } from '../level';
import { makeRacer, Race } from '../race';
import { afterRace, PODIUM, rewardOf, soloBots, tours, trackOf, trips, type Guest, type Trip } from '../solo';
import { allCoins, current, levelOf, logged, maxed, mutationsDue, newSeed, persist, save } from '../store';
import { CAPOTE_LEVEL, FINALE, storyBots } from '../story';
import { EGG_TXT, LATE, ruleOf, SHAPE_TXT, TWIST_TXT } from '../text';
import { CIRCUITS, COINS, motifOf, PLACES, TUNE_OF, type World } from '../world';
import { icon } from './icons';
import { ending } from './ending';
import { Sound } from '../intro/score';
import { lazySwitch, moves } from './extras';
import { syncShelf } from './share';
import { chapters, nameOf, storyBack } from './story';
import { create, evolve, mutate } from './workshop';
import { tutorial } from './tutorial';
import { unpackGenome } from '../../shared/genes';
import { pick } from '../../shared/rng';

export const mySkin = () => ({ pack: current()!.pack, trail: current()!.trail }), myGenes = () => unpackGenome(current()!.genes);
/** The home screen's moving picture: a real race, on a real track. */
export function backdropRace(t?: Trip) {
  const trip = t ?? { ...pick(Math.random, trips({ seed: newSeed(), races: save.runs, skill: save.skill, pack: current()?.pack ?? 'AQAAAAAA' })), level: 14 }, b = current(), bots = soloBots(trip), me = b ? makeRacer('me', 'me', b.name, mySkin(), myGenes()) : Object.assign(makeRacer('me', 'me', '', bots[0].skin), {});
  me.ai.base = 0.9; stage.attract(new Race({ level: trackOf(trip), racers: [...bots.slice(0, 6), me], emit: () => {} }));
}
/** What the place really looks like, seen from above, with the creature already in it. */
function glimpse(w: number, hh: number, t: Trip) {
  return live(w, hh, (c) => {
    const L = new Level(t.world), motif = motifOf(t.world);
    // The preview has no moving clone. Show a row of tanks and its open gate instead.
    const gate = motif === 'lab' && L.ents.find((e) => e.k === 'pane');
    const y = gate ? gate.y - 115 : L.peek || (L.forks[0]?.y ?? 2600), me = makeRacer('me', 'me', '', mySkin(), myGenes()), race = new Race({ level: L, racers: [me] }), old = stage.race?.level.world.look.id;
    me.y = y - 170; me.x = L.cx(me.y); race.t = 0; race.started = true; enterWorld(t.world.look.id); c.translate(-w / 2, -hh / 2); renderRace(c, race, { W: w, H: hh, S: w / 640, camX: L.cx(y), camY: y, boil: 0, t: 1, anchor: 0.66, fat: 1.7 }); if (old) enterWorld(old);
  }, true);
}

/** First things first: an egg, a warm-up, evolutions to place; then the choice of a level, or of a track (`free`). */
export function play(guests: Guest[] = [], free = guests.length > 0) {
  const b = current(), again = () => play(guests, free);
  if (!b) return create(again);
  if (!save.tuto) return tutorial(again);
  if (b.todo.length) return evolve(again, nav.home);
  if (mutationsDue(b)) return mutate(b, again, nav.home);
  if (free) destinations(guests); else chapters();
}
const BRAVE = () => [tr('Tranquille', 'Easy'), tr('Corsé', 'Spicy'), tr('Déraisonnable', 'Wild')];
/** The coins of a circuit: those already found, and the gaps left by the others. */
const coinsOf = (n: number, s = 20) => {
  const count = tally(n);
  const label = tr(`${count} pièces sur ${COINS}`, `${count} of ${COINS} coins`);
  return h('span', { class: 'coins', role: 'img', 'aria-label': label }, Array.from({ length: COINS }, (_, i) => h('i', { class: n & (1 << i) ? 'on' : '', style: `width:${s}px;height:${s}px` })));
};
const tally = (n: number) => { let k = 0; for (; n; n >>= 1) k += n & 1; return k; };
/** The circuit chosen last. */
let lap = -1;
function destinations(guests: Guest[], sel = save.tab ? Math.max(0, lap) : 1) {
  const b = current()!, order = { seed: save.seed, races: save.runs, skill: save.skill, pack: b.pack }, set = save.tab === 1, list = set ? tours(order) : trips(order); audio.play(-1); void keepAwake(false);
  const box = h('div', { class: 'trips' }), w = Math.min(set ? 106 : 122, ui.clientWidth * 0.3), hh = set ? Math.min(112, Math.max(92, (ui.clientHeight - 250) / 5 - 22)) : Math.min(148, (ui.clientHeight - 250) / 3 - 24);
  const full = maxed(b), foe = (t: Trip) => h('span', null, bi(EGG_TXT[t.world.egg].n)), won = (t: Trip) => h('span', null, bi(CAT_TXT[t.prize].n));
  const cards = list.map((t, i) => h('button', { type: 'button', class: 'trip', 'data-motif': motifOf(t.world), onclick: () => { audio.unlock(); audio.fx.ui(); sel = i; mark(); } }, h('div', { class: 'peek' }, glimpse(w, hh, t)), h('div', { class: 'grow' }, h('b', null, bi(t.world.name)),
    set ? [h('p', null, h('span', { class: 'tag t' }, bi(CIRCUITS[i].news))), h('p', { class: 'foe' }, eggView(26, t.world.egg), foe(t), coinsOf(save.coins[i], 17)), h('p', { class: 'prize' }, !full && [catView(28, t.prize), won(t)], save.laps[i] !== null && h('em', null, clock(save.laps[i])))]
      : [h('p', null, h('span', { class: 'stars r' + t.stars }, '★'.repeat(t.stars)), ' ', BRAVE()[i], t.world.twist === 'none' ? h('span', null, ', ', bi(SHAPE_TXT[t.world.shape])) : ''),
        t.world.twist !== 'none' && h('p', null, h('span', { class: 'tag p' }, bi(TWIST_TXT[t.world.twist].n)), ' ', bi(TWIST_TXT[t.world.twist].d)),
        h('p', { class: 'foe' }, eggView(26, t.world.egg), foe(t)), !full && h('p', { class: 'prize' }, catView(30, t.prize), won(t))])));
  const mark = () => { if (set) lap = sel; cards.forEach((c, i) => { c.classList.toggle('on', i === sel); c.setAttribute('aria-pressed', String(i === sel)); }); }, go = () => run(list[sel], guests);
  const tab = (k: 0 | 1, n: string) => btn(n, () => { if (save.tab === k) return; save.tab = k; persist(); destinations(guests); }, save.tab === k ? 'pink' : '', { 'aria-pressed': String(save.tab === k) });
  box.append(...cards); mark();
  show(screen('solid', h('div', { class: 'row between' }, h('h2', null, tr('Où court-on ?', 'Where to?')), close(guests.length ? nav.home : chapters)), h('div', { class: 'tabs' }, tab(0, tr('Au hasard', 'Random')), tab(1, tr('Les circuits', 'Circuits'))),
    list[0].world.gold ? h('p', { class: 'sm' }, h('span', { class: 'tag y' }, tr('Ovule en or', 'Golden Egg')), ' ', tr('Coquille plus épaisse, cartes plus chanceuses.', 'Tougher shell, better cards.')) : h('p', { class: 'sm' }, guests.length ? tr('Tes invités sont déjà sur la ligne de départ.', 'Your guests are already at the starting line.') : set ? tr('Toujours les mêmes, avec trois pièces cachées dans chacun.', 'The tracks stay the same. Each one hides three coins.') : tr('Un podium, et ta créature gagne une évolution de ce genre.', 'Finish in the top three to earn a part from the category shown.')),
    box, h('div', { class: 'grow' }), btn(tr('En piste !', 'Let’s race!'), go, 'go')));
  if (set && sel > 1) cards[sel].scrollIntoView({ block: 'center' });
}

// ------------------------------------------------------------------ race
export function pauseUi(onQuit: () => void, quit = tr('Abandonner la course', 'Quit race')) {
  const open = () => {
    if (stage.race?.multi) return; stage.paused = true;
    show(screen('veil center', h('div', { class: 'paper mid' }, h('h2', null, stage.race && motifOf(stage.race.level.world) ? 'Pause' : tr('Pause pipette', 'Pit stop')), lazySwitch(open), moves(), btn(tr('Reprendre', 'Resume'), () => { stage.paused = false; show(b); }, 'go'), btn(quit, onQuit, 's'))));
  };
  const b = btn('II', open, 'round s pause', { 'aria-label': 'Pause' }); return b;
}
document.addEventListener('visibilitychange', () => { if (document.hidden && stage.mode === 'race' && !stage.race?.multi) (ui.querySelector('.pause') as HTMLButtonElement | null)?.click(); });

/** Name of the place and its special rule, read during the countdown. */
export function introOf(tag: string, world: World) {
  const motif = motifOf(world);
  return h('div', { class: 'screen center intro', 'data-motif': motif }, h('div', { class: 'paper' },
    tag && h('span', { class: 'tag y' }, tag), motif && icon(motif, 46), h('h2', null, bi(world.name)), h('p', { class: 'sm' }, ruleOf(world))));
}
export function run(t: Trip, guests: Guest[] = []) {
  audio.unlock(); void keepAwake(true); const b = current()!, me = makeRacer('me', 'me', b.name, mySkin(), myGenes()), racers = t.world.story ? storyBots(t.world.story.id, t.world.seed) : soloBots(t, guests); racers.splice(Math.floor(racers.length * 0.78), 0, me);
  const race = new Race({ level: trackOf(t), racers, emit: stage.handle }), W = t.world; if (race.stunts) race.stunts.had = save.coins[W.circuit ?? -1] ?? 0;
  if (W.story) { race.ways = save.feats[W.story.id].ways ?? 0; race.farthest = save.feats[W.story.id].fly ?? 0; }
  let end = 0, late = 0; stage.begin(race); stage.podium = PODIUM; audio.play(W.story?.tune ?? TUNE_OF[W.theme]);
  // Save the encounter immediately, even if the player quits or loses at the wall.
  if (W.story?.id === CAPOTE_LEVEL && save.feats[CAPOTE_LEVEL].capoteTime === undefined) {
    stage.onEvent = (e) => {
      if (e.k !== 'mine:shock' || e.r !== me) return;
      save.feats[CAPOTE_LEVEL].capoteTime = 0; persist(); stage.onEvent = null;
    };
  }
  const intro = introOf(W.story ? nameOf(W.story.id) : W.gold ? tr('Ovule en or', 'Golden Egg') : '', W); show(pauseUi(() => over(t, race, guests))); ui.append(intro);
  if (W.story?.id === FINALE) void new Sound('ending').load();
  const done = () => race.racers.filter((x) => x.fin !== null).length, art = artOf(race);
  stage.onTick = (_, dt) => {
    if (intro.isConnected && race.t > -0.25) intro.remove();
    if (race.lost) { if (!end) { end = 1; ui.replaceChildren(); stage.banner = ''; } if (race.t - race.lost.t > (art?.lost ?? 5)) over(t, race, guests); return; }
    if (me.fin === null && done() < PODIUM) return;
    if (me.fin === null) { // the podium is taken: a few seconds to finish anyway, for the sake of honour
      if (race.act?.waits?.()) return; if (!late) { stage.banner = tr('Podium complet !', 'Podium’s full!'); audio.fx.lose(); } late += dt; if (late > 2.2) stage.banner = ''; if (late < 7.5) return; end = 9;
    }
    if (end === 0) { ui.replaceChildren(); stage.banner = me.rank === 1 ? tr('Premier !', 'First place!') : me.rank <= PODIUM ? tr('Sur le podium !', 'On the podium!') : tr(`${ordinal(me.rank)} !`, `${ordinal(me.rank)}!`); }
    if ((end += dt) < (me.fin === null ? 3.2 : art?.won ?? 3.2)) return; over(t, race, guests);
  };
}

/** What a coin is worth, in nucleotides, the day it is found. */
const COIN = 25;
const clock = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;
function over(t: Trip, race: Race, guests: Guest[]) {
  stage.onTick = stage.onEvent = null; stage.banner = ''; stage.paused = false; void keepAwake(false); const b = current()!, me = race.me, top = stage.topSpeed, full = maxed(b), won = me.fin !== null && me.rank <= PODIUM, kids = me.babies * 3, prize = won ? [50, 30, 20][me.rank - 1] : 0, at = t.world.circuit ?? -1, had = save.coins[at] ?? 0, found = race.stunts?.coins ?? 0, loot = tally(found & ~had), nuc = Math.round(me.nuc) + kids + prize + loot * COIN, place = t.world.theme, fresh = won && !save.homes.includes(place) && place > 0, tale = t.world.story, fell = logged(b, race, top); syncShelf();
  b.races++; save.runs++; save.nuc += nuc; if (!tale) save.skill = afterRace(save.skill, me.fin === null ? 99 : me.rank); if (won) { b.wins++; if (me.rank === 1) b.firsts++; if (!full) b.todo.push(rewardOf(t, me.rank, race.gotGene)); save.seed = newSeed(); if (!save.homes.includes(place)) save.homes.push(place); }
  const feat = tale && save.feats[tale.id], best = feat ? feat.time || null : save.laps[at] ?? null, record = (at >= 0 || !!feat) && me.fin !== null && (best === null || me.fin < best); if (at >= 0) { save.coins[at] = had | found; if (record) save.laps[at] = me.fin; if (won) lap = (at + 1) % CIRCUITS.length; }
  const was = feat?.far ?? 0, seen = feat?.ways ?? 0, paths = tally(race.ways & ~seen); if (tale) storyBack(tale.id, race);
  const flown = Math.round(race.flown), past = Math.round(feat?.fly ?? 0), soar = !!feat && flown > past; if (soar) feat.fly = race.flown;
  // Commit the distance, rewards and next chapter before the skippable film.
  persist();
  const result = () => {
    audio.play(-1); backdropRace(t);
    const third = race.racers.filter((r) => r.fin !== null).sort((x, y) => x.fin! - y.fin!)[PODIUM - 1], gap = me.fin !== null && third ? me.fin - third.fin! : 0, next = () => play(guests, !tale);
    const wig = race.peak.toFixed(1), stats = [flown > 0 && tr(`Un vol de ${flown} m${soar ? '' : `, record : ${past} m`}`, `A flight of ${flown} m${soar ? '' : `, best: ${past} m`}`), me.fin !== null && tr(`${clock(me.fin)}, pointe à ${top} km/h${fell.speed ? ', son record' : ''}`, `${clock(me.fin)}, top speed ${top} km/h${fell.speed ? ', a personal best' : ''}`), race.peak > 0 && !tale?.bare && tr(`Face à l’Ovule : jusqu’à ${wig.replace('.', ',')} frétillements par seconde${fell.rate ? ', son record' : ''}`, `Against the Egg: up to ${wig} wiggles per second${fell.rate ? ', a personal best' : ''}`), [me.letters > 0 && tr(`${me.letters} lettre${me.letters > 1 ? 's' : ''}`, `${me.letters} letter${me.letters > 1 ? 's' : ''}`), me.babies > 0 && tr(`${me.babies} petit${me.babies > 1 ? 's' : ''} à bon port`, `${me.babies} little one${me.babies > 1 ? 's' : ''} brought home`), race.best > 1 && tr(`${race.best} ricochets d’affilée`, `${race.best} ricochets in a row`)].filter(Boolean).join(', ')].filter(Boolean) as string[];
    const grief = artOf(race)?.grief, card = h('div', { class: 'paper mid center' }, tale && h('span', { class: 'tag' }, tr(`${nameOf(tale.id)} : ${feat!.far} %`, `${nameOf(tale.id)}: ${feat!.far}%`), feat!.far > was && was > 0 && tr(', record', ', new best')), race.lost ? h('h2', null, bi(grief?.n ?? ['Perdu…', 'You lost…'])) : h('div', { class: 'big pop' }, ordinal(me.rank)), h('h3', null, motifOf(t.world) ? bi(t.world.name) : race.lost ? bi(pick(Math.random, grief?.d ?? LATE)) : won ? (me.rank === 1 ? tr('Personne devant. Que des regrets derrière.', 'Nobody ahead. Only regrets behind.') : tr('Sur le podium. L’évolution hausse un sourcil.', 'On the podium. Evolution raises an eyebrow.')) : bi(pick(Math.random, LATE))),
      beastView(170, 138, () => b.pack, { pad: 4 }), stats.map((s, i) => h('p', { class: i ? 'sm' : '' }, s)), !won && race.short >= 1 && h('p', null, h('span', { class: 'tag' }, tr(`À ${Math.round(race.short)} m du podium`, `${Math.round(race.short)} m short of the podium`))), !won && !flown && gap > 0 && h('p', null, h('span', { class: 'tag' }, tr(`À ${gap.toFixed(1).replace('.', ',')} s du podium`, `${gap.toFixed(1)} s short of the podium`))),
      soar && past > 0 && h('span', { class: 'tag y' }, tr(`Record de vol battu de ${flown - past} m`, `New flight record by ${flown - past} m`)),
      record && !flown && best !== null && h('span', { class: 'tag y' }, tr(`Record battu de ${(best - me.fin!).toFixed(1).replace('.', ',')} s`, `New best by ${(best - me.fin!).toFixed(1)} s`)),
      !!tale && paths > 0 && h('span', { class: 'tag t' }, tr(`Nouveaux chemins : ${paths} (${tally(race.ways)} sur ${race.level.ways})`, `New paths: ${paths} (${tally(race.ways)} of ${race.level.ways})`)),
      nuc > 0 && h('p', { class: 'row', style: 'justify-content:center' }, coin(nuc), tr('nucléotides', nuc === 1 ? 'nucleotide' : 'nucleotides'), at >= 0 && coinsOf(save.coins[at])), race.gotGene && won && !full && h('span', { class: 'tag y' }, tr('Capsule : une carte rare t’attend', 'Capsule: a rare card awaits')), loot > 0 && allCoins(at) && h('span', { class: 'tag t' }, tr('Les trois pièces : un décor de plus', 'All three coins! New habitat unlocked')), fresh && h('span', { class: 'tag t' }, tr(`Nouveau décor : ${bi(PLACES[place][0])}`, `New habitat: ${bi(PLACES[place][0])}`)));
    if (won && full) { show(screen('veil center', card, h('p', { class: 'center', style: 'color:#fff3df' }, tr(`${b.name} est au niveau maximum. Un nouvel œuf t’attend dans la vitrine.`, `${b.name} has reached max level. A new egg awaits in the showcase.`)), btn(tale ? tr('Autre niveau', 'Another level') : tr('Autre course', 'Another race'), next, 'go'), btn(tr('Accueil', 'Home'), nav.home, 's'))); if (me.rank === 1) party(60); return; }
    if (won) { show(screen('veil center', card, btn([tr(`Faire évoluer ${b.name}`, `Evolve ${b.name}`), h('small', null, tr(`Niveau ${levelOf(b) + 1}`, `Level ${levelOf(b) + 1}`))], next, 'go'), btn(tr('Accueil', 'Home'), nav.home, 's'))); if (me.rank === 1) party(60); return; }
    show(screen('veil center', card, btn([tr('Revanche !', 'Rematch!'), h('small', null, tr('Même piste, mêmes têtes', 'Same track, same faces'))], () => run({ ...t, hard: Math.max(0, t.hard - 0.05) }, guests), 'go'), h('div', { class: 'row' }, btn(tale ? tr('Autre niveau', 'Another level') : tr('Autre course', 'Another race'), () => { save.seed = newSeed(); persist(); next(); }, 's'), btn(tr('Accueil', 'Home'), nav.home, 's'))));
  };
  if (tale?.id === FINALE && flown > 0) ending(race, result);
  else result();
}
