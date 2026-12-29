// The shield, on a phone: one at a time, what it looks like, and how it breaks. node scripts/shield.mjs [baseUrl] (needs `vite --port 5199`), sheet in shots/shield.png
import { mkdirSync } from 'node:fs';
import { boot, launch, phone, player, zoo } from './lib.mjs';
const url = process.argv[2] ?? 'http://127.0.0.1:5199/', b = await launch(), p = await phone(b); let bad = 0; const log = (ok, s) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', s); };
await boot(p, player({ beasts: zoo() }), url); await p.evaluate(() => G.run(G.trip({ theme: 2, twist: 'none', shape: 'open', seed: 42, gold: false }))); await p.waitForFunction(() => G.stage.race?.t > 1, null, { timeout: 25000 });
const pics = [], clip = { x: 45, y: 330, width: 300, height: 340 }, snap = async (n) => pics.push([n, (await p.screenshot({ clip })).toString('base64')]);
// Rules, on the race itself.
const got = await p.evaluate(() => {
  const r = G.stage.race, m = r.me, o = r.racers.find((x) => x.bot), n = {}; G.stage.paused = true; const clean = (x) => { x.inv = x.spin = x.mega = x.stun = x.freeHits = 0; x.shield = false; x.st = { ...x.st, stealth: 0 }; };
  const box = () => ({ k: 'shield', x: m.x, y: m.y, r: 20, a: 0, id: -1 });
  clean(m); r.take(m, box()); r.take(m, box()); n.first = !r.hit(m, 0); n.gone = !m.shield; m.inv = 0; n.second = r.hit(m, 0);
  clean(o); o.shield = true; r.affect(o, 'stun', 1, m); n.saved = o.stun <= 0 && !o.shield; r.offend({ ...m, dash: 1, mega: 0, hop: null }, o); n.rest = o.stun <= 0; o.inv = 0; r.affect(o, 'stun', 1, m); n.after = o.stun > 0; clean(m); clean(o); return n;
});
log(got.first && got.gone, 'two shields picked up in a row: the first crash takes everything'); log(got.second, 'the next crash lands'); log(got.saved, 'a shove breaks the shield and does not stun'); log(got.rest, 'the same contact does not strike again at once'); log(got.after, 'a later shove lands');
// Pictures: the race stands still, only the drawing goes on.
await p.evaluate(() => { const r = G.stage.race, m = r.me, o = r.racers.filter((x) => x.bot); r.racers.forEach((x) => { if (x !== m) x.y = m.y - 2500; }); o[0].y = m.y + 95; o[0].x = m.x + 70; o[1].y = m.y - 60; o[1].x = m.x - 85; for (const x of [m, o[0], o[1]]) x.hits = 0; G.stage.pops = []; G.stage.parts = []; G.stage.flash = 0; });
await p.waitForTimeout(300); await snap('without');
await p.evaluate(() => { const r = G.stage.race; r.me.shield = r.racers.filter((x) => x.bot)[0].shield = true; }); await p.waitForTimeout(700); await snap('with');
// The clock of the picture is held by hand, to see each moment of the break.
await p.evaluate(() => { const s = G.stage; let at = s.t; window.hold = (v) => { at = v; }; window.t0 = at; Object.defineProperty(s, 't', { get: () => at, set: () => {}, configurable: true }); });
await p.waitForTimeout(150); await p.evaluate(() => { const r = G.stage.race, o = r.racers.filter((x) => x.bot)[0]; r.me.inv = o.inv = 0; r.hit(r.me, 0); r.hit(o, 0); G.stage.flash = 0; });
await p.waitForTimeout(60); for (const q of [0.03, 0.1, 0.2, 0.32, 0.45, 0.65]) { await p.evaluate((v) => window.hold(window.t0 + v), q); await p.waitForTimeout(40); await snap(`${q} s`); }
log(!p.errs.length, 'no errors ' + p.errs.slice(0, 3).join(' | '));
mkdirSync('shots', { recursive: true }); const z = await b.newPage({ viewport: { width: 1240, height: 100 } }); await z.setContent('<body style="margin:0;background:#20123f;color:#fff;font:16px sans-serif;display:grid;gap:8px;grid-template-columns:repeat(4,1fr)">' + pics.map(([n, u]) => `<div>${n}<img style="width:100%;display:block" src="data:image/png;base64,${u}"></div>`).join('')); await z.waitForTimeout(300); await z.screenshot({ path: 'shots/shield.png', fullPage: true });
await b.close(); process.exit(bad ? 1 : 0);
