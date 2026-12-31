// One level of the story on a simulated phone, to look at it: its card, its lessons, moments of the race, its Egg, and the result.
// node scripts/level.mjs <level, from 1> [baseUrl] [what,what] [--n=12] [--y=8000,8600] [--w=360 --h=640]
//   what: card, race, egg, end, loss, moves, glide (the first four by default, card,race,glide for 12). `glide`: a level that ends in a glide, from its dash to its result, a pilot at the controls; --at=d0.5,1,x300,+0.4 chooses shares of the dash, seconds in the air, metres and seconds after landing; --q=0.8 how good the pilot is, --best=900 a record to beat. `loss`: everybody loses; `moves`: this Egg, asked to make every move there is. --y: these heights rather than even steps. Sheet in shots/level-<n>.png, --out=name to change it.
//   --from=76000 --for=40: a fight that starts at that height rather than at the Egg, watched for that many seconds.
import { mkdirSync } from 'node:fs';
import { boot, finishedLevels, launch, phone, player, robot, zoo } from './lib.mjs';
const args = process.argv.slice(2), opt = Object.fromEntries(args.filter((a) => a.startsWith('--')).map((a) => a.slice(2).split('='))), [lv, url = 'http://localhost:5210/', what = lv === '12' ? 'card,race,glide' : 'card,race,egg,end'] = args.filter((a) => !a.startsWith('--'));
const n = Number(lv), want = what.split(','), b = await launch(), size = { w: Number(opt.w ?? 390), h: Number(opt.h ?? 844) }, pics = []; let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', m); };
const part = async (name, k, fn) => {
  if (!want.includes(name)) return; const p = await phone(b, { dpr: 1.5, film: name === 'glide', ...size }), row = pics[k] = [], snap = async (l) => { row.push([l, (await p.screenshot()).toString('base64')]); };
  try { await boot(p, player({ music: false, lang: opt.lang ?? 'fr', beasts: zoo(), feats: finishedLevels(12) }), url); await fn(p, snap); } catch (e) { ok(false, `${name}: ${e.message.split('\n')[0]}`); await snap(name + ' FAILED').catch(() => 0); }
  ok(!p.errs.length, `${name}: no page errors ${p.errs.slice(0, 3)}`); await p.context().close();
};
/** Starts the race with the player at `y`, the pack around, and a robot thumb that answers everything. */
const drop = async (p, y) => { await p.evaluate(({ n, y }) => { G.run(G.trip({ story: n - 1 })); const r = window.R = G.stage.race, L = r.level, m = r.me; y = y < 0 ? L.len + y : y; r.t = y > 200 ? 12 : -0.05; r.started = true; r.racers.forEach((x, i) => { x.y = x === m ? y : y + ((i * 53) % 420) - 330; x.x = x.tx = x.px = L.cx(x.y) + (x === m ? 0 : ((i * 37) % 200) - 100); x.v = 640; x.rush = 1.4; x.drive = 1; }); Object.assign(G.stage.cam, { x: m.x, y: m.y, z: 0.8 }); }, { n, y }); await robot(p); await p.evaluate((hz) => { window.robot.duel = true; window.robot.hz = hz; }, Number(opt.hz ?? 3)); };
await Promise.all([
  part('card', 0, async (p, snap) => { await p.evaluate(() => G.chapters()); await p.locator('.dot').nth(n - 1).click(); await p.waitForTimeout(900); await snap('card'); await p.evaluate((i) => G.briefing(i), n - 1); await p.waitForTimeout(600); await snap('lessons'); }),
  part('race', 1, async (p, snap) => {
    const len = await p.evaluate((n) => { G.run(G.trip({ story: n - 1 })); return G.stage.race.level.len; }, n), k = Number(opt.n ?? 12), ys = opt.y ? opt.y.split(',').map(Number) : Array.from({ length: k }, (_, i) => 60 + (len - 1500) * (i / k));
    for (const y of ys) { await drop(p, Math.max(60, y - 900)); await p.waitForFunction((y) => R.me.y >= y || R.lost || R.me.fin !== null, y, { timeout: 20000, polling: 20 }).catch(() => 0); await snap(`y ${Math.round(await p.evaluate(() => R.me.y))} of ${len}`); await p.evaluate(() => window.robot.stop()); }
  }),
  ...['egg', 'moves'].map((name, i) => part(name, 2 + i * 3, async (p, snap) => {
    await drop(p, Number(opt.from ?? -1300)); if (name === 'moves') await p.evaluate(() => { const l = (...combos) => ({ calm: [0.7, 0.9], combos }); R.duel.plan = { first: 1, layers: [l(['goL', 'goR', 'up'], ['charge'], ['pop', ['turn', 3], 'up']), l(['beat', 'mash'], ['back', 'charge', 'up']), l(['turn', 'freeze'], ['goR', 'goL', ['mash', 6], 'up'])] }; R.duel.old = false; R.shell *= 1.8; }); const seen = new Set(); await p.evaluate(() => { window.robot.hz = 3.6; R.racers.forEach((x) => { if (x !== R.me) x.ai.wrist *= 0.6; }); window.moves = {}; const h = G.stage.handle; R.emit = (e) => { if (e.r === R.me && /^boss(step|win|lose)$/.test(e.k)) { const q = moves[e.s] ??= [0, 0]; q[e.k === 'bosslose' ? 1 : 0]++; } h(e); }; });
    await p.waitForFunction(() => R.me.dig > 0 || (R.act?.brawl && R.duel.on) || R.me.fin !== null, null, { timeout: 40000 }); const t0 = await p.evaluate(() => R.t); await p.waitForTimeout(900); await snap('at the Egg'); const until = Date.now() + 1000 * Number(opt.for ?? 150);
    for (;;) { const s = await p.evaluate(() => { const d = R.duel; return { fin: R.me.fin !== null || !!R.lost, k: d.on && d.phase !== 'calm' ? `${d.heat}:${d.move}` : '', asks: d.asks }; }); if (s.fin) break; if (s.asks && !seen.has(s.k)) { seen.add(s.k); await p.waitForTimeout(160); await snap(s.k); } await p.waitForTimeout(40); if (Date.now() > until) break; }
    const r = await p.evaluate((t0) => ({ t: R.t - t0, fin: R.me.fin !== null, moves: Object.entries(moves).map(([k, [a, b]]) => `${k} ${a}/${a + b}`).join(', ') }), t0); ok(r.fin, `the fight ends (${r.t.toFixed(0)} s; answered: ${r.moves})`); await p.waitForTimeout(500); await snap('beaten');
  })),
  part('end', 3, async (p, snap) => { await drop(p, -900); await p.evaluate(() => { const t = setInterval(() => { if (R.me.fin !== null || R.lost) return clearInterval(t); if (R.me.dig > 0) { R.me.dig = Math.max(R.me.dig, 0.995); R.headbutt(R.me); } }, 60); }); await p.waitForFunction(() => R.me.fin !== null || R.lost, null, { timeout: 60000 }); for (let i = 0; i < Number(opt.end ?? 3); i++) { await p.waitForTimeout(700); await snap(`finish +${((i + 1) * 0.7).toFixed(1)} s`); } await p.locator('.veil').waitFor({ timeout: 40000 }); await p.waitForTimeout(500); await snap('result'); }),
  part('glide', 6, async (p, snap) => {
    await drop(p, -12700);
    await p.evaluate(({ hz, q, best }) => {
      window.robot.hz = hz;
      if (best) R.farthest = G.save.feats[R.level.world.story.id].fly = best;
      const a = R.act, old = a.control;
      a.control = (r, dt, inp) => {
        if (r === R.me && a.flights.has(r)) {
          inp.strokes.length = 0;
          a.hand(inp, { sprint: 4 + 5.2 * q, jitter: 0.05 }, dt, Math.random);
        }
        return old(r, dt, inp);
      };
    }, { hz: Number(opt.hz ?? 7), q: Number(opt.q ?? 0.8), best: Number(opt.best ?? 0) });
    let landed;
    for (const mark of opt.at?.split(',') ?? ['d0.1', 'd0.6', 'd0.97', '0.25', '1.1', '2.4', '3.8', '5.3', '6.8', '+0.2', '+2', '+5', '+8']) {
      const n = Number(mark.replace(/^[dx+]/, ''));
      if (mark.startsWith('+')) {
        await p.locator('.cinema').waitFor();
        landed ??= Date.now();
        await p.waitForTimeout(Math.max(0, n * 1000 - (Date.now() - landed)));
        await snap(`film ${n} s`);
        continue;
      }
      const frame = await p.waitForFunction(({ k, n }) => {
        const f = R.act.flights.get(R.me);
        if (f?.down) return 'landed';
        if (k === 'd' ? R.act.dash >= n : f && (k === 'x' ? f.x : f.t) >= n) {
          G.stage.paused = true;
          return f ? `air ${f.t.toFixed(1)} s, ${Math.round(f.x)} m` : `dash ${n}`;
        }
      }, { k: mark[0], n }, { timeout: 60000 });
      const label = await frame.jsonValue();
      if (label === 'landed') continue;
      await snap(label); await p.evaluate(() => { G.stage.paused = false; });
    }
    if (!opt.at) {
      ok(await p.evaluate(() => R.woke === null && R.flown > 0 && G.save.feats[11].fly === Math.max(R.farthest, R.flown)), 'flight saved before the film, without an Egg');
      await p.click('.cinema .skip'); await p.locator('.veil').waitFor(); await p.waitForTimeout(500); await snap('result');
    }
  }),
  part('loss', 4, async (p, snap) => { await drop(p, -2500); await p.evaluate(() => { window.robot.stop(); R.lose('check'); }); for (let i = 0; i < 5; i++) { await snap(`lost +${i} s`); await p.waitForTimeout(1000); } await p.locator('.veil').waitFor({ timeout: 40000 }); await p.waitForTimeout(500); await snap('result'); }),
]);
mkdirSync('shots', { recursive: true }); const flat = pics.filter(Boolean).flat(), cols = Math.min(Number(opt.cols ?? 6), flat.length), z = await b.newPage({ viewport: { width: cols * 300, height: 100 } });
await z.setContent(`<body style="margin:0;background:#20123f;color:#fff;font:15px sans-serif;display:grid;gap:8px;align-items:start;grid-template-columns:repeat(${cols},1fr)">` + flat.map(([l, u]) => `<div>${l}<img style="width:100%;display:block" src="data:image/png;base64,${u}"></div>`).join('')); await z.waitForTimeout(300); const out = `shots/${opt.out ?? 'level-' + n}.png`; await z.screenshot({ path: out, fullPage: true });
await b.close(); console.log(`${out}, ${flat.length} pictures`, bad ? bad + ' FAILED' : 'ALL GOOD'); process.exit(bad ? 1 : 0);
