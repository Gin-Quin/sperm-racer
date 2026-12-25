// Draws public/og.jpg, the picture of shared links, with the game's own creatures (needs `vite --port 5199`).
import { launch } from './lib.mjs';
const b = await launch(), p = await b.newPage({ viewport: { width: 1200, height: 630 } }); p.on('pageerror', (e) => console.log(e.message));
await p.goto('http://127.0.0.1:5199/art.html'); await p.waitForFunction(() => document.title === 'ok', null, { timeout: 15000 }); await p.screenshot({ path: 'public/og.jpg', type: 'jpeg', quality: 86 }); await b.close();
