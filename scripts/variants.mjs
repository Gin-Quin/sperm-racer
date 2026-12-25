// Finds which variants of each body part really look different, for src/beast/variants.ts (needs `vite --port 5199`).
import { launch } from './lib.mjs';
const of = 6, b = await launch(), r = await Promise.all(Array.from({ length: of }, async (_, i) => { const p = await b.newPage(); await p.goto(`http://127.0.0.1:5199/variants.html?of=${of}&i=${i}`); await p.waitForFunction(() => document.title.startsWith('ok:'), null, { timeout: 90000 }); return JSON.parse((await p.title()).slice(3)); }));
console.log(Object.entries(Object.assign({}, ...r)).filter(([, v]) => v.length > 1).map(([k, v]) => `${k}:${v.join('')}`).join(' ')); await b.close();
