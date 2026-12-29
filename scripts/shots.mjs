// Contact sheets of the whole game, in shots/: node scripts/shots.mjs [menus|races] [baseUrl] [fr|en] (needs `vite --port 5199`)
import { boot, finishedLevels, launch, phone, player, robot, zoo } from './lib.mjs';
const part = process.argv[2] ?? 'all', url = process.argv[3] ?? 'http://127.0.0.1:5199/', lang = process.argv[4] ?? 'fr', b = await launch(), errs = [];
const all = zoo(), due = { ...all[0], todo: [{ cat: 'hat', stars: 2, seed: 5, first: true, gift: true, egg: false }] }, one = { beasts: [due] }, many = { beasts: all }, set = { beasts: all.map((x) => ({ ...x, genes: '11213141--' })) };
const menus = [
  ['home', many], ['first egg', { beasts: [], cur: '' }], ['new egg', many, () => G.create(() => {}, () => {})], ['workshop', one, () => G.play()], ['touch-up', many, () => G.retouch(G.save.beasts[2], () => {})], ['mutation', many, () => G.play()], ['destinations', set, () => G.play()],
  ['showcase', many, () => G.showcase()], ['sheet', many, () => G.sheet(G.save.beasts[1])], ['its evolution', many, () => G.replay(G.save.beasts[3], () => {})], ['trails', many, () => G.trails(G.save.beasts[1], () => {})], ['training', many, () => G.training()], ['settings', many, () => G.settings(() => {})], ['with friends', many, () => G.multi()],
  ['story', many, () => G.chapters()], ['lessons', { ...many, feats: finishedLevels(8) }, () => G.briefing(8)], ['tutorial', many, () => G.tutorial(() => {})], ['small phone', many, null, 360, 620], ['small workshop', one, () => G.play(), 360, 620], ['small mutation', many, () => G.play(), 360, 620], ['small destinations', set, () => G.play(), 360, 620],
].map(([name, save, fn, w, h]) => ({ name, w, h, run: async (p) => { await boot(p, player({ lang, ...save }), url); await p.waitForTimeout(400); if (fn) await p.evaluate(fn); await p.waitForTimeout(1300); } }));
const twists = ['none', 'night', 'tide', 'spring', 'wind', 'feast', 'none', 'crowd', 'soap', 'none', 'night', 'none'], shapes = ['mixed', 'maze', 'open', 'gut'];
const races = twists.map((twist, theme) => ({ name: `world ${theme}, ${twist}, ${shapes[theme % 4]}`, run: async (p) => {
  await boot(p, player({ lang, ...many }), url); await p.evaluate((o) => G.run(G.trip(o)), { theme, twist, shape: shapes[theme % 4], seed: 40 + theme, gold: theme === 11 }); await p.waitForFunction(() => G.stage.race.t > 0, null, { timeout: 25000 }); await robot(p);
  // Drop everybody somewhere in the middle, at racing speed.
  await p.evaluate((q) => { const r = G.stage.race, L = r.level, y = L.len * q; r.racers.forEach((x, i) => { x.y = y + 260 - i * 80; const [a, c] = L.span(L.cx(x.y), x.y); x.x = x.tx = x.px = a + (c - a) * (0.2 + 0.6 * ((i * 0.618) % 1)); x.v = 480; x.gate = -1; }); r.me.rush = 1.6; G.stage.cam.y = r.me.y; G.stage.cam.x = r.me.x; }, theme === 11 ? 0.975 : 0.12 + theme * 0.06); await p.waitForTimeout(theme === 11 ? 1200 : 4200);
} }));
const sheet = async (file, scenes, cols) => {
  const pics = [], todo = scenes.map((s, i) => [s, i]);
  await Promise.all(Array.from({ length: 5 }, async () => { let x; while ((x = todo.shift())) { const [s, i] = x, p = await phone(b, { dpr: 1.5, w: s.w, h: s.h, lang: lang === 'en' ? 'en-GB' : 'fr-FR' }); try { await s.run(p); pics[i] = [s.name, (await p.screenshot()).toString('base64')]; } catch (e) { errs.push(s.name + ': ' + e.message.split('\n')[0]); } errs.push(...p.errs.map((e) => s.name + ': ' + e)); await p.context().close(); } }));
  const p = await b.newPage({ viewport: { width: cols * 330, height: 100 } }); await p.setContent(`<body style="margin:0;background:#20123f;color:#fff;font:14px sans-serif;display:grid;gap:8px;align-items:start;grid-template-columns:repeat(${cols},1fr)">` + pics.filter(Boolean).map(([n, u]) => `<div>${n}<img style="width:100%;display:block" src="data:image/png;base64,${u}"></div>`).join('')); await p.waitForTimeout(300); await p.screenshot({ path: `shots/${file}.png`, fullPage: true }); console.log(`shots/${file}.png`);
};
if (part !== 'races') await sheet('menus-' + lang, menus, 6); if (part !== 'menus') await sheet('races', races, 6);
await b.close(); const uniq = [...new Set(errs)]; console.log(uniq.length ? uniq.slice(0, 12).join('\n') : 'no errors'); process.exit(uniq.length ? 1 : 0);
