// Checks that the menu, each world, each circuit and each Egg play their own tune, how loud it is, that a circuit's follows the track down to its own ending and the Egg's the fight: node scripts/music.mjs [baseUrl] [mondes|circuits|rivaux]
import { launch, phone, player, robot } from './lib.mjs';
const url = process.argv[2] ?? 'http://localhost:8787/', only = process.argv[3], b = await launch(); let bad = 0;
/** Tune of each Egg, with the seconds it leaps to: alarm, shell, first layer, second layer, finish. As in SCORES, src/audio.ts. */
const EGGS = { plain: ['final-boss', 0, 11.688, 18.09, 24.488, 31.078], spots: ['angry-egg-chase-2', 0, 5.247, 20.902, 31.331, 41.94], urchin: ['angry-egg-chase', 0, 6.18, 21.71, 34.222, 37.598], jar: ['the-final-hour', 0, 6.364, 18.674, 37.136, 55.785], guard: ['the-final-hour-2', 0, 6.905, 20.294, 26.915, 33.745] };
/** Name of each circuit, then the tune and the seconds of each of its parts. As in SCENES. */
const CIRCUITS = [['Jeux olympiques du flagelle', ['flying-circus', 0], ['flying-circus', 58.365]], ['Migration', ['ring-road', 0], ['ring-road', 84.928]], ['Josiane', ['josiane', 6.857], ['josiane', 20.19], ['josiane', 80.19], ['josiane-belly', 0.177], ['josiane', 46.857], ['josiane', 53.523]], ['Montée des hormones'], ['Laboratoire de clonage', ['hall-of-mirrors', 0], ['hall-of-mirrors', 65.84], ['hall-of-mirrors', 87.85]]];
/** For each circuit, the finale (from, to), then the last chords. As in FINALES. */
const FINALES = [[120.687, 139.887, 140.077], [132.332, 152.702, 152.892], [96.857, 130.19, 130.38], [124.61, 143.36, 143.48], [118.537, 131.153, 131.343]];
/** `how`, on a circuit: `rival` when somebody else reaches the Egg first, `seul` when the tune gets to its finale before anybody does. */
const one = async (theme, egg, sound, circuit, how) => {
  const drums = circuit === 3, tour = circuit === undefined ? null : CIRCUITS[circuit], name = `${tour ? tour[0] : 'monde ' + theme}, Ovule ${egg ?? 'du circuit'}${how ? ` (${how})` : ''}`, ok = (c, m) => { if (!c) { bad++; console.log('FAIL', name, m); } };
  const p = await phone(b, { dpr: 1 }), got = []; p.on('response', (r) => { if (r.url().includes('.mp3')) got.push(r.url().split('/').pop().replace(/-[\w-]{8}\.mp3.*/, '') + (r.ok() ? '' : ' ' + r.status())); });
  await p.addInitScript((save) => {
    localStorage.setItem('sperm-racer-1', JSON.stringify(save)); window.starts = [];
    const go = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (t, at = 0, ...r) { if (this.buffer.duration > 20) starts.push({ long: this.buffer.duration, at, loop: this.loop, a: this.loopStart, b: this.loopEnd, src: this }); return at || r.length ? go.call(this, t, at, ...r) : go.call(this, t); };
    const make = AudioContext.prototype.createDynamicsCompressor; AudioContext.prototype.createDynamicsCompressor = function () { const c = make.call(this), a = this.createAnalyser(); a.fftSize = 8192; const g = this.createGain(); g.connect(a); window.meter = a; const to = AudioNode.prototype.connect; AudioNode.prototype.connect = function (n, ...r) { if (n === c) to.call(this, a); return to.call(this, n, ...r); }; return c; };
  }, player({ music: !sound, sound }));
  const level = (s) => p.evaluate((s) => new Promise((ok) => { const d = new Float32Array(8192); let e = 0, n = 0; const t = setInterval(() => { window.meter.getFloatTimeDomainData(d); for (const x of d) e += x * x; n += d.length; }, 170); setTimeout(() => { clearInterval(t); ok(+(10 * Math.log10(e / n + 1e-9)).toFixed(1)); }, s * 1000); }), s);
  await p.goto(url); await p.getByRole('button', { name: 'Scénario' }).waitFor(); await p.mouse.click(195, 40); await p.waitForTimeout(1500); const menu = await level(2);
  await p.evaluate((o) => G.run(G.trip(o)), { ...(tour ? { circuit } : { theme }), egg }); await robot(p); await p.waitForTimeout(4500); const race = await level(drums ? 3 : 5);
  // The tune of a circuit has several parts, tied to places of the track: a leap to each of them.
  const parts = []; if (tour && !drums) {
    for (let n = 1; n < tour.length; n++) { if (n > 1) { await p.evaluate((n) => { const r = G.stage.race, z = r.stunts.moods.find((z) => z.n === n); r.me.inv = 9; r.me.y = z.y0 - 90; r.me.x = r.level.cx(r.me.y); }, n); await p.waitForFunction((n) => G.stage.part === n, n, { timeout: 20000 }); await p.waitForTimeout(600); } parts.push(await level(2)); }
    const s = await p.evaluate(() => starts.slice(1).map((x) => [x.at, x.loop && x.b > x.a && x.b < x.long])), want = tour.slice(1).map((x) => x[1]); ok(JSON.stringify(s.map((x) => x[0])) === JSON.stringify(want) && s.every((x) => x[1]), `parties ${JSON.stringify(s)}, attendues ${want}`); for (const [t] of tour.slice(1)) ok(got.includes(t), `${t} n’est pas chargé (${got})`);
  }
  if (drums) for (const n of [1, 2, 3, 4, 5, 6]) { await p.evaluate((n) => { const r = G.stage.race; r.me.inv = 9; G.stage.part = n; }, n); await p.waitForTimeout(700); parts.push(await level(2)); }
  const kind = await p.evaluate(() => G.stage.race.level.world.egg), [tune, ...at] = EGGS[kind], F = tour && FINALES[circuit]; if (tour) ok(!got.some((g) => Object.values(EGGS).some((e) => e[0] === g)), `un thème d’Ovule est chargé (${got})`); else if (!sound) ok(got.includes(tune), `le thème de l’Ovule n’est pas chargé avant le combat (${got})`);
  const count = () => p.evaluate(() => starts.length);
  if (how === 'seul') { // held on the track until the tune has run into its finale
    const n = await count(); await p.evaluate(() => { const r = G.stage.race, y = r.me.y; window.hold = setInterval(() => { r.me.y = y; for (const x of r.racers) if (x !== r.me) x.y = Math.min(x.y, 300); }, 10); }); await p.waitForTimeout(33000); await p.evaluate(() => clearInterval(window.hold)); ok(await count() === n, 'la musique a sauté sans raison');
  }
  if (how === 'rival') { // the player is far behind: the first one there starts the finale
    await p.evaluate(() => { const r = G.stage.race, x = r.racers.find((x) => x !== r.me); r.me.y = Math.min(r.me.y, r.level.len - 20000); for (const o of r.racers) if (o !== r.me && o !== x) o.y = Math.min(o.y, 300); x.gun = x.hop = x.pipe = null; x.z = 0; x.y = r.level.len - 60; x.x = x.tx = r.level.cx(x.y); window.early = starts.length; }); await p.waitForFunction(() => G.stage.race.woke !== null, null, { timeout: 20000 }); await p.waitForFunction((at) => starts.slice(early).some((x) => Math.abs(x.at - at) < 0.1), F[0], { timeout: 1500 }).catch(() => {}); await p.waitForTimeout(400);
    if (process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/rival-${circuit}.png` }); const at = await p.evaluate((from) => starts.slice(early).map((x) => x.at).filter((x) => x > from), drums ? F[0] - 0.1 : -1); ok((drums ? at.length : at.length === 1) && Math.abs(at[0] - F[0]) < 0.1, `final au premier arrivé : ${at}, attendu ${F[0]}`);
  }
  // From the alarm to the last blow. Rivals are sent far behind: the fight must be played to the end.
  await p.evaluate(() => { const r = window.R = G.stage.race, L = r.level; window.from = window.early ?? starts.length; for (const x of r.racers) if (x !== r.me) x.y = Math.min(x.y, 300); r.me.gun = r.me.hop = r.me.pipe = null; r.me.z = 0; r.me.y = L.len - 2300; r.me.x = L.cx(r.me.y); r.me.inv = 9; window.robot.hz = 3; }); await p.waitForTimeout(900); const way = await level(1); await p.waitForFunction(() => R.me.dig > 0.02, null, { timeout: 20000 });
  const boss = []; for (const d of [0.06, 0.4, 0.75]) { await p.evaluate((d) => { R.me.dig = d; }, d); await p.waitForTimeout(400); boss.push(await level(2)); }
  let hush = ''; if (kind === 'guard' && !sound) { // the band freezes under the gaze of the Egg, and comes back
    const [quiet, loud] = await p.evaluate(() => new Promise((ok) => { const d = new Float32Array(8192), sum = [[0, 0], [0, 0]]; let was = null, since = 0; const t0 = performance.now(), t = setInterval(() => { R.me.dig = 0.75; const q = R.me.stun > 0 || R.duel.asks, now = performance.now(); if (q !== was) { was = q; since = now; } if (now - since > 330) { window.meter.getFloatTimeDomainData(d); const s = sum[q ? 0 : 1]; for (const x of d) s[0] += x * x; s[1] += d.length; } if (now - t0 > 11000) { clearInterval(t); ok(sum.map(([e, n]) => +(10 * Math.log10(e / n + 1e-9)).toFixed(1))); } }, 60); }));
    ok(loud - quiet > 6, `sous le regard : ${quiet} dB contre ${loud} dB`); hush = `, sous le regard ${quiet} dB`;
  }
  await p.evaluate(() => { const t = setInterval(() => { if (R.me.fin !== null) return clearInterval(t); R.me.dig = Math.max(R.me.dig, 0.995); R.headbutt(R.me); }, 40); }); await p.waitForFunction(() => R.me.fin !== null, null, { timeout: 15000 }); const end = await level(2); await p.getByRole('button', { name: 'Accueil' }).waitFor({ timeout: 15000 }); if (tour) await p.waitForFunction(() => starts.at(-1).at === 0, null, { timeout: 12000 }).catch(() => {});
  const s = (await p.evaluate(() => starts.slice(from).map(({ src, ...x }) => x))).filter((x, i, l) => !drums || x.at < 1 || x.at > F[1] || (x.at > F[0] - 0.1 && !l.slice(0, i).some((y) => y.at > F[0] - 0.1))), /* on a busy computer, the Drum Machine catches up with the race now and then */ seen = s.map((x) => x.at);
  if (sound) ok(!got.length && !s.length, 'une musique joue alors qu’elle est coupée'); else if (tour) {
    const want = [...(how === 'seul' ? [] : [F[0]]), F[2], 0], near = (a, b) => Math.abs(a - b) < 0.1; ok(seen.length === want.length && seen.every((x, i) => near(x, want[i])), `départs ${seen}, attendus ${want}`);
    ok(how === 'seul' || (s[0]?.loop && near(s[0].a, F[0]) && near(s[0].b, F[1])), 'boucle du final'); ok(!s.at(-2)?.loop, 'les derniers accords tournent en boucle'); ok(Math.min(menu, race, way, end, ...boss, ...parts) > -45, 'un passage est muet'); ok(Math.abs(Math.max(...boss) - Math.max(...parts)) < 6, 'volume trop différent de celui de la course');
  } else {
    ok(JSON.stringify(seen) === JSON.stringify([...at, 0]), `départs ${seen}, attendus ${[...at, 0]}`); ok(s.slice(0, 4).every((x) => x.loop && x.a >= at[1] && x.b < at[4]) && !s[4]?.loop, 'boucles'); ok(Math.min(menu, race, way, end, ...boss, ...parts) > -45, 'un passage est muet'); ok(Math.abs(Math.max(...boss) - race) < 6, 'volume trop différent de celui de la course');
  }
  ok(!p.errs.length, p.errs.slice(0, 3).join(' | ')); console.log(`${sound ? 'bruitages seuls' : 'musique seule'}, ${name} : menu ${menu} dB, course ${race} dB, alarme ${way} dB, couches ${boss.join(' / ')} dB${hush}, fin ${end} dB, fichiers : ${got.join(' > ') || 'aucun'}${tour ? `, parties ${parts.join(' / ')} dB` : ''}`); await p.context().close();
};
const safe = (...a) => one(...a).catch((e) => { bad++; console.log('FAIL', a.join(' '), e.message.split('\n')[0]); });
/** Four phones at once: the music is timed by the pictures, which a busy computer draws too slowly. */
const run = (l) => Promise.all(Array.from({ length: 4 }, async () => { let a; while ((a = l.shift())) await safe(...a); })), tours = (...how) => CIRCUITS.map((_, i) => [null, undefined, false, i, ...how]);
await run([...(only === 'circuits' || only === 'rivaux' ? [] : [...Object.keys(EGGS).map((k, i) => [i, k, false]), [9, 'plain', true]]), ...(only === 'mondes' || only === 'rivaux' ? [] : tours()), ...(only === 'mondes' || only === 'circuits' ? [] : [[null, undefined, false, 4, 'seul'], ...tours('rival')])]);
await b.close(); console.log(bad ? bad + ' FAILED' : 'ALL GOOD'); process.exit(bad ? 1 : 0);
