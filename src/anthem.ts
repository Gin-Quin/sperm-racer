// The Egg's theme: "In the Hall of the Mountain King" (Grieg, 1875, public domain).
// The game plays it note by note, so that it can run as fast as the player's thumb and grow with every broken layer.

/** One bar is eight eighths, in semitones above B. A dash holds the note before it. */
const bar = (s: string) => s.split(' ').map((x) => (x === '-' ? null : Number(x)));
const HALL = ['0 2 3 5 7 3 7 -', '6 2 6 - 5 1 5 -', '0 2 3 5 7 3 7 12', '10 7 3 7 10 - - -'].map(bar), HIGH = ['7 9 11 12 14 11 14 -', '15 11 15 - 14 11 14 -', '7 9 11 12 14 11 14 -', '15 11 15 - 14 - - -'].map(bar);
const TUNE = [...HALL, ...HIGH], ROOT = [0, 0, 0, 3, 7, 7, 7, 7], MAJOR = [0, 0, 0, 1, 1, 1, 1, 1], B = 47;
const hz = (n: number) => 440 * Math.pow(2, (B + n - 69) / 12);

export interface Anthem {
  /** `level`: below 0 on the way to the Egg, then one point per layer. `rate`: strokes per second. */
  set(level: number, rate: number): void;
  crash(): void;
  /** Last chords, in major for a winner. */
  end(won: boolean): void;
  stop(): void;
}

export function anthem(ac: BaseAudioContext, out: AudioNode): Anthem {
  const bus = ac.createGain(), hall = ac.createConvolver(), wet = ac.createGain(), rate = ac.sampleRate, hiss = ac.createBuffer(1, rate, rate), echo = ac.createBuffer(2, Math.floor(rate * 1.3), rate);
  const h = hiss.getChannelData(0); for (let i = 0; i < h.length; i++) h[i] = Math.random() * 2 - 1;
  for (const ch of [0, 1]) { const d = echo.getChannelData(ch); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3.2); }
  hall.buffer = echo; wet.gain.value = 0.22; bus.gain.value = 0.6; // a little above the recorded tunes, on purpose
   bus.connect(out); bus.connect(hall); hall.connect(wet); wet.connect(out);

  const note = (t: number, n: number, dur: number, g: number, type: OscillatorType, cut: number, detune = 0, soft = 0.006) => {
    const o = ac.createOscillator(), f = ac.createBiquadFilter(), a = ac.createGain(); o.type = type; o.frequency.value = hz(n); o.detune.value = detune; f.type = 'lowpass'; f.frequency.setValueAtTime(cut, t); f.frequency.exponentialRampToValueAtTime(Math.max(200, cut * 0.45), t + dur);
    a.gain.setValueAtTime(0.0001, t); a.gain.linearRampToValueAtTime(g, t + soft); a.gain.setValueAtTime(g, t + Math.max(soft, dur * 0.45)); a.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(f); f.connect(a); a.connect(bus); o.start(t); o.stop(t + dur + 0.02);
  };
  const puff = (t: number, dur: number, g: number, type: BiquadFilterType, freq: number) => { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), a = ac.createGain(); s.buffer = hiss; f.type = type; f.frequency.value = freq; a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(f); f.connect(a); a.connect(bus); s.start(t, Math.random() * 0.6, dur + 0.02); };
  const drum = (t: number, g: number, from = 150, to = 46, dur = 0.2) => { const o = ac.createOscillator(), a = ac.createGain(); o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + dur * 0.6); a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(a); a.connect(bus); o.start(t); o.stop(t + dur + 0.02); };
  /** A choir of three, singing "aah" through two formants. */
  const choir = (t: number, tones: number[], dur: number, g: number) => { for (const n of tones) for (const [f0, k] of [[720, 1], [1180, 0.7]] as const) { const o = ac.createOscillator(), f = ac.createBiquadFilter(), a = ac.createGain(); o.type = 'sawtooth'; o.frequency.value = hz(n); o.detune.value = (n % 5) * 4 - 8; f.type = 'bandpass'; f.frequency.value = f0; f.Q.value = 3.5; a.gain.setValueAtTime(0.0001, t); a.gain.linearRampToValueAtTime(g * k, t + 0.05); a.gain.setValueAtTime(g * k, t + dur * 0.7); a.gain.linearRampToValueAtTime(0.0001, t + dur); o.connect(f); f.connect(a); a.connect(bus); o.start(t); o.stop(t + dur + 0.02); } };
  const chord = (i: number) => (MAJOR[i] ? [0, 4, 7] : [0, 3, 7]).map((n) => n + ROOT[i]);

  let level = -1, pace = 0, bpm = 126, at = ac.currentTime + 0.12, step = 0, off = false;
  const play = (t: number, e: number) => {
    const b = Math.floor(step / 8) % 8, i = step % 8, L = TUNE[b], n = L[i], beat = i % 2 === 0; let len = 1; while (i + len < 8 && L[i + len] === null) len++;
    if (n !== null) {
      const d = e * len; // the melody: tiptoeing bassoons, then strings, then the whole brass
      note(t, n + 12, Math.min(d, 0.2) * 0.95, 0.24, 'sawtooth', 1500); note(t, n + 12, Math.min(d, 0.24), 0.2, 'triangle', 4000);
      if (level >= 1) { note(t, n + 24, d * 0.92, 0.085, 'sawtooth', 3400, 7); note(t, n + 24, d * 0.92, 0.085, 'sawtooth', 3400, -7); }
      if (level >= 2) { note(t, n + 12, d * 0.92, 0.1, 'square', 3000, 4); note(t, n + 36, d * 0.8, 0.045, 'square', 5200, -5); }
    }
    if (beat) { note(t, ROOT[b] + (i % 4 ? 7 : 0) - (ROOT[b] > 5 ? 12 : 0), e * 1.1, 0.3, 'sawtooth', 750); note(t, ROOT[b] + (i % 4 ? 7 : 0) - 12, e * 1.3, 0.22, 'triangle', 1400); }
    else if (level >= 0) for (const c of chord(b)) note(t, c + 12, e * 0.5, 0.05, 'square', 2200);
    if (level < 0) { if (i % 4 === 0) drum(t, 0.4, 110, 52, 0.3); return; }
    if (beat) drum(t, i % 4 ? 0.45 : 0.62); if (i === 7 || (i === 3 && level >= 1)) drum(t, 0.26, 190, 80, 0.14);
    if (level >= 1) { if (i % 4 === 2) { puff(t, 0.15, 0.26, 'bandpass', 1900); drum(t, 0.2, 260, 150, 0.09); } puff(t, 0.04, beat ? 0.05 : 0.11, 'highpass', 7500); }
    if (level >= 2) { puff(t + e / 2, 0.03, 0.07, 'highpass', 8500); if (i % 4 === 0) choir(t, chord(b).map((x) => x + 24 - (ROOT[b] > 5 ? 12 : 0)), e * 3.8, 0.09); }
    if (step % 32 === 0) puff(t, 0.9, 0.16, 'highpass', 5200);
  };
  const tick = () => {
    if (off) return; if (at < ac.currentTime - 0.3) at = ac.currentTime + 0.05; // the page was asleep
    while (at < ac.currentTime + 0.14) {
      const want = level < 0 ? 126 : 148 + 22 * Math.min(3, level) + 3 * Math.min(12, pace) - (level > 2.7 ? -14 : 0); bpm += (want - bpm) * 0.14;
      const e = 30 / bpm; play(at, e); at += e; step++;
    }
  };
  const timer = setInterval(tick, 30); tick();
  const quit = (after: number) => { if (off) return; off = true; clearInterval(timer); bus.gain.setTargetAtTime(0, ac.currentTime + after, 0.12); setTimeout(() => { bus.disconnect(); hall.disconnect(); wet.disconnect(); }, (after + 1.8) * 1000); };
  return {
    set(l, r) { if (level < 0 && l >= 0) step = 0; level = l; pace = r; },
    crash() { const t = ac.currentTime; puff(t, 1.3, 0.34, 'highpass', 3600); drum(t, 0.8, 130, 38, 0.6); },
    end(won) {
      if (off) return; const t = Math.max(ac.currentTime + 0.02, at - 30 / bpm), tones = won ? [0, 4, 7, 12] : [0, 3, 7, 12];
      for (const [d, l] of [[0, 0.14], [0.17, 0.14], [0.34, 0.14], [0.62, 1.7]] as const) { for (const n of tones) { note(t + d, n + 12, l, 0.12, 'sawtooth', 3600, 6); note(t + d, n + 24, l, 0.07, 'square', 4200, -6); } note(t + d, 0, l, 0.3, 'sawtooth', 900); drum(t + d, 0.7, 130, 44, 0.3); if (l > 1) { choir(t + d, tones.map((n) => n + 24), l, 0.1); puff(t + d, 1.6, 0.3, 'highpass', 3800); } }
      quit(2.4);
    },
    stop() { quit(0); },
  };
}
