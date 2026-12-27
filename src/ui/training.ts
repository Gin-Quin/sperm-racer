// Training: the warm-up again, a speed run with nothing but wiggling, and the Eggs already met. Nothing to win or to lose here but records.
import * as audio from '../audio';
import { head, keepAwake, nav, party, screen, show, stage, toast, ui } from '../app';
import { beastView } from '../beast/view';
import { btn, h } from '../dom';
import { eggView } from '../draw/egg';
import { bi, tr } from '../i18n';
import { Level } from '../level';
import { makeRacer, Race } from '../race';
import { hardness } from '../solo';
import { KM } from '../stage';
import { current, meetEgg, newSeed, persist, save } from '../store';
import { EGG_TXT } from '../text';
import { blankWorld, EGGS, makeWorld, THEMES, TUNE_OF, type EggKind } from '../world';
import { unpackGenome } from '../../shared/genes';
import { icon } from './icons';
import { backdropRace, mySkin, pauseUi } from './solo';
import { tutorial } from './tutorial';

const num = (v: number, d = 0) => tr(v.toFixed(d).replace('.', ','), v.toFixed(d)), kmh = (v: number) => `${num(v)} km/h`, acc = (v: number) => tr(`${num(v)} km/h par seconde`, `${num(v)} km/h per second`);
const dist = (km: number) => (km < 1 ? `${num(km * 1000)} m` : `${num(km, 2)} km`), secs = (s: number) => `${num(s, 1)} s`;
/** Back from an exercise: the menus' own moving picture, and the list again. */
const done = () => { stage.onTick = stage.onEvent = null; stage.guide = null; stage.banner = ''; stage.paused = false; stage.thumb.lazy = save.lazy; void keepAwake(false); backdropRace(); };
const out = () => { done(); training(); };

export function training() {
  const b = current()!, s = b.speed; audio.play(-1);
  show(screen('solid', head(tr('Entraînement', 'Training'), nav.home),
    h('div', { class: 'paper' }, h('div', { class: 'row' }, icon('lesson', 44), h('div', { class: 'grow' }, h('h3', null, tr('Les gestes', 'The moves')), h('p', { class: 'sm' }, tr('Un par un, sur une piste tranquille.', 'One at a time, on a quiet track.')))), btn(tr('Rejouer le tutoriel', 'Replay the tutorial'), () => tutorial(out), 's')),
    h('div', { class: 'paper' }, h('div', { class: 'row' }, icon('speed', 44), h('div', { class: 'grow' }, h('h3', null, tr('La vitesse', 'Speed')), h('p', { class: 'sm' }, tr('Une ligne droite sans fin. Ici, seul ton frétillement compte.', 'An endless straight. Here, all that counts is your wiggling.')))),
      s.km > 0 && h('dl', { class: 'facts' }, h('dt', null, tr('Vitesse max', 'Top speed')), h('dd', null, kmh(s.top)), h('dt', null, tr('Accélération max', 'Top acceleration')), h('dd', null, acc(s.acc)), h('dt', null, tr('Au compteur', 'On the clock')), h('dd', null, tr(`${dist(s.km)} pour ${b.name}`, `${dist(s.km)} for ${b.name}`))),
      btn(tr('Frétiller', 'Wiggle'), speed, 's go')),
    h('div', { class: 'paper' }, h('div', { class: 'row' }, icon('egg', 44), h('div', { class: 'grow' }, h('h3', null, tr('Les Ovules', 'The Eggs')), h('p', { class: 'sm' }, tr('Ceux que tu as déjà rencontrés, en tête-à-tête.', 'The ones you have already met, face to face.')))),
      h('div', { class: 'players' }, EGGS.map((k) => { const best = save.eggs[k], met = best !== undefined; return h('button', { type: 'button', class: 'player foeline' + (met ? '' : ' off'), onclick: () => { audio.unlock(); if (met) { audio.fx.ui(); return fight(k); } audio.fx.bump(); toast(tr('Pas encore rencontré. Il t’attend au bout d’une piste.', 'Not met yet. It is waiting at the end of a track.')); } },
        met ? eggView(46, k) : icon('egg', 46), h('span', null, met ? bi(EGG_TXT[k].n) : '???', h('br', null), h('small', { class: 'dim' }, met ? (best ? tr(`Meilleur temps : ${secs(best)}`, `Best time: ${secs(best)}`) : tr('Jamais affronté ici', 'Never fought here')) : tr('Pas encore rencontré', 'Not met yet'))), met && h('em', null, '▶')); })))));
}

// ------------------------------------------------------------------ speed
/** How long a burst has to last to count as an acceleration, in seconds. */
const SPAN = 0.5;
export function speed() {
  audio.unlock(); void keepAwake(true); const b = current()!, theme = Math.floor(Math.random() * THEMES), level = new Level(blankWorld(theme, 3_000_000), true), me = makeRacer('me', 'me', b.name, mySkin(), unpackGenome(b.genes));
  const race = new Race({ level, racers: [me], tuto: true, drill: true, emit: stage.handle }), y0 = me.y; stage.begin(race); race.t = 0.7; race.started = true; stage.thumb.lazy = false; stage.guide = 'wiggle'; audio.play(TUNE_OF[theme]);
  let top = 0, best = 0, t = 0; const log: [number, number][] = [[0, 0]], km = () => (me.y - y0) / KM;
  const tile = (name: string) => { const v = h('b', null, '0'); return { v, el: h('div', null, v, h('small', null, name)) }; }, now = tile('km/h'), far = tile(tr('parcourus', 'covered')), fast = tile(tr('km/h max', 'km/h max')), kick = tile(tr('km/h/s max', 'km/h/s max'));
  const over = () => {
    const s = b.speed, was = { ...s }, d = km(), rec = (v: number, old: number) => v > old && old > 0 && h('span', { class: 'tag y' }, tr('record', 'record')); s.top = Math.max(s.top, top); s.acc = Math.max(s.acc, best); s.km += d; persist(); done();
    show(screen('veil center', h('div', { class: 'paper mid center' }, h('div', { class: 'big pop' }, dist(d)), beastView(170, 138, () => b.pack, { pad: 4 }),
      h('dl', { class: 'facts' }, h('dt', null, tr('Vitesse max', 'Top speed')), h('dd', null, kmh(top), ' ', rec(top, was.top)), h('dt', null, tr('Accélération max', 'Top acceleration')), h('dd', null, acc(best), ' ', rec(best, was.acc)), h('dt', null, tr('Durée', 'Time')), h('dd', null, secs(t)), h('dt', null, tr('Au compteur', 'On the clock')), h('dd', null, dist(s.km)))),
      btn(tr('Recommencer', 'Again'), speed, 'go'), h('div', { class: 'row' }, btn(tr('Entraînement', 'Training'), training, 's'), btn(tr('Accueil', 'Home'), nav.home, 's'))));
    if ((was.top > 0 && top > was.top) || (was.acc > 0 && best > was.acc)) party(60);
  };
  show(h('div', { class: 'screen drill' }, h('div', { class: 'tiles' }, far.el, now.el, fast.el, kick.el), btn(tr('Terminer', 'Finish'), over, 's')));
  stage.onTick = (_, dt) => {
    t += dt; const v = me.v / 4; top = Math.max(top, v); log.push([t, v]); while (log.length > 2 && t - log[1][0] >= SPAN) log.shift();
    const age = t - log[0][0]; if (age >= SPAN) best = Math.max(best, (v - log[0][1]) / age);
    if (stage.guide && me.rush > 0.15) stage.guide = null;
    now.v.textContent = num(v); far.v.textContent = dist(km()); fast.v.textContent = num(top); kick.v.textContent = num(best);
    if (me.y > level.len - 6000) over();
  };
}

// ------------------------------------------------------------------ one Egg, alone
export function fight(k: EggKind) {
  audio.unlock(); void keepAwake(true); const b = current()!, world = makeWorld({ seed: newSeed(), diff: Math.min(1, hardness(save.skill, save.runs) * 0.85), egg: k, twist: 'none' }), level = new Level(world), me = makeRacer('me', 'me', b.name, mySkin(), unpackGenome(b.genes));
  // The last stretch before the Egg is always clear: straight to the point.
  const race = new Race({ level, racers: [me], emit: stage.handle }); me.y = level.len - 2500; me.x = me.tx = me.px = level.cx(me.y); me.v = 480; me.rush = 0.8; me.drive = 1; race.t = 0.7; race.started = race.stretch = true;
  stage.begin(race); audio.play(TUNE_OF[world.theme]); show(pauseUi(out, tr('Arrêter le combat', 'Stop the fight'))); let end = 0;
  stage.onTick = (_, dt) => {
    if (me.fin === null) return; if (!end) { ui.replaceChildren(); stage.banner = tr('Percé !', 'You are in!'); } if ((end += dt) < 2.8) return;
    const time = me.fin - me.docked, was = save.eggs[k] ?? 0, rec = was > 0 && time < was, wig = num(race.peak, 1); meetEgg(k); if (!was || rec) save.eggs[k] = time; persist(); done(); audio.play(-1);
    show(screen('veil center', h('div', { class: 'paper mid center' }, eggView(130, k), h('div', { class: 'big pop' }, secs(time)), h('h3', null, bi(EGG_TXT[k].n)), h('p', null, tr(`Jusqu’à ${wig} frétillements par seconde`, `Up to ${wig} wiggles per second`)), rec ? h('span', { class: 'tag y' }, tr(`Record battu de ${secs(was - time)}`, `Best time beaten by ${secs(was - time)}`)) : was > 0 && h('p', { class: 'sm dim' }, tr(`Meilleur temps : ${secs(was)}`, `Best time: ${secs(was)}`))),
      btn(tr('Recommencer', 'Again'), () => fight(k), 'go'), h('div', { class: 'row' }, btn(tr('Entraînement', 'Training'), training, 's'), btn(tr('Accueil', 'Home'), nav.home, 's')))); if (rec) party(60);
  };
}
