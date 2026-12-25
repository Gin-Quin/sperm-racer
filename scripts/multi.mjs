// End-to-end multiplayer check with three phones, two rooms at once: node scripts/multi.mjs [baseUrl]
import { boot, evolve, launch, phone, player, robot, zoo } from './lib.mjs';
const url = process.argv[2] ?? 'http://localhost:8787/', t0 = Date.now(), names = ['Alice', 'Bob', 'Chloé']; let bad = 0;
const b = await launch();
const room = async (label, fn) => {
  const log = (c, m) => { if (c === false) bad++; console.log(((Date.now() - t0) / 1000).toFixed(1).padStart(5) + 's', c === undefined ? '    ' : c ? 'ok  ' : 'FAIL', label + ':', m); };
  const P = await Promise.all([0, 1, 2].map(() => phone(b, { dpr: 1 }))), all = (f) => Promise.all(P.filter((p) => !p.isClosed()).map(f)), btn = (p, n, exact = false) => p.getByRole('button', { name: n, exact }).first();
  try {
    await Promise.all(P.map((p, i) => i ? null : boot(p, player({ name: names[i], beasts: [{ ...zoo()[i], todo: [] }] }), url)));
    await btn(P[0], 'À plusieurs').click(); await btn(P[0], 'Créer', true).click(); await P[0].waitForSelector('.codebig'); const code = await P[0].locator('.codebig').innerText(); log(undefined, 'room ' + code);
    await Promise.all([1, 2].map(async (i) => { await boot(P[i], player({ name: names[i], beasts: [{ ...zoo()[i], todo: [] }] }), url + '?r=' + code); await btn(P[i], 'Rejoindre la course').click(); await P[i].waitForSelector('.qr'); await btn(P[i], 'En position').click(); }));
    await P[0].waitForFunction(() => document.querySelectorAll('.player').length === 3); await P[0].getByText('2 sur 2 en position').waitFor(); log(true, 'three players in the lobby, two ready');
    const go = async (first) => {
      if (first) await btn(P.find((p) => !p.isClosed()), 'Lancer la course').click(); await all((p) => p.waitForFunction(() => G.stage.mode === 'race' && G.stage.race.multi, null, { timeout: 60000 }));
      const seeds = await all((p) => p.evaluate(() => { const r = G.stage.race; return r.level.seed + '/' + r.level.world.twist + '/' + r.racers.map((x) => x.id + x.skin.pack.length).join(); })); log(new Set(seeds).size === 1, 'same track, same grid, same creatures'); await all((p) => p.waitForFunction(() => G.stage.race.t > 0.1, null, { timeout: 15000 })); await all(robot);
    };
    /** Close to the finish, as soon as the server's clock allows it. */
    const end = async () => { await all((p) => p.waitForFunction(() => G.stage.race.t > 8.5, null, { timeout: 14000 })); await all((p) => p.evaluate(() => { const r = G.stage.race; r.me.y = r.level.len - 500 - (r.me.id.charCodeAt(1) - 48) * 90; r.me.x = r.level.cx(r.me.y); r.me.inv = 9; for (const x of r.racers) if (x.kind === 'bot') x.y = Math.min(x.y, 3000); window.robot.hz = 4; }));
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
    await P[0].evaluate(() => { const r = G.stage.race; r.me.pocket = r.me.gift = null; r.present(r.me); window.mine = r.me.pocket; r.me.stun = 0; r.usePower(r.me); }); const box = [s[0].you, await P[0].evaluate(() => window.mine)]; await P[1].waitForFunction(([id, g]) => G.stage.race.racers.find((x) => x.id === id).gift === g, box, { timeout: 2000 }).then(() => log(true, 'the others see what was in a parcel: ' + box[1]), () => log(false, 'the others see what was in a parcel: ' + box[1]));
    await P[0].evaluate(() => { const r = G.stage.race; r.me.st.power = 'octo'; r.me.st.powerLv = 3; r.me.powerCd = r.me.stun = 0; r.me.pocket = r.me.gift = r.me.strike = r.me.pipe = null; r.me.y = Math.max(...r.racers.map((x) => x.y)) + 120; r.usePower(r.me); }); await P[1].waitForFunction(() => G.stage.race.me.ink > 0 || G.stage.race.me.shield, null, { timeout: 3000 }).then(() => log(true, 'ink reaches a rival on another phone'), () => log(false, 'ink reaches a rival on another phone')); await P[1].screenshot({ path: 'shots/mp-race.png' });
    await end(); log(true, 'results on every phone'); await P[2].screenshot({ path: 'shots/mp-results.png' }); const n = await mutate(); log(n === 3, `${n} creatures evolved`); await all((p) => p.waitForSelector('[data-podium]', { timeout: 12000 })); await P[0].waitForTimeout(500); log(true, 'podium on every phone'); await P[2].screenshot({ path: 'shots/mp-podium.png' });
    await btn(P[0], 'Revanche').click(); await all((p) => p.waitForSelector('.qr')); log(true, 'rematch returns to the lobby');
  }),
  room('cup', async ({ P, all, btn, log, go, end, mutate }) => {
    await btn(P[0], '3 courses', true).click(); await go(true); await end(); const lv = () => P[1].evaluate(() => G.current().pack.length / 8 - 1), was = await lv(); await P[0].waitForTimeout(300); const n = await mutate(); log(n === 3 && await lv() === was + 1, `${n} creatures evolved between two races`); await go(false); log(await P[2].evaluate(() => G.stage.race.racers.find((r) => r.name === 'Bob').skin.pack.length / 8 - 1) === was + 1, 'the next race starts by itself, with the new looks');
    await P[0].waitForTimeout(1500); await P[0].context().close(); log(undefined, 'host left mid-race'); await P[1].waitForTimeout(900); const k = await all((p) => p.evaluate(() => G.stage.race.racers.filter((r) => r.kind === 'bot').length)); log(k.filter((x) => x > 0).length === 1, 'bots adopted by exactly one new host ' + k);
    const ys = () => P[2].evaluate(() => G.stage.race.racers.filter((r) => r.bot).map((r) => r.y)), y0 = await ys(); await P[2].waitForTimeout(1500); const y1 = await ys(); log(y1.every((y, i) => y > y0[i] + 100), 'bots keep racing after the host left'); await end(); log(true, 'second race finishes without its first host');
    await mutate(); await go(false); log(await P[1].evaluate(() => G.stage.race.level.world.gold), 'the last race ends at a golden Egg');
  }),
]);
await b.close(); console.log(bad ? bad + ' FAILED' : 'ALL GOOD'); process.exit(bad ? 1 : 0);
