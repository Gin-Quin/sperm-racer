// The switch between the two forms of a creature (see `beast/forms.ts`). Every portrait has one.
import * as audio from '../audio';
import { FORMS, type Form } from '../beast/forms';
import { beastView } from '../beast/view';
import { h } from '../dom';
import { tr } from '../i18n';
import { icon } from './icons';

/** The form that a screen shows, shared between its pictures and its switch. */
export interface View { form: Form }
/** For the home page and the showcase: a choice made on one is kept on the other, until the player comes home again. */
export const shown: View = { form: 'creature' };
export const formName = (f: Form) => (f === 'creature' ? tr('Créature', 'Creature') : tr('Spermatozoïde', 'Sperm'));
export interface Switch { el: HTMLElement; /** Turned by the screen itself. */ set(f: Form): void }
/** `on`: for screens whose pictures are still, and have to be drawn again. */
export function formSwitch(view: View, on?: () => void): Switch {
  const keys = FORMS.map((f) => h('button', { type: 'button', 'aria-label': formName(f), title: formName(f), onclick: () => { audio.unlock(); if (view.form === f) return; audio.fx.ui(); set(f); on?.(); } }, icon(f, 34)));
  const set = (f: Form) => { view.form = f; keys.forEach((k, i) => { const yes = FORMS[i] === f; k.classList.toggle('on', yes); k.setAttribute('aria-pressed', String(yes)); }); };
  set(view.form); return { el: h('div', { class: 'forms', role: 'group', 'aria-label': tr('Forme affichée', 'Form on show') }, keys), set };
}
/** A framed portrait in its habitat, with its switch. */
export const framed = (w: number, hh: number, get: () => string, genes?: () => string | undefined, pad = 10, view: View = { form: 'creature' }) =>
  h('div', { class: 'window' }, beastView(w, hh, get, { home: true, pad, form: () => view.form, genes }), formSwitch(view).el);
