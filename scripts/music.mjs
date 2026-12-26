// Checks that the menu, each world, each circuit and each Egg play their own tune, how loud it is, that a circuit's follows the track and the Egg's the fight: node scripts/music.mjs [baseUrl] [mondes|circuits]
import { launch, phone, player, robot } from './lib.mjs';
const url = process.argv[2] ?? 'http://localhost:8787/', only = process.argv[3], b = await launch(); let bad = 0;
/** Tune of each Egg, with the seconds it leaps to: alarm, shell, first layer, second layer, finish. As in SCORES, src/audio.ts. */
const EGGS = { plain: ['final-boss', 0, 11.688, 18.09, 24.488, 31.078], spots: ['angry-egg-chase-2', 0, 5.247, 20.902, 31.331, 41.94], urchin: ['angry-egg-chase', 0, 6.18, 21.71, 34.222, 37.598], jar: ['the-final-hour', 0, 6.364, 18.674, 37.136, 55.785], guard: ['the-final-hour-2', 0, 6.905, 20.294, 26.915, 33.745] };
/** Name of each circuit, then the tune and the seconds of each of its parts. As in SCENES. */
const CIRCUITS = [['Cirque', ['flying-circus', 0], ['flying-circus', 91.887]], ['Périph’', ['ring-road', 0], ['ring-road', 84.928]], ['Josiane', ['josiane', 6.857], ['josiane', 20.19], ['josiane', 80.19], ['josiane-belly', 0.177], ['josiane', 96.857], ['josiane', 53.523]], ['Boîte à Rythme'], ['Palais des Glaces', ['hall-of-mirrors', 0], ['hall-of-mirrors', 65.84], ['hall-of-mirrors', 118.537]]];
const one = async (theme, egg, sound, circuit) => {
  const drums = circuit === 3, tour = circuit === undefined ? null : CIRCUITS[circuit], name = `${tour ? tour[0] : 'monde ' + theme}, Ovule ${egg ?? 'du circuit'}`, ok = (c, m) => { if (!c) { bad++; console.log('FAIL', name, m); } };
  const p = await phone(b, { dpr: 1 }), got = []; p.on('response', (r) => { if (r.url().includes('.mp3')) got.push(r.url().split('/').pop().replace(/-[\w-]{8}\.mp3.*/, '') + (r.ok() ? '' : ' ' + r.status())); });
  await p.addInitScript((save) => {
    localStorage.setItem('sperm-racer-1', JSON.stringify(save)); window.starts = [];
    const go = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (t, at = 0, ...r) { if (this.buffer.duration > 20) starts.push({ long: this.buffer.duration, at, loop: this.loop, a: this.loopStart, b: this.loopEnd, src: this }); return at || r.length ? go.call(this, t, at, ...r) : go.call(this, t); };
    const make = AudioContext.prototype.createDynamicsCompressor; AudioContext.prototype.createDynamicsCompressor = function () { const c = make.call(this), a = this.createAnalyser(); a.fftSize = 8192; const g = this.createGain(); g.connect(a); window.meter = a; const to = AudioNode.prototype.connect; AudioNode.prototype.connect = function (n, ...r) { if (n === c) to.call(this, a); return to.call(this, n, ...r); }; return c; };
  }, player({ music: !sound, sound }));
  const level = (s) => p.evaluate((s) => new Promise((ok) => { const d = new Float32Array(8192); let e = 0, n = 0; const t = setInterval(() => { window.meter.getFloatTimeDomainData(d); for (const x of d) e += x * x; n += d.length; }, 170); setTimeout(() => { clearInterval(t); ok(+(10 * Math.log10(e / n + 1e-9)).toFixed(1)); }, s * 1000); }), s);
  await p.goto(url); await p.getByRole('button', { name: 'Courir' }).waitFor(); await p.mouse.click(195, 40); await p.waitForTimeout(1500); const menu = await level(2);
  await p.evaluate((o) => G.run(G.trip(o)), { ...(tour ? { circuit } : { theme }), egg }); await robot(p); await p.waitForTimeout(4500); const race = await level(drums ? 3 : 5);
  // The tune of a circuit has several parts, tied to places of the track: a leap to each of them.
  const parts = []; if (tour && !drums) {
    for (let n = 1; n < tour.length; n++) { if (n > 1) { await p.evaluate((n) => { const r = G.stage.race, z = r.stunts.moods.find((z) => z.n === n); r.me.inv = 9; r.me.y = z.y0 - 90; r.me.x = r.level.cx(r.me.y); }, n); await p.waitForFunction((n) => G.stage.part === n, n, { timeout: 9000 }); await p.waitForTimeout(600); } parts.push(await level(2)); }
    const s = await p.evaluate(() => starts.slice(1).map((x) => [x.at, x.loop && x.b > x.a && x.b < x.long])), want = tour.slice(1).map((x) => x[1]); ok(JSON.stringify(s.map((x) => x[0])) === JSON.stringify(want) && s.every((x) => x[1]), `parties ${JSON.stringify(s)}, attendues ${want}`); for (const [t] of tour.slice(1)) ok(got.includes(t), `${t} n’est pas chargé (${got})`);
  }
  if (drums) for (const n of [1, 2, 3, 4, 5, 6]) { await p.evaluate((n) => { const r = G.stage.race; r.me.inv = 9; G.stage.part = n; }, n); await p.waitForTimeout(700); parts.push(await level(2)); }
  const kind = await p.evaluate(() => G.stage.race.level.world.egg), [tune, ...at] = EGGS[kind]; if (!sound) ok(got.includes(tune), `le thème de l’Ovule n’est pas chargé avant le combat (${got})`);
  // From the alarm to the last blow. Rivals are sent far behind: the fight must be played to the end.
  await p.evaluate(() => { const r = window.R = G.stage.race, L = r.level; window.from = starts.length; for (const x of r.racers) if (x !== r.me) x.y = Math.min(x.y, 300); r.me.y = L.len - 2300; r.me.x = L.cx(r.me.y); r.me.inv = 9; window.robot.hz = 3; }); await p.waitForTimeout(900); const way = await level(1); await p.waitForFunction(() => R.me.dig > 0.02, null, { timeout: 20000 });
  const boss = []; for (const d of [0.06, 0.4, 0.75]) { await p.evaluate((d) => { R.me.dig = d; }, d); await p.waitForTimeout(400); boss.push(await level(2)); }
  let hush = ''; if (kind === 'guard' && !sound) { // the band freezes under the gaze of the Egg, and comes back
    const [quiet, loud] = await p.evaluate(() => new Promise((ok) => { const d = new Float32Array(8192), sum = [[0, 0], [0, 0]]; let was = null, since = 0; const t0 = performance.now(), t = setInterval(() => { R.me.dig = 0.75; const q = R.me.stun > 0 || R.duel.asks, now = performance.now(); if (q !== was) { was = q; since = now; } if (now - since > 330) { window.meter.getFloatTimeDomainData(d); const s = sum[q ? 0 : 1]; for (const x of d) s[0] += x * x; s[1] += d.length; } if (now - t0 > 11000) { clearInterval(t); ok(sum.map(([e, n]) => +(10 * Math.log10(e / n + 1e-9)).toFixed(1))); } }, 60); }));
    ok(loud - quiet > 6, `sous le regard : ${quiet} dB contre ${loud} dB`); hush = `, sous le regard ${quiet} dB`;
  }
  await p.evaluate(() => { const t = setInterval(() => { if (R.me.fin !== null) return clearInterval(t); R.me.dig = Math.max(R.me.dig, 0.995); R.headbutt(R.me); }, 40); }); await p.waitForFunction(() => R.me.fin !== null, null, { timeout: 15000 }); const end = await level(2); await p.getByRole('button', { name: 'Accueil' }).waitFor({ timeout: 15000 });
  const s = await p.evaluate(() => starts.slice(from).map(({ src, ...x }) => x)), seen = s.map((x) => x.at);
  if (sound) ok(!got.length && !s.length, 'une musique joue alors qu’elle est coupée'); else {
    ok(JSON.stringify(seen) === JSON.stringify([...at, 0]), `départs ${seen}, attendus ${[...at, 0]}`); ok(s.slice(0, 4).every((x) => x.loop && x.a >= at[1] && x.b < at[4]) && !s[4]?.loop, 'boucles'); ok(Math.min(menu, race, way, end, ...boss, ...parts) > -45, 'un passage est muet'); ok(Math.abs(Math.max(...boss) - (tour ? Math.max(...parts) : race)) < 6, 'volume trop différent de celui de la course');
  }
  ok(!p.errs.length, p.errs.slice(0, 3).join(' | ')); console.log(`${sound ? 'bruitages seuls' : 'musique seule'}, ${name} : menu ${menu} dB, course ${race} dB, alarme ${way} dB, couches ${boss.join(' / ')} dB${hush}, fin ${end} dB, fichiers : ${got.join(' > ') || 'aucun'}${tour ? `, parties ${parts.join(' / ')} dB` : ''}`); await p.context().close();
};
const safe = (...a) => one(...a).catch((e) => { bad++; console.log('FAIL', a.join(' '), e.message.split('\n')[0]); });
const run = (...l) => Promise.all(l.map((a) => safe(...a)));
if (only !== 'circuits') await run(...Object.keys(EGGS).map((k, i) => [i, k, false]), [9, 'plain', true]); if (only !== 'mondes') await run(...CIRCUITS.map((_, i) => [null, undefined, false, i]));
await b.close(); console.log(bad ? bad + ' FAILED' : 'ALL GOOD'); process.exit(bad ? 1 : 0);
