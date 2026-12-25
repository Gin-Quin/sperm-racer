// Surprises on the track, and mutations earned at levels 10, 25 and 50: node scripts/gifts.mjs [baseUrl] [story,story]. Contact sheets in shots/gifts.png and shots/mutations.png.
import { boot, finish, launch, phone, player, robot, zoo } from './lib.mjs';
const url = process.argv[2] ?? 'http://localhost:8787/', only = process.argv[3]?.split(','), max = process.env.ENGINE ? 30000 : 12000, b = await launch(), t0 = Date.now(), sheets = { gifts: [], mutations: [] }; let bad = 0;
const ok = (c, m) => { if (!c) bad++; console.log(((Date.now() - t0) / 1000).toFixed(1).padStart(5) + 's', c ? 'ok  ' : 'FAIL', m); };
const snap = async (sheet, i, label, p) => { sheets[sheet][i] = [label, (await p.screenshot()).toString('base64')]; }, tap = (p, n) => p.getByRole('button', { name: n }).first().click({ timeout: max });
const story = async (name, o, fn) => { if (only && !only.includes(name)) return; const p = await phone(b, { dpr: 1.5, ...o }); try { await fn(p); } catch (e) { ok(false, name + ': ' + e.message.split('\n')[0]); await p.screenshot({ path: `shots/fail-${name}.png` }).catch(() => 0); } const e = [...new Set(p.errs)]; if (e.length) ok(false, name + ' page errors: ' + e.slice(0, 3).join(' | ')); await p.context().close(); };
const race = async (p, o) => { await p.evaluate((o) => { G.run(G.trip(o)); G.stage.race.t = -0.1; }, o); await robot(p); await p.waitForFunction(() => G.stage.race.t > 0.3); };
const GIFTS = ['beans', 'duck', 'rocket', 'disco', 'coffee', 'hop', 'mini', 'nursery', 'horn', 'magnet'];
/** A creature brought to a given level: its layers are repeated or cut. */
const grown = (lv, o = {}) => { const src = zoo()[1]; return { ...src, id: 'g' + String(lv).padStart(9, '0'), name: 'Niveau ' + lv, pack: src.pack.slice(0, 8 * (lv + 1)), todo: [], ...o }; };
const genes = (p) => p.evaluate(() => G.save.beasts.map((x) => [x.name, x.genes, x.given]));

const powers = async (list) => { for (const g of list) await story(g, {}, async (p) => {
  await boot(p, player({ music: false }), url); await race(p, { theme: GIFTS.indexOf(g), seed: 7 }); await p.evaluate(() => { const r = G.stage.race, L = r.level, y = 9000; r.racers.forEach((x, i) => { x.y = y + (x === r.me ? 0 : 200 - i * 70); x.x = x.tx = x.px = L.cx(x.y) + ((i * 53) % 140) - 70; x.v = 600; x.gate = 1e9; }); G.stage.cam.y = r.me.y; });
  await p.waitForTimeout(300); const s = await p.evaluate((g) => { const r = G.stage.race, m = r.me, y = m.y, t = r.t; window.seen = { hurt: 0 }; r.give(m, g); return { y, t }; }, g); await p.waitForFunction(([t, d]) => G.stage.race.t > t + d, [s.t, g === 'hop' ? 0.45 : 0.8], { polling: 30 });
  const live = await p.evaluate(() => G.stage.race.me.gift); await snap('gifts', 2 + GIFTS.indexOf(g), g, p); ok(live !== null, `${g}: at work`); await p.waitForFunction((g) => G.stage.race.me.gift !== g, g, { timeout: max }); const e = await p.evaluate(() => ({ y: G.stage.race.me.y, t: G.stage.race.t, bad: [G.stage.race.me.x, G.stage.race.me.y, G.stage.race.me.v].some((x) => !Number.isFinite(x)) }));
  ok(!e.bad && e.t - s.t < 12, `${g}: over after ${(e.t - s.t).toFixed(1)}s, ${Math.round((e.y - s.y) / (e.t - s.t))} units/s`);
}); };
await Promise.all([
  powers(GIFTS.slice(0, 5)), powers(GIFTS.slice(5)),
  story('rows', {}, async (p) => {
    await boot(p, player({ music: false }), url); await race(p, { theme: 0, seed: 21, twist: 'party' });
    const n = await p.evaluate(() => { const r = G.stage.race, L = r.level, rows = []; L.near(0, L.len, (e) => { if (e.k === 'gift') rows.push(e.y); }); rows.sort((a, c) => a - c); window.got = []; const give = r.give.bind(r); r.give = (x, g) => { if (x === r.me) window.got.push(g); give(x, g); }; const y = rows.find((v) => v > 5000) - 520; r.racers.forEach((x, i) => { x.y = y - (x === r.me ? 0 : 200 + i * 60); x.x = x.tx = x.px = L.cx(x.y); x.gate = 1e9; }); G.stage.cam.y = y; return rows.length; });
    ok(n > 20, `${n} parcels on a birthday track`); await p.waitForTimeout(280); await snap('gifts', 0, 'a row of parcels', p); await p.waitForFunction(() => window.got.length > 0, null, { timeout: max + 5000 }); await p.waitForTimeout(350); await snap('gifts', 1, 'opened', p); ok(true, 'the thumb opens one: ' + await p.evaluate(() => window.got.join()));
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
  story('level-50', { w: 360, h: 620 }, async (p) => {
    const old = grown(50); delete old.genes; await boot(p, player({ beasts: [old], cur: old.id }), url); await p.waitForTimeout(500); await snap('mutations', 4, 'home, three to choose, small phone', p); await tap(p, 'Choisir une mutation');
    for (let i = 0; i < 3; i++) { await p.waitForSelector('.genes .mini'); await p.waitForTimeout(300); if (!i) await snap('mutations', 5, 'small phone', p); await p.locator('.genes .mini').nth(i % await p.locator('.genes .mini').count()).click(); const fits = await p.evaluate(() => [...document.querySelectorAll('.panel .btn')].every((x) => x.getBoundingClientRect().bottom <= innerHeight)); if (!fits) ok(false, 'the button is off the screen'); await tap(p, 'Greffer'); if (i < 2) await tap(p, 'Mutation suivante'); }
    const [[, g, n]] = await genes(p); ok(n === 3 && g !== '----------', `levels 10, 25 and 50 for a creature that was already there: ${g}`); await tap(p, 'Continuer'); await p.evaluate(() => G.sheet(G.save.beasts[0])); await p.waitForTimeout(600); await snap('mutations', 6, 'its sheet', p); await p.evaluate(() => document.querySelector('.genome')?.scrollIntoView()); await p.waitForTimeout(200); await snap('mutations', 7, 'its mutations', p);
  }),
  story('winner', {}, async (p) => {
    // The whole way: a race won, an evolution placed, level 25, a mutation, the next race.
    const x = grown(24, { genes: undefined, given: 1 }); await boot(p, player({ beasts: [x], cur: x.id }), url); await tap(p, 'Courir'); await tap(p, 'En piste'); await p.waitForFunction(() => G.stage.mode === 'race' && G.stage.race.t > 1, null, { timeout: max + 5000 }); await finish(p); await tap(p, /Faire évoluer/); await tap(p, 'Je la veux'); await tap(p, 'parfait'); await tap(p, 'Choisir une mutation'); await p.locator('.genes .mini').first().click(); await tap(p, 'Greffer'); await tap(p, 'Continuer'); await p.waitForTimeout(500); const [[, g, n]] = await genes(p); ok(n === 2 && g !== '----------', 'a mutation at level 25, after a race won: ' + g);
  }),
]);
for (const [name, pics] of Object.entries(sheets)) { if (!pics.length) continue; const cols = name === 'gifts' ? 6 : 4, q = await b.newPage({ viewport: { width: cols * 330, height: 100 } }); await q.setContent(`<body style="margin:0;background:#20123f;color:#fff;font:14px sans-serif;display:grid;gap:8px;align-items:start;grid-template-columns:repeat(${cols},1fr)">` + pics.filter(Boolean).map(([l, u]) => `<div>${l}<img style="width:100%;display:block" src="data:image/png;base64,${u}"></div>`).join('')); await q.waitForTimeout(300); await q.screenshot({ path: `shots/${name}.png`, fullPage: true }); }
await b.close(); console.log(bad ? bad + ' FAILED' : 'ALL GOOD'); process.exit(bad ? 1 : 0);
