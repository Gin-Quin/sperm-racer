// How loud the voice of the opening film is over everything else, sentence by sentence: node scripts/mix.mjs (needs `vite --port 5199`; PORT= for another one).
import { launch } from './lib.mjs';
const b = await launch(), port = process.env.PORT ?? 5199;
const mix = async (mode) => {
  const p = await b.newPage(); p.on('pageerror', (e) => console.log('ERROR', e.message)); await p.goto(`http://127.0.0.1:${port}/intro.html#${mode}`); await p.waitForFunction(() => document.title === 'ok');
  return p.evaluate(async () => {
  // The game believes it plays live; in truth everything is computed at once.
  const SR = 32000, LEN = 92; let clock = 0; const made = []; window.AudioContext = function () { const c = new OfflineAudioContext(2, LEN * SR, SR), go = c.startRendering.bind(c); Object.defineProperty(c, 'state', { get: () => 'running' }); Object.defineProperty(c, 'currentTime', { get: () => clock }); c.go = go; made.push(c); return c; };
  const audio = await import('/src/audio.ts'), { Sound } = await import('/src/intro/score.ts'), { LINES } = await import('/src/intro/marks.ts'); audio.unlock(); const c = made[0], s = new Sound(); await s.load(); const mode = location.hash.slice(1);
  if (mode === 'voice') { s.cues = []; s.race = null; } if (mode === 'rest') s.voice = null;
  for (let t = 0; t < 90; t += 0.05) { clock = t; s.sync(t); } const buf = await c.go(), L = buf.getChannelData(0), R = buf.getChannelData(1), rms = (a, z) => { let q = 0, k = 0, n = 0; for (let i = Math.floor(a * SR); i < z * SR; i++) { const v = (L[i] + R[i]) / 2; q += v * v; k = Math.max(k, Math.abs(L[i]), Math.abs(R[i])); n++; } return [10 * Math.log10(q / n + 1e-9), k]; };
  return { v: !!s.voice, lines: LINES.map(([a, z, x]) => [a, x[0].slice(0, 34), ...rms(a, z)]), secs: Array.from({ length: 90 }, (_, i) => rms(i, i + 1)) };
});
};
const [voice, rest, all] = await Promise.all(['voice', 'rest', 'all'].map(mix)), db = (x) => x.toFixed(1).padStart(6); console.log('  from  voice   rest  margin  peak');
voice.lines.forEach((l, i) => console.log(String(l[0]).padStart(6), db(l[2]), db(rest.lines[i][2]), db(l[2] - rest.lines[i][2]), all.lines[i][3].toFixed(2), l[2] - rest.lines[i][2] < 8 ? '<' : ' ', l[1])); console.log('all, second by second:', all.secs.map((x) => Math.round(x[0])).join(' ')); console.log('highest peak', Math.max(...all.secs.map((x) => x[1])).toFixed(2)); await b.close();
