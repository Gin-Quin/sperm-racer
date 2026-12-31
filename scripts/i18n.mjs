// Run against pnpm dev:test. Exercises the Worker as well as the app and both replays.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { boot, finishedLevels, launch, phone, player } from './lib.mjs';

const url = process.argv[2] ?? 'http://localhost:8787/';
const browser = await launch();
const mobile = async options => {
  const page = await phone(browser, { w: 320, h: 568, dpr: 1, ...options });
  page.setDefaultTimeout(15000);
  return page;
};
const tap = (p, name) => p.getByRole('button', { name }).click();
const close = async p => { assert.deepEqual(p.errs, []); await p.context().close(); };
const english = () => player({ lang: 'en', music: false, sound: false, feats: finishedLevels(13) });

async function install() {
  const p = await mobile({ browser: true });
  await boot(p, english(), url + '?r=ABCD&lang=fr', false);
  await p.getByRole('button', { name: 'Install', exact: true }).waitFor();
  assert.match(await p.locator('#ui').innerText(), /Room code ABCD/);
  await p.evaluate(async () => { await navigator.serviceWorker.ready; });
  await p.reload();
  await p.waitForFunction(() => !!navigator.serviceWorker.controller);
  await p.context().setOffline(true);
  const offline = await p.reload();
  assert.equal(offline.status(), 503);
  assert.match(await p.locator('body').innerText(), /Check your internet connection/);
  await p.context().setOffline(false);
  await p.getByRole('link', { name: 'Try again' }).click();
  await p.locator('.install').waitFor();
  p.errs = p.errs.filter(e => !e.includes('503'));
  await close(p);
  console.log('ok  installation, invitation and offline language');
}

async function game() {
  const p = await mobile(); // French phone, English save
  await boot(p, english(), url);
  assert.equal(await p.locator('html').getAttribute('lang'), 'en');
  assert.match(await p.locator('meta[name=description]').getAttribute('content'), /Wiggle/);
  await tap(p, 'Settings');
  await tap(p, 'Language');
  assert.equal(await p.locator('#turn p').textContent(), 'Tourne ton téléphone');
  assert.match(await p.locator('meta[name=description]').getAttribute('content'), /Frétille/);
  await tap(p, 'Langue');
  assert.equal(await p.locator('#turn p').textContent(), 'Turn your phone upright');
  const pages = await p.evaluate(() => {
    const read = () => {
      const el = document.querySelector('#ui .screen');
      const labels = [...el.querySelectorAll('[aria-label]')].map(e => e.ariaLabel);
      if (el.scrollWidth > el.clientWidth) throw Error('Overflow in ' + el.innerText.slice(0, 40));
      return [el.innerText, ...labels].join(' ');
    };
    const texts = [read()];
    for (const show of [G.home, G.multi, G.training, G.showcase, () => G.sheet(G.current()),
      () => G.trails(G.current(), G.home), () => G.retouch(G.current(), G.home), G.chapters]) {
      show(); texts.push(read());
    }
    for (let i = 0; i < 13; i++) { G.briefing(i); texts.push(read()); }
    return texts;
  });
  for (const text of pages) assert.doesNotMatch(text, /[éèëâàêçôûœ]|\b(ovule|niveau|frétille|jouer|course bonus|passer|accueil|fermer)\b/i);
  for (const [i, text] of pages.slice(-13).entries()) {
    assert.ok(text.includes(i === 12 ? 'Bonus race' : 'Level ' + (i + 1)));
    assert.match(text, /Let’s race!/);
  }
  await p.evaluate(() => G.tutorial(G.home));
  await p.getByText('Wiggle!', { exact: true }).waitFor();
  assert.ok(await p.evaluate(() => G.stage.race.racers.some(x => x.name === 'Johnny Dash')));
  await tap(p, 'Skip');
  const result = await p.evaluate(() => {
    G.run(G.trip({ seed: 42 }), [{ name: 'Jean-Michel', pack: G.current().pack }]);
    const guest = G.stage.race.racers.find(r => r.star)?.name;
    G.run(G.trip({ story: 0 }));
    const r = G.stage.race;
    r.t = 1; r.started = true; r.me.fin = 26.5; r.me.rank = 1; G.stage.onTick(r, 7);
    return { guest, names: r.racers.map(r => r.name), podium: document.querySelector('#ui').innerText };
  });
  assert.equal(result.guest, 'Jean-Michel');
  assert.ok(result.names.includes('Auntie Carry-On'));
  assert.match(result.podium, /1st/);
  assert.match(result.podium, /Evolve Gustave/);
  await close(p);
  console.log('ok  settings, small screens, all briefings, tutorial, rivals, guests and podium');
}

async function films() {
  for (const [film, time, title, caption] of [['intro', 3, 'The Drop', 'Sperm.'], ['ending', 16, 'The Final Flight', 'As they gazed']]) {
    const p = await mobile({ film: true, lang: 'en-GB' });
    await p.addInitScript(() => {
      const fill = CanvasRenderingContext2D.prototype.fillText;
      window.captions = new Set();
      CanvasRenderingContext2D.prototype.fillText = function (t, ...args) {
        window.captions.add(t); return fill.call(this, t, ...args);
      };
    });
    const [voice] = await Promise.all([
      p.waitForResponse(r => r.url().includes('/' + film + '-en') && r.request().resourceType() === 'fetch'),
      p.goto(url + '?' + film + '=' + time),
    ]);
    assert.ok((await voice.body()).equals(readFileSync(new URL('../src/intro/voices/' + film + '-en.mp3', import.meta.url))));
    await p.getByRole('slider', { name: 'Film position' }).waitFor();
    await p.getByText(title, { exact: false }).waitFor();
    await p.waitForFunction(t => [...window.captions].some(s => s.startsWith(t)), caption);
    await close(p);
    console.log('ok  ' + film + ' voice, subtitles and controls');
  }
}

async function sharing() {
  const en = await mobile(), fr = await mobile({ lang: 'en-GB' });
  const save = english();
  // Capture the in-game share action locally, without opening a native share sheet.
  await en.addInitScript(() => {
    Object.defineProperty(navigator, 'share', { value: async data => { window.sent = data; } });
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async url => { window.sent = { url }; } } });
  });
  await boot(en, save, url);
  await en.evaluate(() => G.sheet(G.current()));
  await tap(en, 'Share');
  await tap(en, 'Send a link');
  try {
    await en.waitForFunction(() => window.sent);
    const link = await en.evaluate(() => window.sent.url);
    assert.equal(new URL(link).searchParams.get('lang'), 'en');
    const page = await en.request.get(link, { headers: { 'Accept-Language': 'fr' } });
    assert.match(await page.text(), /<title>Gustave, level 7<\/title>/);
    await boot(fr, player({ name: '' }), link);
    await fr.getByText('Gustave', { exact: true }).first().waitFor();
    assert.equal(await fr.title(), 'Gustave, niveau 7');
  } finally {
    await en.request.delete(url + 'api/shelf', { data: { key: save.key } });
  }
  console.log('ok  English preview, French visitor');
  await en.evaluate(() => { window.sent = null; G.multi(); });
  await tap(en, 'Create');
  await tap(en, 'Invite friends');
  const invite = await en.evaluate(() => window.sent.url);
  assert.match(invite, /\?r=[A-Z]{4}&lang=en$/);
  await fr.goto(invite);
  await tap(fr, 'Rejoindre la course');
  await tap(fr, /En position/);
  await en.getByText('1 of 1 ready').waitFor();
  assert.match(await en.locator('.players').innerText(), /Anonymous/);
  assert.match(await fr.locator('.players').innerText(), /Anonyme/);
  await tap(en, /Start the race/);
  const teams = await Promise.all([en, fr].map(async p => {
    await p.locator('.emotes').waitFor({ state: 'attached' });
    return p.evaluate(() => G.stage.race.racers.filter(x => x.id.startsWith('b')).map(x => [x.id, x.skin.pack, x.name]));
  }));
  assert.ok(teams[0].length > 0);
  assert.deepEqual(teams[0].map(([id, pack]) => [id, pack]), teams[1].map(([id, pack]) => [id, pack]));
  teams[0].forEach((bot, i) => assert.notEqual(bot[2], teams[1][i][2]));
  await Promise.all([close(en), close(fr)]);
  console.log('ok  mixed-language race, anonymous players and matching rivals');
}

try {
  await install();
  await game();
  await films();
  await sharing();
} finally { await browser.close(); }
