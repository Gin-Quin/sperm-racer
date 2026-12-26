// Checks that the menu and each world play their own tune, and how loud it is: node scripts/music.mjs [baseUrl]
import { launch, phone, player, robot } from './lib.mjs';
const url = process.argv[2] ?? 'http://localhost:8787/', b = await launch(); let bad = 0;
const one = async (theme, sound) => {
  const drums = theme === 'drums';
  const p = await phone(b, { dpr: 1 }), got = []; p.on('response', (r) => { if (r.url().includes('.mp3')) got.push(r.url().split('/').pop().replace(/-[\w-]{8}\.mp3.*/, '') + (r.ok() ? '' : ' ' + r.status())); });
  await p.addInitScript((save) => {
    localStorage.setItem('sperm-racer-1', JSON.stringify(save));
    const make = AudioContext.prototype.createDynamicsCompressor; AudioContext.prototype.createDynamicsCompressor = function () { const c = make.call(this), a = this.createAnalyser(); a.fftSize = 8192; const g = this.createGain(); g.connect(a); window.meter = a; const to = AudioNode.prototype.connect; AudioNode.prototype.connect = function (n, ...r) { if (n === c) to.call(this, a); return to.call(this, n, ...r); }; return c; };
  }, player({ music: !sound, sound }));
  const level = (s) => p.evaluate((s) => new Promise((ok) => { const d = new Float32Array(8192); let e = 0, n = 0; const t = setInterval(() => { window.meter.getFloatTimeDomainData(d); for (const x of d) e += x * x; n += d.length; }, 170); setTimeout(() => { clearInterval(t); ok(+(10 * Math.log10(e / n + 1e-9)).toFixed(1)); }, s * 1000); }), s);
  await p.goto(url); await p.getByRole('button', { name: 'Courir' }).waitFor(); await p.mouse.click(195, 40); await p.waitForTimeout(1500); const menu = await level(3);
  await p.evaluate((o) => G.run(G.trip(o)), drums ? { circuit: 3 } : { theme }); await robot(p); await p.waitForTimeout(4500); const race = await level(drums ? 4 : 8);
  // The drum machine has five parts, tied to places of the circuit.
  const parts = []; if (drums) for (const n of [1, 2, 3, 4, 5]) { await p.evaluate((n) => { const r = G.stage.race; r.me.inv = 9; G.stage.part = n; }, n); await p.waitForTimeout(700); parts.push(await p.evaluate((n) => { G.stage.part = n; }, n) ?? await level(3)); }
  // The Egg has a theme of its own, played by the game.
  await p.evaluate(() => { const r = G.stage.race, L = r.level; r.me.y = L.len - 1500; r.me.x = L.cx(r.me.y); r.me.inv = 9; window.robot.hz = 3; }); await p.waitForFunction(() => G.stage.race.me.dig > 0.05, null, { timeout: 20000 }); const boss = []; for (const d of [0.06, 0.4, 0.75]) { await p.evaluate((d) => { const m = G.stage.race.me; m.dig = d; }, d); await p.waitForTimeout(500); boss.push(await level(2.2)); }
  if (drums && Math.min(...parts) < -45) bad++; if (!sound && (got.length < (drums ? 1 : 2) || menu < -45 || race < -45 || Math.min(...boss) < -45)) bad++; if (sound && got.length) bad++; if (p.errs.length) { bad++; console.log(p.errs.slice(0, 3)); }
  console.log(sound ? `bruitages seuls, monde ${theme} : menu ${menu} dB, course ${race} dB, Ovule ${boss.join(' / ')} dB, fichiers : ${got.length}` : `musique seule, monde ${theme} : menu ${menu} dB, course ${race} dB, Ovule ${boss.join(' / ')} dB, fichiers : ${got.join(' > ')}${drums ? `, parties ${parts.join(' / ')} dB` : ''}`); await p.context().close();
};
await Promise.all([0, 1, 2, 3, 4].map((s) => one(s, false)).concat(one(9, true), one('drums', false))); await b.close(); console.log(bad ? bad + ' FAILED' : 'ALL GOOD'); process.exit(bad ? 1 : 0);
