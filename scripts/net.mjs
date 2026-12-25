// Connection check: three phones per room, each on a line of its own that can be cut, frozen or go silent like a mobile network. node scripts/net.mjs [baseUrl] [story,story]
import { createServer, connect } from 'node:net';
import { boot, launch, phone, player, robot, zoo } from './lib.mjs';
const url = new URL(process.argv[2] ?? 'http://localhost:8787/'), only = process.argv[3]?.split(','), t0 = Date.now(), names = ['Alice', 'Bob', 'Chloé']; let bad = 0;
const b = await launch(), wait = (ms) => new Promise((r) => setTimeout(r, ms));
/** `cut`: closed for good. `frozen`: nothing goes through, everything arrives at once afterwards. `mute`: open connections are dead but nobody is told, new ones work (from wifi to 4G). `slow`: every packet takes that long, more or less, in order. `lines` counts the game's connections. */
const line = () => new Promise((ok) => {
  const pairs = new Set(); let shut = false, cold = false, lag = 0, lines = 0;
  const srv = createServer((c) => {
    if (shut) return c.destroy(); const s = connect(+url.port, url.hostname), p = { c, s, mute: false }; pairs.add(p); if (cold) { c.pause(); s.pause(); }
    const pass = (to) => { let due = 0, queue = Promise.resolve(), left = 0; return (d) => { if (p.mute) return; if (!lag && !left) return to.write(d); left++; due = Math.max(due, performance.now() + lag * (0.5 + Math.random())); const at = due; queue = queue.then(() => wait(Math.max(0, at - performance.now()))).then(() => { left--; if (to.writable) to.write(d); }); }; };
    c.once('data', (d) => { if (d.toString('latin1', 0, 8) === 'GET /ws/') lines++; }); c.on('data', pass(s)); s.on('data', pass(c));
    const end = () => { if (p.mute) return; c.destroy(); s.destroy(); pairs.delete(p); }; for (const x of [c, s]) { x.on('close', end); x.on('error', end); }
  });
  srv.listen(0, '127.0.0.1', () => ok({ url: `http://localhost:${srv.address().port}/`, cut() { shut = true; for (const p of pairs) { p.c.destroy(); p.s.destroy(); } pairs.clear(); }, mend() { shut = false; }, slow(ms) { lag = ms; }, get lines() { return lines; }, mute() { for (const p of pairs) p.mute = true; }, freeze() { cold = true; for (const p of pairs) { p.c.pause(); p.s.pause(); } }, thaw() { cold = false; for (const p of pairs) { p.c.resume(); p.s.resume(); } }, close() { for (const p of pairs) { p.c.destroy(); p.s.destroy(); } srv.close(); } }));
});
const story = async (label, races, fn) => {
  if (only && !only.includes(label)) return; const P = [], N = [], log = (c, m) => { if (c === false) bad++; console.log(((Date.now() - t0) / 1000).toFixed(1).padStart(5) + 's', c === undefined ? '    ' : c ? 'ok  ' : 'FAIL', label + ':', m); };
  const btn = (p, n, exact = false) => p.getByRole('button', { name: n, exact }).first(), all = (f) => Promise.all(P.map(f));
  /** Passes as soon as the page agrees, fails after `ms`. */
  const sure = (p, m, f, arg, ms = 12000) => p.waitForFunction(f, arg, { timeout: ms }).then(() => { log(true, m); return true; }, () => { log(false, m); return false; });
  const me = (p) => p.evaluate(() => { const r = G.stage.race; return { id: r.me.id, y: r.me.y, dig: r.me.dig, t: r.t, bots: r.racers.filter((x) => x.kind === 'bot').length }; });
  /** Everybody sees everybody else moving. */
  const together = (m, ms) => all((p) => p.waitForFunction(() => { const r = G.stage.race; if (G.stage.mode !== 'race' || !r?.multi || r.racers.filter((x) => x.id[0] === 'p').length !== 3) return false; return r.racers.every((x) => x === r.me || x.id[0] !== 'p' || x.fin !== null || Math.abs(r.t - x.net.t) < 0.8); }, null, { timeout: ms ?? 12000 })).then(() => { log(true, m); return true; }, () => { log(false, m); return false; });
  const start = async () => { await all((p) => p.waitForFunction(() => G.stage.mode === 'race' && G.stage.race.multi && G.stage.race.t > 1, null, { timeout: 25000 })); await all(robot); };
  const nearEnd = async () => { await all((p) => p.waitForFunction(() => G.stage.race.t > 8.5, null, { timeout: 14000 })); await all((p) => p.evaluate(() => { const r = G.stage.race; r.me.y = r.level.len - 300; r.me.x = r.level.cx(r.me.y); r.me.inv = 9; })); await all((p) => p.waitForFunction(() => G.stage.race.me.dig > 0, null, { timeout: 8000 })); };
  const blow = (p) => p.evaluate(() => { const r = G.stage.race, m = r.me; m.dig = 0.999; r.headbutt(m); });
  try {
    for (let i = 0; i < 3; i++) { N.push(await line()); P.push(await phone(b, { dpr: 0.5 })); }
    const save = (i) => player({ name: names[i], music: false, sound: false, beasts: [{ ...zoo()[i], todo: [] }] });
    await boot(P[0], save(0), N[0].url); await btn(P[0], 'À plusieurs').click(); await btn(P[0], 'Créer', true).click(); await P[0].waitForSelector('.codebig'); const code = await P[0].locator('.codebig').innerText();
    const enter = async (i) => { await boot(P[i], save(i), N[i].url + '?r=' + code); await btn(P[i], 'Rejoindre la course').click(); await P[i].waitForSelector('.qr'); };
    await enter(1); await enter(2); await btn(P[0], races > 1 ? `${races} courses` : '1 course', true).click(); await P[0].waitForFunction(() => document.querySelectorAll('.player').length === 3);
    await fn({ P, N, all, btn, log, sure, me, together, start, nearEnd, blow, code });
  } catch (e) { log(false, e.message.split('\n')[0]); await Promise.all(P.map((p, i) => p.screenshot({ path: `shots/net-${label}${i}.png` }).catch(() => 0))); }
  const errs = [...new Set(P.flatMap((p) => p.errs))].filter((e) => !/WebSocket|ERR_|Failed to load|Failed to fetch/.test(e)); log(!errs.length, 'no page errors ' + errs.slice(0, 3).join(' | ')); N.forEach((n) => n.close()); await Promise.all(P.map((p) => p.context().close().catch(() => 0)));
};
await Promise.all([
  story('salon', 1, async ({ P, N, btn, sure, log, start, together }) => {
    N[0].cut(); await sure(P[1], 'the others see the host is away', () => document.querySelectorAll('.player').length === 3 && document.querySelectorAll('.player.off').length === 1); await wait(1500); await P[0].screenshot({ path: 'shots/net-lost.png' }); await P[1].screenshot({ path: 'shots/net-away.png' }); N[0].mend();
    await sure(P[0], 'the host is back in the room, still the host', () => document.querySelectorAll('.player').length === 3 && !document.querySelector('.player.off') && [...document.querySelectorAll('.btn')].some((x) => x.textContent.startsWith('Lancer')));
    await sure(P[1], 'and the others see it', () => document.querySelectorAll('.player').length === 3 && !document.querySelector('.player.off'));
    // A phone falls off just as the race starts.
    N[2].cut(); await wait(600); await btn(P[0], 'Lancer la course').click(); await wait(1500); N[2].mend(); await sure(P[2], 'whoever fell off at the start still races', () => G.stage.mode === 'race' && G.stage.race.multi); await start(); await together('three phones racing together');
    // The page is thrown away by the phone and opened again.
    await wait(2500); const y = await P[1].evaluate(() => G.stage.race.me.y); await P[1].reload(); await P[1].waitForFunction(() => window.G); await P[1].waitForFunction(() => G.stage.mode === 'race' && G.stage.race.multi, null, { timeout: 8000 }); const z = await P[1].evaluate(() => G.stage.race.me.y); log(z > y - 700, `a reloaded page resumes where it was (${Math.round(y)}, then ${Math.round(z)})`);
  }),
  story('muet', 1, async ({ P, N, btn, sure, log, me, start, together, nearEnd, blow }) => {
    await btn(P[0], 'Lancer la course').click(); await start(); await wait(1500); const a = await me(P[2]); N[2].mute(); log(undefined, 'the line of a guest goes silent'); await wait(5500);
    await together('a silent line is noticed and replaced', 9000); const c = await me(P[2]); log(c.y > a.y, `the race went on for the one who fell off (${Math.round(a.y)}, then ${Math.round(c.y)})`);
    await nearEnd(); N[1].cut(); await wait(300); await blow(P[1]); log(undefined, 'a player finishes while offline'); await wait(2500); N[1].mend(); await wait(1500); await blow(P[0]); await wait(300); await blow(P[2]);
    await Promise.all(P.map((p) => p.waitForSelector('.big.pop', { timeout: 20000 }))); const first = await P[0].locator('.players .player').first().innerText(); log(/Bob/.test(first) && !/abandon/.test(first), 'that finish counts, in the right order: ' + first.replace(/\s+/g, ' '));
  }),
  story('hôte', 3, async ({ P, N, all, btn, sure, log, me, start, together, nearEnd, blow }) => {
    await btn(P[0], 'Lancer la course').click(); await start(); await wait(1000); const a = await me(P[0]); N[0].mute(); log(undefined, 'the line of the host goes silent'); await wait(5500); await together('the host is back', 9000); await wait(600);
    const c = await all(me); log(c[0].y > a.y, `the host did not start over (${Math.round(a.y)}, then ${Math.round(c[0].y)})`); log(c.filter((x) => x.bots).length === 1, 'exactly one phone runs the bots: ' + c.map((x) => x.bots)); const ys = () => P[2].evaluate(() => G.stage.race.racers.filter((r) => r.id[0] === 'b').map((r) => r.y)), y0 = await ys(); await wait(1200); const y1 = await ys(); log(y1.every((y, i) => y > y0[i] + 80), 'the bots are moving');
    await nearEnd(); for (const p of P) { await blow(p); await wait(150); } await all((p) => p.waitForSelector('.big.pop', { timeout: 15000 })); log(true, 'results on every phone');
    // One falls off between two races while the others are ready.
    const mutate = async (p) => { await btn(p, 'Continuer').click(); if (await p.evaluate(() => G.current().todo.length)) { await btn(p, 'Je la veux').click(); await btn(p, 'parfait').click(); await btn(p, 'Continuer').click(); } }; N[2].cut(); await Promise.all([mutate(P[0]), mutate(P[1])]); await wait(2500); N[2].mend(); await wait(500); await mutate(P[2]); await start(); await together('nobody is left out of the next race');
  }),
  story('lent', 1, async ({ P, N, btn, log, start, together }) => {
    await btn(P[0], 'Lancer la course').click(); await start(); const n0 = N.map((n) => n.lines); N[1].slow(350); N[2].slow(700); log(undefined, 'two phones on a poor network, 0.7 s and 1.4 s there and back'); await wait(9000);
    for (let i = 0; i < 2; i++) { N[2].freeze(); await wait(2500); N[2].thaw(); await wait(3000); } const n1 = N.map((n) => n.lines); log(n1.every((n, i) => n === n0[i]), 'a slow line is never dropped, even with holes of 2.5 s: ' + n1.map((n, i) => n - n0[i])); N[1].slow(0); N[2].slow(0); await together('three phones still racing together');
  }),
  story('gel', 1, async ({ P, N, btn, sure, log, me, start, together }) => {
    await btn(P[0], 'Lancer la course').click(); await start(); await wait(1000); const a = await me(P[1]); N[1].freeze(); log(undefined, 'the network of a guest freezes for eight seconds'); await wait(8000); N[1].thaw(); await together('everything is back after the freeze', 9000); const c = await me(P[1]); log(c.y > a.y, `the guest did not start over (${Math.round(a.y)}, then ${Math.round(c.y)})`);
    // Every line falls at once: a new version of the server.
    N.forEach((n) => n.cut()); await wait(1200); N.forEach((n) => n.mend()); await wait(500); await together('three phones back after a server restart', 9000); const d = await me(P[1]); log(d.y > c.y, 'nobody started over');
    // Same browser, second tab: the first one says so instead of going quiet.
    const q = await P[2].context().newPage(); await q.goto(P[2].url()); await q.waitForFunction(() => window.G); await btn(q, 'Rejoindre la course').click({ timeout: 4000 }).catch(() => 0); await sure(P[2], 'a second tab takes over, and the first one says so', () => /autre onglet/.test(document.body.innerText), null, 6000);
  }),
  story('poche', 1, async ({ P, N, btn, sure, log, start, together, code }) => {
    const hide = (p, on) => p.evaluate((on) => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => on }); document.dispatchEvent(new Event('visibilitychange')); }, on), hosts = () => [...document.querySelectorAll('.btn')].some((x) => x.textContent.startsWith('Lancer'));
    // Leaving on purpose frees the place at once.
    await P[2].getByRole('button', { name: 'Fermer' }).first().click(); await sure(P[0], 'whoever leaves disappears from the room', () => document.querySelectorAll('.player').length === 2, null, 2000);
    // A page older than the site reloads itself in the lobby, once, and goes back to its room.
    await P[2].route((u) => u.pathname === '/' && !u.search, (r) => r.fulfill({ contentType: 'text/html', body: '<script type="module" src="/assets/index-newer.js"></script>' })); await P[2].goto(N[2].url + '?r=' + code); await btn(P[2], 'Rejoindre la course').click();
    await sure(P[2], 'an outdated page reloads and comes back by itself', () => performance.getEntriesByType('navigation')[0].type === 'reload' && document.querySelectorAll('.player').length === 3 && !document.querySelector('.player.off'));
    // The host sends the invitation from another app: the phone cuts the line without a word.
    await hide(P[0], true); N[0].mute(); await sure(P[1], 'somebody else can start while the host is away', hosts, null, 13000); await hide(P[0], false); await sure(P[0], 'the host is back within three seconds, and host again', () => !document.querySelector('.offline') && document.querySelectorAll('.player:not(.off)').length === 3 && [...document.querySelectorAll('.btn')].some((x) => x.textContent.startsWith('Lancer')), null, 3500); await sure(P[1], 'only one host', () => ![...document.querySelectorAll('.btn')].some((x) => x.textContent.startsWith('Lancer')), null, 2000);
    N[0].cut(); await wait(300); await btn(P[0], 'Lancer la course').click(); await wait(500); N[0].mend(); log(undefined, 'the start button is touched during a cut'); await start(); log(true, 'the race starts as soon as the line is back'); await wait(2500);
    // The host's screen is hidden, its line is fine: the bots must not wait.
    await P[0].evaluate(() => { G.stage.covered = true; }); await sure(P[1], 'the bots move to a phone that is racing', () => G.stage.race.racers.some((x) => x.kind === 'bot') || null, null, 6000).catch(() => 0); const n = () => Promise.all([1, 2].map((i) => P[i].evaluate(() => G.stage.race.racers.filter((x) => x.kind === 'bot').length))); log((await n()).filter(Boolean).length === 1, 'one phone took them over: ' + await n());
    await P[0].evaluate(() => { G.stage.covered = false; }); await together('the first host is back in the race'); log(await P[0].evaluate(() => G.stage.race.racers.every((x) => x.kind !== 'bot')), 'and leaves the bots where they are');
  }),
]);
await b.close(); console.log(bad ? bad + ' FAILED' : 'ALL GOOD'); process.exit(bad ? 1 : 0);
