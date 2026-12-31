// node scripts/install.mjs [baseUrl] — run against a build, with or without the test hooks.
import assert from 'node:assert/strict';
import { launch, phone, player } from './lib.mjs';

const url = process.argv[2] ?? 'http://localhost:8787/';
const browser = await launch(true);
async function page(agent, mode = 'browser', options = {}) {
  const p = await phone(browser, { film: true, browser: true, ...options });
  p.setDefaultTimeout(8000);
  await p.addInitScript(([agent, mode]) => {
    Object.defineProperty(navigator, 'userAgent', { value: agent });
    Object.defineProperty(navigator, 'standalone', { value: mode === 'ios' });
    Object.defineProperty(navigator, 'install', { value: undefined });
    Object.defineProperty(navigator, 'getInstalledRelatedApps', { value: async () => window.found ? [{ platform: 'webapp' }] : [] });
    const media = window.matchMedia.bind(window);
    window.matchMedia = query => query === '(display-mode: ' + mode + ')' ? media('all') : media(query);
  }, [agent, mode]);
  return p;
}
async function blocked(p) {
  await p.locator('.install').waitFor();
  assert.equal(await p.locator('.cinema, .title, .menu, .window').count(), 0);
  assert.equal(await p.evaluate(() => !!window.G || performance.getEntriesByType('resource').some(r => /\.mp3|\/(assets\/main-|src\/main.ts)/.test(r.name))), false);
  assert.deepEqual(p.errs, []);
}
async function offer(p, outcome) {
  assert.equal(await p.evaluate(outcome => {
    const event = new Event('beforeinstallprompt', { cancelable: true });
    event.prompt = async () => { window.prompts = (window.prompts || 0) + 1; };
    event.userChoice = Promise.resolve({ outcome });
    return window.dispatchEvent(event);
  }, outcome), false);
  await p.getByRole('button', { name: 'Installer' }).click();
}

try {
  const ios = await page('iPhone CriOS/130 Mobile Safari/604.1', 'browser', { w: 320, h: 568 });
  for (const path of ['', '?intro', '?ending', '?r=abcd', 'v/abcdefghij/?r=bcdf#details']) {
    await ios.goto(url + path);
    await ios.getByText(/Touche .*Partager/).waitFor();
    await blocked(ios);
    const link = ios.getByRole('link', { name: 'Ouvre ce lien dans Safari' });
    assert.equal(await link.getAttribute('href'), 'x-safari-' + ios.url());
    assert.equal(await ios.evaluate(() => localStorage.getItem('sperm-racer-1')), null);
    if (path === '?r=abcd') assert.equal(await ios.locator('.invite b').innerText(), 'ABCD');
  }
  // Simulate a host app refusing to hand the custom scheme to iOS.
  await ios.evaluate(() => {
    document.addEventListener('click', e => e.preventDefault(), { once: true });
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async url => { window.copied = url; } } });
  });
  await ios.getByRole('link', { name: 'Ouvre ce lien dans Safari' }).click();
  await ios.getByRole('button', { name: 'Copier le lien' }).click();
  assert.equal(await ios.evaluate(() => window.copied), ios.url());
  const safari = await page('iPhone Version/26.0 Mobile/15E148 Safari/604.1');
  await safari.goto(url);
  await safari.getByText(/Modifier les actions/).waitFor();
  assert.equal(await safari.locator('a').count(), 0);
  await blocked(safari);
  console.log('ok  Safari URL, copy fallback and Safari-specific help');
  console.log('ok  iOS guide, invitation, showcase and film links, no game or save');
  const android = await page('Android');
  await android.addInitScript(save => {
    localStorage.setItem('sperm-racer-1', JSON.stringify(save));
    Object.defineProperty(navigator, 'userActivation', { value: { isActive: false } });
  }, player());
  await android.goto(url);
  await blocked(android);
  await android.getByRole('button', { name: 'Installer' }).click();
  await android.getByText(/Ajouter à l’écran/).waitFor();
  await android.getByRole('button', { name: 'Retour' }).click();
  await offer(android, 'dismissed');
  await blocked(android);
  await android.getByRole('button', { name: 'Retour' }).click();
  await offer(android, 'accepted');
  await android.evaluate(() => window.dispatchEvent(new Event('appinstalled')));
  await android.getByRole('status').waitFor();
  assert.equal(await android.evaluate(() => window.prompts), 2);
  await blocked(android);
  await android.evaluate(() => { window.found = true; });
  const open = android.getByRole('link', { name: 'Ouvrir' });
  await open.waitFor();
  assert.match(await open.getAttribute('href'), /^intent:\/\//);
  await blocked(android);
  console.log('ok  Android manual steps, cancellation, acceptance, loading and Open fallback');
  for (const mode of ['standalone', 'fullscreen', 'ios']) {
    const p = await page(mode === 'ios' ? 'iPhone' : 'Android', mode);
    await p.goto(url);
    await p.locator('.title, .cinema').first().waitFor();
    if (await p.locator('.title').count()) await p.locator('.title').click();
    await p.locator('.cinema').waitFor();
    assert.equal(await p.locator('.install').count(), 0);
    assert.deepEqual(p.errs, []);
    await p.context().close();
    console.log('ok  intro in app mode', mode);
  }
} finally { await browser.close(); }
