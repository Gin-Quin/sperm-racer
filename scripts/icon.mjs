// Draws public/icons/, the icons of the app, from icon.html (needs `vite --port 5199`).
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch } from './lib.mjs';
const out = process.argv[2] ?? 'public/icons';
/** `maskable` leaves room for phones that cut icons into a circle; 32 only keeps the face, still readable in a browser tab. */
const FILES = { 'racer-512': 'px=512', 'racer-192': 'px=192', 'racer-180': 'px=180', 'racer-maskable': 'px=512&zoom=0.84', 'racer-32': 'px=32&head' };
const b = await launch(), p = await b.newPage(); p.on('pageerror', (e) => { console.log(e.message); process.exitCode = 1; }); mkdirSync(out, { recursive: true });
for (const [name, how] of Object.entries(FILES)) {
  await p.goto('http://127.0.0.1:5199/icon.html?' + how); await p.waitForFunction(() => document.title === 'ok', null, { timeout: 15000 });
  writeFileSync(`${out}/${name}.png`, Buffer.from((await p.evaluate(() => document.getElementById('c').toDataURL('image/png'))).split(',')[1], 'base64'));
}
await b.close();
