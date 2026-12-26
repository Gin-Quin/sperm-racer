// The fight against the Egg, from the alarm to the last layer, with a robot thumb: node scripts/siege.mjs [baseUrl] [strokes per second]
// Checks that it runs its course, and leaves a contact sheet in shots/siege.png.
import { boot, launch, phone, player, robot } from './lib.mjs';
const url = process.argv[2] ?? 'http://localhost:8787/', pace = Number(process.argv[3] ?? 7), b = await launch(), pics = []; let bad = 0;
const ok = (c, m) => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', m); };
const one = async (name, trip, hz, shots, o = {}) => {
  const p = await phone(b, { dpr: 1.5, ...o }); await boot(p, player({ music: false }), url); await p.evaluate((t) => { G.run(G.trip(t)); const r = window.R = G.stage.race; r.t = -0.05; }, { theme: 2, seed: 11, egg: 'plain', ...trip }); await robot(p); await p.waitForFunction(() => G.stage.race.t > 0.2);
  await p.evaluate(() => { const r = G.stage.race, L = r.level; r.racers.forEach((x, i) => { x.y = L.len - 2900 - (x === r.me ? 0 : 60 + i * 95); x.x = x.tx = x.px = L.cx(x.y) + (x === r.me ? 0 : ((i * 37) % 200) - 100); x.v = 700; x.rush = 1.5; x.gate = 1e9; }); G.stage.cam.y = r.me.y; });
  const snap = async (label) => { pics.push([`${name}, ${label}`, (await p.screenshot()).toString('base64')]); }, // Gives up at once when the race closes: whatever was awaited will not come.
    closed = p.waitForFunction(() => G.stage.race !== R, null, { timeout: 90000, polling: 100 }).then(() => false, () => false),
    until = (f) => Promise.race([p.waitForFunction(f, null, { timeout: 60000, polling: 30 }).then(() => true, () => false), closed]);
  if (shots.includes('alarm')) { await until(() => G.stage.race.me.y > G.stage.race.level.len - 1900); await snap('alarm'); }
  ok(await until(() => G.stage.race.me.dig > 0), `${name}: nose against the shell`); await p.evaluate((h) => { window.robot.hz = h; window.robot.steer = false; }, hz / 2); const t0 = await p.evaluate(() => G.stage.race.t);
  if (shots.includes('contact')) { await p.waitForTimeout(250); await snap('contact'); }
  for (const [k, f] of Object.entries({ first: () => G.stage.race.me.dig > 0.2, inhale: () => G.stage.race.air > 0.7 && G.stage.race.t - G.stage.race.me.docked > 2, blow: () => G.stage.race.air < -0.8 && G.stage.race.t - G.stage.race.me.docked > 2, second: () => G.stage.race.me.dig > 0.38, middle: () => G.stage.race.me.dig > 0.6 && !G.stage.race.air, third: () => G.stage.race.me.dig > 0.675, nearly: () => G.stage.race.me.dig > 0.9 })) if (shots.includes(k)) { if (!await until(f)) ok(false, `${name}: never got to "${k}"`); if (k === 'second' || k === 'third') await p.waitForTimeout(120); await snap(k); }
  ok(await until(() => G.stage.race.me.fin !== null || G.stage.race.racers.filter((x) => x.fin !== null).length >= 3), `${name}: it ends`); const s = await p.evaluate(() => { const r = R; return { t: r.t, rank: r.me.rank, dig: r.me.dig, rate: r.peak, bots: r.racers.filter((x) => x !== r.me).map((x) => Math.round(x.dig * 100)).sort((a, b) => b - a) }; });
  console.log(`     ${name}: ${(s.t - t0).toFixed(1)}s at ${hz}/s (best measured ${s.rate.toFixed(1)}), rank ${s.rank}, rivals at ${s.bots.join(' ')}`); if (shots.includes('through')) { await p.waitForTimeout(900); await snap('through'); await p.waitForTimeout(3400); await snap('result'); }
  if (shots.includes('lost')) { // too slow for the podium: a few seconds to finish anyway, then the race closes by itself
    ok(await p.evaluate(() => R.me.fin === null && R.me.dig > 0.3), `${name}: beaten, but well on its way`); await p.waitForTimeout(500); await snap('podium full');
    ok(await p.getByRole('button', { name: 'Revanche' }).waitFor({ timeout: 20000 }).then(() => true, () => false), `${name}: the race closes and offers a rematch`); await p.waitForTimeout(500); await snap('lost');
  }
  ok(!p.errs.length, `${name}: no page errors ${p.errs.slice(0, 3)}`); await p.context().close();
};
await Promise.all([one('forest', {}, pace, ['alarm', 'contact', 'first', 'inhale', 'blow', 'second']), one('golden', { theme: 9, gold: true, twist: 'night' }, pace, ['alarm', 'middle', 'third', 'nearly', 'through']), one('crowd, slow thumb, small phone', { theme: 5, twist: 'crowd' }, 3.4, ['first', 'blow', 'lost'], { w: 360, h: 620 })]);
const n = Math.min(7, Math.ceil(pics.length / 2)), q = await b.newPage({ viewport: { width: n * 330, height: 100 } }); await q.setContent(`<body style="margin:0;background:#20123f;color:#fff;font:14px sans-serif;display:grid;gap:8px;align-items:start;grid-template-columns:repeat(${n},1fr)">` + pics.map(([l, u]) => `<div>${l}<img style="width:100%;display:block" src="data:image/png;base64,${u}"></div>`).join('')); await q.waitForTimeout(300); await q.screenshot({ path: 'shots/siege.png', fullPage: true });
await b.close(); console.log(bad ? bad + ' FAILED' : 'ALL GOOD'); process.exit(bad ? 1 : 0);
