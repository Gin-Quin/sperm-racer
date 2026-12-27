// Smoke test of the live site, through its buttons only: node scripts/prod.mjs [url]
import { boot, enter, launch, phone, player, zoo } from './lib.mjs';
const url = process.argv[2] ?? 'https://sperm-racer.loukoum.digital/', b = await launch(), t0 = Date.now(); let bad = 0;
const ok = (c, m) => { if (!c) bad++; console.log(((Date.now() - t0) / 1000).toFixed(1).padStart(5) + 's', c ? 'ok  ' : 'FAIL', m); }, tap = (p, n, exact = false) => p.getByRole('button', { name: n, exact }).first().click({ timeout: 15000 });
const story = async (name, n, fn) => { const P = await Promise.all(Array.from({ length: n }, () => phone(b))); try { await fn(...P); } catch (e) { ok(false, name + ': ' + e.message.split('\n')[0]); await Promise.all(P.map((p, i) => p.screenshot({ path: `shots/prod-fail-${name}${i}.png` }).catch(() => 0))); } const e = [...new Set(P.flatMap((p) => p.errs))]; ok(!e.length, name + ': no page errors ' + e.slice(0, 3).join(' | ')); await Promise.all(P.map((p) => p.context().close())); };
await Promise.all([
  // A first visit, from the bare address.
  story('new', 1, async (p) => {
    await p.goto(url); await enter(p); await p.getByRole('button', { name: 'Éclosion' }).waitFor({ timeout: 15000 }); const n = () => p.evaluate(() => JSON.parse(localStorage.getItem('sperm-racer-1')).beasts.length);
    ok(await n() === 0 && !await p.getByRole('button', { name: 'Fermer' }).count(), 'a new player owns nothing and has to hatch an egg'); await tap(p, 'Éclosion'); await p.getByRole('button', { name: 'Scénario', exact: true }).waitFor({ timeout: 15000 }); ok(await n() === 1, 'then races with it');
  }),
  // A player and somebody who has never seen the game share a race.
  story('room', 2, async (p, q) => {
    await boot(p, player({ name: 'Testeur 1' }), url, false); await tap(p, 'Jouer avec des amis'); await tap(p, 'Créer', true); await p.waitForSelector('.codebig', { timeout: 15000 }); const code = await p.locator('.codebig').innerText(); ok(/^[A-Z]{4}$/.test(code), 'room ' + code);
    await q.goto(url + '?r=' + code); await tap(q, 'Éclosion'); await q.locator('input').first().fill('Testeur 2'); await tap(q, 'Rejoindre la course'); await tap(q, 'En position'); await p.getByText('1 sur 1 en position').waitFor({ timeout: 15000 }); ok(true, 'two phones in the room');
    await tap(p, '1 course', true); await tap(p, 'Lancer la course'); await Promise.all([p, q].map((x) => x.locator('.emotes').waitFor({ state: 'attached', timeout: 15000 }))); await p.waitForTimeout(9500); await Promise.all([p, q].map((x, i) => x.screenshot({ path: `shots/prod${i}.png` }))); ok(true, 'the race runs on both');
  }),
  // Three phones, and the line of one of them goes silent in the middle of the race. HOLD=20 keeps the race going that many seconds more, for instance to deploy meanwhile.
  story('cut', 3, async (...P) => {
    for (const p of P) await p.addInitScript(() => { const W = window.WebSocket; window.net = { lines: 0, rows: {}, mute: null }; window.WebSocket = class extends W {
      constructor(u) { super(u); net.lines++; net.cur = this; this.addEventListener('message', (e) => { if (net.mute === this) return e.stopImmediatePropagation(); const m = JSON.parse(e.data); if (m.t === 'room') net.you = m.you; if (m.t === 's') for (const r of m.r) net.rows[r[0]] = { y: r[1], at: performance.now() }; }); } send(d) { if (net.mute !== this) super.send(d); } }; });
    await boot(P[0], player({ name: 'Testeur 4' }), url, false); await tap(P[0], 'Jouer avec des amis'); await tap(P[0], 'Créer', true); await P[0].waitForSelector('.codebig', { timeout: 15000 }); const code = await P[0].locator('.codebig').innerText();
    await Promise.all([1, 2].map(async (i) => { await boot(P[i], player({ name: 'Testeur ' + (4 + i) }), url + '?r=' + code, false); await tap(P[i], 'Rejoindre la course'); await P[i].waitForSelector('.qr', { timeout: 15000 }); })); await P[0].waitForFunction(() => document.querySelectorAll('.player').length === 3); await tap(P[0], '1 course', true); await tap(P[0], 'Lancer la course');
    await Promise.all(P.map((x) => x.locator('.emotes').waitFor({ state: 'attached', timeout: 15000 }))); await P[0].waitForTimeout(9000); await Promise.all(P.map((x) => x.evaluate(() => { const c = document.getElementById('game'); let t = 0; setInterval(() => { t++; c.dispatchEvent(new PointerEvent(t === 1 ? 'pointerdown' : 'pointermove', { pointerId: 7, pointerType: 'touch', clientX: 195 + Math.sin(t * 0.42) * 38, clientY: 660, bubbles: true, isPrimary: true })); }, 16); }))); await P[0].waitForTimeout(1500);
    const you = await P[2].evaluate(() => net.you), y0 = await P[0].evaluate((k) => net.rows[k].y, you); await P[2].evaluate(() => { net.mute = net.cur; }); await P[0].waitForTimeout(8000);
    const seen = () => P[0].evaluate((k) => ({ ...net.rows[k], y: net.rows[k].y }), you), a = await seen(); await P[0].waitForTimeout(700); const b2 = await seen(); ok(await P[2].evaluate(() => net.lines) === 2 && a.y > y0 && b2.y > a.y, `a silent line is replaced, the race goes on (${y0}, ${a.y}, ${b2.y})`);
    if (process.env.HOLD) { console.log('HOLDING'); await P[0].waitForTimeout(process.env.HOLD * 1000); const c = await seen(); await P[0].waitForTimeout(700); const d = await seen(); ok(c.y > b2.y && d.y > c.y, `still racing (${c.y}, ${d.y}), lines opened: ${await Promise.all(P.map((x) => x.evaluate(() => net.lines)))}`); }
  }),
  // A showcase is published, visited, then closed for good.
  story('showcase', 2, async (p, q) => {
    await p.addInitScript(() => { Object.defineProperty(navigator, 'share', { value: undefined }); Object.defineProperty(navigator, 'clipboard', { value: { writeText: (t) => { window.copied = t; return Promise.resolve(); } } }); });
    await boot(p, player({ name: 'Testeur 3', beasts: zoo().map((x) => ({ ...x, todo: [] })) }), url, false); await tap(p, 'Vitrine'); await p.locator('.case').nth(1).click(); await tap(p, 'Partager'); await tap(p, 'Envoyer un lien'); await p.waitForFunction(() => window.copied, null, { timeout: 15000 }); const link = await p.evaluate(() => window.copied); ok(link.startsWith(url + 'v/'), 'link made');
    await q.goto(link); await q.getByRole('heading', { name: 'Monique du Placard' }).waitFor({ timeout: 15000 }); ok(await q.title() === 'Monique du Placard, niveau 91', 'a visitor sees the creature'); await q.waitForTimeout(700); await q.screenshot({ path: 'shots/prod-visit.png' });
    await tap(p, 'Fermer'); await tap(p, 'Partager'); await tap(p, 'Refermer'); await p.getByText('Vitrine refermée').waitFor({ timeout: 15000 }); ok((await p.request.get(url + 'api/shelf/' + link.split('/v/')[1].split('/')[0])).status() === 404, 'closed, the link is dead');
  }),
  // One of the circuits, with its places on the map and its new things on the track.
  story('circuit', 1, async (p) => { await boot(p, player(), url, false); await tap(p, 'Scénario'); await tap(p, 'Courses libres'); await tap(p, 'Les circuits'); await p.waitForFunction(() => document.querySelectorAll('.trip').length === 5, null, { timeout: 15000 }); await p.locator('.trip').nth(3).click(); await tap(p, 'En piste'); await p.waitForTimeout(9000); await p.screenshot({ path: 'shots/prod-circuit.png' }); ok(true, 'five circuits on offer, the fourth one runs'); }),
  // The story: leafed through, explained, run.
  story('story', 1, async (p) => { await boot(p, player(), url, false); await tap(p, 'Scénario'); await p.locator('.level').first().waitFor(); await p.waitForTimeout(500); await tap(p, 'Niveau suivant'); await p.locator('.page.front[data-level="2"]').waitFor({ timeout: 5000 }); await p.waitForTimeout(700); await p.screenshot({ path: 'shots/prod-story.png' }); await tap(p, 'En piste'); await p.locator('[data-lesson]').first().waitFor({ timeout: 5000 }); await tap(p, 'En piste'); await p.waitForTimeout(9000); await p.screenshot({ path: 'shots/prod-level.png' }); ok(await p.getByRole('button', { name: 'Pause' }).count() === 1, 'the second level is explained, then runs'); }),
  // One solo race.
  story('solo', 1, async (p) => { await boot(p, player(), url, false); await tap(p, 'Scénario'); await tap(p, 'Courses libres'); await p.locator('.trip').nth(1).click(); await tap(p, 'En piste'); await p.waitForTimeout(9000); await p.screenshot({ path: 'shots/prod-solo.png' }); await p.getByRole('button', { name: 'Pause' }).first().click({ timeout: 5000 }).then(() => ok(true, 'solo race runs and pauses'), () => ok(false, 'no pause button')); }),
]);
await b.close(); console.log(bad ? bad + ' FAILED' : 'ALL GOOD'); process.exit(bad ? 1 : 0);
