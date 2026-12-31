// The story: twelve levels and a bonus race to leaf through with the thumb, one per page, and what each of them teaches before its first race.
// The race itself and its result are those of `solo.ts`.
import * as audio from '../audio';
import { close, keepAwake, nav, screen, show, stage, ui } from '../app';
import { prizes } from '../beast/deal';
import { CAT_TXT } from '../beast/parts';
import { catView } from '../beast/view';
import { btn, h, live } from '../dom';
import { eggView } from '../draw/egg';
import { enterWorld, Pen } from '../draw/ink';
import { renderRace } from '../draw/world';
import { bi, percent, ordinal, tr } from '../i18n';
import { Level } from '../level';
import { makeRacer, Race } from '../race';
import type { Trip } from '../solo';
import { current, maxed, persist, save } from '../store';
import { lessonsFor, LESSONS, makeStory, playable, sight, STORY, type Lesson } from '../story';
import { hostOf, howOf } from '../text';
import { looksAt } from '../world';
import { unpackBody } from '../../shared/beast';
import { mulberry } from '../../shared/rng';
import { icon } from './icons';
import { myGenes, mySkin, play, run } from './solo';

/** « Niveau 4 », or « Course bonus ». */
export const nameOf = (i: number) => (STORY[i].bonus ? tr('Course bonus', 'Bonus race') : tr(`Niveau ${i + 1}`, `Level ${i + 1}`));
/** A finish in any place counts. Older saves can have gaps, so stop at the first unfinished level. */
function lastOpen() {
  let i = 0;
  while (save.feats[i].place > 0 && playable(i + 1)) i++;
  return i;
}
/** One draw for all open levels. The newest level gets first pick of missing basics. */
const storyPrizes = (last: number) => prizes(unpackBody(current()!.pack), mulberry(save.seed), last + 1).reverse();

/** Use the same draw as the level cards, keeping a separate seed for each race. */
export function storyTrip(i: number): Trip {
  const last = lastOpen(); if (!playable(i) || i > last) throw new Error(`level ${i + 1} is locked`);
  const seed = (save.seed + i * 7919) >>> 0;
  return { world: makeStory(i, seed), hard: 0, stars: i < 3 ? 1 : i < 7 ? 2 : 3, prize: storyPrizes(last)[i], level: 2 + i * 3 };
}
/** A race is over: what it adds to the record of its level. Finishing turns the page. */
export function storyBack(i: number, race: Race) {
  const f = save.feats[i], me = race.me, L = race.level.len; f.ways = (f.ways ?? 0) | race.ways; f.far = Math.max(f.far, me.fin !== null ? 100 : Math.min(99, Math.floor(90 * Math.max(0, Math.min(1, me.y / L)) + 10 * me.dig)));
  page = i;
  if (me.fin !== null) {
    const firstFinish = !f.place;
    f.place = Math.min(f.place || 99, me.rank); f.time = Math.min(f.time || 1e9, me.fin);
    page = firstFinish ? lastOpen() : Math.min(i + 1, lastOpen());
  }
}

// ------------------------------------------------------------------ pictures
/** Lessons that need a step back to be understood. */
const WIDE: Lesson[] = ['chase', 'worm', 'fork', 'dark', 'folk', 'giant', 'drift', 'pane', 'double'];
/** A spot on the real track, seen from close by, with the creature coming up to it. */
function closeUp(w: number, hh: number, i: number, k: Lesson, zoom = 1) {
  return live(w, hh, (c) => {
    const L = new Level(makeStory(i, 1)), wide = WIDE.includes(k), back = wide ? 150 : 96, me = makeRacer('me', 'me', '', mySkin(), myGenes()), race = new Race({ level: L, racers: [me] }), old = stage.race?.level.world.look.id; let [x, y] = sight(L, k) ?? [L.cx(2000), 2000], S = w / (wide ? 440 : 290);
    // A few things need company: the split itself, eyes in the dark, a giant going the right way.
    if (k === 'fork') { const nose = L.holes.filter((q) => !q.islet && q.y0 > L.forks[0].y).sort((a, b) => a.y0 - b.y0)[0]; if (nose) { x = nose.lo[0]; y = nose.y0 + 430; S = w / 760; } }
    if (k === 'dark') { const z = L.zones.find((q) => q.k === 'dark')!, e = L.ents.filter((q) => (q.k === 'spike' || q.k === 'bact') && q.y > z.y0 + 300 && q.y < z.y1 - 300).sort((a, b) => a.y - b.y)[0]; if (e) [x, y] = [e.x, e.y]; }
    race.t = 1; race.started = true; if (k === 'giant') { let far = 1e9; L.traffic(y - 700, y + 1500, race.t, (q) => { if (q.k === 'giant' && q.v > 0 && Math.abs(q.y - y) < far) { far = Math.abs(q.y - y); x = q.x; y = q.y; } }); y = Math.round(y); }
    me.y = y - back; me.x = k === 'giant' || k === 'juggle' || k === 'pipe' ? x : L.cx(me.y) * 0.35 + x * 0.65; let camX = wide ? L.cx(y) * 0.4 + x * 0.6 : x * 0.8 + me.x * 0.2, camY = y - 32;
    if (k === 'double') { const m = L.cx(me.y); me.x = m + 80; Object.assign(race.stunts!.twin, { on: true, x: m - 80, y: me.y, since: 5 }); camX = m; camY = me.y + 30; S = w / 340; }
    if (k === 'chase') { race.stunts!.fish = { x: me.x, y: me.y - 175, v: 0, bite: 0, full: 0, gone: 0, t: 3, lunge: 3, snack: 0, near: false }; camX = me.x; camY = me.y - 95; }
    // Nobody leads here: no crown in the way.
    me.tx = me.px = me.x; race.order = [];
    enterWorld(L.world.look.id); c.translate(-w / 2, -hh / 2); renderRace(c, race, { W: w, H: hh, S: S * zoom, camX, camY, boil: 0, t: 1, anchor: 0.5, fat: 1.35 }); if (old) enterWorld(old);
  }, true);
}

// ------------------------------------------------------------------ the pages
/** The page last looked at. At first, the newest open level. */
let page = -1;
const GRADES = [{ n: ['Facile', 'Easy'], f: '#3ed6b0' }, { n: ['Corsé', 'Spicy'], f: '#ffc93c' }, { n: ['Difficile', 'Hard'], f: '#ff7aa8' }, { n: ['Extrême', 'Extreme'], f: '#ff5d5d' }] as const;
const grade = (i: number) => (i < 3 ? 0 : i < 7 ? 1 : i < 10 ? 2 : 3);
/** The mood of a level, from a smile to a pair of horns. */
const face = (g: number, size: number) => live(size, size, (c) => {
  c.scale(size / 44, size / 44); const p = new Pen(c, 5, 0), W = '#fff';
  if (g === 3) for (const s of [-1, 1]) p.poly([[s * 6, -12], [s * 17, -20], [s * 15, -5]], { f: '#ffc93c', lw: 2.6 });
  p.blob(0, 1, 16, 15.5, { f: GRADES[g].f, lw: 3 });
  for (const s of [-1, 1]) { p.blob(s * 6, -2, 4.2, 4.8, { f: W, lw: 2 }); p.dot(s * 5.4, -1.4, 1.9); if (g > 0) p.line([[s * 11, g === 1 ? -8 : -10], [s * 2.5, g === 1 ? -7.5 : -5.5]], 2.8); }
  if (g === 0) p.line([[-6, 7], [0, 11], [6, 7]], 2.6); else if (g === 1) p.line([[-5, 9], [1, 9.5], [6, 7]], 2.6); else { p.poly([[-7, 6], [7, 6], [6, 12], [-6, 12]], { f: W, lw: 2.2 }); for (const x of [-2.4, 2.4]) p.line([[x, 6.4], [x, 11.6]], 1.6); }
}, true);
const stars = (n: number) => h('span', { class: 'medals', role: 'img', 'aria-label': tr(`${n} étoiles sur 3`, `${n} ${n === 1 ? 'star' : 'stars'} out of 3`) }, [0, 1, 2].map((k) => h('i', { class: k < n ? 'on' : '' }, '★')));
const clock = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;

/** Paths of the forks: how many have been explored, out of how many. Counted once per level. */
const total: number[] = [];
function pathsOf(i: number) { const n = total[i] ??= new Level(makeStory(i, 1)).ways; let k = 0; for (let b = save.feats[i].ways ?? 0; b; b >>>= 1) k += b & 1; return n > 0 && h('small', null, tr(`${k}/${n} chemins`, `${k}/${n} ${n === 1 ? 'path' : 'paths'}`)); }
export function chapters() {
  stage.onTick = stage.onEvent = null; stage.banner = ''; stage.paused = false; void keepAwake(false); audio.play(-1);
  const last = lastOpen(), rewards = storyPrizes(last);
  if (page < 0) page = last;
  const drawn = new Set<number>(); let at = -1, w = 0, hh = 0, dragged = false;
  const slots = STORY.map(() => h('div', { class: 'view' })), pages = STORY.map((c, i) => {
    const f = save.feats[i], prize = rewards[i], ok = i <= last, g = GRADES[grade(i)];
    const status = c.locked ? tr('Bientôt', 'Coming soon') : tr('Verrouillé', 'Locked');
    const hint = c.locked ? tr('Niveau en préparation', 'Level in progress') : tr(`Termine le niveau ${i}`, `Finish level ${i}`);
    return h('div', { class: 'page', 'data-level': i + 1 }, h('button', { type: 'button', class: 'level' + (ok ? '' : ' shut'), 'aria-disabled': !ok && 'true', onclick: () => { if (dragged) return; if (i !== at) return turn(i); launch(); } },
      h('span', { class: 'num' }, c.bonus ? '★' : i + 1), slots[i], h('span', { class: 'grade', style: `background:${ok ? g.f : '#cfc6d8'}` }, ok && face(grade(i), 34), ok ? bi(g.n) : status),
      h('b', { class: 'name' }, ok ? bi(c.name) : hint), ok && h('span', { class: 'line' }, bi(c.line)),
      ok && h('span', { class: 'bar', role: 'img', 'aria-label': tr(`${f.far} % parcourus`, `${f.far}% covered`) }, h('i', { style: `width:${f.far}%` }), h('em', null, percent(f.far))),
      ok && h('span', { class: 'done' }, stars(f.place ? Math.max(0, 4 - f.place) : 0), h('small', null, f.place ? [ordinal(f.place), f.fly ? `${Math.round(f.fly)} m` : f.time ? clock(f.time) : ''].filter(Boolean).join(', ') : f.met ? tr('Pas encore fini', 'Not finished yet') : tr('Jamais couru', 'Never raced')), f.met && pathsOf(i)),
      ok && h('span', { class: 'loot' }, c.bare ? h('span', null, h('b', null, '???'), tr('Arrivée inconnue', 'Unknown finish')) : h('span', null, eggView(34, c.egg, c.host?.soft), bi(hostOf({ egg: c.egg, story: c }).n)), !maxed(current()!) && h('span', null, catView(34, prize), bi(CAT_TXT[prize].n)))));
  });
  const track = h('div', { class: 'track' }, pages), reel = h('div', { class: 'reel' }, track);
  const dots = STORY.map((_, i) => {
    const place = save.feats[i].place, state = i > last ? ' shut' : place > 0 && place <= 3 ? ' won' : '';
    const label = nameOf(i) + (i > last ? tr(', verrouillé', ', locked') : '');
    return h('button', { type: 'button', class: 'dot' + state, 'aria-label': label, onclick: () => turn(i) });
  });
  const prev = btn(icon('back', 24), () => turn(at - 1), 'round s', { 'aria-label': tr('Niveau précédent', 'Previous level') }), next = btn(icon('next', 24), () => turn(at + 1), 'round s', { 'aria-label': tr('Niveau suivant', 'Next level') });
  const go = btn(tr('En piste !', 'Let’s race!'), () => launch(), 'go'), learn = btn(tr('Les nouveautés', 'What’s new'), () => briefing(at), 's');
  const box = screen('levels', h('div', { class: 'row between' }, h('h2', null, tr('Scénario', 'Story')), close(nav.home)), reel, h('div', { class: 'row between flip' }, prev, h('div', { class: 'dots' }, dots), next), go, h('div', { class: 'row' }, learn, btn(tr('Courses libres', 'Free races'), () => play([], true), 's')));
  const launch = () => { audio.unlock(); if (at > last) return audio.fx.bump(); audio.fx.ui(); enter(at); };
  const turn = (i: number) => { settle(Math.max(0, Math.min(STORY.length - 1, i))); place(0); }, place = (dx: number) => { track.style.transform = `translateX(calc(${-100 * at}% + ${dx - at * 12}px))`; };
  /** The place takes the colours of the level in front, and only the pages about to be seen get their picture. */
  const settle = (i: number) => {
    if (i === at) return; const first = at < 0; at = page = i; const ok = i <= last, { theme, dress = theme } = STORY[i], l = looksAt(dress)[0]; if (!first) audio.fx.ui();
    box.style.setProperty('--bg', ok ? l.bg : '#2c1a54'); box.style.setProperty('--dot', ok ? l.bg2 : '#3b2670'); box.classList.toggle('dusk', !ok || l.dark);
    dots.forEach((d, k) => d.classList.toggle('on', k === i));
    pages.forEach((p, k) => { p.classList.toggle('front', k === i); (p.firstChild as HTMLButtonElement).tabIndex = k === i ? 0 : -1; });
    prev.disabled = i === 0; next.disabled = i === STORY.length - 1; go.disabled = learn.disabled = !ok;
    preview(i);
  };
  const preview = (i: number) => {
    for (const k of [i, i + 1, i - 1]) if (slots[k] && k <= last && !drawn.has(k)) { drawn.add(k); slots[k].append(closeUp(w, hh, k, STORY[k].poster, w / 118 > 2 ? 0.62 : 0.8)); }
  };
  // The cards follow the finger, and a short flick is enough to turn one page.
  let from: { id: number; x: number; t: number } | null = null;
  reel.addEventListener('pointerdown', (e) => { if (from) return; from = { id: e.pointerId, x: e.clientX, t: e.timeStamp }; dragged = false; });
  reel.addEventListener('pointermove', (e) => {
    if (e.pointerId !== from?.id) return; const dx = e.clientX - from.x; if (!dragged && Math.abs(dx) < 8) return;
    if (!dragged) { dragged = true; reel.setPointerCapture(e.pointerId); track.classList.add('held'); } const end = dx > 0 ? at === 0 : at === STORY.length - 1; place(end ? dx * 0.3 : dx);
  });
  const drop = (e: PointerEvent) => {
    if (e.pointerId !== from?.id) return; const dx = e.clientX - from.x, quick = e.timeStamp - from.t < 260; from = null; if (!dragged) return; track.classList.remove('held');
    turn(e.type === 'pointerup' && Math.abs(dx) > (quick ? 20 : 40) ? at - Math.sign(dx) : at); setTimeout(() => { dragged = false; }, 60);
  };
  reel.addEventListener('pointerup', drop); reel.addEventListener('pointercancel', drop);
  box.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); turn(at + (e.key === 'ArrowLeft' ? -1 : 1)); } });
  // Leave the tallest caption enough room, even after rotating the phone.
  const fit = () => {
    const labels = Math.max(...pages.map((p, i) => p.offsetHeight - slots[i].offsetHeight));
    reel.style.minHeight = `${labels + 56}px`;
    const width = ui.clientWidth - 78, height = Math.min(300, reel.clientHeight - labels - 20);
    if (w === width && hh === height) return;
    w = width; hh = height; drawn.clear();
    slots.forEach((s, i) => { s.style.height = `${hh + 6}px`; if (i <= last) s.replaceChildren(); });
    if (at >= 0) preview(at);
  };
  const start = page; show(box); fit(); turn(start);
  slots.forEach((s, i) => { if (i > last) s.append(h('b', { class: 'big' }, '?')); });
  const observer = new ResizeObserver(() => box.isConnected ? fit() : observer.disconnect());
  observer.observe(box);
}
/** The first time, the level is explained. After that, straight to the start line. */
const enter = (i: number) => { if (lessonsFor(i, save.feats[i].met).length) briefing(i); else start(i); };
function start(i: number) { const trip = storyTrip(i); save.feats[i].met = true; persist(); run(trip); }

/** Everything new in a level, shown where it stands on its track, then the Egg that waits at the end. */
export function briefing(i: number) {
  if (!playable(i) || i > lastOpen()) return;
  const c = STORY[i], w = Math.min(132, ui.clientWidth * 0.32), hh = Math.min(132, Math.max(78, (ui.clientHeight - 410) / 3.3)); void keepAwake(false);
  show(screen('solid', h('div', { class: 'row between' }, h('h2', null, bi(c.name)), close(chapters)), h('p', { class: 'sm' }, h('span', { class: 'tag y' }, nameOf(i)), ' ', bi(c.line)),
    h('div', { class: 'trips' }, c.news.map((k) => h('div', { class: 'trip', style: 'cursor:default', 'data-lesson': k }, h('div', { class: 'peek' }, closeUp(w, hh, i, k)), h('div', { class: 'grow' }, h('b', null, bi(LESSONS[k].n)), h('p', { style: 'font-size:15px' }, bi(LESSONS[k].d)))))),
    h('div', { class: 'row', style: 'text-align:left' }, c.bare ? h('b', { class: 'big' }, '?') : eggView(58, c.egg, c.host?.soft), h('p', { class: 'sm' }, h('b', null, c.bare ? tr('Pas d’Ovule en vue', 'No Egg in sight') : bi(hostOf({ egg: c.egg, story: c }).n)), h('br', null), howOf(makeStory(i, 1)))),
    h('div', { class: 'grow' }), btn(tr('En piste !', 'Let’s race!'), () => start(i), 'go')));
}
