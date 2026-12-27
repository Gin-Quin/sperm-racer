// Reversing, and the mutations earned at levels 10, 25 and 50: node scripts/mutations.mjs [baseUrl] [story,story]. Contact sheet in shots/mutations.png.
import { boot, finish, launch, phone, player, robot, zoo } from './lib.mjs';
const url = process.argv[2] ?? 'http://localhost:8787/', only = process.argv[3]?.split(','), max = process.env.ENGINE ? 30000 : 12000, b = await launch(), t0 = Date.now(), sheets = { mutations: [] }; let bad = 0;
const ok = (c, m) => { if (!c) bad++; console.log(((Date.now() - t0) / 1000).toFixed(1).padStart(5) + 's', c ? 'ok  ' : 'FAIL', m); };
const snap = async (sheet, i, label, p) => { sheets[sheet][i] = [label, (await p.screenshot()).toString('base64')]; }, tap = (p, n) => p.getByRole('button', { name: n }).first().click({ timeout: max });
const story = async (name, o, fn) => { if (only && !only.includes(name)) return; const p = await phone(b, { dpr: 1.5, ...o }); try { await fn(p); } catch (e) { ok(false, name + ': ' + e.message.split('\n')[0]); await p.screenshot({ path: `shots/fail-${name}.png` }).catch(() => 0); } const e = [...new Set(p.errs)]; if (e.length) ok(false, name + ' page errors: ' + e.slice(0, 3).join(' | ')); await p.context().close(); };
const race = async (p, o) => { await p.evaluate((o) => { G.run(G.trip(o)); G.stage.race.t = -0.1; }, o); await robot(p); await p.waitForFunction(() => G.stage.race.t > 0.3); };
/** A creature brought to a given level: its layers are repeated or cut. */
const grown = (lv, o = {}) => { const src = zoo()[1]; return { ...src, id: 'g' + String(lv).padStart(9, '0'), name: 'Niveau ' + lv, pack: src.pack.slice(0, 8 * (lv + 1)), todo: [], ...o }; };
const genes = (p) => p.evaluate(() => G.save.beasts.map((x) => [x.name, x.genes, x.given]));

await Promise.all([
  story('reverse', {}, async (p) => {
    await boot(p, player({ music: false }), url); await race(p, { theme: 2, seed: 8 }); await p.waitForTimeout(3000); const see = () => p.evaluate(() => { const m = G.stage.race.me; return { v: m.v, b: m.brake, a: m.twirl, s: m.spin }; }), v0 = (await see()).v; await p.evaluate(() => robot.do('back')); await p.waitForFunction(() => G.stage.race.me.brake > 0.4, null, { timeout: max, polling: 'raf' }); const m = await see(), hurt = await p.evaluate(() => { const r = G.stage.race; r.me.inv = 0; return r.hit(r.me, r.me.x - 5, 'spike'); });
    ok(m.b > 0.2 && m.a > 1 && m.v < v0 * 0.85, `thumb down: spins (${m.a.toFixed(1)} rad) and slows (${Math.round(v0)} to ${Math.round(m.v)})`); ok(!hurt, 'nothing can touch it meanwhile'); await p.waitForFunction(() => G.stage.race.me.brake === 0, null, { timeout: 2500 }); const go = await see(); await p.waitForTimeout(700); const e = await see(); ok(go.v > m.v && e.a === 0 && e.v > m.v * 1.2, `thumb up: off again (${Math.round(go.v)}, then ${Math.round(e.v)}), facing forward`);
  }),
  story('level-10', {}, async (p) => {
    // One evolution away from level 10, with a second creature on the shelf.
    const last = grown(9, { todo: [{ cat: 'hat', stars: 2, seed: 5 }] }), other = grown(3); await boot(p, player({ beasts: [last, other], cur: last.id }), url); ok((await genes(p)).every(([, g, n]) => g === '----------' && n === 0), 'a save from before gets no mutation below level 10');
    await p.evaluate(() => G.play()); await tap(p, 'Je la veux'); await tap(p, 'parfait'); await p.waitForTimeout(500); await snap('mutations', 0, 'level 10 reached', p); await tap(p, 'Choisir une mutation'); await p.waitForSelector('.genes .mini'); ok(await p.locator('.genes .mini').count() === 3, 'three mutations on offer'); await p.waitForTimeout(500); await snap('mutations', 1, 'for itself', p);
    await p.locator('.strip .chip').nth(1).click(); await p.locator('.genes .mini').nth(1).click(); await p.waitForTimeout(500); await snap('mutations', 2, 'for another one', p); await tap(p, 'Greffer'); await p.waitForTimeout(600); await snap('mutations', 3, 'done', p); const g = await genes(p); ok(g[0][1] === '----------' && g[0][2] === 1 && g[1][1] !== '----------' && g[1][2] === 0, 'the other creature carries it: ' + JSON.stringify(g));
    await tap(p, 'Continuer'); await p.waitForTimeout(400); ok(await p.locator('.genes').count() === 0, 'only once'); await p.reload(); await p.waitForFunction(() => window.G); ok(JSON.stringify(await genes(p)) === JSON.stringify(g), 'it survives a reload');
    // It really races with it.
    await p.evaluate(() => { G.save.cur = G.save.beasts[1].id; }); await race(p, { theme: 1, seed: 3 }); ok(await p.evaluate(() => Object.values(G.stage.race.me.genome).filter(Boolean).length) === 1, 'and works in a race');
  }),
  story('no-powers', {}, async (p) => { // powers are gone: whoever carried one chooses again, whether it was its own or a present
    const own = grown(12, { id: 'gown000000', genes: '--------31', given: 1 }), got = grown(3, { id: 'ggot000000', genes: '11------42', given: 0 }), s = player({ beasts: [own, got], cur: own.id }); delete s.v5; delete s.v6; delete s.lazy; await boot(p, s, url);
    ok(JSON.stringify((await genes(p)).map((x) => x.slice(1))) === JSON.stringify([['----------', 0], ['11--------', -2]]), 'powers are handed back: ' + JSON.stringify(await genes(p)));
    await tap(p, /Mutation du niveau \d+ à choisir/); await tap(p, 'Compris'); await tap(p, /Greffer/); await tap(p, 'Continuer'); await p.waitForTimeout(300); await p.evaluate(() => { G.save.cur = 'ggot000000'; G.play(); });
    for (let i = 0; i < 2; i++) { await p.waitForSelector('.genes .mini'); await p.locator('.strip .chip').first().click(); await tap(p, 'Greffer'); if (!i) await tap(p, 'Mutation suivante'); } await tap(p, 'Continuer'); const g = await genes(p); ok(g[0][2] === 1 && g[1][2] === 0 && g.every((x) => x[1].endsWith('--')), 'and chosen again, once each: ' + JSON.stringify(g));
  }),
  story('level-50', { w: 360, h: 620 }, async (p) => {
    const old = grown(50); delete old.genes; await boot(p, player({ beasts: [old], cur: old.id }), url); await p.waitForTimeout(500); await snap('mutations', 4, 'home, three to choose, small phone', p); await tap(p, /Mutation du niveau \d+ à choisir/);
    for (let i = 0; i < 3; i++) { await p.waitForSelector('.genes .mini'); await p.waitForTimeout(300); if (!i) await snap('mutations', 5, 'small phone', p); await p.locator('.genes .mini').nth(i % await p.locator('.genes .mini').count()).click(); const fits = await p.evaluate(() => [...document.querySelectorAll('.panel .btn')].every((x) => x.getBoundingClientRect().bottom <= innerHeight)); if (!fits) ok(false, 'the button is off the screen'); await tap(p, 'Greffer'); if (i < 2) await tap(p, 'Mutation suivante'); }
    const [[, g, n]] = await genes(p); ok(n === 3 && g !== '----------', `levels 10, 25 and 50 for a creature that was already there: ${g}`); await tap(p, 'Continuer'); await p.evaluate(() => G.sheet(G.save.beasts[0])); await p.waitForTimeout(600); await snap('mutations', 6, 'its sheet', p); await p.evaluate(() => document.querySelector('.genome')?.scrollIntoView()); await p.waitForTimeout(200); await snap('mutations', 7, 'its mutations', p);
  }),
  story('winner', {}, async (p) => {
    // The whole way: a race won, an evolution placed, level 25, a mutation, the next race.
    const x = grown(24, { genes: undefined, given: 1 }); await boot(p, player({ beasts: [x], cur: x.id }), url); await tap(p, 'Scénario'); await tap(p, 'Courses libres'); await tap(p, 'En piste'); await p.waitForFunction(() => G.stage.mode === 'race' && G.stage.race.t > 1, null, { timeout: max + 5000 }); await finish(p); await tap(p, /Faire évoluer/); await tap(p, 'Je la veux'); await tap(p, 'parfait'); await tap(p, 'Choisir une mutation'); await p.locator('.genes .mini').first().click(); await tap(p, 'Greffer'); await tap(p, 'Continuer'); await p.waitForTimeout(500); const [[, g, n]] = await genes(p); ok(n === 2 && g !== '----------', 'a mutation at level 25, after a race won: ' + g);
  }),
]);
for (const [name, pics] of Object.entries(sheets)) { if (!pics.length) continue; const cols = 4, q = await b.newPage({ viewport: { width: cols * 330, height: 100 } }); await q.setContent(`<body style="margin:0;background:#20123f;color:#fff;font:14px sans-serif;display:grid;gap:8px;align-items:start;grid-template-columns:repeat(${cols},1fr)">` + pics.filter(Boolean).map(([l, u]) => `<div>${l}<img style="width:100%;display:block" src="data:image/png;base64,${u}"></div>`).join('')); await q.waitForTimeout(300); await q.screenshot({ path: `shots/${name}.png`, fullPage: true }); }
await b.close(); console.log(bad ? bad + ' FAILED' : 'ALL GOOD'); process.exit(bad ? 1 : 0);
