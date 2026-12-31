// Opening and closing films: node scripts/film.mjs [baseUrl] [full|skip|again|review|ending|music|voices]. In full, it takes as long as the film.
import { readFileSync } from 'node:fs';
import { launch, phone, player } from './lib.mjs';
const url = process.argv[2] ?? 'http://localhost:8787/', part = process.argv[3]; let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', m); };
const film = (p) => p.locator('.cinema'), kept = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('sperm-racer-1')));
const spy = () => { const s = AudioBufferSourceNode.prototype.start; window.starts = []; window.plocs = []; window.splashes = new Set(); window.blows = []; AudioBufferSourceNode.prototype.start = function (at, from) { if (Math.abs(this.buffer?.duration - 6.76) < 0.1) window.blows.push([this.buffer.duration, at - this.context.currentTime, from]); else if (this.buffer?.duration > 5) window.starts.push([Math.round(this.buffer.duration), at, from ?? 0, arguments[2]]); else if (!this.loop && this.buffer?.duration > 1) { window.splashes.add(this.buffer); window.plocs.push([this.buffer.duration, at - this.context.currentTime, from]); } window.ctx = this.context; return s.apply(this, arguments); }; };
/** Chrome sometimes takes a moment to allow sound: the title screen then waits for a touch. */
const begin = (p) => Promise.any([film(p).waitFor(), p.getByText('Touche l’écran').click({ timeout: 20000 }).then(() => film(p).waitFor())]);
/** Recordings, by how long they last: the voice, the tune, the end. */
const VOICE = 96, END = 15, TUNE = 81;
// Durations alone cannot distinguish the different readings or treatments.
function checkRadio(p, name) {
  const expected = readFileSync(new URL(`../src/intro/voices/radio/${name}.mp3`, import.meta.url));
  return p.waitForResponse(r => r.request().resourceType() === 'fetch' && r.url().includes('/' + name))
    .then(async r => ok((await r.body()).equals(expected), `selected Radio master · ${name}`));
}
/** Between the last note before the species is named, and the first one after. */
const hush = (p) => p.evaluate(([v, last]) => { const l = window.starts.filter((x) => x[0] !== v), end = l.findLast((x) => x[0] === last), before = l.slice(0, l.lastIndexOf(end)).slice(-1)[0]; return end[1] - before[1] - before[3]; }, [VOICE, END]);
const parts = { full: async () => {
  const b = await launch(true), p = await phone(b, { film: true }); await p.addInitScript(spy); await p.goto(url); await p.getByText('Touche l’écran').waitFor(); ok(!await film(p).count(), 'nothing before the first tap');
  await p.touchscreen.tap(195, 420); await film(p).waitFor(); await p.waitForFunction(() => window.starts.some((x) => x[0] === 96), null, { timeout: 15000 }).catch(() => {}); ok(await p.evaluate(() => window.starts.some((x) => x[0] === 96)), 'one tap: the film, with its voice'); ok(await p.evaluate(() => { const l = window.starts.map((x) => x[0]); return l.filter((d) => d !== 96).sort().join() === '15,81' && window.plocs.length === 1 && window.plocs[0][0] > 1.2 && window.plocs[0][0] < 1.5; }), 'the drop, the tune all along, the end, and no other recording'); ok(await p.evaluate(() => window.blows.length === 2 && window.blows[0][1] > 95 && window.blows[0][1] < 97 && window.blows[1][1] > 99.5 && window.blows[1][1] < 101), 'the drums of the logo, then the breath that closes the film'); const gap = await hush(p); ok(gap > 2.2 && gap < 2.6, `the music stops dead, for ${gap.toFixed(2)} s`); const t0 = Date.now();
  await p.waitForTimeout(20000); await p.screenshot({ path: 'shots/film20.png' }); await p.waitForTimeout(52600 - (Date.now() - t0)); await p.screenshot({ path: 'shots/film52.png' });
  const gone = film(p).waitFor({ state: 'detached', timeout: 120000 }).then(() => Date.now()); await p.waitForTimeout(98800 - (Date.now() - t0)); for (let i = 0; i < 9; i++) { await p.screenshot({ path: `shots/film-end${i}.png` }); await p.waitForTimeout(260); }
  const took = (await gone - t0) / 1000; ok(took > 99 && took < 104, `it lasted ${took.toFixed(1)} s`); ok(await p.getByRole('button', { name: 'Éclosion' }).isVisible(), 'and ends where the first creature hatches'); await p.screenshot({ path: 'shots/film-after.png' });
  ok((await kept(p)).intro, 'it is remembered'); await p.reload(); await p.getByText('Touche l’écran').waitFor(); await p.touchscreen.tap(195, 420); await p.getByRole('button', { name: 'Éclosion' }).waitFor({ timeout: 8000 }); ok(!await film(p).count(), 'and not shown twice'); ok(!p.errs.length, 'no error ' + p.errs.join(' | ')); await b.close();
}, skip: async () => {
  const b = await launch(), p = await phone(b, { film: true }); await p.goto(url); await begin(p); await p.waitForTimeout(2500); await p.getByRole('button', { name: 'Passer' }).click(); await p.getByRole('button', { name: 'Éclosion' }).click(); await p.locator('.menu').waitFor(); ok(!await film(p).count() && (await kept(p)).intro, 'skipped: straight to the egg, then the menu'); ok(!p.errs.length, 'no error ' + p.errs.join(' | ')); await b.close();
}, again: async () => {
  const b = await launch(), p = await phone(b, { film: true, lang: 'en-GB' }); await p.addInitScript((s) => localStorage.setItem('sperm-racer-1', JSON.stringify(s)), { ...player(), lang: 'en' }); await p.goto(url); await p.locator('.menu, .title').first().waitFor(); if (await p.locator('.title').count()) await p.locator('.title').click(); await p.locator('.menu').waitFor(); ok(!await film(p).count(), 'somebody who already plays is left alone'); await p.getByRole('button', { name: 'Settings' }).click(); await p.screenshot({ path: 'shots/film-settings.png' }); await p.getByRole('button', { name: 'Watch the intro again' }).click(); await film(p).waitFor(); await p.waitForTimeout(1500); await p.getByRole('button', { name: 'Skip' }).click(); ok(await p.getByRole('heading', { name: 'Settings' }).isVisible(), 'but may watch it from the settings, and comes back there'); ok(!p.errs.length, 'no error ' + p.errs.join(' | ')); await b.close();
}, ending: async () => {
  const b = await launch(true), p = await phone(b, { film: true, w: 360, h: 740 });
  await p.addInitScript(spy);
  await p.addInitScript(() => {
    const write = CanvasRenderingContext2D.prototype.fillText;
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (Math.round(this.buffer?.duration) === 20) window.endingVoice = this.buffer;
      if (Math.round(this.buffer?.duration) === 58) window.endingTune = this.buffer;
      return start.apply(this, args);
    };
    window.lines = new Set();
    CanvasRenderingContext2D.prototype.fillText = function (text, ...args) {
      if (this.canvas.closest('.cinema')) window.lines.add(text);
      return write.call(this, text, ...args);
    };
  });
  const narration = checkRadio(p, 'ending-3');
  const music = p.waitForResponse(r => r.request().resourceType() === 'fetch' && r.url().includes('/the-splash-and-the-waltz'));
  await p.goto(url + '?ending');
  await narration;
  const chosen = readFileSync(new URL('../src/intro/music/the-splash-and-the-waltz.mp3', import.meta.url));
  ok((await (await music).body()).equals(chosen), 'the normal ending plays the approved mix of The Splash and the Waltz');
  await p.locator('.deck').getByText(/Le dernier vol/).waitFor();
  await p.touchscreen.tap(180, 370);
  await p.waitForFunction(() => window.starts.some(([length]) => length === 58));
  ok(await p.evaluate(() => window.starts.some(([length]) => length === 20)), 'the closing narration and the waltz');
  ok(await p.evaluate(() => {
    const [, at, offset] = window.starts.find(([length]) => length === 58);
    const [, voiceAt] = window.starts.find(([length]) => length === 20);
    const b = window.endingTune;
    const first = b.getChannelData(0).findIndex(v => Math.abs(v) > 0.001) / b.sampleRate;
    // Review can be a few frames into the splash when the tap unlocks audio.
    const [, , splashOffset] = window.plocs[0];
    return offset === splashOffset && first >= 6.81 && first < 6.86
      && Math.abs(voiceAt - at + offset - 15.3) < 0.001;
  }), 'the waltz stays silent until 6.82 s, with narration still at 15.3 s');
  ok(await p.evaluate(() => {
    const b = window.endingVoice, samples = b.getChannelData(0);
    // On the selected take "qui" begins at 3.89 s. The old edit inserted
    // 495 ms of silence here, splitting one continuous phrase.
    const syllable = samples.subarray(Math.round(3.96 * b.sampleRate), Math.round(4.09 * b.sampleRate));
    return syllable.some(v => Math.abs(v) > 0.04);
  }), 'the voice continues from « bleu » into « qui » without an inserted pause');
  ok(await p.evaluate(() => window.splashes.size === 1 && window.plocs.length === 64), 'one recording for the hero and all 63 landings');
  await p.getByRole('button', { name: 'Pause' }).click();
  for (const [t, line] of [
    [2, "Mais... Où est l'ovule ?"], [5, "J'ai échoué ?"],
    [8, "Où est l'ovule ?"],
    [10, "Qu'est-ce qui se passe ? On est où ? C'était prévu ça ?"],
    [11.8, "C'était prévu ça ? C'est quoi cet endroit ? Hé ! Poussez pas !"],
    [13.9, "Où est l'ovule ? Aïe ! Par ici ! Par où ?!"], [15.2, ''],
    [16, 'Contemplant pour la première fois le grand ciel bleu'], [19.4, 'qui se découpait devant leurs yeux ébahis,'],
    [21, 'qui se découpait devant leurs yeux ébahis,'], [23.8, ''],
    [26, "nos spermatozoïdes comprenaient que leur grande mission d'apporter la vie"], [30.5, ''],
    [34, 'avait subi un léger contretemps.'], [37, ''], [54, ''],
  ]) {
    await p.locator('.deck input').evaluate((el, t) => { window.lines.clear(); el.value = t; el.dispatchEvent(new Event('input')); }, t);
    await p.waitForFunction((s) => document.querySelector('.deck b').textContent.startsWith(s), '0:' + t.toFixed(1).padStart(4, '0'));
    const text = await p.evaluate(() => [...window.lines].join(' '));
    ok(text === line, `ending at ${t} s · ${text || 'pause'}`);
  }
  await p.getByRole('button', { name: 'Lecture' }).click();
  await p.waitForFunction(() => window.starts.some(([length, , from]) => length === 58 && from >= 54));
  ok(await p.evaluate(() => window.starts.every(([length]) => length === 58 || length === 20)), 'seeking keeps the closing music in sync');
  ok(!p.errs.length, 'no error ' + p.errs.join(' | ')); await b.close();
}, music: async () => {
  const b = await launch(true), p = await phone(b, { film: true, w: 320, h: 568 });
  try {
    const narration = checkRadio(p, 'ending-3');
    await p.addInitScript(spy);
    await p.addInitScript(() => {
      const connect = AudioNode.prototype.connect;
      const envelopes = new WeakSet();
      window.faders = [];
      AudioNode.prototype.connect = function (out, ...rest) {
        if (this.buffer && Math.round(this.buffer.duration) === 58) envelopes.add(out);
        if (envelopes.has(this)) window.faders.push(out.gain);
        return connect.call(this, out, ...rest);
      };
    });
    await p.goto(url + '?ending=17&musique=2');
    await narration;
    await p.locator('.deck b').getByText(/Shy Answer/).waitFor();
    const tap = name => p.getByRole('button', { name, exact: true }).tap();
    const active = index => p.waitForFunction(i => window.faders.length >= 3 &&
      window.faders.slice(-3).every((g, j) => Math.abs(g.value - Number(i === j)) < 0.001), index, { timeout: 5000 });
    ok(await p.evaluate(() => !window.starts.length), 'the three-way comparison waits for a tap');
    await tap('Lecture');
    await active(1);
    await tap('The Splash and the Waltz');
    await active(2);
    await tap('A Distant Two-Note Call');
    await active(0);
    ok(await p.evaluate(() => {
      const music = window.starts.filter(x => x[0] === 58);
      return music.length === 3 && music.every(([, start, offset]) => start === music[0][1] && Math.abs(offset - 17) < .15)
        && window.starts.filter(x => x[0] === 20).length === 1;
    }), 'all tracks start together and changing music leaves narration playing');
    ok(new URL(p.url()).searchParams.get('musique') === '1', 'current selection is shareable');
    await tap('Musique seule');
    await p.waitForFunction(() => window.faders.length === 6);
    ok(await p.evaluate(() => window.starts.filter(x => x[0] === 20).length === 1), 'isolating music omits speech');
    await tap('Musique seule');
    await p.waitForFunction(() => window.starts.filter(x => x[0] === 20).length === 2);
    await tap('Cœur');
    await p.waitForFunction(() => window.starts.at(-1)?.[2] >= 51.3);
    await active(0);
    ok(await p.evaluate(() => document.querySelector('.deck').scrollWidth <= document.querySelector('.deck').clientWidth), 'music choices fit on a small phone');
    ok(!p.errs.length, 'no error ' + p.errs.join(' | '));
  } finally { await b.close(); }
}, voices: async () => {
  const b = await launch(true);
  try {
    for (const [which, time, length, takes, line] of [
      ['intro', 77.4, 96, [1, 2, 4, 5], 'Frétiller, encore et toujours.'],
      ['ending', 25.3, 20, [1, 2, 3], 'nos spermatozoïdes comprenaient'],
    ]) {
      const p = await phone(b, { film: true, w: 320, h: 568 });
      await p.addInitScript(spy);
      await p.addInitScript(() => {
        const start = AudioBufferSourceNode.prototype.start, draw = CanvasRenderingContext2D.prototype.fillText;
        window.buffers = new Set(); window.written = new Set(); window.reads = [];
        AudioBufferSourceNode.prototype.start = function (...args) {
          if ([20, 96].includes(Math.round(this.buffer?.duration))) window.buffers.add(this.buffer);
          if (this.buffer?.sampleRate === 44100 && this.buffer.duration > 1.5) window.reads.push([this.buffer.duration, args[1]]);
          return start.apply(this, args);
        };
        CanvasRenderingContext2D.prototype.fillText = function (text, ...args) {
          if (this.canvas.closest('.cinema')) window.written.add(text);
          return draw.call(this, text, ...args);
        };
      });
      await p.goto(url + '?' + which + '=' + time + '&voix=1');
      await p.waitForFunction(s => [...window.written].join(' ').includes(s), line, { timeout: 8000 });
      ok(await p.locator('.choices button').count() === takes.length, which + ' · all takes available');
      for (const [index, i] of takes.entries()) {
        await p.getByRole('button', { name: 'Voix ' + i }).click();
        await p.waitForFunction(n => window.buffers.size === n, index + 1, { timeout: 10000 });
        const offset = await p.evaluate(n => window.starts.filter(v => v[0] === n).at(-1)[2], length);
        ok(Math.abs(offset - (which === 'intro' ? 76.82 : 8.81)) < 0.18, which + ' · take ' + i + ' restarts the same sentence');
      }
      for (const [index, effect] of ['Radio', 'Cinéma'].entries()) {
        await p.getByRole('button', { name: effect }).click();
        await p.waitForFunction(n => window.buffers.size === n, takes.length + index + 1, { timeout: 10000 });
        const offset = await p.evaluate(n => window.starts.filter(v => v[0] === n).at(-1)[2], length);
        ok(Math.abs(offset - (which === 'intro' ? 76.82 : 8.81)) < .18, effect + ' · same line, new recording');
      }
      ok(await p.evaluate(() => [...window.buffers].every(b => b.sampleRate === 44100)), which + ' · narration stays at 44.1 kHz');
      if (which === 'intro') {
        await p.getByRole('button', { name: 'Voix 2' }).click();
        await p.locator('.deck input').evaluate((el) => { window.written.clear(); el.value = 42; el.dispatchEvent(new Event('input')); });
        await p.waitForFunction(() => [...window.written].join(' ').includes('N’importe qui ne devient'));
        await p.evaluate(() => window.written.clear());
        await p.getByRole('button', { name: 'Voix 1' }).click();
        await p.waitForFunction(() => [...window.written].join(' ').includes('Tout le monde ne devient'));
        ok(true, 'the samurai subtitle follows the selected take');
      }
      await p.evaluate(() => window.starts.length = 0);
      await p.getByRole('button', { name: 'Voix seule' }).click();
      await p.waitForFunction(() => window.starts.length > 0);
      ok(await p.evaluate(n => window.starts.length === 1 && window.starts[0][0] === n, length), 'a cappella playback');
      if (which === 'intro') {
        const select = p.locator('.openings select');
        ok(await select.locator('option').count() === 13, 'original, ten variants and two other starts from take 4');
        for (const id of ['1', '8', '10', '4a', '4b']) {
          await p.evaluate(() => window.reads.length = 0);
          await select.selectOption(id);
          await p.waitForFunction(() => window.reads.length >= 2, null, { timeout: 10000 });
          ok(await p.evaluate(() => window.reads.length === 2 && window.reads[0][0] < 3 && window.reads[1][1] > 6 && window.reads[1][1] < 7), 'opening ' + id + ' replaces the original up to the next sentence');
        }
        await p.getByRole('button', { name: 'Voix 5' }).click();
        ok(await select.inputValue() === '', 'a different take keeps its own opening');
        await p.evaluate(() => window.reads.length = 0);
        await p.getByRole('button', { name: 'Voix 1' }).click();
        await p.waitForFunction(() => window.reads.at(-1)?.[1] > 6 && window.reads.at(-1)?.[1] < 7);
        ok(await select.inputValue() === '4b', 'the choice is kept when switching back');
        await p.evaluate(() => window.reads.length = 0);
        await p.getByRole('button', { name: 'Variante suivante' }).click();
        await p.waitForFunction(() => window.reads.length > 0);
        ok(await select.inputValue() === '' && await p.evaluate(() => window.reads.length === 1 && window.reads[0][1] < 3), 'restore original opening');
        ok(await p.evaluate(() => document.querySelector('.deck').scrollWidth <= document.querySelector('.deck').clientWidth), 'controls fit on a small phone');
      } else ok(await p.locator('.openings').count() === 0, 'opening choices are only for the intro');
      ok(!p.errs.length, 'no error ' + p.errs.join(' | ')); await p.close();
    }
  } finally { await b.close(); }
}, review: async () => {
  const b = await launch(true), p = await phone(b, { film: true });
  const narration = checkRadio(p, 'intro-montage');
  await p.addInitScript(spy); await p.goto(url + '?intro=96.5'); await narration;
  const at = async () => { const [m, s] = (await p.locator('.deck b').textContent()).split(' ')[0].split(':'); return m * 60 + Number(s); };
  await p.waitForFunction(() => document.querySelector('.deck b').textContent); ok(await p.getByText('Touche l’image pour le son').isVisible(), 'review: plays silently until a touch'); await p.touchscreen.tap(195, 420); await p.waitForTimeout(500); ok(await p.evaluate(() => window.ctx?.state === 'running') && await p.locator('.hint').isHidden(), 'a touch brings the sound, without a pause'); await p.screenshot({ path: 'shots/film-review.png' });
  await p.waitForFunction(() => document.querySelector('.deck b').textContent.includes('La goutte'), null, { timeout: 12000 }); ok(true, 'the film starts again by itself'); await p.waitForTimeout(600); ok(await p.evaluate(() => window.starts.some((x) => x[0] === 96)), 'with its voice');
  await p.locator('.deck input').evaluate((e) => { e.value = 42; e.dispatchEvent(new Event('input')); }); await p.waitForTimeout(700); const a = await at(); ok(a > 42.2 && a < 44 && (await p.locator('.deck b').textContent()).includes('samouraï'), 'the bar goes anywhere: ' + a); ok(await p.evaluate(() => window.starts.some((x) => x[0] === 96 && x[2] >= 42 && x[2] < 42.25)), 'the voice follows');
  const l = await p.evaluate(() => window.starts.slice(-3).map((x) => x[0])); ok(l.includes(VOICE) && l.includes(TUNE) && l.includes(END), 'the tune and the end follow too'); const calm = await hush(p); ok(calm > 2.2 && calm < 2.6, `up to the same silence: ${calm.toFixed(2)} s`); ok(await p.locator('.deck button').count() === 1, 'nothing is left to choose');
  await p.getByRole('button', { name: 'Pause' }).click(); const c = await at(); await p.waitForTimeout(500); ok(await at() === c, 'pause holds the picture');
  ok(await p.evaluate(() => JSON.parse(localStorage.getItem('sperm-racer-1')).beasts.length === 0 && !JSON.parse(localStorage.getItem('sperm-racer-1')).intro), 'the save is left alone'); ok(!p.errs.length, 'no error ' + p.errs.join(' | ')); await b.close();
} };
await Promise.all(Object.entries(parts).filter(([k]) => !part || k === part).map(([k, f]) => f().catch((e) => ok(false, `${k}: ${e.message.split('\n')[0]}`))));
console.log(bad ? bad + ' FAILED' : 'ALL GOOD'); process.exit(bad ? 1 : 0);
