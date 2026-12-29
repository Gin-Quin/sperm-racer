// Creature and sperm: the same being, legs on one side, flagellum and mutations on the other (needs `vite --port 5199`): node scripts/forms.mjs [address]
import { boot, launch, phone, player, zoo } from './lib.mjs';
const url = process.argv[2] ?? 'http://127.0.0.1:5199/', b = await launch(); let bad = 0;
const check = (ok, what) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what); };

// ---- what is drawn, part by part
const rule = async () => {
  const p = await b.newPage(); await p.goto(url + 'zoo.html?wild=1');
  const r = await p.evaluate(async () => {
    const [{ PARTS }, { drawBody, drawCreature }, { drawSperm, spermExtent }, { wears }, { wild }, { CLADES, SLOTS }] = await Promise.all(['/src/beast/parts.ts', '/src/beast/draw.ts', '/src/beast/sperm.ts', '/src/beast/forms.ts', '/src/beast/wild.ts', '/shared/genes.ts'].map((f) => import(f)));
    const N = 240, cv = Object.assign(document.createElement('canvas'), { width: N, height: N }), c = cv.getContext('2d', { willReadFrequently: true });
    const shot = (draw, k = 0.42, y = N * 0.36) => { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, N, N); c.setTransform(k, 0, 0, k, N / 2, y); draw(); return c.getImageData(0, 0, N, N).data; };
    const diff = (a, z) => { let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - z[i]) + Math.abs(a[i + 1] - z[i + 1]) + Math.abs(a[i + 2] - z[i + 2]) + Math.abs(a[i + 3] - z[i + 3]) > 12) n++; return n; };
    const body = (layers = []) => ({ shape: 0, col: 3, seed: 1, home: 0, layers }), o = { t: 1.3, boil: 0, calm: true }, on = (q) => body([{ p: q.id, v: 0, c: 1, x: q.pair ? 30 : 0, y: 20, s: 1, r: 0, flip: false, back: false, hide: false, pair: q.pair }]);
    const bare = { creature: shot(() => drawBody(c, body(), 'creature', o)), sperm: shot(() => drawBody(c, body(), 'sperm', o)) }, wrong = [];
    for (const q of PARTS) {
      const z = on(q), cr = shot(() => drawBody(c, z, 'creature', o)), sp = shot(() => drawBody(c, z, 'sperm', o)), leg = q.cat === 'legs';
      if (!diff(cr, bare.creature)) wrong.push(`${q.n[0]}: not on the creature`);
      if (leg ? diff(sp, bare.sperm) : diff(sp, cr)) wrong.push(`${q.n[0]}: ${leg ? 'shows' : 'differs'} on the sperm`);
      if (wears('sperm', z.layers[0]) === leg) wrong.push(`${q.n[0]}: wrong rule`);
    }
    // An egg: a blob on one side, the same blob and a flagellum on the other.
    const still = { phase: 0, drive: 0.7, lean: 0, long: 0.8 }, egg = shot(() => drawCreature(c, body(), o)), tad = shot(() => drawSperm(c, body(), {}, o, still)); let above = 0, below = 0;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 4 + 3; if ((egg[i] > 20) !== (tad[i] > 20)) if (y < N * 0.36 + 55 * 0.42) above++; else below++; }
    // Mutations: every visible one changes the sperm, and stays inside the frame of its portrait.
    const plain = shot(() => drawSperm(c, body(), {}, o, still)), genes = [];
    for (const s of SLOTS) for (const k of CLADES) { const g = { [s]: { c: k, lv: 1 } }, d = diff(shot(() => drawSperm(c, body(), g, o, still)), plain); if (s !== 'core' && !d) genes.push(`${k} ${s}: invisible`); }
    const out = [];
    for (let i = 0; i < 60; i++) { const z = wild(i, [0, 5, 15, 34][i % 4]), g = Object.fromEntries(SLOTS.map((s, j) => [s, { c: CLADES[(i + j * (1 + i % 3)) % 7], lv: 1 }])), [l, t, r, d] = spermExtent(z, g, true), low = [shot(() => drawSperm(c, z, g, { t: i * 0.37, boil: 0, bare: true }))]; for (const D of low) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (D[(y * N + x) * 4 + 3] > 60) { const Y = (y - N * 0.36) / 0.42; if (Y > d + 6) out.push(`${i}: ${Math.round(Y - d)} too low`); } }
    return { n: PARTS.length, wrong, above, below, genes, out: [...new Set(out.map((x) => x.split(':')[0]))] };
  });
  check(!r.wrong.length, `${r.n} parts: all on the creature, all but the legs on the sperm ${r.wrong.slice(0, 5).join(', ')}`);
  check(r.above === 0 && r.below > 200, `an egg: the same blob, plus a flagellum below (${r.above} pixels apart above, ${r.below} below)`);
  check(!r.genes.length, `mutations show on the sperm ${r.genes.join(', ')}`); check(!r.out.length, `flagella stay in their frame ${r.out.join(', ')}`); await p.close();
};

// ---- the switch, on every screen
const screens = async () => {
  const p = await phone(b), beasts = zoo(); await boot(p, player({ beasts }), url); const on = () => p.evaluate(() => document.querySelector('.forms .on')?.ariaLabel ?? null), flip = (n) => p.getByRole('button', { name: n, exact: true }).first().click();
  const both = async (name, back = true) => { const a = await on(); await flip('Spermatozoïde'); const z = await on(); if (back) await flip('Créature'); check(a === 'Créature' && z === 'Spermatozoïde', `${name}: creature first, then the sperm`); };
  await both('home'); await p.evaluate(() => G.showcase()); await both('showcase'); await p.evaluate(() => G.sheet(G.save.beasts[0])); await both('card', false);
  await p.evaluate(() => G.showcase()); check(await on() === 'Spermatozoïde', 'the choice is kept inside the showcase'); await p.evaluate(() => G.home()); check(await on() === 'Créature', 'home brings the creature back');
  await p.evaluate(() => G.create(G.home, G.home)); await both('egg'); await p.evaluate(() => G.replay(G.save.beasts[0], G.home)); await both('its evolution');
  const saved = await p.evaluate(() => JSON.stringify(G.save.beasts)); check(saved === JSON.stringify(JSON.parse(await p.evaluate(() => localStorage.getItem('sperm-racer-1'))).beasts), 'looking at the sperm changes nothing in the save');
  // Legs: only for the creature, and the workshop says so.
  await p.evaluate(() => { const b = G.current(); b.todo = [{ cat: 'legs', stars: 2, seed: 5 }]; G.evolve(G.home); }); await both('workshop', false); check(await p.getByText('Sur la créature seulement').count() === 1, 'legs are announced as being for the creature only');
  await p.locator('.cards .mini').nth(1).click(); check(await on() === 'Créature', 'choosing legs brings the creature back'); const lv = await p.evaluate(() => G.current().pack.length / 8);
  await p.getByRole('button', { name: 'Je la veux' }).click(); await p.getByRole('button', { name: 'parfait' }).click(); check(await p.evaluate(() => G.current().pack.length / 8) === lv + 1, 'legs are added to the creature');
  await p.evaluate(() => G.retouch(G.current(), G.home)); check(await on() === 'Créature', 'touch-up: creature first'); await flip('Spermatozoïde'); await p.locator('.layers .chip').last().click(); check(await on() === 'Créature', 'touching up legs brings the creature back');
  check(!p.errs.length, `no error ${p.errs.join(' | ')}`); await p.close();
};
await Promise.all([rule(), screens()]); console.log(bad ? `${bad} FAILED` : 'ALL GOOD'); await b.close(); process.exit(bad ? 1 : 0);
