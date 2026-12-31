import '@fontsource/shrikhand/latin-400.css';
import '@fontsource-variable/grandstander/index.css';
import './style.css';
import './install.css';
import { h, logo } from './html';
import { SAVE_KEY } from './save-key';
import { getLang, setLang, tr } from './i18n';

interface InstallPrompt extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}
const device = navigator as Navigator & {
  standalone?: boolean;
  install?: () => Promise<unknown>;
  getInstalledRelatedApps?: () => Promise<{ platform: string }[]>;
};
const ios = /iPhone|iPad|iPod/.test(device.userAgent) || (device.platform === 'MacIntel' && device.maxTouchPoints > 1);
const android = /Android/.test(device.userAgent);
const standalone = matchMedia('(display-mode: standalone)');
const fullscreen = matchMedia('(display-mode: fullscreen)');

// Respect the saved language even while the game bundle is loading. Never create a save here.
let lang = getLang();
try {
  const preferred = JSON.parse(localStorage.getItem(SAVE_KEY) ?? 'null')?.lang;
  if (preferred === 'fr' || preferred === 'en') lang = preferred;
} catch { /* Storage is optional. */ }
setLang(lang);

// Check before importing the renderer, audio, saves or any of the game's routes.
// A fullscreen browser tab (F11 on desktop or the Fullscreen API) isn't an app.
if (device.standalone || standalone.matches || (android && fullscreen.matches && !document.fullscreenElement)) {
  const status = h('div', { class: 'loading night center', role: 'status' },
    h('p', { class: 'mid' }, tr('Chargement…', 'Loading…')));
  document.getElementById('ui')!.append(status);
  void import('./main').catch(() => {
    status.replaceChildren(h('div', { class: 'mid' },
      h('p', null, tr('Impossible de charger le jeu.', 'Could not load the game.')),
      h('button', { type: 'button', class: 'btn go', onclick: again }, tr('Réessayer', 'Try again'))));
  });
} else {
  installation();
}

if ('serviceWorker' in navigator) void navigator.serviceWorker.register('/sw.js').catch(() => {
  // Private browsing may disable workers. Installation help still works.
});

/** The browser may have remembered that a file was missing: ask the server for the scripts again, then reload. */
async function again() {
  const scripts = performance.getEntriesByType('resource').map(r => r.name).filter(name => name.endsWith('.js'));
  await Promise.all(scripts.map(url => fetch(url, { cache: 'reload', signal: AbortSignal.timeout(5000) }).catch(() => {})));
  location.reload();
}

function safariHelp() {
  const ua = device.userAgent;
  if (/Version\/.*Safari\//.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS|DuckDuckGo/.test(ua)) {
    return h('small', null, tr('Option absente ? Touche « Modifier les actions » en bas du menu Partager.', 'Missing this option? Tap Edit Actions at the bottom of the Share menu.'));
  }

  // iOS doesn't report whether the originating app handed the link to Safari.
  const url = location.href;
  const help = h('small', { class: 'safari-help' }, tr('Option absente ?', 'Missing this option?'));
  const copy = h('button', { type: 'button', class: 'btn s', onclick: async () => {
    try {
      await navigator.clipboard.writeText(url);
      copy.textContent = tr('Lien copié ! Colle-le dans Safari.', 'Link copied! Paste it in Safari.');
    } catch {
      const field = h('input', { readOnly: true, value: url, 'aria-label': tr('Lien à copier dans Safari', 'Link to copy into Safari') });
      copy.replaceWith(field);
      field.focus();
      field.select();
    }
  } }, tr('Copier le lien', 'Copy link'));
  const link = h('a', { href: 'x-safari-' + url }, tr('Ouvre ce lien dans Safari', 'Open this link in Safari'));
  link.addEventListener('click', () => help.append(copy), { once: true });
  help.append(link);
  return help;
}

function installation() {
  const code = new URLSearchParams(location.search).get('r')?.toUpperCase();
  const room = code && /^[A-Z]{4}$/.test(code) && h('p', { class: 'invite' }, tr('Code du salon', 'Room code'), ' ', h('b', null, code));
  const content = h('div', { class: 'install-content', 'aria-live': 'polite' });
  const button = h('button', { type: 'button', class: 'btn go', onclick: install }, tr('Installer', 'Install'));
  const box = h('main', { class: 'screen night center install' }, logo(),
    h('div', { class: 'badge' }, h('img', { src: '/icons/racer-512.png', alt: '', width: 160, height: 160 })),
    room, content);
  document.getElementById('ui')!.append(box);
  if (ios) return guide();

  let prompt: InstallPrompt | undefined, accepted = false;
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    prompt = e as InstallPrompt;
    // The browser may finish checking the manifest after the first tap.
    if (!accepted && box.classList.contains('guide')) content.replaceChildren(content.firstChild!, button);
  });
  window.addEventListener('appinstalled', confirmed);
  // Some browsers move the current document into an app window.
  standalone.addEventListener('change', () => { if (standalone.matches) location.reload(); });
  if (android) fullscreen.addEventListener('change', () => {
    if (fullscreen.matches && !document.fullscreenElement) location.reload();
  });
  start();
  if (android) void available().then(found => { if (found && !accepted) ready(); });

  function start() {
    box.classList.remove('guide');
    content.replaceChildren(h('p', null, tr('Installe le jeu pour prendre le départ.', 'Install the game to start racing.')), button,
      h('small', null, tr('Déjà installé ? Ouvre le jeu depuis son icône.', 'Already installed? Tap the game icon to start.')));
  }

  async function install() {
    const offer = prompt;
    prompt = undefined;
    button.disabled = true;
    try {
      if (device.install) {
        await device.install();
        return confirmed();
      }
      if (offer) {
        await offer.prompt();
        if ((await offer.userChoice).outcome === 'accepted') return confirmed();
      }
    } catch { /* Cancelled or unavailable: show the browser's own steps. */ }
    finally { button.disabled = false; }
    if (!accepted) guide();
  }

  async function available() {
    try { return (await device.getInstalledRelatedApps?.())?.some(app => app.platform === 'webapp'); }
    catch { return false; }
  }

  // On Android both userChoice and appinstalled may precede the actual WebAPK.
  async function confirmed() {
    if (accepted) return;
    accepted = true;
    box.classList.remove('guide');
    content.replaceChildren(h('p', { role: 'status' }, h('span', { class: 'spinner' }), tr('Installation en cours…', 'Installing…')),
      h('small', null, tr('Si le jeu ne s’ouvre pas, touche son icône dès qu’elle apparaît.', 'If the game doesn’t open, tap its icon when it appears.')));
    if (android && device.getInstalledRelatedApps) {
      for (let i = 0; i < 12; i++) {
        if (await available()) return ready(true);
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    } else await new Promise(resolve => setTimeout(resolve, 4000));
    // No reliable completion signal. Never unlock the game on a timer.
    content.replaceChildren(h('p', null, tr('Dès que l’icône apparaît, ouvre Sperm Racer depuis l’écran d’accueil.', 'Open Sperm Racer from your home screen as soon as its icon appears.')));
  }

  function ready(auto = false) {
    accepted = true;
    box.classList.remove('guide');
    const intent = 'intent://' + location.host + location.pathname + location.search + '#Intent;scheme=https;end';
    content.replaceChildren(h('a', { class: 'btn go', href: intent }, tr('Ouvrir', 'Open')),
      h('small', null, tr('Tu peux aussi toucher l’icône de Sperm Racer sur ton écran d’accueil.', 'You can also tap the Sperm Racer icon on your home screen.')));
    // Chrome blocks external app launches once the tap's transient activation has expired.
    if (auto && !document.hidden && device.userActivation?.isActive) location.assign(intent);
  }

  function guide() {
    box.classList.add('guide');
    content.replaceChildren(h('div', { class: 'paper' },
      h('h2', null, tr('Installer le jeu', 'Install the game')),
      h('ol', null,
        h('li', null, ios ? h('img', { src: '/share-ios.svg', alt: '' }) : h('b', null, '⋮'),
          ios ? tr('Touche « Partager » dans ton navigateur.', 'Tap Share in your browser.') : tr('Ouvre le menu du navigateur.', 'Open your browser’s menu.')),
        h('li', null, h('b', null, '+'), ios
          ? tr('Choisis « Sur l’écran d’accueil ». Laisse « Ouvrir comme app web » activé, puis touche « Ajouter ».', 'Tap Add to Home Screen. Leave Open as Web App on and tap Add.')
          : android ? tr('Choisis « Ajouter à l’écran d’accueil », puis « Installer ».', 'Choose Add to Home screen, then Install.')
          : tr('Choisis « Installer Sperm Racer » ou « Installer cette page comme application ».', 'Choose Install Sperm Racer or Install this page as an app.')),
        h('li', null, h('img', { src: '/icons/racer-192.png', alt: '' }), tr('Ouvre le jeu depuis son icône.', 'Tap the game icon to open it.'))),
      ios ? safariHelp() : h('small', null, tr('Option absente ? Essaie avec Chrome ou Edge.', 'Missing this option? Try Chrome or Edge.'))));
    if (!ios) {
      const back = h('button', { type: 'button', class: 'btn s', onclick: () => { start(); button.focus(); } }, tr('Retour', 'Back'));
      content.append(back);
      back.focus({ preventScroll: true });
    }
    box.scrollTop = 0;
  }
}
