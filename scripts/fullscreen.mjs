// Full screen on and off from every place that offers it, plus the iPhone help: node scripts/fullscreen.mjs [baseUrl]
import { launch, phone, player } from './lib.mjs';
const url = process.argv[2] ?? 'http://localhost:8787/', b = await launch(); let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', m); };
const prep = (p, iphone) => p.addInitScript(([iphone, save]) => { localStorage.setItem('sperm-racer-1', JSON.stringify(save)); if (iphone) Object.defineProperty(Document.prototype, 'fullscreenEnabled', { get: () => false }); }, [iphone, player()]);
const btn = (p, n, exact = true) => p.getByRole('button', { name: n, exact }), full = (p, v) => p.waitForFunction((v) => !!document.fullscreenElement === v, v, { timeout: 4000 }).then(() => true, () => false);
await Promise.all([(async () => {
  const p = await phone(b); await prep(p); await p.goto(url); await btn(p, 'Plein écran').waitFor(); await p.screenshot({ path: 'shots/fs-home.png' });
  await btn(p, 'Plein écran').click(); ok(await full(p, true), 'home: on'); await btn(p, 'Quitter le plein écran').click(); ok(await full(p, false), 'home: off');
  await btn(p, 'Réglages').click(); const sw = p.getByRole('button', { name: /^Plein écran/ }); await sw.click(); ok(await full(p, true), 'settings: on'); ok(/oui/.test(await sw.innerText()), 'settings switch follows'); await p.screenshot({ path: 'shots/fs-settings.png' }); await btn(p, 'Fermer').click();
  await btn(p, 'Courir').click(); await btn(p, 'En piste !').click(); await p.waitForTimeout(4500); ok(await full(p, true), 'still on during the race'); await btn(p, 'Pause').click(); await btn(p, 'Quitter le plein écran').waitFor(); await p.screenshot({ path: 'shots/fs-pause.png' }); await btn(p, 'Quitter le plein écran').click(); ok(await full(p, false), 'pause: off'); await btn(p, 'Reprendre').click();
  ok(!p.errs.length, 'no page errors ' + p.errs.slice(0, 3));
})(), (async () => {
  const p = await phone(b, { w: 375, h: 667 }); await prep(p, true); await p.goto(url); await btn(p, 'Plein écran').click(); await p.getByText('Sur l’écran d’accueil').waitFor(); await p.waitForTimeout(400); await p.screenshot({ path: 'shots/fs-iphone.png' }); await btn(p, 'Compris').click(); ok(await btn(p, 'Courir').isVisible(), 'iPhone: help opens and closes');
  await p.goto(url + '?r=ABCD'); await btn(p, 'Plein écran').waitFor(); await p.waitForTimeout(400); await p.screenshot({ path: 'shots/fs-invite.png' }); ok(!p.errs.length, 'iPhone: no page errors ' + p.errs.slice(0, 3));
})()]);
await b.close(); console.log(bad ? bad + ' FAILED' : 'ALL GOOD'); process.exit(bad ? 1 : 0);
