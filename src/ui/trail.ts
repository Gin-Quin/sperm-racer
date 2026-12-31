// What one creature leaves behind it: a colour of its own, for free, and a shape, which nucleotides buy once for the whole collection.
import { unpackGenome } from '../../shared/genes';
import * as audio from '../audio';
import { close, coin, screen, show, toast, ui } from '../app';
import { TINTS } from '../beast/kit';
import { h, live } from '../dom';
import { drawSwimmer } from '../draw/swimmer';
import { colourOf, drawTrail, shapeOf, trailOf, TRAILS } from '../draw/trail';
import { tr } from '../i18n';
import { ownsTrail, persist, save, TRAIL_PRICES, type Beast } from '../store';
import { swatches } from './tools';

const NAMES = () => [tr('Ruban', 'Ribbon'), tr('Étincelles', 'Sparks'), tr('Cœurs', 'Hearts'), tr('Confettis', 'Confetti'), tr('Musique', 'Music'), tr('Braise', 'Embers')];
export function trails(b: Beast, back: () => void) {
  const shape = shapeOf(b.trail), col = colourOf(b.trail), genome = unpackGenome(b.genes), W = Math.min(ui.clientWidth - 36, 420), H = Math.max(170, Math.min(250, ui.clientHeight * 0.3)), again = () => trails(b, back);
  const set = (t: number) => { b.trail = t; persist(); again(); };
  const buy = (i: number) => {
    if (ownsTrail(i)) audio.fx.ui(); else { const left = TRAIL_PRICES[i] - save.nuc; if (left > 0) { audio.fx.bump(); return toast(tr(`Il te manque ${left} nucléotides`, `You need ${left} more ${left === 1 ? 'nucleotide' : 'nucleotides'}`)); } save.nuc -= TRAIL_PRICES[i]; save.own.push('3:' + i); audio.fx.gene(); }
    set(trailOf(i, col));
  };
  show(screen('solid', h('div', { class: 'row between' }, h('h2', null, tr('Traînée', 'Trail')), coin(save.nuc), close(back)),
    h('div', { class: 'window wake' }, live(W, H, (c, t, boil) => {
      const z = H / 190, x = Math.sin(t * 1.3) * 26 * z; c.translate(x, -H * 0.2); c.save(); c.translate(0, 24 * z); drawTrail(c, b.trail, t, H * 0.62, 9 * z); c.restore();
      c.scale(z * 1.15, z * 1.15); drawSwimmer(c, { skin: { pack: b.pack, trail: 0 }, genome, phase: t * 13, drive: 1, lean: Math.sin(t * 1.3 + 1.4) * 0.3, rush: 1, t, boil, big: true });
    })),
    h('div', { class: 'row between' }, h('h3', null, tr(`Couleur de ${b.name}`, `${b.name}’s colour`)), h('button', { type: 'button', class: 'pill' + (col < 0 ? ' on' : ''), 'aria-pressed': String(col < 0), onclick: () => { audio.fx.ui(); set(trailOf(shape, -1)); } }, tr('Selon la vitesse', 'By speed'))),
    swatches(col, TINTS.length, (i) => set(trailOf(shape, i))),
    h('h3', null, tr('Forme', 'Shape')),
    h('div', { class: 'wakes' }, NAMES().slice(0, TRAILS).map((n, i) => { const own = ownsTrail(i), on = i === shape; return h('button', { type: 'button', class: 'spot' + (on ? ' on' : ''), 'aria-pressed': String(on), onclick: () => buy(i) },
      live(100, 74, (c, t) => { c.translate(0, -32); drawTrail(c, trailOf(i, col), t, 66, 9); }), h('small', null, n, h('br', null), h('span', { class: 'dim' }, own ? (on ? tr('choisie', 'chosen') : tr('à toi', 'yours')) : tr(`${TRAIL_PRICES[i]} nucl.`, `${TRAIL_PRICES[i]} nucleotides`)))); })),
    h('p', { class: 'sm dim' }, tr('La couleur ne coûte rien et reste à cette créature. Une forme s’achète une seule fois, pour toute la vitrine.', 'Choose a free colour for each creature. Buy a shape once to use it on all of them.'))));
}
