// The tune of the Drum Machine, played note by note. It follows the clock of the race to the hundredth of a second: walls, tiles and drums strike together.
import { BEAT } from './level';

const STEP = BEAT / 4, A = 57, hz = (n: number) => 440 * Math.pow(2, (A + n - 69) / 12);
/** Four bars in A minor: root and chord of each. */
const ROOT = [0, -4, 3, -2], CHORD = [[0, 3, 7], [-4, 0, 3], [3, 7, 10], [-2, 2, 5]];
const bar = (s: string) => s.split(' ').map((x) => (x === '-' ? null : Number(x)));
/** The hook of the drop, in eighths, then a second voice for the way home. */
const HOOK = ['12 - 19 17 15 - 12 15', '17 - 15 12 8 - 12 15', '19 - 19 22 19 - 17 15', '17 15 14 - 14 15 17 14'].map(bar), HOME = ['24 - 22 - 19 - 15 17', '20 - 19 - 15 - 12 -', '22 - 19 - 15 - 19 22', '26 - 24 - 22 - 19 -'].map(bar);

export interface Box { /** `t`: clock of the race. `part`: 1 verse, 2 groove, 3 silence, 4 drop, 5 way home. */ tick(t: number, part: number): void; stop(): void }

export function box(ac: AudioContext, out: AudioNode): Box {
  const bus = ac.createGain(), duck = ac.createGain(), rate = ac.sampleRate, hiss = ac.createBuffer(1, rate, rate); bus.gain.value = 0.76; bus.connect(out); duck.connect(bus);
  const h = hiss.getChannelData(0); for (let i = 0; i < h.length; i++) h[i] = Math.random() * 2 - 1;
  const note = (t: number, n: number, dur: number, g: number, type: OscillatorType, cut: number, detune = 0, to: AudioNode = duck) => { const o = ac.createOscillator(), f = ac.createBiquadFilter(), a = ac.createGain(); o.type = type; o.frequency.value = hz(n); o.detune.value = detune; f.type = 'lowpass'; f.Q.value = 3; f.frequency.setValueAtTime(cut, t); f.frequency.exponentialRampToValueAtTime(Math.max(180, cut * 0.35), t + dur); a.gain.setValueAtTime(0.0001, t); a.gain.linearRampToValueAtTime(g, t + 0.006); a.gain.setValueAtTime(g, t + dur * 0.5); a.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(f); f.connect(a); a.connect(to); o.start(t); o.stop(t + dur + 0.02); };
  const puff = (t: number, dur: number, g: number, type: BiquadFilterType, freq: number, end = 0) => { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), a = ac.createGain(); s.buffer = hiss; s.loop = true; f.type = type; f.frequency.setValueAtTime(freq, t); if (end) f.frequency.exponentialRampToValueAtTime(end, t + dur); a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(f); f.connect(a); a.connect(bus); s.start(t, Math.random() * 0.6); s.stop(t + dur + 0.02); };
  const kick = (t: number, g = 0.95) => { const o = ac.createOscillator(), a = ac.createGain(); o.frequency.setValueAtTime(170, t); o.frequency.exponentialRampToValueAtTime(44, t + 0.11); a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(0.0001, t + 0.26); o.connect(a); a.connect(bus); o.start(t); o.stop(t + 0.28); puff(t, 0.012, 0.25, 'highpass', 3000); duck.gain.cancelScheduledValues(t); duck.gain.setValueAtTime(0.3, t); duck.gain.linearRampToValueAtTime(1, t + BEAT * 0.6); };
  const clap = (t: number, g = 0.42) => { for (const d of [0, 0.011, 0.024]) puff(t + d, d > 0.02 ? 0.16 : 0.02, g, 'bandpass', 1500); };
  const play = (at: number, n: number, part: number) => {
    const i = ((n % 16) + 16) % 16, b = Math.floor(((n % 64) + 64) % 64 / 16), r = ROOT[b], ch = CHORD[b], e = i / 2, full = part === 4, on = part === 2 || part === 4 || part === 5;
    if (part === 3) { // no drums: a heart, a held breath, and a rising wind
      if (i === 0) for (const c of ch) { note(at, c + 12, BEAT * 3.8, 0.1, 'sawtooth', 900, 6); note(at, c + 12, BEAT * 3.8, 0.1, 'sawtooth', 900, -6); } if (i === 0 || i === 3) kick(at, 0.4); if (i % 4 === 2) note(at, ch[(i >> 2) % 3] + 24, 0.3, 0.1, 'triangle', 5000); if (i === 0) puff(at, BEAT * 4, 0.1, 'bandpass', 400, 5000); if (b % 2 && i % 2 === 0) puff(at, 0.05, 0.05 + i * 0.012, 'bandpass', 1900); return; }
    if (i % 4 === 0) kick(at, part ? 0.95 : 0.6); if (i % 4 === 2) puff(at, 0.055, 0.17, 'highpass', 8200); if (on && i % 2 === 1) puff(at, 0.022, 0.07, 'highpass', 9500); if (!part) return;
    if (i % 8 === 4 && on) clap(at); if (full && i === 14 && b === 3) clap(at, 0.3); if (n % 128 === 0 && on) puff(at, 1.4, 0.2, 'highpass', 5000);
    if (i % 4 !== 0 || part === 1) { if (part === 1 ? i % 4 === 2 || i === 7 : true) note(at, r - 12 + (i % 8 === 7 ? 12 : 0), STEP * 0.95, 0.3, 'sawtooth', full ? 900 : 520); }
    if (part === 1 && (i === 0 || i === 3 || i === 6 || i === 10)) note(at, ch[i % 3] + 12, 0.2, 0.17, 'square', 1900);
    if (part === 2) note(at, ch[n % 3 < 0 ? 0 : n % 3] + 12 + (i % 8 > 3 ? 12 : 0), STEP * 0.8, 0.1, 'square', 2600 + 1400 * Math.sin(n / 21));
    if (full && (i === 0 || i === 3 || i === 6 || i === 11 || i === 14)) for (const c of ch) { note(at, c + 12, 0.17, 0.085, 'sawtooth', 5200, 9); note(at, c + 12, 0.17, 0.085, 'sawtooth', 5200, -9); }
    if (i % 2 === 0 && (full || part === 5)) { const l = (full ? HOOK : HOME)[b], m = l[e]; if (m !== null) { let len = 1; while (e + len < 8 && l[e + len] === null) len++; note(at, m, STEP * 2 * len * 0.92, full ? 0.17 : 0.14, full ? 'square' : 'triangle', full ? 4200 : 6000, 5, bus); if (full) note(at, m + 12, STEP * 2 * len * 0.7, 0.06, 'sawtooth', 5200, -6, bus); } }
  };
  let next = -1e9, off = false;
  return {
    tick(t, part) {
      if (off) return; const n0 = Math.ceil(t / STEP); if (next < n0 || next > n0 + 8) next = n0; // paused, or the clock was set right
      const late = Math.min(0.08, (ac as { outputLatency?: number }).outputLatency ?? 0); while (next * STEP < t + 0.13) { play(Math.max(ac.currentTime, ac.currentTime + next * STEP - t - late), next, t < 0 ? 0 : part); next++; }
    },
    stop() { off = true; bus.gain.setTargetAtTime(0, ac.currentTime, 0.08); setTimeout(() => bus.disconnect(), 700); },
  };
}
