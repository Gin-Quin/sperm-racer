// Full screen: the browser's own mode where it exists, a home-screen shortcut on iPhone.
import { holding } from './back';
import { btn, h } from './dom';
import { tr } from './i18n';

const can = !!document.fullscreenEnabled && !!document.documentElement.requestFullscreen;
/** Opened from the home screen: already without browser bars. */
const installed = ['standalone', 'fullscreen'].some((m) => matchMedia(`(display-mode: ${m})`).matches) || !!(navigator as { standalone?: boolean }).standalone;
const on = () => !!document.fullscreenElement;
/** The player asked for full screen, and has not turned it off since. */
let wanted = false;
const ARROWS = ['M9 3H3v6M15 3h6v6M9 21H3v-6M15 21h6v-6', 'M3 9h6V3M21 9h-6V3M3 15h6v6M21 15h-6v6'];
const icon = () => `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ARROWS[on() ? 1 : 0]}"/></svg>`;

async function toggle() {
  if (!can) return help();
  try {
    if (on()) { wanted = false; return await document.exitFullscreen(); }
    await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); wanted = true;
    await (screen.orientation as unknown as { lock?(o: string): Promise<void> }).lock?.('portrait');
  } catch { /* refused, or a computer screen that cannot be locked upright */ }
}
function help() {
  const ui = document.getElementById('ui')!, box = h('section', { class: 'screen veil center over' }, h('div', { class: 'paper mid' }, h('h2', null, tr('Plein écran', 'Full screen')),
    h('p', null, tr('Ce navigateur ne sait pas le faire tout seul. Sur iPhone, passe par l’écran d’accueil :', 'This browser cannot do it by itself. On iPhone, use the home screen:')),
    h('ol', { class: 'steps' }, h('li', null, tr('Ouvre le jeu dans Safari.', 'Open the game in Safari.')), h('li', null, tr('Touche Partager, puis « Sur l’écran d’accueil ».', 'Tap Share, then “Add to Home Screen”.')), h('li', null, tr('Lance le jeu depuis sa nouvelle icône.', 'Start the game from its new icon.'))),
    h('p', { class: 'sm dim' }, tr('Tes créatures d’ici n’y seront pas : tu y commenceras une nouvelle vitrine.', 'Your creatures stay here: you will start a new showcase there.')),
    btn(tr('Compris', 'Got it'), () => box.remove(), 'go')));
  ui.append(box);
}
const label = () => (on() ? tr('Quitter le plein écran', 'Exit full screen') : tr('Plein écran', 'Full screen'));
/** Round button for headers. Nothing when the game already fills the screen for good. */
export function fsButton(cls = '') {
  if (installed) return null;
  const b = btn('', () => void toggle(), 'round s ' + cls, { 'data-fs': 'icon' }); paint(b); return b;
}
export function fsSwitch() {
  if (installed) return null;
  const b = h('button', { type: 'button', class: 'sw', 'data-fs': 'switch', onclick: () => void toggle() }, tr('Plein écran', 'Full screen'), h('i', null)); paint(b); return b;
}
function paint(b: Element) {
  if (b.getAttribute('data-fs') === 'icon') { b.innerHTML = icon(); b.setAttribute('aria-label', label()); return; }
  b.classList.toggle('on', on()); b.setAttribute('aria-pressed', String(on())); b.querySelector('i')!.textContent = !can ? tr('aide', 'help') : on() ? tr('oui', 'on') : tr('non', 'off');
}
document.addEventListener('fullscreenchange', () => {
  document.querySelectorAll('[data-fs]').forEach(paint);
  if (!on() && !(holding() && matchMedia('(pointer: coarse)').matches)) wanted = false;
});
// On Android, "back" leaves full screen first. In a race that was the thumb slipping: full screen returns as the thumb lifts, the first moment a browser accepts it.
window.addEventListener('pointerup', () => { if (wanted && !on() && holding()) void toggle(); }, { capture: true });
