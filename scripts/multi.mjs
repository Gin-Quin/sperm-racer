// End-to-end multiplayer check with three phones, three rooms at once: node scripts/multi.mjs [baseUrl] [room,room]
import { boot, evolve, launch, phone, player, robot, zoo } from './lib.mjs';
const url = process.argv[2] ?? 'http://localhost:8787/', t0 = Date.now(), names = ['Alice', 'Bob', 'Chloé'], only = process.argv[3]?.split(','); let bad = 0;
const b = await launch();
const room = async (label, fn) => {
  if (only && !only.includes(label)) return;
  const log = (c, m) => { if (c === false) bad++; console.log(((Date.now() - t0) / 1000).toFixed(1).padStart(5) + 's', c === undefined ? '    ' : c ? 'ok  ' : 'FAIL', label + ':', m); };
  const P = await Promise.all([0, 1, 2].map(() => phone(b, { dpr: 1 }))), all = (f) => Promise.all(P.filter((p) => !p.isClosed()).map(f)), btn = (p, n, exact = false) => p.getByRole('button', { name: n, exact }).first();
  try {
    await Promise.all(P.map((p, i) => i ? null : boot(p, player({ name: names[i], beasts: [{ ...zoo()[[0, 2, 4][i]], todo: [] }] }), url)));
    await btn(P[0], 'Jouer avec des amis').click(); await btn(P[0], 'Créer', true).click(); await P[0].waitForSelector('.codebig'); const code = await P[0].locator('.codebig').innerText(); log(undefined, 'room ' + code);
    await Promise.all([1, 2].map(async (i) => { await boot(P[i], player({ name: names[i], beasts: [{ ...zoo()[[0, 2, 4][i]], todo: [] }] }), url + '?r=' + code); await btn(P[i], 'Rejoindre la course').click(); await P[i].waitForSelector('.qr'); await btn(P[i], 'En position').click(); }));
    await P[0].waitForFunction(() => document.querySelectorAll('.player').length === 3); await P[0].getByText('2 sur 2 en position').waitFor(); log(true, 'three players in the lobby, two ready');
    const go = async (first) => {
      if (first) await btn(P.find((p) => !p.isClosed()), 'Lancer la course').click(); await all((p) => p.waitForFunction(() => G.stage.mode === 'race' && G.stage.race.multi, null, { timeout: 60000 }));
      const seeds = await all((p) => p.evaluate(() => { const r = G.stage.race; return r.level.seed + '/' + r.level.world.twist + '/' + r.racers.map((x) => x.id + x.skin.pack.length).join(); })); log(new Set(seeds).size === 1, 'same track, same grid, same creatures'); await all((p) => p.waitForFunction(() => G.stage.race.t > 0.1, null, { timeout: 15000 })); await all(robot);
    };
    /** Close to the finish, as soon as the server's clock allows it. */
    const end = async () => { await all((p) => p.waitForFunction(() => G.stage.race.t > 8.5, null, { timeout: 14000 })); await all((p) => p.evaluate(() => { const r = G.stage.race; r.me.hop = r.me.gun = null; r.me.z = r.me.gulp = 0; /* a leap under way would bring it back */ r.me.y = r.level.len - 500 - (r.me.id.charCodeAt(1) - 48) * 90; r.me.x = r.level.cx(r.me.y); r.me.inv = 9; for (const x of r.racers) if (x.kind === 'bot') x.y = Math.min(x.y, 3000); window.robot.hz = 4; }));
      // Against the Egg, every phone has to see the others get deeper. The siege is then cut short.
      await all((p) => p.waitForFunction(() => G.stage.race.racers.filter((x) => x.dig > 0.08).length >= G.stage.race.racers.filter((x) => x.kind !== 'bot' && x.id[0] === 'p').length, null, { timeout: 15000 })); const look = await all((p) => p.evaluate(() => { const r = G.stage.race; return { you: r.me.id, d: Object.fromEntries(r.racers.map((x) => [x.id, x.dig])) }; })); let gap = 0; for (const a of look) for (const o of look) gap = Math.max(gap, Math.abs(o.d[a.you] - a.d[a.you])); log(gap < 0.09, `phones agree on who is how deep, worst gap ${(gap * 100).toFixed(1)} %`); await all((p) => p.evaluate(() => { const m = G.stage.race.me; if (m.fin === null) m.dig = Math.max(m.dig, 0.8); })); await all((p) => p.waitForSelector('.big.pop', { timeout: 45000 })); };
    /** Whoever reached the podium has an evolution to place. */
    const mutate = async () => (await all(evolve)).reduce((a, n) => a + n, 0);
    await fn({ P, all, btn, log, go, end, mutate });
  } catch (e) { log(false, e.message.split('\n')[0]); await Promise.all(P.map((p, i) => p.isClosed() ? 0 : p.screenshot({ path: `shots/fail-${label}${i}.png` }).catch(() => 0))); }
  const errs = [...new Set(P.flatMap((p) => p.errs))]; log(!errs.length, 'no page errors ' + errs.slice(0, 4).join(' | ')); await Promise.all(P.map((p) => p.isClosed() ? 0 : p.context().close()));
};
await Promise.all([
  room('one race', async ({ P, all, btn, log, go, end, mutate }) => {
    await btn(P[0], '1 course', true).click(); await P[0].screenshot({ path: 'shots/mp-lobby.png' }); await go(true); await P[0].waitForTimeout(3500);
    const s = await all((p) => p.evaluate(() => { const r = G.stage.race; return { t: r.t, you: r.me.id, r: Object.fromEntries(r.racers.map((x) => [x.id, [x.y, x.x, x.kind, x.v]])) }; })); let worst = 0; for (const a of s) for (const o of s) if (a !== o) { const seen = o.r[a.you], real = a.r[a.you]; worst = Math.max(worst, Math.abs(seen[0] - real[0] - seen[3] * (o.t - a.t))); } log(worst < 170, `phones agree on positions, worst gap ${Math.round(worst)} units (one body = 60)`);
    const bots = Object.entries(s[0].r).filter(([k]) => k[0] === 'b'); log(bots.length === 3 && bots.every(([k, v]) => v[2] === 'bot' && s[1].r[k][2] === 'net'), 'bots run on the host only');
    await P[1].evaluate(() => { const r = G.stage.race, m = r.me; m.inv = m.spin = m.mega = 0; m.shield = false; }); const you = s[1].you; await P[0].evaluate((id) => { const r = G.stage.race; r.affect(r.racers.find((x) => x.id === id), 'push', 60, r.me); r.affect(r.racers.find((x) => x.id === id), 'stun', 2, r.me); }, you); await P[1].waitForFunction(() => G.stage.race.me.stun > 0 || G.stage.race.me.inv > 0, null, { timeout: 3000, polling: 20 }).then(() => log(true, 'a shove reaches a rival on another phone'), () => log(false, 'a shove reaches a rival on another phone')); const kinds = await all((p) => p.evaluate(() => G.stage.race.duel.kind)); log(new Set(kinds).size === 1, 'the same Egg on every phone: ' + kinds[0]); await P[1].screenshot({ path: 'shots/mp-race.png' });
    await end(); log(true, 'results on every phone'); await P[2].screenshot({ path: 'shots/mp-results.png' }); const n = await mutate(); log(n === 3, `${n} creatures evolved`); await all((p) => p.waitForSelector('[data-podium]', { timeout: 12000 })); await P[0].waitForTimeout(500); log(true, 'podium on every phone'); await P[2].screenshot({ path: 'shots/mp-podium.png' });
    await btn(P[0], 'Revanche').click(); await all((p) => p.waitForSelector('.qr')); log(true, 'rematch returns to the lobby');
  }),
  room('cup', async ({ P, all, btn, log, go, end, mutate }) => {
    await btn(P[0], '3 courses', true).click(); await go(true); await end(); const lv = () => P[1].evaluate(() => G.current().pack.length / 8 - 1), was = await lv(); await P[0].waitForTimeout(300); const n = await mutate(); log(n === 3 && await lv() === was + 1, `${n} creatures evolved between two races`); await go(false); log(await P[2].evaluate(() => G.stage.race.racers.find((r) => r.name === 'Bob').skin.pack.length / 8 - 1) === was + 1, 'the next race starts by itself, with the new looks');
    await P[0].waitForTimeout(1500); await P[0].context().close(); log(undefined, 'host left mid-race'); await P[1].waitForTimeout(900); const k = await all((p) => p.evaluate(() => G.stage.race.racers.filter((r) => r.kind === 'bot').length)); log(k.filter((x) => x > 0).length === 1, 'bots adopted by exactly one new host ' + k);
    const ys = () => P[2].evaluate(() => G.stage.race.racers.filter((r) => r.bot).map((r) => r.y)), y0 = await ys(); await P[2].waitForTimeout(1500); const y1 = await ys(); log(y1.every((y, i) => y > y0[i] + 100), 'bots keep racing after the host left'); await end(); log(true, 'second race finishes without its first host');
    await mutate(); await go(false); log(await P[1].evaluate(() => G.stage.race.level.world.gold), 'the last race ends at a golden Egg');
  }),
  room('tour', async ({ P, all, btn, log, go, end, mutate }) => {
    await btn(P[0], 'Les circuits').click(); await btn(P[0], '3 courses', true).click(); await P[0].waitForFunction(() => document.querySelectorAll('.btn.pink').length === 2); await P[0].screenshot({ path: 'shots/mp-tour.png' }); await go(true);
    const where = () => all((p) => p.evaluate(() => { const r = G.stage.race; return r.level.world.circuit + '/' + r.duel.kind + '/' + r.level.ents.length; })), a = await where(); log(new Set(a).size === 1 && /^[0-4]\//.test(a[0]), 'same circuit, same Egg on every phone: ' + a[0]);
    // Somebody in the air has to be seen in the air by the others, and somebody eaten vanishes.
    const you = await P[0].evaluate(() => { const r = G.stage.race; r.me.inv = 9; r.me.hop = { y0: r.me.y, y1: r.me.y + 1900, h: 130, v: 900, vx: 0, k: 'tramp' }; return r.me.id; }), sees = (f) => all((p) => p.waitForFunction(([id, f]) => { const x = G.stage.race.racers.find((r) => r.id === id); return f === 'z' ? x.z > 25 : x.gulp > 0; }, [you, f], { timeout: 4000, polling: 20 }).then(() => true, () => false));
    log((await sees('z')).every(Boolean), 'a leap is seen on every phone'); await P[0].waitForFunction(() => !G.stage.race.me.hop); await P[0].evaluate(() => { G.stage.race.me.gulp = 1.2; }); log((await sees('g')).every(Boolean), 'and so is somebody eaten');
    await P[1].evaluate(() => { G.stage.race.stunts.coins = 2; }); await end(); const n = await mutate(), c = await P[1].evaluate(() => G.save.coins); log(n === 3 && c.filter((x) => x === 2).length === 1, `${n} creatures evolved, the coin is kept: ${c}`); await go(false); const d = await where(); log(new Set(d).size === 1 && d[0][0] > a[0][0], 'then a harder circuit: ' + d[0]);
  }),
]);
await b.close(); console.log(bad ? bad + ' FAILED' : 'ALL GOOD'); process.exit(bad ? 1 : 0);
