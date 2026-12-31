// Narration vs backing, sentence by sentence: node scripts/mix.mjs [intro|ending] [take] [chaud|radio|cinema] [opening]
// MUSIC=1 node scripts/mix.mjs ending measures the first candidate in the music review.
// (needs `vite --port 5199`; PORT= for another one; OUT=folder to keep the sound as .wav files). The margin is measured where a voice lives, from 300 to 4000 Hz.
import { writeFileSync } from 'node:fs';
import { launch } from './lib.mjs';
const b = await launch(), port = process.env.PORT ?? 5199;
const mix = async (mode) => {
  const p = await b.newPage(); p.on('pageerror', (e) => console.log('ERROR', e.message)); await p.goto(`http://127.0.0.1:${port}/intro.html?lang=${process.env.L === "en" ? "en" : "fr"}`); await p.waitForFunction(() => document.title === 'ok');
  const r = await p.evaluate(async ([mode, keep, film, take, style, opening, music]) => {
    // The game believes it plays live; in truth everything is computed at once.
    const SR = 32000, LEN = film === 'ending' ? 59 : 104; let clock = 0; const made = []; window.AudioContext = function () { const c = new OfflineAudioContext(2, LEN * SR, SR), go = c.startRendering.bind(c); Object.defineProperty(c, 'state', { get: () => 'running' }); Object.defineProperty(c, 'currentTime', { get: () => clock }); c.go = go; made.push(c); return c; };
    const api = await import('/scripts/mix-source.mjs');
    const [LINES, END] = film === 'ending' ? [api.narrationFor(take || undefined), api.LENGTH] : [api.LINES, api.END];
    api.unlock(); const c = made[0], s = take ? new api.Sound(film, take, false, style, opening) : new api.Sound(film);
    const trial = film === 'ending' && music ? api.endingMusic(new URLSearchParams({ musique: music })).mix : undefined;
    const spoken = await s.load(trial);
    if (mode === 'voice' || mode === 'noises') s.scores = [];
    if (mode === 'music' || mode === 'noises') s.firstLine = null;
    if (mode === 'voice' || mode === 'music') s.blows = s.drop = null; if (mode === 'voice') { s.cues = []; s.tune = s.end = null; } if (mode !== 'voice' && mode !== 'all') s.voice = new AudioBuffer({ length: 1, sampleRate: SR }); if (mode === 'noises') s.tune = s.end = null; if (mode === 'music') s.cues = [];
    for (let t = 0; t < END; t += 0.05) { clock = t; s.sync(t); } const full = await c.go();
    const f = new OfflineAudioContext(1, LEN * SR, SR), src = f.createBufferSource(); src.buffer = full; let n = src; for (const [type, hz] of [['highpass', 300], ['highpass', 300], ['lowpass', 4000], ['lowpass', 4000]]) { const q = f.createBiquadFilter(); q.type = type; q.frequency.value = hz; n.connect(q); n = q; } n.connect(f.destination); src.start(); const band = (await f.startRendering()).getChannelData(0), L = full.getChannelData(0), R = full.getChannelData(1);
    const rms = (a, z) => { let q = 0, k = 0, m = 0; for (let i = Math.floor(a * SR); i < z * SR; i++) { q += band[i] ** 2; k = Math.max(k, Math.abs(L[i]), Math.abs(R[i])); m++; } return [10 * Math.log10(q / m + 1e-9), k]; };
    let wav = ''; if (keep) { const n = L.length, d = new DataView(new ArrayBuffer(44 + n * 4)), w = (o, x) => [...x].forEach((h, i) => d.setUint8(o + i, h.charCodeAt(0))); w(0, 'RIFF'); d.setUint32(4, 36 + n * 4, true); w(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 2, true); d.setUint32(24, SR, true); d.setUint32(28, SR * 4, true); d.setUint16(32, 4, true); d.setUint16(34, 16, true); w(36, 'data'); d.setUint32(40, n * 4, true); for (let i = 0; i < n; i++) { d.setInt16(44 + i * 4, Math.max(-1, Math.min(1, L[i])) * 32767, true); d.setInt16(46 + i * 4, Math.max(-1, Math.min(1, R[i])) * 32767, true); } const u = new Uint8Array(d.buffer); for (let i = 0; i < u.length; i += 32768) wav += String.fromCharCode(...u.subarray(i, i + 32768)); wav = btoa(wav); }
    return { spoken, wav, lines: LINES.map(([a, z, x]) => [a, x[document.documentElement.lang === 'en' ? 1 : 0].slice(0, 40), ...rms(a, z)]), secs: Array.from({ length: Math.ceil(END) }, (_, i) => rms(i, i + 1)) };
  }, [mode, !!process.env.OUT, process.argv[2] || 'intro', Number(process.argv[3]) || 0, process.argv[4] || 'chaud', process.argv[5] || '', process.env.MUSIC]); await p.close(); if (r.wav) writeFileSync(`${process.env.OUT}/${mode}.wav`, Buffer.from(r.wav, 'base64')); return r;
};
const db = (x) => x.toFixed(1).padStart(6), voice = await mix('voice');
if (!voice.spoken || voice.lines.some(l => l[2] <= -80)) throw Error('Missing or silent voice');
const [music, noises, all] = await Promise.all(['music', 'noises', 'all'].map((m) => mix(m))); console.log(`  from  voice  music noises  margin   peak`);
voice.lines.forEach((l, i) => { const m = music.lines[i][2], n = noises.lines[i][2], g = l[2] - 10 * Math.log10(10 ** (m / 10) + 10 ** (n / 10)); console.log(l[0].toFixed(1).padStart(6), db(l[2]), db(m), db(n), db(g), all.lines[i][3].toFixed(2).padStart(6), g < 12 ? '<' : ' ', l[1]); });
console.log('music, second by second:', music.secs.map((x) => Math.round(x[0])).join(' ')); console.log('everything:', all.secs.map((x) => Math.round(x[0])).join(' ')); console.log('highest peak', Math.max(...all.secs.map((x) => x[1])).toFixed(2));
await b.close();
