// The phone's "back" during a race: node scripts/back.mjs [baseUrl]
// An extension presses the browser's own button, which skips the history steps a page adds without a tap. Playwright's goBack() does not.
import { chromium } from 'playwright-core';
import { mkdtempSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { boot, finish, player, robot } from './lib.mjs';
const url = process.argv[2] ?? 'http://localhost:8787/'; let bad = 0; const t0 = Date.now(), ok = (c, m) => { if (!c) bad++; console.log(((Date.now() - t0) / 1000).toFixed(1).padStart(5) + 's', c ? 'ok  ' : 'FAIL', m); };
const root = homedir() + '/.cache/ms-playwright/', dir = readdirSync(root).filter((d) => /^chromium-\d+$/.test(d)).sort().pop(), tmp = mkdtempSync(tmpdir() + '/back-'), ext = tmp + '/ext'; mkdirSync(ext);
writeFileSync(ext + '/manifest.json', JSON.stringify({ manifest_version: 3, name: 'back', version: '1', permissions: ['tabs'], background: { service_worker: 'sw.js' } })); writeFileSync(ext + '/sw.js', '');
const exe = `${root}${dir}/chrome-linux64/chrome`;
const open = async (n) => { const c = await chromium.launchPersistentContext(`${tmp}/${n}`, { executablePath: exe, headless: false, args: ['--headless=new', '--autoplay-policy=no-user-gesture-required', `--disable-extensions-except=${ext}`, `--load-extension=${ext}`], viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, locale: 'fr-FR' });
  const sw = c.serviceWorkers()[0] ?? await c.waitForEvent('serviceworker'), p = c.pages()[0]; p.errs = []; p.on('pageerror', (e) => { if (here(p)) p.errs.push(e.message); }); await p.goto('about:blank');
  p.back = async (wait = 500) => { const r = await sw.evaluate(async () => { const [t] = await chrome.tabs.query({ active: true }); try { await chrome.tabs.goBack(t.id); return true; } catch { return false; } }); await p.waitForTimeout(wait); return r; }; return p; };
const tap = (p, n, exact = true) => p.getByRole('button', { name: n, exact }).first().tap({ timeout: 15000 }), here = (p) => p.url().startsWith(url), t = (p) => p.evaluate(() => G.stage.race.t), racing = (p) => p.evaluate(() => G.stage.mode === 'race' && !!history.state?.held);
const go = async (p) => { await tap(p, 'Courir'); await tap(p, 'En piste !'); await p.waitForFunction(() => G.stage.mode === 'race' && G.stage.race.t > 0.2, null, { timeout: 15000 }); };
const story = async (n, f) => { const p = await open(n); try { await f(p); } catch (e) { ok(false, n + ': ' + e.message.split('\n')[0]); await p.screenshot({ path: `shots/back-fail-${n}.png` }).catch(() => 0); } ok(!p.errs.length, n + ': no page errors ' + p.errs.slice(0, 3)); await p.context().close(); };

const all = [story('solo', async (p) => {
  await boot(p, player(), url); await go(p); const n = await p.evaluate(() => history.length); await robot(p);
  const t0 = await t(p), id = await p.evaluate(() => (G.stage.race.tag = Math.random())); for (let i = 0; i < 8; i++) await p.back(250);
  ok(here(p) && await racing(p) && await p.evaluate(() => G.stage.race.tag) === id && await t(p) > t0 && !await p.evaluate(() => G.stage.paused), 'eight "back" in a row: same race, still running');
  ok(await p.evaluate(() => history.length) === n, 'the history does not grow');
  await Promise.all([p.back(), p.back(), p.back()]); ok(here(p) && await racing(p) && await p.evaluate(() => history.state.held) === 4, 'three at the very same time: still there, every step back in place');
  await finish(p); await p.waitForFunction(() => G.stage.mode === 'attract', null, { timeout: 40000 }); await p.waitForTimeout(300); ok(!await p.evaluate(() => history.state?.held) && here(p), 'results: the extra step is gone');
  await p.evaluate(() => window.robot.stop()); await tap(p, 'Accueil'); await p.getByRole('button', { name: 'Vitrine' }).waitFor(); ok(await p.evaluate(() => history.length) === n, 'home: one step, as before the race');
  await p.back(900); ok(p.url() === 'about:blank', 'home: "back" leaves the game as usual');
}),
story('again', async (p) => {
  await boot(p, player(), url); await go(p); await p.back(); await tap(p, 'Pause'); await p.back(); ok(here(p) && await racing(p), 'on pause too'); await tap(p, 'Abandonner la course'); await p.waitForTimeout(400);
  await tap(p, 'Revanche !', false); await p.waitForFunction(() => G.stage.mode === 'race' && G.stage.race.t > 0.2, null, { timeout: 15000 }); await p.back(); await p.back(); ok(here(p) && await racing(p), 'a second race is protected as well');
  await p.reload(); await p.waitForFunction(() => !!window.G); await p.waitForTimeout(600); ok(here(p) && !await p.evaluate(() => history.state?.held), 'reloaded in a race: home, extra step gone');
}),
story('fullscreen', async (p) => {
  await boot(p, player(), url); await tap(p, 'Plein écran'); await p.waitForFunction(() => !!document.fullscreenElement); await go(p); await p.evaluate(() => document.exitFullscreen()); await p.waitForTimeout(300);
  ok(!await p.evaluate(() => !!document.fullscreenElement), 'full screen lost in a race'); await p.touchscreen.tap(195, 600); ok(await p.waitForFunction(() => !!document.fullscreenElement, null, { timeout: 3000 }).then(() => true, () => false), 'it returns as the thumb lifts');
  await tap(p, 'Pause'); await tap(p, 'Quitter le plein écran'); await p.waitForTimeout(400); await tap(p, 'Reprendre'); await p.touchscreen.tap(195, 600); await p.waitForTimeout(400); ok(!await p.evaluate(() => !!document.fullscreenElement), 'turned off by hand, it stays off');
}),
// A cup of three: nobody touches the second phone between the first two races.
(async () => { const [a, b] = [await open('host'), await open('guest')];
try {
  await boot(a, player({ name: 'Un' }), url); await tap(a, 'À plusieurs'); await tap(a, 'Créer'); await a.waitForSelector('.codebig'); const code = await a.locator('.codebig').innerText();
  await boot(b, player({ name: 'Deux' }), url + '?r=' + code); await tap(b, 'Rejoindre la course'); await tap(b, 'En position !'); await a.getByText('1 sur 1 en position').waitFor(); await tap(a, 'Lancer la course', false);
  const start = () => Promise.all([a, b].map((x) => x.waitForFunction(() => G.stage.mode === 'race' && G.stage.race.t > 0.5, null, { timeout: 60000 }))); await start(); await a.back(); await b.back(); await b.back(); ok(await racing(a) && await racing(b) && b.url().endsWith('?r=' + code), 'cup, race 1: both stay, the room stays in the address');
  await Promise.all([finish(a), finish(b)]); await Promise.all([a, b].map((x) => x.waitForFunction(() => G.stage.mode === 'attract' && (G.save.beasts[0].todo.length = 0, G.persist(), true), null, { timeout: 90000 })));
  await b.back(); ok(b.url().endsWith('?r=' + code) && await b.evaluate(() => !!history.state?.held), 'between two races of a cup: still held');
  await tap(a, 'Continuer'); await start(); await b.back(); await b.back(); ok(await racing(b), 'race 2, untouched since: "back" is ignored');
  await b.reload(); await b.waitForFunction(() => G.stage.mode === 'race' && G.stage.race.multi, null, { timeout: 20000 }); await b.back(); ok(b.url().endsWith('?r=' + code) && await racing(b), 'page thrown away in a race, then "back": still in the race');
  await b.evaluate(() => G.home()); await b.waitForTimeout(500); ok(b.url() === url && !await b.evaluate(() => history.state?.held), 'left the room: clean address'); await b.back(900); ok(b.url() === 'about:blank', 'then "back" leaves the game');
} catch (e) { ok(false, 'cup: ' + e.message.split('\n')[0]); await Promise.all([a, b].map((p, i) => p.screenshot({ path: `shots/back-fail-cup${i}.png` }).catch(() => 0))); }
ok(!a.errs.length && !b.errs.length, 'cup: no page errors ' + [...a.errs, ...b.errs].slice(0, 3)); await a.context().close(); await b.context().close(); })()];
await Promise.all(all); rmSync(tmp, { recursive: true, force: true }); console.log(bad ? bad + ' FAILED' : 'ALL GOOD'); process.exit(bad ? 1 : 0);
