// Where creatures are made: hatching an egg, placing a new evolution, touching it up, watching it grow.
import { HOMES, packBody, unpackBody, type Body, type Egg, type Layer } from '../../shared/beast';
import { applyOffer, CLADES, MILESTONES, mutationsAt, packGenome, rollOffers, SLOTS, unpackGenome, type Genome } from '../../shared/genes';
import { hash, mulberry } from '../../shared/rng';
import * as audio from '../audio';
import { ask, close, coin, party, screen, show, stage, toast, ui } from '../app';
import { deal, type Card } from '../beast/deal';
import { drawBody, plainEgg } from '../beast/draw';
import { isLeg, wears } from '../beast/forms';
import { TINTS, type Part } from '../beast/kit';
import { partOf } from '../beast/parts';
import { drawSperm } from '../beast/sperm';
import { beastView, castShadow, frameOf, partView } from '../beast/view';
import { diceName, NAME_MAX, nextTitle, title } from '../beast/words';
import { btn, emblemView, h, live } from '../dom';
import { habitat } from '../draw/habitat';
import { Pen } from '../draw/ink';
import { drawSwimmer } from '../draw/swimmer';
import { bi, tr } from '../i18n';
import { dueLevel, current, keepSafe, levelOf, meet, mutationsDue, newBeast, newSeed, ownsHome, persist, save, type Beast } from '../store';
import { CLADE_NAME, geneDesc, geneName, geneShort, INSTINCT, SLOT_NAME } from '../text';
import { editor } from './editor';
import { formSwitch, framed, shown as onShow, type View } from './forms';
import { syncShelf } from './share';
import { shapes, swatches, tools } from './tools';

/** Price of another set of cards, in nucleotides. */
export const REROLL = 60;
export const starsOf = (p: Part) => h('span', { class: 'stars r' + p.rare, 'aria-label': [tr('commun', 'common'), tr('rare', 'rare'), tr('légendaire', 'legendary')][p.rare - 1] }, '★'.repeat(p.rare));
export const diceView = () => live(30, 30, (c) => { const p = new Pen(c, 4, 0); c.rotate(-0.16); p.shape([[-11, -10], [11, -11], [10, 11], [-11, 10]], { f: '#fff', lw: 2.8 }); for (const [x, y] of [[-5, -5], [5, -5], [0, 0], [-5, 5], [5, 5]]) p.dot(x, y, 2); }, true);
/** Size of the bench: what is left above the drawers. */
const room = (panel: number) => [ui.clientWidth, Math.max(190, ui.clientHeight - panel - stage.safeBot)] as const, TITLE = 62;

/** Places the evolutions waiting for the current creature, one after the other. `leave`: the player would rather do it later. */
export function evolve(then: () => void, leave = then) {
  const b = current(), todo = b?.todo[0]; if (!b || !todo) return then(); audio.play(-1);
  const base = unpackBody(b.pack), level = base.layers.length + 1, [W, H] = room(272);
  let cards: Card[] = [], fresh = new Set<number>(), sel = 0, step = 0, body: Body = base;
  // An evolution always goes to the creature. The other view tells what the sperm makes of it: nothing at all when it comes to legs.
  const view: View = { form: 'creature' }, turn = formSwitch(view), reveal = () => { if (!wears(view.form, layer())) turn.set('creature'); };
  const layer = () => cards[sel].layer, bench = editor(W, H, { view, genome: unpackGenome(b.genes), top: TITLE + stage.safeTop, onMove: () => drawers.sync() });
  const pick = (i: number) => { sel = i; reveal(); body = { ...base, layers: [...base.layers, layer()] }; bench.set(body, base.layers.length); bench.pop(); };
  const roll = () => { fresh = new Set(save.seen); cards = deal(base, todo, fresh); pick(0); };
  roll();
  const drawers = tools({ body: () => body, layer, changed: () => { reveal(); bench.touch(); } }), panel = h('div', { class: 'panel' }), top = h('div', { class: 'row between over-bench' });
  const choose = () => {
    const c = cards[sel]; panel.replaceChildren(
      h('div', { class: 'cards' }, cards.map((x, i) => h('button', { type: 'button', class: `mini r${x.part.rare}` + (i === sel ? ' on' : ''), 'aria-pressed': String(i === sel), 'aria-label': bi(x.part.n), onclick: () => { audio.unlock(); audio.fx.ui(); pick(i); choose(); } }, partView(cards.length > 4 ? 50 : 58, x.part, x.layer, true), !fresh.has(x.part.id) && h('i', null, tr('neuf', 'new'))))),
      h('div', { class: 'about' }, h('h3', null, bi(c.part.n), ' ', starsOf(c.part)), h('p', { class: 'sm' }, bi(c.part.d)), isLeg(c.part) && h('p', { class: 'sm dim' }, tr('Sur la créature seulement, pas en course.', 'On the creature only, not in races.'))),
      h('div', { class: 'row' }, btn([tr('Autres cartes', 'Other cards'), h('small', null, tr(`${REROLL} nucléotides`, `${REROLL} nucleotides`))], () => { save.nuc -= REROLL; meet(cards.map((x) => x.part.id)); todo.roll = (todo.roll ?? 0) + 1; persist(); audio.fx.shuffle(); roll(); draw(); }, 's', { disabled: save.nuc < REROLL }), btn(tr('Je la veux', 'I want it'), () => { step = 1; drawers.refresh(); draw(); }, 'go')));
  };
  const why = todo.egg ? tr('Ovule en or : cartes chanceuses', 'Golden egg: lucky cards') : todo.first && todo.gift ? tr('Victoire et capsule : deux cartes de plus', 'Win and capsule: two more cards') : todo.first ? tr('Victoire : une carte de plus', 'You won: one more card') : todo.gift ? tr('Capsule : une carte rare en plus', 'Capsule: one extra rare card') : tr(`Que va-t-il pousser sur ${b.name} ?`, `What will ${b.name} grow?`);
  const draw = () => {
    top.replaceChildren(h('div', { class: 'grow' }, h('h2', null, tr(`Évolution n° ${level}`, `Evolution no. ${level}`)), h('p', { class: 'sm' }, step ? tr('Glisse, pince et tourne avec deux doigts.', 'Drag, pinch and turn with two fingers.') : why)), step ? '' : coin(save.nuc), close(leave));
    if (step) panel.replaceChildren(drawers.el, h('div', { class: 'row' }, btn(tr('← Cartes', '← Cards'), () => { step = 0; draw(); }, 's back'), btn(tr('C’est parfait !', 'It’s perfect!'), done, 'go'))); else choose();
  };
  const done = () => {
    const c = cards[sel], was = title(level - 1), now = title(level), next = nextTitle(level); b.pack = packBody(body); b.todo.shift(); meet(cards.map((x) => x.part.id)); persist(); syncShelf(); if (level === 3) keepSafe();
    bench.set(unpackBody(b.pack), -1); bench.pop(); audio.fx.graft(); party(level % 10 ? 50 : 110);
    top.replaceChildren(h('div', { class: 'grow' }, h('h2', null, b.name)));
    panel.replaceChildren(h('div', { class: 'about center' }, h('div', { class: 'big pop' }, tr(`Niveau ${level}`, `Level ${level}`)), h('p', null, h('b', null, bi(c.part.n)), '. ', bi(c.part.d)), now !== was ? h('p', null, h('span', { class: 'tag y' }, tr(`Nouveau rang : ${now}`, `New rank: ${now}`))) : next && h('p', { class: 'sm dim' }, tr(`Prochain rang au niveau ${next.at} : ${next.n}`, `Next rank at level ${next.at}: ${next.n}`)), MILESTONES.includes(level) ? h('p', null, h('span', { class: 'tag p' }, tr('Mutation gagnée !', 'You won a mutation!'))) : level < MILESTONES[MILESTONES.length - 1] && h('p', { class: 'sm dim' }, tr(`Prochaine mutation au niveau ${MILESTONES[mutationsAt(level)]}`, `Next mutation at level ${MILESTONES[mutationsAt(level)]}`))),
      b.todo.length ? btn([tr('Évolution suivante', 'Next evolution'), h('small', null, tr(`Encore ${b.todo.length} à poser`, `${b.todo.length} more to place`))], () => evolve(then, leave), 'go') : mutationsDue(b) ? btn(tr('Choisir une mutation', 'Choose a mutation'), () => mutate(b, then, leave), 'go') : btn(tr('Continuer', 'Continue'), then, 'go'));
  };
  draw(); show(screen('solid workshop', h('div', { class: 'stand' }, bench.cv, top, turn.el), panel));
}

// ------------------------------------------------------------------ mutations
/** Genes that work together: what a family awakens from two of them, and more from three. */
export const instincts = (g: Genome) => CLADES.map((c) => ({ c, n: SLOTS.filter((s) => g[s]?.c === c).length })).filter((x) => x.n > 1).map((x) => ({ c: x.c, name: bi(CLADE_NAME[x.c]), text: bi(INSTINCT[x.c][x.n > 2 ? 1 : 0]) }));
export const geneStars = (lv: number) => lv > 1 && h('span', { class: 'stars r2', 'aria-label': tr(`niveau ${lv}`, `level ${lv}`) }, ' ', '★'.repeat(lv));
/** At levels 10, 25 and 50 a creature hands out a mutation, to itself or to any other creature. This one is for good, and only the sperm is changed by it: that is the form shown here. */
export function mutate(from: Beast, then: () => void, leave = then) {
  if (!mutationsDue(from)) return then(); audio.play(-1);
  const level = dueLevel(from), many = save.beasts.length > 1, [W, H] = room(many ? 384 : 290); let to = from, sel = 0, done = false, popped = -9;
  // Same creature, same level, same cards: coming back later changes nothing.
  const deal3 = () => rollOffers(mulberry(hash(`${from.id}:${level}${from.given < 0 ? from.given : ''}`)), unpackGenome(to.genes), 3); let offers = deal3();
  const shown = () => (done || !offers[sel] ? unpackGenome(to.genes) : applyOffer(unpackGenome(to.genes), offers[sel]));
  let back: HTMLCanvasElement | null = null, home = '';
  const cv = live(W, H, (c, t, boil) => {
    if (home !== to.pack) { home = to.pack; back = Object.assign(document.createElement('canvas'), { width: c.canvas.width, height: c.canvas.height }); const x = back.getContext('2d')!; x.scale(c.canvas.width / W, c.canvas.width / W); habitat(x, W, H, unpackBody(to.pack).home, H * 0.94); }
    c.drawImage(back!, -W / 2, -H / 2, W, H); const e = Math.max(0, 1 - (t - popped) / 0.5), z = Math.min(H / 190, W / 130) * (1 + Math.sin(e * 9) * e * 0.12); if (popped < 0 && popped > -9) popped = t;
    c.translate(Math.sin(t * 1.3) * 10, -H * 0.05 + stand); c.scale(z, z); c.fillStyle = 'rgba(255,255,255,.45)'; c.beginPath(); c.arc(0, 4, 34, 0, 7); c.fill();
    drawSwimmer(c, { skin: { pack: to.pack, trail: 0 }, genome: shown(), phase: t * 9, drive: 0.9, lean: Math.sin(t * 1.3 + 1.2) * 0.35, rush: 1, t, boil, big: true });
  }), stand = stage.safeTop / 2 + 12;
  const top = h('div', { class: 'row between over-bench' }), panel = h('div', { class: 'panel' }), pop = () => { popped = -1; };
  const draw = () => {
    top.replaceChildren(h('div', { class: 'grow' }, h('h2', null, tr(`Mutation du niveau ${level}`, `Level ${level} mutation`)), h('p', { class: 'sm' }, tr('Elle change le spermatozoïde, pour toujours.', 'It changes the sperm, for good.'))), close(leave));
    const o = offers[sel], has = instincts(unpackGenome(to.genes)).length, wakes = o ? instincts(shown()) : [];
    panel.replaceChildren(
      many ? h('div', { class: 'strip' }, [from, ...save.beasts.filter((b) => b !== from)].map((b) => h('button', { type: 'button', class: 'chip' + (b === to ? ' on' : ''), 'aria-label': b.name, 'aria-pressed': String(b === to), onclick: () => { audio.fx.ui(); to = b; offers = deal3(); sel = 0; pop(); draw(); } }, beastView(44, 44, () => b.pack, { still: true, pad: 2 })))) : '',
      o ? h('div', { class: 'cards genes' }, offers.map((x, i) => h('button', { type: 'button', class: 'mini' + (i === sel ? ' on' : ''), 'aria-label': geneName(x.c, x.slot), 'aria-pressed': String(i === sel), onclick: () => { audio.unlock(); audio.fx.ui(); sel = i; pop(); draw(); } }, emblemView(48, x.c), h('i', null, bi(SLOT_NAME[x.slot]))))) : '',
      h('div', { class: 'about' }, o ? [h('h3', null, geneName(o.c, o.slot), geneStars(o.lv)), h('p', { class: 'sm' }, geneDesc(o.c, o.slot)), wakes.length > has && h('p', { class: 'sm' }, h('b', null, tr(`Famille ${wakes[wakes.length - 1].name} : `, `${wakes[wakes.length - 1].name} family: `)), wakes[wakes.length - 1].text, '.')] : h('p', null, tr(`${to.name} a déjà toutes les mutations possibles.`, `${to.name} already has every possible mutation.`))),
      btn([tr('Greffer', 'Graft it'), many && h('small', null, tr(`à ${to.name}, niveau ${levelOf(to)}`, `onto ${to.name}, level ${levelOf(to)}`))], graft, 'go', { disabled: !o }));
  };
  const graft = () => {
    const o = offers[sel]; if (!o || done) return; to.genes = packGenome(applyOffer(unpackGenome(to.genes), o)); from.given++; done = true; persist(); syncShelf(); pop(); audio.fx.graft(); party(80); const left = mutationsDue(from);
    top.replaceChildren(h('div', { class: 'grow' }, h('h2', null, to.name)));
    panel.replaceChildren(h('div', { class: 'about center' }, h('div', { class: 'big pop' }, geneName(o.c, o.slot)), h('p', null, h('b', null, geneShort(o.c, o.slot)), tr(', dès la prochaine course.', ', from the next race on.')), !left && from.given > 0 && from.given < MILESTONES.length && h('p', { class: 'sm dim' }, tr(`${from.name} en gagnera une autre au niveau ${MILESTONES[from.given]}`, `${from.name} will win another one at level ${MILESTONES[from.given]}`))),
      left ? btn([tr('Mutation suivante', 'Next mutation'), h('small', null, tr(`Encore ${left} à choisir`, `${left} more to choose`))], () => mutate(from, then, leave), 'go') : btn(tr('Continuer', 'Continue'), then, 'go'));
  };
  draw(); show(screen('solid workshop splice', h('div', { class: 'stand' }, cv, top), panel));
}

// ------------------------------------------------------------------ hatching
/** A fresh egg, a silly name: a new creature starts from nothing. Without `back`, there is no leaving before it hatches: that is for players who have no creature. */
export function newEgg(): Egg { const homes = Array.from({ length: HOMES }, (_, i) => i).filter(ownsHome); return { ...plainEgg(newSeed()), home: homes[Math.floor(Math.random() * homes.length)] }; }
/** `egg`: the one that has just hatched in the opening film. */
export function create(then: () => void, back?: () => void, egg = newEgg()) {
  const tall = ui.clientHeight - stage.safeTop - stage.safeBot, body = (): Body => ({ ...egg, layers: [] });
  const name = h('input', { value: diceName(), maxLength: NAME_MAX, 'aria-label': tr('Nom de la créature', 'Creature’s name'), autocomplete: 'off', spellcheck: false }), forms = h('div', { class: 'tools' }), fill = () => forms.replaceChildren(shapes(egg.shape, egg.col, (i) => { egg.shape = i; }), swatches(egg.col, TINTS.length, (i) => { egg.col = i; forms.firstElementChild?.replaceWith(shapes(egg.shape, i, (k) => { egg.shape = k; })); }));
  fill(); const w = Math.min(ui.clientWidth - 36, 420), hh = Math.max(150, Math.min(300, tall - 500));
  show(screen('solid', h('div', { class: 'row between' }, h('h2', null, tr('Un œuf tout neuf', 'A brand new egg')), back && close(back)),
    h('p', { class: 'sm' }, tr('Il part de zéro. Chaque podium lui ajoutera une évolution, et c’est toi qui la poses.', 'It starts from nothing. Every podium adds one evolution, and you are the one placing it.')),
    framed(w, hh, () => packBody(body()), undefined, 14),
    h('div', { class: 'row' }, name, btn(diceView(), () => { name.value = diceName(); }, 'round s', { 'aria-label': tr('Un autre nom', 'Another name') })), forms, h('div', { class: 'grow' }),
    btn(tr('Éclosion !', 'Hatch it!'), () => { const b = newBeast(name.value.trim().slice(0, NAME_MAX) || diceName(), body()); save.beasts.unshift(b); save.cur = b.id; persist(); syncShelf(); audio.fx.gene(); then(); }, 'go')));
}

// ------------------------------------------------------------------ second thoughts
/** Every layer can be moved, recoloured, hidden or pushed behind, at any time. */
export function retouch(b: Beast, back: () => void) {
  const body = unpackBody(b.pack), [W, H] = room(330); let at = body.layers.length - 1, changed = false, egg = at < 0;
  const view: View = { form: 'creature' }, turn = formSwitch(view), reveal = () => { const l = body.layers[at]; if (l && !wears(view.form, l)) turn.set('creature'); };
  const bench = editor(W, H, { view, genome: unpackGenome(b.genes), top: TITLE + stage.safeTop, onMove: () => { changed = true; drawers?.sync(); }, onPick: (i) => { audio.fx.ui(); choose(i); } });
  const strip = h('div', { class: 'strip layers' }), panel = h('div', { class: 'panel' }), row = h('div', { class: 'pills' }), touched = () => { changed = true; reveal(); bench.touch(); };
  let drawers: ReturnType<typeof tools> | null = null;
  const group = (l: Layer) => (partOf(l.p).cat === 'skin' ? 1 : l.back ? 0 : 2);
  const move = (d: 1 | -1) => { const l = body.layers[at]; let j = at + d; while (body.layers[j] && group(body.layers[j]) !== group(l)) j += d; if (!body.layers[j]) return toast(d > 0 ? tr('C’est déjà tout devant', 'Already in front') : tr('C’est déjà tout au fond', 'Already at the back')); body.layers.splice(at, 1); body.layers.splice(j, 0, l); at = j; changed = true; list(); choose(at); };
  const thumb = (l: Layer, i: number) => h('button', { type: 'button', class: 'chip' + (l.hide ? ' off' : ''), 'aria-label': `${i + 1}. ${bi(partOf(l.p).n)}`, onclick: () => { audio.fx.ui(); choose(i); } }, partView(42, partOf(l.p), l, true), h('i', null, i + 1));
  const list = () => strip.replaceChildren(h('button', { type: 'button', class: 'chip', 'aria-label': tr('L’œuf', 'The egg'), onclick: () => { audio.fx.ui(); choose(-1); } }, beastView(42, 42, () => packBody({ ...body, layers: [] }), { still: true, pad: 2 }), h('i', null, '0')), ...body.layers.map(thumb));
  function choose(i: number) {
    at = i; egg = i < 0; reveal(); bench.set(body, i); strip.querySelectorAll('.chip').forEach((c, k) => c.classList.toggle('on', k === i + 1)); strip.children[i + 1]?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
    if (egg) { row.replaceChildren(h('b', null, tr('L’œuf de départ', 'The original egg'))); drawers = null; panel.replaceChildren(strip, row, h('div', { class: 'tools' }, shapes(body.shape, body.col, (s) => { body.shape = s; touched(); }), swatches(body.col, TINTS.length, (c) => { body.col = c; touched(); }))); return; }
    const l = body.layers[i]; drawers = tools({ body: () => body, layer: () => body.layers[at], changed: () => { touched(); strip.children[at + 1]?.replaceWith(Object.assign(thumb(body.layers[at], at), {})); strip.children[at + 1]?.classList.add('on'); } });
    const pill = (t: string, f: () => void) => h('button', { type: 'button', class: 'pill', onclick: () => { audio.fx.ui(); f(); } }, t);
    row.replaceChildren(h('b', null, bi(partOf(l.p).n)), pill('↓', () => move(-1)), pill('↑', () => move(1)), pill(l.hide ? tr('Montrer', 'Show') : tr('Cacher', 'Hide'), () => { l.hide = !l.hide; touched(); strip.children[at + 1]?.classList.toggle('off', l.hide); choose(at); }));
    row.children[1].setAttribute('aria-label', tr('Vers le fond', 'Send backward')); row.children[2].setAttribute('aria-label', tr('Vers l’avant', 'Bring forward')); panel.replaceChildren(strip, row, drawers.el);
  }
  const keep = () => { b.pack = packBody(body); persist(); syncShelf(); back(); };
  list(); choose(at);
  show(screen('solid workshop', h('div', { class: 'stand' }, bench.cv, h('div', { class: 'row between over-bench' }, h('div', { class: 'grow' }, h('h2', null, tr('Retouches', 'Touch-up')), h('p', { class: 'sm' }, tr('Touche un morceau pour le choisir.', 'Tap a part to select it.'))), btn(tr('Garder', 'Keep'), keep, 's teal'), close(() => (changed ? ask(tr('Jeter les retouches ?', 'Discard the changes?'), tr(`${b.name} retrouvera son allure d’avant.`, `${b.name} will look the way it did before.`), tr('Jeter', 'Discard'), back) : back()))), turn.el), panel));
}

// ------------------------------------------------------------------ family film
/** Grows the creature again from the egg, one race won after the other. */
export function replay(b: { name: string; pack: string; genes?: string }, back: () => void) {
  const body = unpackBody(b.pack), n = body.layers.length, W = ui.clientWidth, H = Math.max(220, ui.clientHeight - 250), gap = Math.max(0.12, Math.min(0.7, 13 / Math.max(1, n)));
  let k = 0, next = 0, seen = 0, born = -9, auto = true, buf: HTMLCanvasElement | null = null, was = -1, drawn = 0; const box = { pad: 12, floor: H * 0.82, top: stage.safeTop }, full = unpackGenome(b.genes ?? ''), frames = { creature: frameOf(body, W, H, box), sperm: frameOf(body, W, H, { ...box, form: 'sperm', genome: full }) }, view: View = { form: onShow.form }, turn = formSwitch(view, () => { was = -1; born = seen; }), label = h('h3', { class: 'center' }), sub = h('p', { class: 'sm center' });
  const bar = h('input', { type: 'range', min: '0', max: String(n), value: '0', 'aria-label': tr('Niveau', 'Level'), oninput: () => { auto = false; again.replaceChildren(tr('Rejouer', 'Replay')); go(Number(bar.value)); } });
  const go = (i: number) => { k = i; bar.value = String(i); label.textContent = tr(`Niveau ${i}`, `Level ${i}`); sub.textContent = i ? bi(partOf(body.layers[i - 1].p).n) : tr('Un œuf, et beaucoup d’espoir', 'An egg, and high hopes'); };
  // Mutations show up one by one, at the levels where a creature wins them.
  const own = SLOTS.filter((s) => full[s]), genomeAt = (i: number): Genome => Object.fromEntries(own.filter((_, j) => i >= Math.min(n, MILESTONES[Math.min(j, MILESTONES.length - 1)])).map((s) => [s, full[s]]));
  const cv = live(W, H, (c, t) => {
    const f = frames[view.form], sperm = view.form === 'sperm'; seen = t; next ||= t + 0.9; if (auto && t > next && k < n) { next = t + gap; go(k + 1); born = t; audio.fx.baby(1 + ((k - 1) % 10)); if (k === n) { party(); again.replaceChildren(tr('Rejouer', 'Replay')); } }
    const d = c.canvas.width / W; if (!buf) { buf = Object.assign(document.createElement('canvas'), { width: c.canvas.width, height: c.canvas.height }); }
    if (was !== k || t - drawn > (sperm ? 0.07 : 0.16)) { was = k; drawn = t; const x = buf.getContext('2d')!; x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, W, H); x.translate(f.x, f.y); x.scale(f.s, f.s); const o = { t, calm: true, upTo: k }; if (sperm) drawSperm(x, body, genomeAt(k), o); else drawBody(x, body, 'creature', o); }
    c.translate(-W / 2, -H / 2); c.drawImage(back0(d), 0, 0, W, H); const e = Math.max(0, 1 - (t - born) / 0.45), p = Math.sin(e * 9) * e * 0.12, gy = f.ground;
    castShadow(c, f, view.form); c.translate(f.x, gy); c.scale(1 + p, 1 - p); c.translate(-f.x, -gy); c.drawImage(buf, 0, 0, W, H);
  });
  let bg: HTMLCanvasElement | null = null; const back0 = (d: number) => { if (!bg) { bg = Object.assign(document.createElement('canvas'), { width: Math.round(W * d), height: Math.round(H * d) }); const x = bg.getContext('2d')!; x.scale(d, d); habitat(x, W, H, body.home, H * 0.82); } return bg; };
  const again = btn(tr('Pause', 'Pause'), () => { if (auto && k < n) { auto = false; again.replaceChildren(tr('Reprendre', 'Resume')); } else { if (k >= n) go(0); auto = true; next = 0; again.replaceChildren(tr('Pause', 'Pause')); } });
  go(0); show(screen('night workshop', h('div', { class: 'stand' }, cv, h('div', { class: 'row between over-bench' }, h('h2', null, b.name), close(back)), turn.el), h('div', { class: 'panel dark' }, label, sub, bar, again)));
}
