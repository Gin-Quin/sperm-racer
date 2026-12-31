// The showcase: shelves of creatures, the card of each one, and the atlas of everything that can grow.
import { MAX_LEVEL, packBody, unpackBody, type Exhibit, type Shelf } from '../../shared/beast';
import { MILESTONES, SLOTS, unpackGenome } from '../../shared/genes';
import * as audio from '../audio';
import { ask, close, dialog, head, nav, screen, show, stage, toast, ui } from '../app';
import { address } from '../back';
import { CATS, type Cat, type Part } from '../beast/kit';
import { CAT_TXT, ofCat, PARTS } from '../beast/parts';
import { beastView, catView, drawPart } from '../beast/view';
import { NAME_MAX, nextTitle, species, stars, title } from '../beast/words';
import { btn, emblemView, h, live } from '../dom';
import { habitat } from '../draw/habitat';
import { bi, de, getLang, tr } from '../i18n';
import { current, levelOf, mutationsDue, ownsHome, persist, save, type Beast } from '../store';
import { geneDesc, geneName } from '../text';
import { CIRCUIT_THEME, COINS, LOOKS, PLACES } from '../world';
import { formSwitch, shown } from './forms';
import { ibtn } from './icons';
import { shareBeast, shareShelf, syncShelf } from './share';
import { statsOf } from './stats';
import { trails } from './trail';
import { create, evolve, geneStars, instincts, lastGift, mutate, replay, retouch, starsOf, topGift } from './workshop';

/** The form chosen on the switch, with the mutations that only the sperm shows. */
const faceOf = (b: { genes?: string }) => ({ form: () => shown.form, genes: () => b.genes });
const many = (n: number, one: string, more: string) => `${n} ${n === 1 || (n === 0 && getLang() === 'fr') ? one : more}`;
/** A glass case with its nameplate. */
function showcaseOf(b: { name: string; pack: string; genes?: string }, tap: () => void, tag?: string) {
  const w = Math.min(200, (ui.clientWidth - 48) / 2);
  return h('button', { type: 'button', class: 'case', onclick: () => { audio.unlock(); audio.fx.ui(); tap(); } },
    h('div', { class: 'window' }, beastView(w, w * 1.02, () => b.pack, { home: true, still: true, pad: 8, top: tag && shown.form === 'sperm' ? 30 : 0, ...faceOf(b) }), tag && h('span', { class: 'tag y' }, tag)),
    h('div', { class: b.name.length > 8 ? 'plate long' : 'plate' }, h('b', null, b.name), h('small', null, tr(`niveau ${levelOf(b)}`, `level ${levelOf(b)}`))));
}

let tab: 'beasts' | 'atlas' = 'beasts', drawer: Cat = 'eyes';
export function showcase() {
  audio.play(-1); const seen = save.seen.length, go = (t: typeof tab) => () => { tab = t; showcase(); };
  const list = [...save.beasts].sort((a, b) => Number(b.id === save.cur) - Number(a.id === save.cur) || b.pack.length - a.pack.length);
  show(screen('solid', head(tr('La vitrine', 'Showcase'), nav.home, tab === 'beasts' && list.length > 0 && formSwitch(shown, showcase).el), h('div', { class: 'tabs t2' }, btn(many(list.length, tr('créature', 'creature'), tr('créatures', 'creatures')), go('beasts'), 's' + (tab === 'beasts' ? ' pink' : '')), btn(`Atlas ${seen}/${PARTS.length}`, go('atlas'), 's' + (tab === 'atlas' ? ' pink' : ''))),
    tab === 'atlas' ? atlas() : [
      list.length ? h('div', { class: 'cases' }, list.map((b) => showcaseOf(b, () => sheet(b), b.todo.length ? `+${b.todo.length}` : mutationsDue(b) ? tr('mutation !', 'mutation!') : b.id === save.cur && list.length > 1 ? tr('en course', 'racing') : undefined))) : h('p', { class: 'center' }, tr('Les étagères sont vides. Il leur faut un premier œuf.', 'Nothing here yet. Time to hatch your first egg!')),
      h('div', { class: 'grow' }), h('div', { class: 'foot' }, h('div', { class: 'row' }, ibtn('egg', tr('Nouvel œuf', 'New egg'), () => create(showcase, showcase), 'go'), list.length > 0 && ibtn('share', tr('Partager', 'Share'), () => shareShelf(showcase, shown.form), 'teal')))]));
}

// ------------------------------------------------------------------ one creature
function plaque(b: Exhibit & { races?: number }) {
  const body = unpackBody(b.pack), n = levelOf(b), next = nextTitle(n), big = stars(body).slice(0, 3), genes = unpackGenome(b.genes ?? ''), own = SLOTS.filter((s) => genes[s]), soon = b.races !== undefined && MILESTONES.slice(own.length).find((m) => m > n), day = new Date(b.born).toLocaleDateString(tr('fr-FR', 'en-GB'), { day: 'numeric', month: 'long', year: 'numeric' });
  return h('div', { class: 'paper' }, h('div', { class: 'row between' }, h('div', { class: 'grow' }, h('h2', null, b.name), h('p', { class: 'latin' }, species(body))), h('div', { class: 'badge' }, h('small', null, tr('niveau', 'level')), n)),
    h('p', { class: 'sm' }, h('b', null, title(n)), next ? tr(` · ${next.n} au niveau ${next.at}`, ` · ${next.n} at level ${next.at}`) : ''),
    next && h('div', { class: 'meter' }, h('i', { style: `width:${Math.max(4, Math.round((n / next.at) * 100))}%` })),
    h('p', { class: 'sm' }, [b.races !== undefined && many(b.races, tr('course', 'race'), tr('courses', 'races')), many(b.wins, tr('podium', 'podium'), 'podiums'), many(b.firsts, tr('victoire', 'win'), tr('victoires', 'wins'))].filter(Boolean).join(', ') + '.'),
    big.length > 0 && h('ul', { class: 'traits' }, big.map((p) => h('li', null, h('b', null, bi(p.n)), ' ', starsOf(p), h('br', null), bi(p.d)))),
    (own.length > 0 || soon) && h('div', { class: 'genome' }, h('h3', null, tr('Mutations du spermatozoïde', 'Sperm mutations')), own.map((s) => { const g = genes[s]!; return h('div', { class: 'gene' }, emblemView(42, g.c), h('p', { class: 'sm' }, h('b', null, geneName(g.c, s)), geneStars(g.lv), h('br', null), geneDesc(g.c, s))); }), instincts(genes).map((x) => h('p', { class: 'sm' }, h('b', null, tr(`Famille ${x.name} : `, `${x.name} family: `)), x.text, '.')), soon ? h('p', { class: 'sm dim' }, tr(`Une mutation à choisir au niveau ${soon}.`, `Choose a mutation at level ${soon}.`)) : n >= MAX_LEVEL ? h('p', { class: 'sm' }, h('b', null, tr('Niveau maximum. ', 'Max level. ')), topGift()) : own.length === SLOTS.length && b.races !== undefined && h('p', { class: 'sm dim' }, lastGift(), '.')),
    h('p', { class: 'sm dim' }, tr(`Éclos le ${day}`, `Hatched on ${day}`)));
}
const portraitOf = (b: { pack: string; genes?: string }, k = 0.46) => { const w = ui.clientWidth; return beastView(w, Math.max(230, Math.min(460, ui.clientHeight * k)) + stage.safeTop * 0.7, () => b.pack, { home: true, pad: 16, top: stage.safeTop, ...faceOf(b) }); };

/** The card of one of the player's own creatures. */
export function sheet(b: Beast) {
  audio.play(-1); const back = () => sheet(b), busy = b.todo.length > 0 || mutationsDue(b) > 0;
  show(screen('solid sheet', h('div', { class: 'stand' }, portraitOf(b), h('div', { class: 'row between over-bench' }, formSwitch(shown).el, close(showcase))), h('div', { class: 'inner' },
    b.todo.length > 0 && ibtn('plus', tr(`Poser l’évolution n° ${levelOf(b) + 1}`, `Place evolution #${levelOf(b) + 1}`), () => { save.cur = b.id; persist(); evolve(back); }, 'go'),
    !b.todo.length && mutationsDue(b) > 0 && ibtn('gene', tr('Choisir une mutation', 'Choose a mutation'), () => mutate(b, back), 'go'),
    ibtn('run', tr(`Courir avec ${b.name}`, `Race with ${b.name}`), () => { save.cur = b.id; persist(); nav.home(); }, busy ? '' : 'go'),
    h('div', { class: 'grid2' }, ibtn('brush', tr('Retoucher', 'Touch up'), () => retouch(b, back), 's'), ibtn('trail', tr('Traînée', 'Trail'), () => trails(b, back), 's'), ibtn('scene', tr('Décor', 'Habitat'), () => homes(b, back), 's'), ibtn('label', tr('Renommer', 'Rename'), () => rename(b, back), 's'), ibtn('film', tr('Son évolution', 'Evolution'), () => replay(b, back), 's', { disabled: !levelOf(b) }), ibtn('share', tr('Partager', 'Share'), () => shareBeast(b, shown.form), 's teal')),
    plaque(b), statsOf(b), ibtn('free', tr('Relâcher', 'Set free'), () => ask(tr(`Relâcher ${b.name} ?`, `Set ${b.name} free?`), tr(`${b.name} quittera la vitrine pour toujours, avec ${many(levelOf(b), 'évolution', 'évolutions')}.`, `${b.name} will leave the showcase for good, along with ${many(levelOf(b), 'evolution', 'evolutions')}.`), tr('Adieu', 'Farewell'), () => { save.beasts = save.beasts.filter((x) => x !== b); if (save.cur === b.id) save.cur = save.beasts[0]?.id ?? ''; persist(); syncShelf(); showcase(); }), 's'))));
}
function rename(b: Beast, back: () => void) {
  const i = h('input', { value: b.name, maxLength: NAME_MAX, 'aria-label': tr('Nom de la créature', 'Creature’s name'), autocomplete: 'off', spellcheck: false });
  const shut = dialog(h('h2', null, tr('Nouveau nom', 'New name')), i, btn(tr('Baptiser', 'Save name'), () => { const n = i.value.trim(); if (n) { b.name = n; persist(); syncShelf(); } shut(); back(); }, 'go'), btn(tr('Annuler', 'Cancel'), () => shut(), 's')); i.focus();
}
/** Habitats are unlocked by finishing on the podium there. */
function homes(b: Beast, back: () => void) {
  const body = unpackBody(b.pack), box = h('div', { class: 'homes' });
  LOOKS.forEach((_, i) => { for (const k of [0, 1]) { const id = i * 2 + k, own = ownsHome(id), on = body.home === id, cv = live(88, 66, (c) => { c.translate(-44, -33); habitat(c, 88, 66, id, 50); if (!own) { c.fillStyle = 'rgba(32,18,63,.72)'; c.fillRect(0, 0, 88, 66); } }, true); box.append(h('button', { type: 'button', class: 'spot' + (on ? ' on' : '') + (own ? '' : ' lock'), 'aria-label': bi(PLACES[i][0]), 'aria-pressed': String(on), onclick: () => { if (!own) { audio.fx.bump(); return toast(i >= CIRCUIT_THEME ? (k ? tr(`À gagner : les ${COINS} pièces cachées dans « ${bi(PLACES[i][0])} »`, `Unlock it by finding the ${COINS} coins hidden in “${bi(PLACES[i][0])}”`) : tr(`À gagner : un podium dans « ${bi(PLACES[i][0])} »`, `Finish on the podium in “${bi(PLACES[i][0])}”`)) : tr(`À gagner : un podium dans « ${bi(PLACES[i][0])} » ou son voisinage`, `Finish on the podium in “${bi(PLACES[i][0])}” or a nearby track`)); } audio.fx.ui(); b.pack = setHome(b.pack, id); persist(); syncShelf(); shut(); back(); } }, cv, !own && h('b', null, '?'))); } });
  const shut = dialog(h('h2', null, tr('Changer de décor', 'Change habitat')), h('p', { class: 'sm' }, tr('Chaque lieu où tu montes sur un podium entre dans la collection.', 'Finish on the podium to add that track’s habitat to your collection.')), box, btn(tr('Fermer', 'Close'), () => shut(), 's'));
}
const setHome = (pack: string, home: number) => packBody({ ...unpackBody(pack), home });

// ------------------------------------------------------------------ atlas
const shade = (p: Part, size: number) => live(size, size, (c) => { drawPart(c, p, { v: 0, c: p.tints[0] ?? 2 }, size, 1.3, 0); c.globalCompositeOperation = 'source-in'; c.fillStyle = 'rgba(32,18,63,.26)'; c.fillRect(-size, -size, size * 2, size * 2); c.globalCompositeOperation = 'source-over'; }, true);
function atlas() {
  const seen = new Set(save.seen), list = ofCat(drawer), n = list.filter((p) => seen.has(p.id)).length;
  return [h('div', { class: 'strip' }, CATS.map((k) => h('button', { type: 'button', class: 'chip' + (k === drawer ? ' on' : ''), 'aria-label': bi(CAT_TXT[k].n), 'aria-pressed': String(k === drawer), onclick: () => { audio.fx.ui(); drawer = k; showcase(); } }, catView(46, k)))),
    h('div', { class: 'row between' }, h('h3', null, bi(CAT_TXT[drawer].n)), h('span', { class: 'tag' }, `${n} / ${list.length}`)),
    h('div', { class: 'atlas' }, list.map((p) => { const ok = seen.has(p.id); return h('button', { type: 'button', class: ok ? '' : 'lock', 'aria-label': ok ? bi(p.n) : '?', onclick: () => { audio.fx.ui(); if (!ok) return toast(tr('Encore inconnu. Gagne des évolutions !', 'Still a mystery. Earn more evolutions!')); const shut = dialog(live(170, 170, (c, t, boil) => drawPart(c, p, { v: Math.floor(t / 1.2) % 8, c: p.tints[0] ?? Math.floor(t / 1.2) % 12 }, 170, t, boil)), h('h2', null, bi(p.n)), h('p', null, starsOf(p)), h('p', null, bi(p.d)), btn('OK', () => shut(), 's')); } }, ok ? live(76, 76, (c) => drawPart(c, p, { v: 0, c: p.tints[0] ?? (p.id * 5) % 12 }, 76, 1.3, 0), true) : shade(p, 76), h('small', null, ok ? bi(p.n) : '?')); })),
    h('p', { class: 'sm dim center' }, tr('Les pièces rencontrées à l’atelier s’affichent ici.', 'Every part you’ve seen in the workshop appears here.'))];
}

// ------------------------------------------------------------------ somebody else's
/** Opened from a link: look around, then challenge them or start your own. */
export async function visit(id: string, beast?: string) {
  show(screen('solid center', h('div', { class: 'mid' }, h('h2', null, tr('On allume la vitrine…', 'Switching the lights on…')))));
  let s: Shelf | null = null, gone = false; try { const r = await fetch('/api/shelf/' + id); if (r.ok) s = (await r.json()) as Shelf; else gone = r.status === 404; } catch { /* offline */ }
  if (!s || !s.beasts.length) return show(screen('solid center', h('div', { class: 'mid paper' }, h('h2', null, gone || s ? tr('Vitrine vide', 'Empty showcase') : tr('Pas de réseau', 'No connection')), h('p', null, gone || s ? tr('Quelqu’un l’a refermée, ou ses créatures se sont échappées.', 'Somebody closed it, or the creatures have escaped.') : tr('La vitrine n’a pas répondu.', 'Couldn’t load the showcase.')), !gone && !s && btn(tr('Réessayer', 'Try again'), () => void visit(id, beast), 'go'), btn(tr('Accueil', 'Home'), nav.home, gone || s ? 'go' : 's'))));
  s.owner ||= tr('Quelqu’un', 'Someone');
  const shelf = s, one = beast && shelf.beasts.find((b) => b.id === beast); if (one) guest(shelf, one); else shelves(shelf);
}
const duel = (s: Shelf, first?: Exhibit) => { const l = [...s.beasts].sort((a, b) => Number(b === first) - Number(a === first) || b.pack.length - a.pack.length).slice(0, 9); nav.play(l.map((b) => ({ name: b.name, pack: b.pack, genes: b.genes }))); };
const mine = () => btn(save.beasts.length ? tr('Mes créatures', 'My creatures') : tr('Créer la mienne', 'Make my own'), () => { address('/'); if (save.beasts.length) showcase(); else nav.play(); }, 'teal');
function shelves(s: Shelf) {
  const lv = s.beasts.reduce((a, b) => a + levelOf(b), 0);
  show(screen('solid', h('div', { class: 'row between' }, h('h2', null, tr(`La vitrine ${de(s.owner)}`, `${s.owner}’s showcase`)), close(nav.home)), h('div', { class: 'row between' }, h('p', null, `${many(s.beasts.length, tr('créature', 'creature'), tr('créatures', 'creatures'))}, ${many(lv, tr('évolution', 'evolution'), tr('évolutions', 'evolutions'))}.`), formSwitch(shown, () => shelves(s)).el),
    h('div', { class: 'cases' }, s.beasts.map((b) => showcaseOf(b, () => guest(s, b)))), h('div', { class: 'grow' }), h('div', { class: 'foot' }, h('div', { class: 'row' }, btn(tr('Les défier', 'Challenge them'), () => duel(s), 'go'), mine()))));
}
function guest(s: Shelf, b: Exhibit) {
  show(screen('solid sheet', h('div', { class: 'stand' }, portraitOf(b), h('div', { class: 'row between over-bench' }, formSwitch(shown).el, close(nav.home))), h('div', { class: 'inner' },
    h('p', { class: 'center sm' }, tr(`Une créature ${de(s.owner)}`, `One of ${s.owner}’s creatures`)), ibtn('run', tr(`Défier ${b.name}`, `Challenge ${b.name}`), () => duel(s, b), 'go'),
    h('div', { class: 'grid2' }, ibtn('film', tr('Son évolution', 'Evolution'), () => replay(b, () => guest(s, b)), 's', { disabled: b.pack.length <= 8 }), ibtn('shelf', tr('Toute la vitrine', 'View showcase'), () => shelves(s), 's')), plaque(b), statsOf(b), mine())));
}
