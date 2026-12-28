// The sound of the opening film: the voice, a small orchestra made of oscillators, the tune of the first race, and noises.
import * as audio from '../audio';
import { studio, type Studio } from '../audio';
import { EGG, LOGO, M } from './marks';
import { PLOP } from './valley';

/** The voice is not in the repository until its final recording: without it, the film plays with its subtitles. */
const VOICE = Object.values(import.meta.glob<string>('./voice.mp3', { eager: true, query: '?url', import: 'default' }))[0];
type Cue = [number, (at: number, S: Studio) => void];

/** Written once: when everything is to be heard. */
function score(): Cue[] {
  const l: Cue[] = [], on = (t: number, f: Cue[1]) => { l.push([t, f]); };
  const note = (t: number, m: number, d: number, g: number, type: OscillatorType = 'triangle', a = 0.005) => on(t, (at, S) => S.tone(S.hz(m), d, { type, g, at, a, out: S.music }));
  const hiss = (t: number, d: number, f: number, g: number, o: { to?: number; q?: number; type?: BiquadFilterType } = {}) => on(t, (at, S) => S.noise(d, f, { ...o, g, at, out: S.music }));
  const every = (a: number, b: number, d: number, f: (t: number, i: number) => void) => { for (let i = 0, t = a; t < b - 0.01; t = a + ++i * d) f(t, i); };
  const slide = (t: number, d: number, f: number, to: number, g: number, type: OscillatorType = 'sine') => on(t, (at, S) => S.tone(f, d, { type, to, g, at }));
  const puffs = (t: number, d: number, f: number, g: number, o: { to?: number; q?: number; type?: BiquadFilterType } = {}) => on(t, (at, S) => S.noise(d, f, { ...o, g, at }));
  const ting = (t: number, m = 96) => { for (const [i, d] of [0, 7, 12].entries()) on(t + i * 0.045, (at, S) => S.tone(S.hz(m + d), 0.7, { type: 'triangle', g: 0.12, at })); };

  // A drop falls, and sticks.
  slide(PLOP - 0.95, 0.95, 1500, 420, 0.03); slide(PLOP, 0.16, 190, 620, 0.5); slide(PLOP + 0.05, 0.3, 480, 150, 0.35, 'triangle'); puffs(PLOP, 0.22, 420, 0.5, { to: 1500, q: 3 }); puffs(PLOP + 0.2, 0.35, 900, 0.2, { to: 260, q: 5 });
  // The valley: six notes to a bar, and a flute.
  const A = M.all - 0.2, bars = [[53, 60, 65, 69, 65, 60], [58, 62, 65, 70, 65, 62], [48, 60, 64, 67, 64, 60], [53, 60, 65, 69, 65, 60]];
  every(A, M.pearl + 2.2, 0.2, (t, i) => { note(t, bars[Math.floor(i / 6) % 4][i % 6], 0.5, i % 6 ? 0.13 : 0.24); }); for (const [i, m] of [[0, 77], [3, 76], [4, 74], [5, 76], [6, 74], [9, 70], [12, 72], [15, 74], [16, 76], [18, 77]] as const) note(A + i * 0.2, m, 0.6, 0.15, 'sine', 0.05);
  for (const t of [A + 0.5, A + 0.62, A + 1.7, A + 1.8, A + 1.92]) slide(t, 0.07, 2500, 3300, 0.03);
  // Going under: everything thickens.
  for (const m of [41, 53, 60, 64, 67]) note(M.pearl + 1.7, m, 4.2, 0.1, 'sine', 1.2); every(M.pearl + 1.2, M.pool, 0.27, (t, i) => { const f = 180 + ((i * 97) % 260); slide(t, 0.13, f, f * 2.3, 0.07); }); puffs(M.pool - 2, 1, 260, 0.26, { to: 1500, q: 1.4 }); slide(M.pool - 1.35, 0.5, 520, 120, 0.2);
  // Marching on. The band gets bigger as the line gets longer.
  const roots = [48, 48, 43, 48, 53, 48, 43, 48], tune = [67, 0, 72, 72, 74, 72, 71, 67, 69, 0, 71, 0, 72, 0, 0, 0, 77, 76, 74, 72, 76, 0, 72, 0, 74, 72, 71, 69, 72, 0, 0, 0], step = 0.235;
  const march = (a: number, b: number, down: number, g: number) => every(a, b, step, (t, i) => { const r = roots[Math.floor(i / 4) % 8] + down; if (i % 2 === 0) note(t, (i % 4 ? r - 5 : r) - 12, 0.2, 0.34 * g, 'triangle'); else for (const d of [12, down ? 15 : 16, 19]) note(t, r + d, 0.09, 0.05 * g, 'square'); hiss(t, i % 4 === 2 ? 0.1 : 0.04, 2600, (i % 4 === 2 ? 0.17 : 0.07) * g, { type: 'highpass' }); });
  march(M.pool - 0.9, M.raw - 0.35, 0, 0.8); every(M.pool - 0.9 + step * 8, M.raw - 0.4, step, (t, i) => { const m = tune[i % 32]; if (m) note(t, m + 12, 0.2, 0.09, 'square'); }); for (const [i, m] of [48, 55, 60, 64, 67, 72].entries()) note(M.count + 3.6 + i * 0.35, m, M.raw - M.count - 4 - i * 0.35, 0.09, 'sawtooth', 1.4);
  // Harder.
  march(M.raw - 0.3, M.raw + 2.4, -3, 1); every(M.raw + 0.1, M.raw + 2.3, 0.84, (t) => { slide(t, 0.12, 2300, 2500, 0.05, 'square'); }); slide(M.raw + 2.5, 0.35, 170, 45, 0.55); puffs(M.raw + 2.5, 0.2, 500, 0.4, { to: 160 }); slide(M.raw + 2.75, 0.4, 700, 260, 0.08, 'triangle');
  march(M.drill - 0.4, M.stern - 0.1, -1, 1.05); for (const k of [0.3, 1.09, 1.88]) slide(M.drill + k, 0.28, 240, 760, 0.12, 'triangle'); every(M.months - 0.2, M.stern - 0.1, 0.055, (t) => puffs(t, 0.04, 2800, 0.12, { q: 2 }));
  for (const [k, ms] of [[0, [38, 45, 50, 53]], [0.6, [38, 46, 50, 55]], [1.2, [37, 45, 52, 55]]] as const) for (const m of ms) note(M.stern + k, m, 0.55, 0.13, 'sawtooth', 0.02); every(M.stern, M.stern + 1.7, 0.6, (t) => slide(t, 0.35, 95, 42, 0.5)); for (let i = 0; i < 9; i++) slide(M.stern + 1.25 + i * 0.05, 0.06, i % 2 ? 2700 : 2350, i % 2 ? 2350 : 2700, 0.07, 'square');
  // The rite: a few strings, a big drum, a blade.
  for (const [k, m] of [[0, 62], [0.4, 69], [0.6, 70], [1, 69], [1.5, 63], [1.75, 62], [2.6, 57], [2.9, 62], [3.1, 63], [3.5, 69], [3.62, 74]] as const) { note(M.samurai - 0.2 + k, m, 0.9, 0.2); note(M.samurai - 0.2 + k, m + 12, 0.3, 0.06, 'square'); } for (const k of [0, 1.6, 2.4, 2.6, 3.7]) { slide(M.samurai - 0.3 + k, 0.5, 100, 44, 0.27); } puffs(M.samurai + 2.35, 0.5, 5200, 0.16, { to: 8200, type: 'highpass' }); slide(M.samurai + 2.35, 0.8, 2900, 3300, 0.05, 'triangle');
  // The diploma, in full brass, and a crowd.
  const G = M.ripe - 0.35; for (const [i, ms] of [[60, 64, 67, 72], [59, 62, 67, 74], [57, 60, 64, 76], [52, 59, 64, 79], [53, 60, 65, 77], [52, 60, 67, 76], [53, 62, 65, 74], [55, 59, 67, 74]].entries()) { const t = G + i * 0.64; if (t > M.ready - 0.5) break; for (const m of ms) note(t, m, 0.72, m > 70 ? 0.12 : 0.075, 'sawtooth', 0.03); note(t, ms[0] - 12, 0.7, 0.26); hiss(t, 0.09, 2600, 0.12, { type: 'highpass' }); }
  every(G + 0.6, M.ready - 0.6, 0.42, (t, i) => { puffs(t, 0.9, 900 + (i % 3) * 260, 0.13, { to: 1300, q: 0.8 }); if (i % 2) slide(t + 0.1, 0.3, 620 + (i % 4) * 90, 1100, 0.025, 'triangle'); });
  // Not a sound, then a bass that knows exactly what it is doing.
  for (const [k, m] of [[0.62, 40], [0.86, 43], [1.0, 45]] as const) { note(M.ready + k, m, 0.35, 0.5, 'triangle'); hiss(M.ready + k, 0.16, 500, 0.12, { to: 1700, q: 7 }); } ting(M.wink + 0.34, 91);
  // A waltz.
  puffs(M.love - 0.76, 0.8, 1500, 0.3, { to: 300, q: 1 }); const W = M.love + 0.1, waltz = [[48, 64, 67], [53, 65, 69], [43, 62, 65], [48, 64, 67]]; every(W, M.go - 0.45, 0.25, (t, i) => { const c = waltz[Math.floor(i / 3) % 4]; if (i % 3) for (const m of c.slice(1)) note(t, m, 0.22, 0.1); else note(t, c[0], 0.5, 0.24); }); for (const [i, m, d] of [[0, 76, 2], [2, 79, 1], [3, 81, 2], [5, 77, 1], [6, 79, 2], [8, 77, 1], [9, 76, 3]] as const) note(W + i * 0.25, m, d * 0.3, 0.17, 'sine', 0.06);
  for (let i = 0; i < 9; i++) note(M.love + 1.05 + i * 0.035, 72 + [0, 2, 4, 7, 9, 12, 14, 16, 19][i], 0.4, 0.1); slide(M.love + 1.52, 0.16, 300, 900, 0.16, 'triangle'); slide(M.go - 0.72, 0.42, 400, 1500, 0.09, 'triangle');
  // On your marks.
  for (const k of [0, 0.13, 0.26]) slide(M.go - 0.24 + k, 0.08, 440, 440, 0.12, 'square'); slide(M.go + 0.06, 0.4, 880, 880, 0.12, 'square'); puffs(M.go + 0.3, 1.1, 500, 0.34, { to: 3200, q: 0.6 }); slide(M.go + 0.3, 0.7, 90, 40, 0.34);
  // Fast asleep, to a lullaby everybody knows.
  slide(M.done - 0.25, 0.25, 150, 48, 0.6); puffs(M.done - 0.25, 0.14, 700, 0.4, { to: 200 }); for (const [i, m] of [[0, 76], [1, 76], [2, 79], [4, 76], [5, 76], [6, 79], [8, 76], [9, 79], [10, 84], [11, 83]] as const) { note(M.done + 0.1 + i * 0.21, m, 0.5, 0.2, 'sine'); note(M.done + 0.1 + i * 0.21, m + 12, 0.25, 0.06); } for (const k of [0.35, 1.45]) { puffs(M.done + k, 0.55, 150, 0.32, { to: 260, q: 4 }); puffs(M.done + k + 0.55, 0.4, 900, 0.07, { to: 500, q: 2 }); }
  puffs(M.fight - 0.25, 0.8, 400, 0.5, { to: 3800, q: 0.7 }); for (const k of [1.9, 2.35, 2.7]) { slide(M.fight + k, 0.14, 240, 80, 0.26, 'sawtooth'); puffs(M.fight + k, 0.1, 1700, 0.24); }
  // Something larger than all of us.
  slide(M.egg - 0.3, 2.6, 62, 34, 0.34); for (const [i, m] of [38, 45, 50, 57, 62, 66, 69, 74].entries()) { note(M.egg - 0.3 + i * 0.06, m, 3, i < 2 ? 0.15 : 0.08, 'sine', 0.7); note(M.egg - 0.28 + i * 0.06, m + 0.09, 2.9, 0.03, 'sawtooth', 0.9); } for (const k of [0.75, 1.5]) ting(M.egg + k, 86);
  every(M.crowd, M.wiggle - 0.3, 0.31, (t, i) => { const f = 180 + ((i * 53) % 140); slide(t, 0.1, f, 70, 0.16, 'sawtooth'); puffs(t, 0.08, 1500 + ((i * 397) % 1300), 0.15); });
  // Tails, slowly, then not slowly at all.
  for (let t = M.wiggle + 0.3, i = 0; t < M.heir - 0.35; i++) { const k = Math.min(1, Math.max(0, (t - M.wiggle - 0.8) / 0.8)); puffs(t, 0.09, i % 2 ? 700 : 1000, 0.1 + 0.12 * k, { to: i % 2 ? 1600 : 480, q: 1.6 }); t += 0.3 - 0.235 * k; } puffs(M.drone - 0.15, 1.9, 380, 0.34, { to: 1900, q: 0.8 });
  // Drum roll… a triumph… and well.
  every(M.heir - 0.15, M.grand - 0.15, 0.052, (t, i) => hiss(t, 0.06, 230, 0.16 + i * 0.008, { q: 1.4 })); for (const m of [43, 50, 55]) note(M.heir, m, 1.95, 0.1, 'sawtooth', 1.5); hiss(M.grand - 0.12, 1.6, 3600, 0.42, { type: 'highpass' }); slide(M.grand - 0.12, 0.7, 100, 38, 0.6); for (const [i, m] of [48, 55, 60, 64, 67, 72, 76, 79].entries()) { note(M.grand - 0.12, m, 1.5, 0.1, 'sawtooth', 0.02); note(M.grand + 0.24 + i * 0.07, m + 12, 0.3, 0.1, 'square'); }
  slide(M.anyway - 0.42, 0.42, 330, 60, 0.18, 'sawtooth'); for (const k of [0, 0.62, 1.2]) for (let i = 0; i < 4; i++) slide(M.anyway + k + i * 0.045, 0.03, 4300, 4500, 0.05, 'square'); slide(M.anyway + 0.08, 0.34, 210, 520, 0.14, 'triangle'); slide(M.anyway + 0.83, 0.1, 900, 600, 0.13, 'square'); slide(M.anyway + 1.18, 0.07, 1000, 700, 0.07, 'square');
  // Alone with you.
  slide(M.you - 0.25, 0.55, 1300, 420, 0.1, 'triangle'); puffs(M.you - 0.25, 0.6, 2600, 0.22, { to: 600, q: 2 }); for (const m of [45, 52, 60, 64, 71]) note(M.you, m, 4.4, 0.1, 'sine', 1.1); for (const m of [41, 53, 60, 65, 69]) note(M.you + 3.6, m, 2.4, 0.09, 'sine', 0.9); for (const [k, m] of [[0.5, 88], [1.4, 83], [2.6, 86], [3.7, 81]] as const) note(M.you + k, m, 0.8, 0.07, 'sine'); ting(M.won + 0.8, 88);
  slide(M.luck + 0.28, 0.33, 1700, 500, 0.06); slide(M.luck + 0.61, 0.07, 700, 260, 0.24, 'square'); ting(M.luck + 0.72, 93);
  // The name of the game, then an egg.
  for (const [t, m] of [[LOGO + 0.08, 48], [LOGO + 0.34, 55]] as const) { slide(t, 0.6, 130, 34, 0.75); puffs(t, 0.5, 1800, 0.45, { to: 240, q: 0.5 }); for (const d of [0, 12, 16, 19, 24]) note(t, m + d, t > LOGO + 0.2 ? 1.9 : 0.24, 0.3, 'sawtooth', 0.01); }
  slide(EGG, 0.42, 1500, 260, 0.1); slide(EGG + 0.42, 0.22, 170, 60, 0.5); slide(EGG + 0.48, 0.3, 200, 560, 0.18, 'triangle'); for (const k of [1, 1.45, 1.85]) { puffs(EGG + k, 0.06, 3200, 0.5, { q: 1.2 }); puffs(EGG + k + 0.05, 0.05, 2300, 0.34, { q: 1.6 }); slide(EGG + k, 0.06, 320, 120, 0.2, 'square'); }
  for (const [i, m] of [60, 64, 67, 72, 76, 79, 84].entries()) on(EGG + 2.05 + i * 0.06, (at, S) => S.tone(S.hz(m), 0.4, { type: 'triangle', g: 0.2, at })); slide(EGG + 2.5, 0.14, 900, 1500, 0.1, 'triangle'); slide(EGG + 2.68, 0.12, 1100, 1700, 0.09, 'triangle');
  return l.sort((a, b) => a[0] - b[0]);
}

/** When the tune of the race is on, and from where in the file. */
const RUNS: [number, number, number][] = [[M.go + 0.06, M.done - 0.28, 0], [M.fight - 0.2, M.egg - 0.32, 2.4], [M.crowd - 0.15, M.heir - 0.22, 6]];
const AHEAD = 0.25;

/** Fetched once, however many times the film is played. */
const shelf = new Map<string, Promise<AudioBuffer>>();
function get(url: string, ch: number) { let b = shelf.get(url); if (!b) { b = fetch(url).then((r) => { if (!r.ok) throw new Error(`${r.status}`); return r.arrayBuffer(); }).then((d) => new OfflineAudioContext(ch, 1, 32000).decodeAudioData(d)); shelf.set(url, b); b.catch(() => shelf.delete(url)); } return b; }

/** Everything that is heard. The film asks it what time it is: the voice cannot wait, so the pictures follow it. */
export class Sound {
  private cues = score(); private next = 0; private S: Studio | null = null; private zero = 0; private desk: GainNode[] = []; private voice: AudioBuffer | null = null; private race: AudioBuffer | null = null; private runs = 0; private live = new Set<AudioBufferSourceNode>(); private over = false;
  /** Fetches the recordings. Never fails: offline, the film is silent. */
  async load() {
    await Promise.all([VOICE ? get(VOICE, 1).then((b) => { this.voice = b; }, () => { /* subtitles */ }) : null, get(audio.FIRST_TUNE, 2).then((b) => { this.race = b; }, () => { /* synths */ })]);
  }
  private spin(b: AudioBuffer, at: number, from: number, to: AudioNode, g: number, until?: number) { const S = this.S!, s = S.ac.createBufferSource(), v = S.ac.createGain(); s.buffer = b; v.gain.value = g; s.connect(v); v.connect(to); s.start(at, from); if (until) { v.gain.setValueAtTime(g, Math.max(at, until - 0.03)); v.gain.linearRampToValueAtTime(0, until); s.stop(until + 0.02); } this.live.add(s); s.onended = () => this.live.delete(s); }
  /** To be called with every picture, with the time the film believes it is. Returns the time it really is. */
  sync(t: number): number {
    if (this.over) return t; if (!this.S) { // sound may only be allowed later: it then joins in where the film is
      const G = studio(); if (!G || G.ac.state !== 'running') return t; const now = G.ac.currentTime + 0.03, music = G.ac.createGain(), sfx = G.ac.createGain(); music.connect(G.music); sfx.connect(G.sfx); this.desk = [music, sfx]; // of its own, to be cut at once
      this.S = { ...G, music, sfx, tone: (f, d, o) => G.tone(f, d, { out: sfx, ...o }), noise: (d, f, o) => G.noise(d, f, { out: sfx, ...o }) }; this.zero = now - t; while (this.next < this.cues.length && this.cues[this.next][0] < t) this.next++;
      if (this.voice && t < this.voice.duration) this.spin(this.voice, now, t, sfx, 1.25);
    }
    const S = this.S, real = S.ac.currentTime - this.zero;
    while (this.next < this.cues.length && this.cues[this.next][0] < real + AHEAD) { const [k, f] = this.cues[this.next++]; if (k > real - 0.1) f(Math.max(S.ac.currentTime, this.zero + k), S); }
    while (this.runs < RUNS.length && RUNS[this.runs][0] < real + AHEAD) { const [a, b, from] = RUNS[this.runs++]; if (this.race && b > real) this.spin(this.race, Math.max(S.ac.currentTime, this.zero + a), from + Math.max(0, real - a), S.music, 0.95, this.zero + b); }
    return Math.max(0, real);
  }
  stop() { this.over = true; for (const s of this.live) { try { s.stop(); } catch { /* already over */ } } this.live.clear(); for (const g of this.desk) g.disconnect(); }
}
