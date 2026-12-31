// Training: the warm-up, speed and rematches. Nothing to win here but records, and a few nucleotides for a top speed that falls.
import * as audio from '../audio';
import { coin, head, keepAwake, nav, party, screen, show, stage, toast, ui } from '../app';
import { beastView } from '../beast/view';
import { btn, h } from '../dom';
import { eggView } from '../draw/egg';
import { bi, tr } from '../i18n';
import { Level } from '../level';
import type { Latex } from '../levels/l11';
import { KM, makeRacer, Race } from '../race';
import { hardness } from '../solo';
import { current, newSeed, persist, save } from '../store';
import { CAPOTE_LEVEL, makeStory, playable, STORY, storyBots } from '../story';
import { hostOf } from '../text';
import { blankWorld, EGGS, makeWorld, THEMES, TUNE_OF, type EggKind } from '../world';
import { unpackGenome } from '../../shared/genes';
import { icon } from './icons';
import { backdropRace, mySkin, pauseUi } from './solo';
import { nameOf } from './story';
import { tutorial } from './tutorial';

const num = (v: number, d = 0) => tr(v.toFixed(d).replace('.', ','), v.toFixed(d)), kmh = (v: number) => `${num(v)} km/h`, acc = (v: number) => tr(`${num(v)} km/h par seconde`, `${num(v)} km/h per second`);
const dist = (km: number) => (km < 1 ? `${num(km * 1000)} m` : `${num(km, 2)} km`), secs = (s: number) => `${num(s, 1)} s`;
/** Back from an exercise: the menus' own moving picture, and the list again. */
const done = () => { stage.onTick = stage.onEvent = null; stage.guide = null; stage.banner = ''; stage.paused = false; stage.thumb.lazy = save.lazy; void keepAwake(false); backdropRace(); };
const out = () => { done(); training(); };

export function training() {
  const b = current()!, s = b.speed, capote = bestTime('capote'); audio.play(-1);
  show(screen('solid', head(tr('Entraînement', 'Training'), nav.home),
    h('div', { class: 'paper' }, h('div', { class: 'row' }, icon('lesson', 44), h('div', { class: 'grow' }, h('h3', null, tr('Les gestes', 'Controls')), h('p', { class: 'sm' }, tr('Un par un, sur une piste tranquille.', 'Practise each move on a quiet track.')))), btn(tr('Rejouer le tutoriel', 'Replay the tutorial'), () => tutorial(out), 's')),
    h('div', { class: 'paper' }, h('div', { class: 'row' }, icon('speed', 44), h('div', { class: 'grow' }, h('h3', null, tr('La vitesse', 'Speed')), h('p', { class: 'sm' }, tr('Une ligne droite sans fin. Ici, seul ton frétillement compte.', 'An endless straight. How fast can you wiggle?')))),
      s.km > 0 && [bestOf(s.top, tr(`Record de ${b.name}`, `${b.name}’s record`)), h('p', { class: 'sm center' }, tr('Bats-le pour gagner des nucléotides.', 'Beat it to win nucleotides.'))],
      s.km > 0 && h('dl', { class: 'facts' }, h('dt', null, tr('Accélération max', 'Peak acceleration')), h('dd', null, acc(s.acc)), h('dt', null, tr('Au compteur', 'Total distance')), h('dd', null, tr(`${dist(s.km)} pour ${b.name}`, `${dist(s.km)} for ${b.name}`))),
      btn(tr('Frétiller', 'Wiggle'), speed, 's go')),
    capote !== undefined && h('div', { class: 'paper' },
      h('div', { class: 'row' }, icon('capote', 44), h('div', { class: 'grow' }, h('h3', null, tr('La capote', 'The condom')),
        h('p', { class: 'sm' }, tr('Perce-la avec le peloton avant de manquer d’énergie.', 'Work with the pack to break through before your energy runs out.')))),
      capote > 0 && h('p', { class: 'sm center' }, tr(`Record de ${secs(capote)}`, `Best time: ${secs(capote)}`)),
      btn(tr('Affronter la capote', 'Take on the condom'), () => fight('capote'), 's go')),
    h('div', { class: 'paper' }, h('div', { class: 'row' }, icon('egg', 44), h('div', { class: 'grow' }, h('h3', null, tr('Les Ovules', 'The Eggs')), h('p', { class: 'sm' }, tr('Réaffronte les Ovules que tu as vaincus, en tête-à-tête.', 'Challenge the Eggs you’ve beaten to a rematch, one on one.')))),
      h('h4', null, tr('Scénario', 'Story')),
      h('div', { class: 'players story-eggs' }, STORY.map((c, i) => !c.bonus && !c.bare && playable(i) && foe(i))),
      h('h4', null, tr('Courses libres', 'Free races')),
      h('div', { class: 'players free-eggs' }, EGGS.map(foe)))));
}

type Opponent = EggKind | number | 'capote';
/** Each chapter has its own moves and record, even when two Eggs have the same shell. */
function bestTime(k: Opponent) {
  if (k === 'capote') {
    // Older saves only have progress. At 90% the player reached the Egg beyond the wall (storyBack).
    const f = save.feats[CAPOTE_LEVEL];
    return f.capoteTime ?? (f.place > 0 || f.far >= 90 ? 0 : undefined);
  }
  if (typeof k !== 'number') return save.eggs[k];
  const f = save.feats[k], c = STORY[k];
  return playable(k) && !c.bonus && !c.bare && f?.place > 0 ? f.eggTime ?? 0 : undefined;
}
function foe(k: EggKind | number) {
  const best = bestTime(k), open = best !== undefined;
  const egg = typeof k === 'number' ? STORY[k].egg : k, story = typeof k === 'number' ? STORY[k] : undefined;
  const label = typeof k === 'number' ? nameOf(k) : '';
  const locked = typeof k === 'number' ? tr(`Termine le niveau ${k + 1}`, `Finish level ${k + 1}`) : tr('À vaincre en course', 'Beat it in a race');
  const record = best ? tr(`Record ${secs(best)}`, `Best ${secs(best)}`) : '';
  const detail = [label, record].filter(Boolean).join(' · ') || tr('Jamais affronté ici', 'No attempts yet');
  return h('button', { type: 'button', class: 'player foeline' + (open ? '' : ' off'), onclick: () => {
    audio.unlock(); if (open) { audio.fx.ui(); return fight(k); } audio.fx.bump(); toast(locked);
  } }, open ? eggView(46, egg, story?.host?.soft) : icon('egg', 46),
    h('span', null, open ? bi(hostOf({ egg, story }).n) : '???', h('br', null), h('small', { class: 'dim' }, open ? detail : locked)),
    open && h('em', null, '▶'));
}

// ------------------------------------------------------------------ speed
/** The top speed, in large. `hot`: it has just been beaten. */
const bestOf = (v: number, name: string, hot = false) => h('div', { class: 'best' + (hot ? ' hot' : '') }, h('small', null, name), h('b', { class: hot ? 'pop' : '' }, num(v)), h('small', null, 'km/h'));
/** What a beaten top speed is worth, in nucleotides: the wider the gap, the better, up to the price of another set of cards. The first run only sets the mark. Both speeds as they are read, in whole km/h. */
export const bounty = (top: number, was: number) => (was > 0 && top > was ? Math.min(60, 20 + top - was) : 0);
/** How long a burst has to last to count as an acceleration, in seconds. */
const SPAN = 0.5;
export function speed() {
  audio.unlock(); void keepAwake(true); const b = current()!, theme = Math.floor(Math.random() * THEMES), level = new Level(blankWorld(theme, 3_000_000), true), me = makeRacer('me', 'me', b.name, mySkin(), unpackGenome(b.genes));
  const race = new Race({ level, racers: [me], tuto: true, drill: true, emit: stage.handle }), y0 = me.y; stage.begin(race); race.t = 0.7; race.started = true; stage.thumb.lazy = false; stage.guide = 'wiggle'; audio.play(TUNE_OF[theme]);
  const mark = Math.round(b.speed.top), aim = h('b', null, mark ? tr(`Record à battre : ${kmh(mark)}`, `Record to beat: ${kmh(mark)}`) : tr('Première mesure : fixe ton record', 'Set your first record')), fill = h('i', null), goal = h('div', { class: 'goal' }, aim, mark > 0 && h('div', { class: 'meter' }, fill)); let beaten = false, cheer = 0;
  let top = 0, best = 0, t = 0; const log: [number, number][] = [[0, 0]], km = () => (me.y - y0) / KM;
  const tile = (name: string) => { const v = h('b', null, '0'); return { v, el: h('div', null, v, h('small', null, name)) }; }, now = tile('km/h'), far = tile(tr('parcourus', 'distance')), fast = tile(tr('km/h max', 'top speed (km/h)')), kick = tile(tr('km/h/s max', 'peak (km/h/s)'));
  const over = () => {
    const s = b.speed, was = { ...s }, d = km(), rec = (v: number, old: number) => v > old && old > 0 && h('span', { class: 'tag y' }, tr('record', 'record')), peak = Math.round(top), won = bounty(peak, mark); save.nuc += won; s.top = Math.max(s.top, top); s.acc = Math.max(s.acc, best); s.km += d; b.life.wiggles += race.wiggles; persist(); done();
    show(screen('veil center', h('div', { class: 'paper mid center' }, bestOf(top, won ? tr('Nouveau record !', 'New record!') : tr('Vitesse max', 'Top speed'), won > 0),
      won ? [h('p', null, tr(`${kmh(peak - mark)} de mieux`, `${kmh(peak - mark)} faster`)), h('p', { class: 'row', style: 'justify-content:center' }, coin(won), tr('nucléotides gagnés', 'nucleotides earned'))] : h('p', { class: 'sm' }, mark ? tr(`Record à battre : ${kmh(mark)}`, `Record to beat: ${kmh(mark)}`) : tr('Voilà ton record. À toi de le battre.', 'That’s your record. Now beat it!')), beastView(170, 138, () => b.pack, { pad: 4 }),
      h('dl', { class: 'facts' }, h('dt', null, tr('Distance', 'Distance')), h('dd', null, dist(d)), h('dt', null, tr('Accélération max', 'Peak acceleration')), h('dd', null, acc(best), ' ', rec(best, was.acc)), h('dt', null, tr('Durée', 'Time')), h('dd', null, secs(t)), h('dt', null, tr('Au compteur', 'Total distance')), h('dd', null, dist(s.km)))),
      btn(tr('Recommencer', 'Again'), speed, 'go'), h('div', { class: 'row' }, btn(tr('Entraînement', 'Training'), training, 's'), btn(tr('Accueil', 'Home'), nav.home, 's'))));
    if (won || (was.acc > 0 && best > was.acc)) party(60);
  };
  show(h('div', { class: 'screen drill' }, goal, h('div', { class: 'tiles' }, far.el, now.el, fast.el, kick.el), btn(tr('Terminer', 'Finish'), over, 's')));
  stage.onTick = (_, dt) => {
    t += dt; const v = me.v / 4; top = Math.max(top, v); log.push([t, v]); while (log.length > 2 && t - log[1][0] >= SPAN) log.shift();
    const age = t - log[0][0]; if (age >= SPAN) best = Math.max(best, (v - log[0][1]) / age);
    if (stage.guide && me.rush > 0.15) stage.guide = null;
    now.v.textContent = num(v); far.v.textContent = dist(km()); fast.v.textContent = num(top); kick.v.textContent = num(best);
    if (mark && !beaten) fill.style.width = `${Math.min(100, (v / mark) * 100)}%`;
    if (cheer && t - cheer > 1.8) { stage.banner = ''; cheer = 0; }
    if (mark && Math.round(top) > mark) {
      if (!beaten) { beaten = true; goal.classList.add('hot'); fill.style.width = '100%'; stage.banner = tr('Record battu !', 'Record broken!'); cheer = t; stage.flashIt('#ffe45c', 0.5); audio.fx.sequence(); for (let i = 0; i < 50; i++) stage.confetti(); }
      aim.textContent = tr(`Nouveau record : ${kmh(top)}`, `New record: ${kmh(top)}`);
    }
    if (me.y > level.len - 6000) over();
  };
}

// ------------------------------------------------------------------ rematches
export function fight(k: Opponent) {
  const was = bestTime(k); if (was === undefined) return;
  audio.unlock(); void keepAwake(true);
  const b = current()!, opponent = k === 'capote' ? CAPOTE_LEVEL : k;
  const world = typeof opponent === 'number' ? makeStory(opponent, newSeed()) : makeWorld({ seed: newSeed(), diff: Math.min(1, hardness(save.skill, save.runs) * 0.85), egg: opponent, twist: 'none' });
  const level = new Level(world), me = makeRacer('me', 'me', b.name, mySkin(), unpackGenome(b.genes));
  const racers = k === 'capote' ? [...storyBots(CAPOTE_LEVEL, world.seed), me] : [me];
  const race = new Race({ level, racers, emit: stage.handle }), wall = k === 'capote' ? race.act as Latex : null;
  if (wall) wall.practice(); else me.y = level.len;
  stage.begin(race); audio.play(world.story?.tune ?? TUNE_OF[world.theme]); if (!wall) race.practiceEgg();
  show(pauseUi(() => { b.life.wiggles += race.wiggles; persist(); out(); }, tr('Arrêter le combat', 'Stop the fight'))); let end = 0;
  stage.onTick = (_, dt) => {
    if (wall ? wall.scene !== 'free' && !race.lost : me.fin === null) return;
    if (!end) { ui.replaceChildren(); if (!wall) stage.banner = tr('Percé !', 'You’re in!'); }
    if ((end += dt) < (race.lost ? 4.5 : wall ? 1.8 : 2.8)) return;
    const time = wall ? wall.since - wall.practiceStart! : me.fin! - me.docked, rec = !race.lost && was > 0 && time < was, wig = num(race.peak, 1);
    if (!race.lost && (!was || rec)) {
      if (k === 'capote') save.feats[CAPOTE_LEVEL].capoteTime = time;
      else if (typeof k === 'number') save.feats[k].eggTime = time;
      else save.eggs[k] = time;
    }
    b.life.wiggles += race.wiggles; persist(); done(); audio.play(-1);
    show(screen('veil center', h('div', { class: 'paper mid center' }, wall ? icon('capote', 90) : eggView(130, world.egg, typeof k === 'number' && STORY[k].host?.soft),
      race.lost ? h('h2', null, tr('Temps écoulé', 'Time’s up')) : h('div', { class: 'big pop' }, secs(time)),
      h('h3', null, wall ? tr('La capote', 'The condom') : bi(hostOf(world).n)),
      !wall && h('p', null, tr(`Jusqu’à ${wig} frétillements par seconde`, `Up to ${wig} wiggles per second`)),
      rec ? h('span', { class: 'tag y' }, tr(`Record battu de ${secs(was - time)}`, `New best by ${secs(was - time)}`)) : was > 0 && h('p', { class: 'sm dim' }, tr(`Meilleur temps : ${secs(was)}`, `Best time: ${secs(was)}`))),
      btn(tr('Recommencer', 'Again'), () => fight(k), 'go'), h('div', { class: 'row' }, btn(tr('Entraînement', 'Training'), training, 's'), btn(tr('Accueil', 'Home'), nav.home, 's')))); if (rec) party(60);
  };
}
