// Does a creature ever get cut off on the track? Draws every part, small, large, turned and far from the body, then whole creatures, and looks for ink outside the box given by `reach` (needs `vite --port 5199`): node scripts/fit.mjs
import { launch } from './lib.mjs';
const b = await launch(), jobs = [['parts', 0, 80], ['parts', 80, 160], ['parts', 160, 999], ['wild', 0, 200]], r = await Promise.all(jobs.map(async (job) => { const p = await b.newPage(); await p.goto('http://127.0.0.1:5199/zoo.html?wild=1'); return p.evaluate(async ([mode, from, to]) => {
  const [{ PARTS }, { drawBeast, reach }, { wild }] = await Promise.all([import('/src/beast/parts.ts'), import('/src/beast/draw.ts'), import('/src/beast/wild.ts')]);
  const N = 300, cv = document.createElement('canvas'); cv.width = cv.height = N; const c = cv.getContext('2d', { willReadFrequently: true }), bad = {}; let n = 0;
  const test = (name, body, t0) => {
    const [l, t, r, d] = reach(body), P = 40, k = Math.min(N / (r - l + P * 2), N / (d - t + P * 2)); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, N, N); c.setTransform(k, 0, 0, k, (P - l) * k, (P - t) * k);
    drawBeast(c, body, { t: t0, boil: n++ % 3, float: true, bare: true, noTail: true }); const D = c.getImageData(0, 0, N, N).data; let o = 0;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (D[(y * N + x) * 4 + 3] > 20) { const X = x / k - P + l, Y = y / k - P + t; o = Math.max(o, l - X - 1 / k, X - r - 1 / k, t - Y - 1 / k, Y - d - 1 / k); } if (o > 1) bad[name] = Math.max(bad[name] ?? 0, Math.round(o));
  };
  if (mode === 'wild') for (let i = from; i < to; i++) test('creature ' + i, wild(i, [5, 15, 34, 90][i % 4]), 1.3);
  else for (const q of PARTS.slice(from, to)) if (q.cat !== 'aura') for (let v = 0; v < 8; v++) for (const [s, r] of [[3.2, 0], [1, 0.8], [0.3, 0]]) for (const i of [0, 1, 2]) test(`${q.id} ${q.n[0]}, x${s}`, { shape: 0, col: 1, seed: 1, home: 0, layers: [{ p: q.id, v, c: 1, x: 90, y: q.cat === 'legs' ? 60 : -60, s, r, flip: v % 2 === 1, back: false, hide: false, pair: q.pair }] }, 1 + i * 0.3 + v * 1.7 + s);
  return { n, bad };
}, job); }));
const bad = Object.entries(Object.assign({}, ...r.map((x) => x.bad))); for (const [k, v] of bad) console.log('FAIL', k, `sticks out by ${v}`); console.log(bad.length ? `${bad.length} CUT OFF` : 'ALL GOOD', `(${r.reduce((a, x) => a + x.n, 0)} drawings)`); await b.close(); process.exit(bad.length ? 1 : 0);
