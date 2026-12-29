// The five Eggs in a simulated phone: a robot thumb answers each attack, then one that never does, then easy mode, which stops at the Egg: node scripts/bosses.mjs [baseUrl] [story,story]
// Contact sheet in shots/bosses.png.
import { boot, launch, phone, player, robot } from './lib.mjs';
const url = process.argv[2] ?? 'http://localhost:8787/', only = process.argv[3]?.split(','), b = await launch(), pics = []; let bad = 0;
const ok = (c, m) => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', m); };
const one = async (name, egg, { lazy = false, duel = true, hz = 3.4, gold = false, theme = 2, ...o } = {}) => {
  if (only && !only.includes(name)) return; const p = await phone(b, { dpr: 1.5, ...o }), row = []; pics.push(row); const snap = async (l) => { row.push([`${name}, ${l}`, (await p.screenshot()).toString('base64')]); };
  try {
    await boot(p, player({ music: false, lazy }), url); await p.evaluate((t) => { G.run(G.trip(t)); const r = window.R = G.stage.race; r.t = -0.05; }, { theme, seed: 11, egg, gold }); await robot(p); await p.waitForFunction(() => R.t > 0.2);
    // Rivals stay behind: this is about the player and the Egg.
    await p.evaluate(({ duel, lazy }) => { const L = R.level; R.racers.forEach((x, i) => { x.y = x === R.me ? L.len - 1700 : L.len - 2600 - i * 60; x.x = x.tx = x.px = L.cx(x.y) + (x === R.me ? 0 : ((i * 37) % 200) - 100); x.v = 700; if (x !== R.me) x.ai.wrist *= 0.45; }); G.stage.cam.y = R.me.y; window.seen = { win: 0, lose: 0 }; const h = G.stage.handle; R.emit = (e) => { if (e.r === R.me) { if (e.k === 'bosswin') seen.win++; if (e.k === 'bosslose') seen.lose++; } h(e); }; Object.assign(window.robot, { duel, steer: !lazy }); if (lazy) window.robot.idle = true; }, { duel, lazy });
    const until = (f, a, ms = 30000) => p.waitForFunction(f, a, { timeout: ms, polling: 20 }).then(() => true, () => false);
    ok(await until(() => R.me.dig > 0), `${name}: nose against the shell${lazy ? ', without a thumb' : ''}`); const t0 = await p.evaluate((hz) => { window.robot.hz = hz; window.robot.steer = false; return R.t; }, hz); if (lazy) { const d = await p.evaluate(() => R.me.dig); await p.waitForTimeout(1500); const e = await p.evaluate(() => [R.me.dig, R.me.rate]); await snap('no thumb'); ok(e[0] <= d && e[1] < 1, `${name}: nothing digs without a thumb (${d.toFixed(3)}, ${e[0].toFixed(3)}, ${e[1].toFixed(1)}/s)`); await p.evaluate(() => { window.robot.idle = false; }); } await p.waitForTimeout(700); if (!lazy) await snap('calm');
    if (egg !== 'plain') { if (await until(() => R.duel.phase === 'warn')) { await p.waitForTimeout(350); if (!lazy) await snap('warning'); } if (await until(() => R.duel.phase === 'act')) { await p.waitForTimeout(egg === 'urchin' ? 180 : 480); await snap('attack'); } if (await until(() => R.duel.result)) { await p.waitForTimeout(160); await snap(await p.evaluate(() => R.duel.result)); } if (await until(() => R.me.dig > 0.67) && await until(() => R.duel.phase === 'act')) { await p.waitForTimeout(400); await snap('last layer'); } }
    ok(await until(() => R.me.fin !== null, null, 70000), `${name}: it ends`); const s = await p.evaluate(() => ({ t: R.t, ...seen, rate: R.peak })); console.log(`     ${name}: ${(s.t - t0).toFixed(1)}s, ${s.win} good answers, ${s.lose} bad ones, up to ${s.rate.toFixed(1)}/s`);
    if (hz > 6) ok(s.rate > 12.5, `${name}: the old limit of 12 per second is gone (${s.rate.toFixed(1)})`);
    if (egg !== 'plain') ok(duel ? s.win >= 2 && s.lose <= 1 : s.win === 0 || s.lose >= 2, `${name}: ${duel ? 'the right moves pay' : 'doing nothing costs'}`);
  } catch (e) { ok(false, `${name}: ${e.message.split('\n')[0]}`); }
  ok(!p.errs.length, `${name}: no page errors ${p.errs.slice(0, 3)}`); await p.context().close();
};
const KINDS = ['spots', 'urchin', 'jar', 'guard'];
const jobs = [...KINDS.map((k, i) => () => one(k, k, { theme: i * 2 + 1 })), () => one('plain', 'plain'), () => one('fast', 'plain', { hz: 8 }), ...KINDS.map((k, i) => () => one('easy-' + k, k, { lazy: true, theme: i + 4, gold: i === 1 })), () => one('easy-plain', 'plain', { lazy: true }), () => one('stubborn-urchin', 'urchin', { duel: false, w: 360, h: 620 }), () => one('stubborn-guard', 'guard', { duel: false, w: 360, h: 620 }), () => one('stubborn-spots', 'spots', { duel: false, w: 360, h: 620, gold: true })];
// Four phones at a time: more would starve each other, and the robot would answer too late.
await Promise.all(Array.from({ length: 4 }, async () => { while (jobs.length) await jobs.shift()(); }));
const flat = pics.flat(), n = 8, q = await b.newPage({ viewport: { width: n * 250, height: 100 } }); await q.setContent(`<body style="margin:0;background:#20123f;color:#fff;font:14px sans-serif;display:grid;gap:8px;align-items:start;grid-template-columns:repeat(${n},1fr)">` + flat.map(([l, u]) => `<div>${l}<img style="width:100%;display:block" src="data:image/png;base64,${u}"></div>`).join('')); await q.waitForTimeout(300); await q.screenshot({ path: 'shots/bosses.png', fullPage: true });
await b.close(); console.log(bad ? bad + ' FAILED' : 'ALL GOOD'); process.exit(bad ? 1 : 0);
