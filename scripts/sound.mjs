// First visit with the sound held back by the browser, then with sound allowed: node scripts/sound.mjs [baseUrl]
import { launch, phone, player } from './lib.mjs';
const url = process.argv[2] ?? 'http://localhost:8787/'; let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', m); };
const open = async (strict, path = '', extra = {}) => { const b = await launch(strict), p = await phone(b); await p.addInitScript((save) => { localStorage.setItem('sperm-racer-1', JSON.stringify(save)); window.on = 0; const s = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (...a) { if (this.buffer.duration > 60) { window.on++; window.ctx = this.context; } return s.apply(this, a); }; }, player(extra)); await p.goto(url + path); await p.waitForTimeout(2500); return [b, p]; };
const playing = (p) => p.evaluate(() => on > 0 && ctx.state === 'running');
await Promise.all([(async () => {
  const [b, p] = await open(true), touch = p.getByText('Touche l’écran'); ok(await touch.isVisible() && !await playing(p), 'held back: title screen, silent'); await p.screenshot({ path: 'shots/title.png' });
  await p.touchscreen.tap(195, 420); await p.waitForTimeout(300); ok(await playing(p), 'one tap anywhere: music'); ok(await p.getByRole('button', { name: 'Scénario', exact: true }).isVisible(), 'and the menu is open'); ok(await p.evaluate(() => on) === 1, 'tune started once'); ok(!p.errs.length, 'no page errors ' + p.errs); await b.close();
})(), (async () => { const [b, p] = await open(false); ok(await playing(p) && await p.getByRole('button', { name: 'Scénario', exact: true }).isVisible(), 'allowed: menu and music at once'); await b.close(); })(),
(async () => { const [b, p] = await open(true, '', { music: false, sound: false }); ok(await p.getByRole('button', { name: 'Scénario', exact: true }).isVisible(), 'sound off in settings: straight to the menu'); await b.close(); })(),
(async () => { const [b, p] = await open(true, '?r=ABCD'); ok(await p.getByRole('button', { name: 'Rejoindre la course' }).isVisible(), 'invitation: straight to the room page'); await b.close(); })()]);
console.log(bad ? bad + ' FAILED' : 'ALL GOOD'); process.exit(bad ? 1 : 0);
