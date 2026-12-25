// Colour, variant and place of a layer: the drawers under the workbench.
import { SHAPES, type Body, type Layer } from '../../shared/beast';
import { SHAPE_NAMES, outline, settle } from '../beast/draw';
import { TINTS } from '../beast/kit';
import { partOf } from '../beast/parts';
import { variantsOf } from '../beast/variants';
import { partView } from '../beast/view';
import * as audio from '../audio';
import { btn, h, live } from '../dom';
import { Pen } from '../draw/ink';
import { bi, tr } from '../i18n';
import { S_MAX, S_MIN } from './editor';

export interface Tools { el: HTMLElement; /** Follows a layer moved by hand. */ sync(): void; refresh(): void }
const swatch = (i: number, on: boolean, tap: () => void) => { const q = TINTS[i]; return h('button', { type: 'button', class: 'swatch' + (on ? ' on' : ''), 'aria-label': tr(`Couleur ${i + 1}`, `Colour ${i + 1}`), 'aria-pressed': String(on), style: `background:linear-gradient(135deg, ${q.a} 0 56%, ${q.c} 56% 78%, ${q.b} 78%)`, onclick: tap }); };
/** Two rows of colours to slide through. */
export function swatches(now: number, n: number, set: (i: number) => void) {
  const box = h('div', { class: 'swatches' }), draw = (v: number) => box.replaceChildren(...Array.from({ length: n }, (_, i) => swatch(i, i === v, () => { audio.fx.ui(); draw(i); set(i); })));
  draw(now); requestAnimationFrame(() => box.children[now]?.scrollIntoView({ inline: 'center', block: 'nearest' })); return box;
}
export const shapeView = (size: number, i: number, col: number) => live(size, size, (c) => { c.scale(size / 170, size / 170); new Pen(c, 3, 0).shape(outline(i), { f: TINTS[col].a, dots: TINTS[col].b, dr: 2.4, lw: 6 }); }, true);
export function shapes(now: number, col: number, set: (i: number) => void) {
  const box = h('div', { class: 'strip' }), draw = (v: number) => box.replaceChildren(...Array.from({ length: SHAPES }, (_, i) => h('button', { type: 'button', class: 'chip' + (i === v ? ' on' : ''), 'aria-label': bi(SHAPE_NAMES[i]), 'aria-pressed': String(i === v), onclick: () => { audio.fx.ui(); draw(i); set(i); } }, shapeView(48, i, col))));
  draw(now); return box;
}

const toDeg = (r: number) => Math.round((Math.atan2(Math.sin(r), Math.cos(r)) * 180) / Math.PI), pct = (s: number) => Math.round((Math.log(s / S_MIN) / Math.log(S_MAX / S_MIN)) * 100), size = (v: number) => S_MIN * Math.exp((v / 100) * Math.log(S_MAX / S_MIN));
export function tools(o: { body(): Body; layer(): Layer; /** `redraw`: the layer changed plane, not only its looks. */ changed(redraw?: boolean): void }): Tools {
  let tab = 0; const pane = h('div', { class: 'pane' }), bar = h('div', { class: 'tabs t3' }), names = () => [tr('Couleur', 'Colour'), tr('Modèle', 'Model'), tr('Place', 'Place')];
  const slide = (label: string, lo: number, hi: number, get: () => number, set: (v: number) => void) => { const i = h('input', { type: 'range', min: String(lo), max: String(hi), value: String(get()), 'aria-label': label, oninput: () => { set(Number(i.value)); o.changed(); } }); return { i, get, row: h('label', { class: 'slide' }, h('span', null, label), i) }; };
  let sliders: ReturnType<typeof slide>[] = [];
  const flag = (label: string, on: boolean, tap: () => void) => h('button', { type: 'button', class: 'pill' + (on ? ' on' : ''), 'aria-pressed': String(on), onclick: () => { audio.fx.ui(); tap(); o.changed(true); draw(); } }, label);
  function draw() {
    const l = o.layer(), p = partOf(l.p); sliders = [];
    bar.replaceChildren(...names().map((n, i) => btn(n, () => { tab = i; draw(); }, 's' + (i === tab ? ' pink' : ''))));
    if (tab === 0) pane.replaceChildren(swatches(l.c, TINTS.length, (i) => { l.c = i; o.changed(); }));
    if (tab === 1) {
      const vs = variantsOf(p.id), list = vs.includes(l.v) ? vs : [l.v, ...vs];
      pane.replaceChildren(h('div', { class: 'strip' }, list.map((v) => h('button', { type: 'button', class: 'chip big' + (v === l.v ? ' on' : ''), 'aria-label': tr(`Modèle ${v + 1}`, `Model ${v + 1}`), 'aria-pressed': String(v === l.v), onclick: () => { audio.fx.ui(); l.v = v; o.changed(); draw(); } }, partView(58, p, { v, c: l.c }, true)))),
        h('div', { class: 'pills' }, flag(tr('Retourner', 'Flip'), l.flip, () => { l.flip = !l.flip; }), p.cat !== 'aura' && p.cat !== 'skin' && flag(tr('En double', 'Doubled'), l.pair, () => { l.pair = !l.pair; if (l.pair && Math.abs(l.x) < 12) l.x = 30; })));
    }
    if (tab === 2) {
      sliders = [slide(tr('Taille', 'Size'), 0, 100, () => pct(l.s), (v) => { l.s = size(v); }), slide(tr('Angle', 'Angle'), -180, 180, () => toDeg(l.r), (v) => { l.r = (Math.abs(v) < 5 ? 0 : v) * (Math.PI / 180); })];
      pane.replaceChildren(...sliders.map((s) => s.row), h('div', { class: 'pills' }, p.cat !== 'skin' && flag(l.back ? tr('Derrière', 'Behind') : tr('Devant', 'In front'), l.back, () => { l.back = !l.back; }), flag(tr('Au milieu', 'Centre'), false, () => { l.x = 0; if (l.pair) l.pair = false; }), flag(tr('Au hasard', 'Surprise me'), false, () => { const b = o.body(), i = b.layers.indexOf(l), n = settle({ ...b, layers: b.layers.filter((_, k) => k !== i) }, p, (Math.random() * 1e9) | 0, l.c); Object.assign(l, n); })));
    }
  }
  draw(); return { el: h('div', { class: 'tools' }, bar, pane), refresh: draw, sync() { for (const s of sliders) s.i.value = String(s.get()); } };
}
