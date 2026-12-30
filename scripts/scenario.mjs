// The story through its real buttons (races are shortened, except one): node scripts/scenario.mjs [baseUrl]
import { boot, finish, finishedLevels, launch, phone, player, robot } from './lib.mjs';
const url = process.argv[2] ?? 'http://localhost:8787/', b = await launch(), t0 = Date.now(); let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log(((Date.now() - t0) / 1000).toFixed(1).padStart(5) + 's', c ? 'ok  ' : 'FAIL', m); };
const tap = (p, n, exact = false) => p.getByRole('button', { name: n, exact }).first().click({ timeout: 15000 }), front = (p, n) => p.locator(`.page.front[data-level="${n}"]`).waitFor({ timeout: 5000 }).then(() => true, () => false), lessons = (p) => p.locator('[data-lesson]').count();
const go = (p) => p.waitForFunction(() => G.stage.mode === 'race' && G.stage.race.t > 0.5, null, { timeout: 15000 }), feat = (p, i) => p.evaluate((i) => G.save.feats[i], i), level = (p) => p.evaluate(() => G.stage.race.level.world.story?.id);
/** A real finger across the screen. */
const swipe = async (p, dx, step = 16) => { const c = await p.context().newCDPSession(p), pt = (x) => [{ x, y: 300 }]; await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pt(195) }); for (let i = 1; i <= 8; i++) { await c.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: pt(195 + (dx * i) / 8) }); await p.waitForTimeout(step); } await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await p.waitForTimeout(700); };
/** Four phones at a time: more would starve each other. */
let busy = 0; const wait = [], seat = () => busy < 4 ? (busy++, Promise.resolve()) : new Promise((r) => wait.push(r)), leave = () => { const r = wait.shift(); if (r) r(); else busy--; };
const story = async (name, save, fn, o) => { await seat(); const p = await phone(b, { dpr: 1, ...o }); try { await boot(p, save, url); await fn(p); } catch (e) { ok(false, name + ': ' + e.message.split('\n')[0]); await p.screenshot({ path: `shots/fail-story-${name}.png` }).catch(() => 0); } ok(!p.errs.length, name + ': no page errors ' + [...new Set(p.errs)].slice(0, 3)); await p.context().close(); leave(); };
await Promise.all([
  story('leaf', player(), async (p) => {
    await tap(p, 'Scénario'); ok(await front(p, 1) && await p.locator('.level').count() === 13, 'twelve levels and the bonus race, the first one in front'); await p.waitForTimeout(400);
    ok(await p.locator('.level:not(.shut)').count() === 1 && await p.locator('.shut .view').evaluateAll((views) => views.length === 12 && views.every((v) => v.textContent === '?')) && !await p.locator('.shut :is(canvas, .line, .bar, .done, .loot)').count(), 'only level 1 is revealed, with no spoilers on locked cards');
    await swipe(p, -170); ok(await front(p, 2), 'a drag turns one page'); await swipe(p, 170); ok(await front(p, 1), 'and back'); await swipe(p, -45, 4); ok(await front(p, 2), 'a short flick is enough'); await swipe(p, -30, 45); ok(await front(p, 2) && await lessons(p) === 0, 'a hesitation changes nothing'); await swipe(p, 60, 4); await swipe(p, 120); ok(await front(p, 1), 'the first page is the end of the row'); await tap(p, 'Niveau suivant'); ok(await front(p, 2), 'arrows too'); await p.locator('.dot').nth(10).click(); ok(await front(p, 11), 'a dot goes straight to level 11'); await p.waitForTimeout(700);
    ok(await p.locator('.page.front .level').isDisabled() && await p.getByRole('button', { name: 'En piste' }).isDisabled() && await p.getByRole('button', { name: 'Les nouveautés' }).isDisabled(), 'a locked card cannot start a race or show lessons');
    await p.touchscreen.tap(195, 300); await p.evaluate(() => G.briefing(10));
    ok(await lessons(p) === 0 && await p.evaluate(() => G.stage.mode === 'attract' && G.save.feats.every((f) => !f.met)), 'even a direct attempt leaves progress untouched');
    await p.locator('.dot').nth(11).click(); ok(await front(p, 12) && await p.getByRole('button', { name: 'En piste' }).isDisabled(), 'level 12 is there, and shut');
    await p.waitForTimeout(700); await p.touchscreen.tap(195, 300); ok(await lessons(p) === 0 && await p.evaluate(() => G.stage.mode) === 'attract', 'tapping it does nothing'); await tap(p, 'Courses libres'); ok(await p.locator('.trip').count() === 3, 'free races are one tap away'); await tap(p, 'Fermer'); ok(await front(p, 12), 'and lead back here'); await tap(p, 'Fermer'); ok(await p.locator('.menu').isVisible(), 'then home');
  }),
  // Eyes, arms and legs used to force all eleven rewards to be mouths.
  story('rewards', player({ feats: finishedLevels(10), beasts: [{ ...player().beasts[0], pack: 'AQAAAAAAAQGNeZwBdgGleZwBhAGNnZwB' }] }), async (p) => {
    await tap(p, 'Scénario'); ok(await front(p, 11), 'the first unfinished level is selected');
    const cards = await p.locator('.loot > span:last-child').allTextContents();
    ok(cards.length === 11 && new Set(cards).size === 11 && cards[10] === 'Bouches', 'different rewards, with the missing basic on the newest level');
    await tap(p, 'En piste'); ok(await lessons(p) === 3, 'the newly opened level explains itself first'); await tap(p, 'Fermer');
    ok(await front(p, 11) && await p.locator('.page.front .loot > span:last-child').textContent() === 'Bouches', 'closing keeps the same level and reward');
    await tap(p, 'En piste'); await tap(p, 'En piste'); await go(p); await finish(p);
    await p.getByRole('button', { name: /Faire évoluer/ }).waitFor({ timeout: 40000 });
    ok(await p.evaluate(() => G.current().todo[0].cat === 'mouth'), 'the evolution matches the card');
    await p.evaluate(() => G.chapters()); ok(await p.locator('[data-level="12"] .level').isEnabled(), 'finishing level 11 opens the last level');
  }),
  story('fourth', player(), async (p) => {
    await tap(p, 'Scénario'); await tap(p, 'En piste'); await tap(p, 'En piste'); await go(p);
    await p.evaluate(() => { const r = G.stage.race; for (const x of r.racers.filter((x) => x !== r.me).slice(0, 3)) x.fin = r.t; });
    await finish(p); await tap(p, 'Autre niveau');
    ok((await feat(p, 0)).place === 4 && await front(p, 2) && await p.locator('.level:not(.shut)').count() === 2 && !await p.evaluate(() => G.current().todo.length), 'fourth place unlocks level 2 without a podium reward');
    await p.reload(); await p.waitForFunction(() => !!window.G); await tap(p, 'Scénario');
    ok(await front(p, 2) && await p.locator('.page.front .level').isEnabled(), 'a finish outside the podium survives a reload');
  }),
  story('win', player(), async (p) => {
    const was = await p.evaluate(() => ({ skill: G.save.skill, todo: G.current().todo.length })); await tap(p, 'Scénario'); await p.waitForTimeout(400); await p.locator('.page.front .level').click(); ok(await lessons(p) === 3, 'tapping the card opens the level'); await tap(p, 'En piste'); await go(p);
    ok(await level(p) === 0 && await p.evaluate(() => G.stage.race.me.name === G.current().name && G.stage.race.racers.length === 5), 'my creature against the four rivals of level 1'); await finish(p, false); await p.getByRole('button', { name: 'Revanche' }).waitFor({ timeout: 40000 }); const f = await feat(p, 0); ok(f.met && f.place === 0 && f.far < 100, 'a lost race: no star ' + JSON.stringify(f)); await p.screenshot({ path: 'shots/story-lost.png' });
    await tap(p, 'Revanche'); await go(p); ok(true, 'second time: no explanation'); await finish(p); await p.getByRole('button', { name: /Faire évoluer/ }).waitFor({ timeout: 40000 }); await p.screenshot({ path: 'shots/story-won.png' }); const g = await feat(p, 0), s = await p.evaluate(() => ({ skill: G.save.skill, todo: G.current().todo.length })); ok(g.far === 100 && g.place === 1 && g.time > 0 && s.todo === was.todo + 1, 'won: 100 %, three stars, one evolution ' + JSON.stringify(g)); ok(s.skill === was.skill, 'free races do not get harder for it');
    await tap(p, /Faire évoluer/); await tap(p, 'Je la veux'); await tap(p, 'parfait'); await tap(p, 'Continuer'); ok(await front(p, 2), 'then the page of level 2'); await p.reload(); await p.waitForFunction(() => !!window.G); await p.waitForTimeout(300); await p.evaluate(() => G.chapters()); ok(await front(p, 2) && await p.locator('[data-level="1"] .medals .on').count() === 3, 'all of it survives a reload');
  }),
  story('quit', player({ feats: [...finishedLevels(8), null, ...finishedLevels(1)] }), async (p) => { await p.evaluate(() => G.run(G.trip({ story: 8 }))); await go(p); await p.evaluate(() => { const r = G.stage.race; r.me.y = r.level.len * 0.5; r.me.x = r.me.tx = r.me.px = r.level.cx(r.me.y); }); await tap(p, 'Pause'); await tap(p, 'Abandonner'); const f = await feat(p, 8); ok(f.far >= 44 && f.far <= 47 && !f.place, 'given up half way: ' + f.far + ' %'); await tap(p, 'Autre niveau'); ok(await front(p, 9) && await p.locator('.level:not(.shut)').count() === 9 && (await feat(p, 9)).place === 1, 'an abandoned level blocks later levels and keeps old records intact'); }),
  story('real', player({ beasts: [{ ...player().beasts[0], pack: player().beasts[0].pack }] }), async (p) => { await p.evaluate(() => G.run(G.trip({ story: 0 }))); await go(p); await robot(p); await p.waitForFunction(() => G.stage.race.me.fin !== null, null, { timeout: 150000 }); const r = await p.evaluate(() => [G.stage.race.me.rank, G.stage.race.t.toFixed(0)]); ok(r[0] <= 3, `level 1 run for real by a robot thumb: place ${r[0]} in ${r[1]} s`); }),
  ...[[360, 640], [320, 568], [430, 932]].map(([w, hh]) => story(`${w}x${hh}`, player({ feats: finishedLevels(10) }), async (p) => { await p.evaluate(() => G.chapters()); await p.waitForTimeout(500); const o = await p.evaluate(() => { const s = document.querySelector('.screen'), r = document.querySelector('.reel').getBoundingClientRect(); return Math.max(s.scrollHeight - s.clientHeight, ...[...document.querySelectorAll('.level')].map((x) => { const q = x.getBoundingClientRect(); return Math.max(q.bottom - r.bottom, r.top - q.top); })); }); let l = 0; for (let i = 0; i < 11; i++) { await p.evaluate((i) => G.briefing(i), i); await p.waitForTimeout(120); l = Math.max(l, await p.evaluate(() => { const s = document.querySelector('.screen'); return s.scrollHeight - s.clientHeight; })); } ok(o <= 0 && (l <= 2 || hh < 600), `${w} x ${hh}: everything fits (${o.toFixed(0)}, ${l})`); }, { w, h: hh })),
]);
await b.close(); console.log(bad ? bad + ' FAILED' : 'ALL GOOD'); process.exit(bad ? 1 : 0);
