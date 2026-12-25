// A first visit: hatch an egg, go through the whole warm-up with a robot thumb, reach the first races.
import { launch, phone, robot } from './lib.mjs';
const url = process.argv[2] ?? 'http://localhost:8787/', b = await launch(), p = await phone(b), t0 = Date.now();
await p.goto(url); await p.waitForFunction(() => !!window.G); await p.getByRole('button', { name: 'Jouer', exact: true }).click(); await p.getByRole('button', { name: 'Éclosion' }).click(); await robot(p);
let last = '', n = 0;
while (Date.now() - t0 < 60000) {
  const s = await p.evaluate(() => ({ h: document.querySelector('#ui h3')?.textContent, g: G.stage.guide, done: G.save.tuto }));
  if (s.done) break;
  if (s.h !== last) { last = s.h; console.log(((Date.now() - t0) / 1000).toFixed(1) + 's', s.h); await p.screenshot({ path: `shots/tuto${n++}.png` }); }
  if (['dash', 'spin', 'slap', 'hold', 'tap'].includes(s.g)) await p.evaluate((g) => window.robot.do(g), s.g);
  await p.waitForTimeout(s.g === 'hold' ? 1900 : 700);
}
const ok = await p.evaluate(() => G.save.tuto) && await p.waitForSelector('.trip', { timeout: 5000 }).then(() => true, () => false);
console.log(ok && !p.errs.length ? 'TUTORIAL DONE, first races on offer' : 'TUTORIAL STUCK at ' + last, p.errs.slice(0, 5)); await b.close(); process.exit(ok && !p.errs.length ? 0 : 1);
