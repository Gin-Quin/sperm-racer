// The sound of the opening film: the voice, one of two tunes laid under it, the tune of the first race, and noises.
import * as audio from '../audio';
import { studio, type Studio } from '../audio';
import TUNE1 from '../music/intro-1.mp3';
import TUNE2 from '../music/intro-2.mp3';
import { dayAt, WINK } from './camp';
import { LIGHT, STEP } from './finale';
import { EGG, END, LINES, LOGO, M, PIECES } from './marks';
import { LOOK, OUT } from './rush';
import { PLOP, SNAP } from './valley';

/** The voice is not in the repository until its final recording: without it, the film plays with its subtitles. */
const VOICE = Object.values(import.meta.glob<string>('./voice.mp3', { eager: true, query: '?url', import: 'default' }))[0];
type Cue = [number, (at: number, S: Studio) => void];
/** What is chosen on the review page. `race`: the tune of the first race, from the start to the stage. */
export interface Mix { tune: 0 | 1; race: boolean }
export const MIX: Mix = { tune: 0, race: true };

/** A stretch of a recording: from, to, both in the film, then where it starts in the recording, how long it takes to come in and to go. */
type Part = [number, number, number, number?, number?];
/** Where the race is run, music and all: from the green light to the empty stage. */
const RUN = M.go + 0.06, HALT = M.stage - 0.05, POOL = M.pool - 1.35;
/** Each tune is cut on its own strong beats, so that its sections change with the pictures. `key`: the note the bells are tuned to. */
const TUNES: { url: string; key: number; parts: Part[]; run: Part[]; end: Part[] }[] = [
  { url: TUNE1, key: 87,
    // The hushed beginning; it opens on the valley; the drums of the camp; four bars again for the push-ups; the big drums of the rite, and silence for the blade; brass; strings that lead into the battle.
    parts: [[0, M.all - 0.45, 0, 0.02, 0.4], [M.all - 0.49, POOL, 7.83, 0.05, 0.25], [POOL, M.raw - 0.3, 16.6, 0.03, 0.05], [M.raw - 0.3, M.ripe - 1.3, 21.95, 0.05, 0.3], [M.ripe - 0.4, M.ready - 0.05, 37.93, 0.02, 0.12], [M.love - 0.76, RUN, 46.02, 0.4, 0.05]],
    run: [[RUN, HALT, 50.1, 0.02, 0.2]],
    // The beginning comes back like a memory, then the last chord held, and its great blow is the name of the game.
    end: [[M.you - 0.2, LOGO - 2.8, 0.35, 0.5, 0.6], [LOGO - 3.3, END, 92.83 - 3.38, 0.6, 0.8]] },
  { url: TUNE2, key: 83,
    // Tiptoe; the whistled tune on the valley; the march of the camp, taken up again two bars in for the push-ups; the plucked strings of the rite; brass; plucked strings again, and the leap into the chase.
    parts: [[0, M.all - 0.45, 0, 0.02, 0.3], [M.all - 0.45, POOL - 0.58, 7.52, 0.05, 0.1], [POOL - 0.58, M.raw - 0.3, 23.95, 0.02, 0.05], [M.raw - 0.3, M.samurai - 0.35, 25.93, 0.05, 0.1], [M.samurai - 0.35, M.ripe - 0.5, 59.75, 0.03, 0.3], [M.ripe - 0.4, M.ready - 0.05, 47.38, 0.02, 0.12], [M.love - 0.76, RUN, 63.08, 0.3, 0.05]],
    run: [[RUN, M.wiggle - 0.2, 67.16, 0.02, 0.05], [M.wiggle - 0.2, HALT, 67.2, 0.05, 0.2]],
    end: [[M.you - 0.2, LOGO - 3.5, 59.85, 0.4, 0.4], [LOGO - 3.7, EGG + 2.05, 87.15 - 3.78, 0.5, 0.06], [EGG + 2.05, END, 94.27, 0.02, 0.4]] },
];

/** Every noise of the film. The tunes are recordings: nothing here plays a melody over them. */
function score(key: number): Cue[] {
  const l: Cue[] = [], on = (t: number, f: Cue[1]) => { l.push([t, f]); };
  const every = (a: number, b: number, d: number, f: (t: number, i: number) => void) => { for (let i = 0, t = a; t < b - 0.01; t = a + ++i * d) f(t, i); };
  const slide = (t: number, d: number, f: number, to: number, g: number, type: OscillatorType = 'sine') => on(t, (at, S) => S.tone(f, d, { type, to, g, at }));
  const puffs = (t: number, d: number, f: number, g: number, o: { to?: number; q?: number; type?: BiquadFilterType } = {}) => on(t, (at, S) => S.noise(d, f, { ...o, g, at }));
  const ting = (t: number, g = 0.1) => { for (const [i, d] of [0, 7, 12].entries()) on(t + i * 0.045, (at, S) => S.tone(S.hz(key + d), 0.7, { type: 'triangle', g, at })); };

  // A drop stretches, lets go, falls, and sticks. A last little one follows.
  puffs(0.5, 1.9, 170, 0.12, { to: 420, q: 7 }); slide(0.6, SNAP - 0.6, 90, 190, 0.05); slide(SNAP, 0.1, 420, 1050, 0.13); slide(PLOP - 0.95, 0.95, 1500, 420, 0.025);
  slide(PLOP, 0.16, 190, 620, 0.5); slide(PLOP + 0.05, 0.3, 480, 150, 0.35, 'triangle'); puffs(PLOP, 0.22, 420, 0.5, { to: 1500, q: 3 }); puffs(PLOP + 0.2, 0.35, 900, 0.2, { to: 260, q: 5 }); slide(PLOP + 0.94, 0.09, 330, 980, 0.2); puffs(PLOP + 0.94, 0.12, 700, 0.1, { to: 1700, q: 4 });
  // Birds. Then somebody leaves, step by step, and everything goes under.
  const A = M.all - 0.2; for (const t of [A + 0.5, A + 0.62, A + 1.7, A + 1.8, A + 1.92]) slide(t, 0.07, 2500, 3300, 0.03); for (let i = 0; i < 4; i++) slide(M.pearl - 0.2 + i * 0.3, 0.12, 95, 50, 0.22);
  every(M.pearl + 1.2, M.pool, 0.27, (t, i) => { const f = 180 + ((i * 97) % 260); slide(t, 0.13, f, f * 2.3, 0.07); }); puffs(M.pool - 2, 1, 260, 0.26, { to: 1500, q: 1.4 }); slide(POOL, 0.5, 520, 120, 0.2);
  // The whistle of the coach, and what is left of the fourth push-up.
  every(M.raw + 0.1, M.raw + 2.3, 0.84, (t) => { slide(t, 0.12, 2300, 2500, 0.05, 'square'); }); slide(M.raw + 2.5, 0.35, 170, 45, 0.55); puffs(M.raw + 2.5, 0.2, 500, 0.4, { to: 160 }); slide(M.raw + 2.75, 0.4, 700, 260, 0.08, 'triangle');
  for (const k of [0.3, 1.09, 1.88]) slide(M.drill + k, 0.28, 240, 760, 0.1, 'triangle');
  // One page a day, then a pencil round the last one.
  for (let t = M.pages, d = -1; t < M.pages + 2.4; t += 0.045) { const n = Math.floor(dayAt(t) * 89); if (n > d) puffs(t, 0.04, 2300 + (n % 5) * 180, 0.15, { q: 2 }); d = n; } puffs(M.pages + 2.32, 0.24, 1900, 0.2, { to: 3400, q: 3 }); slide(M.pages + 2.32, 0.3, 300, 900, 0.1, 'triangle');
  every(M.stern, M.stern + 1.7, 0.6, (t) => slide(t, 0.35, 95, 42, 0.42)); for (let i = 0; i < 9; i++) slide(M.stern + 1.25 + i * 0.05, 0.06, i % 2 ? 2700 : 2350, i % 2 ? 2350 : 2700, 0.07, 'square');
  // A blade.
  puffs(M.samurai + 2.35, 0.5, 5200, 0.16, { to: 8200, type: 'highpass' }); slide(M.samurai + 2.35, 0.8, 2900, 3300, 0.05, 'triangle');
  // A crowd, and its hats.
  every(M.ripe + 0.25, M.ready - 0.6, 0.42, (t, i) => { puffs(t, 0.9, 900 + (i % 3) * 260, 0.13, { to: 1300, q: 0.8 }); if (i % 2) slide(t + 0.1, 0.3, 620 + (i % 4) * 90, 1100, 0.025, 'triangle'); });
  // Not a sound. Then a bass that knows exactly what it is doing.
  for (const [k, d] of [[0, -48], [0.24, -45], [0.38, -43]] as const) { on(WINK + k, (at, S) => S.tone(S.hz(key + d), 0.35, { type: 'triangle', g: 0.42, at })); puffs(WINK + k, 0.16, 500, 0.1, { to: 1700, q: 7 }); } ting(WINK + 0.08, 0.12);
  puffs(M.love - 0.76, 0.9, 1500, 0.24, { to: 300, q: 1 }); slide(M.love + 1.52, 0.16, 300, 900, 0.14, 'triangle'); slide(M.go - 0.72, 0.42, 400, 1500, 0.09, 'triangle');
  // On your marks.
  for (const k of [0, 0.13, 0.26]) slide(M.go - 0.24 + k, 0.08, 440, 440, 0.12, 'square'); slide(RUN, 0.4, 880, 880, 0.12, 'square'); puffs(M.go + 0.3, 1.1, 500, 0.34, { to: 3200, q: 0.6 }); slide(M.go + 0.3, 0.7, 90, 40, 0.34);
  // Fast asleep, while the race goes on without them.
  slide(M.done - 0.25, 0.25, 150, 48, 0.5); puffs(M.done - 0.25, 0.14, 700, 0.34, { to: 200 }); for (const k of [0.35, 1.45]) { puffs(M.done + k, 0.55, 150, 0.28, { to: 260, q: 4 }); puffs(M.done + k + 0.55, 0.4, 900, 0.06, { to: 500, q: 2 }); }
  puffs(M.fight - 0.25, 0.8, 400, 0.4, { to: 3800, q: 0.7 }); for (const k of [1.9, 2.35, 2.7]) { slide(M.fight + k, 0.14, 240, 80, 0.26, 'sawtooth'); puffs(M.fight + k, 0.1, 1700, 0.24); }
  // The camera looks up, flies, comes out into something larger than all of us.
  puffs(LOOK, 1.3, 260, 0.2, { to: 900, q: 0.8 }); puffs(OUT - 1.3, 1.35, 420, 0.4, { to: 4200, q: 0.7 }); slide(OUT, 1.9, 66, 34, 0.4); puffs(OUT, 1.1, 2600, 0.14, { to: 500, q: 0.6 });
  every(M.crowd, M.wiggle - 0.3, 0.31, (t, i) => { const f = 180 + ((i * 53) % 140); slide(t, 0.1, f, 70, 0.16, 'sawtooth'); puffs(t, 0.08, 1500 + ((i * 397) % 1300), 0.15); });
  // Tails, slowly, then not slowly at all.
  for (let t = M.wiggle + 0.3, i = 0; t < M.stage - 0.2; i++) { const k = Math.min(1, Math.max(0, (t - M.wiggle - 0.8) / 0.8)); puffs(t, 0.09, i % 2 ? 700 : 1000, 0.1 + 0.1 * k, { to: i % 2 ? 1600 : 480, q: 1.6 }); t += 0.3 - 0.235 * k; } puffs(M.drone - 0.15, 1.9, 380, 0.3, { to: 1900, q: 0.8 }); puffs(M.heir - 0.1, 1.1, 500, 0.3, { to: 2600, q: 0.8 });
  // A switch, a drum roll… two flat feet… and a light that hides nothing.
  slide(M.stage - 0.05, 0.06, 900, 200, 0.3, 'square'); every(M.stage + 0.25, STEP - 0.45, 0.052, (t, i) => puffs(t, 0.06, 230, 0.1 + i * 0.006, { q: 1.4 }));
  for (const k of [0.35, 0.7, 1.05]) { slide(STEP + k, 0.13, 150, 70, 0.34); puffs(STEP + k, 0.09, 420, 0.24, { to: 900, q: 4 }); } slide(LIGHT - 0.05, 0.07, 1100, 260, 0.26, 'square'); slide(LIGHT + 0.25, 0.34, 210, 520, 0.14, 'triangle'); slide(LIGHT + 1.05, 0.1, 900, 600, 0.12, 'square'); slide(LIGHT + 1.4, 0.07, 1000, 700, 0.07, 'square'); for (const k of [0.75, 1.3]) for (let i = 0; i < 4; i++) slide(LIGHT + k + i * 0.045, 0.03, 4300, 4500, 0.045, 'square');
  // Alone with you.
  puffs(M.you - 0.3, 1.2, 2600, 0.13, { to: 700, q: 0.8 }); slide(M.you - 0.05, 0.5, 1000, 420, 0.05, 'triangle'); slide(M.luck + 0.28, 0.33, 1700, 500, 0.06); slide(M.luck + 0.61, 0.07, 700, 260, 0.24, 'square'); ting(M.luck + 0.72);
  // The name of the game, then an egg.
  for (const t of [LOGO + 0.08, LOGO + 0.34]) { slide(t, 0.6, 130, 34, 0.6); puffs(t, 0.5, 1800, 0.36, { to: 240, q: 0.5 }); }
  slide(EGG, 0.42, 1500, 260, 0.1); slide(EGG + 0.42, 0.22, 170, 60, 0.5); slide(EGG + 0.48, 0.3, 200, 560, 0.18, 'triangle'); for (const k of [1, 1.45, 1.85]) { puffs(EGG + k, 0.06, 3200, 0.5, { q: 1.2 }); puffs(EGG + k + 0.05, 0.05, 2300, 0.34, { q: 1.6 }); slide(EGG + k, 0.06, 320, 120, 0.2, 'square'); }
  ting(EGG + 2.06, 0.14); slide(EGG + 2.5, 0.14, 900, 1500, 0.1, 'triangle'); slide(EGG + 2.68, 0.12, 1100, 1700, 0.09, 'triangle');
  return l.sort((a, b) => a[0] - b[0]);
}

/** When somebody speaks, a breath included: the tunes step back, the more so where a voice lives, and return between two sentences. */
const SPOKEN = LINES.reduce<[number, number][]>((l, [a, b]) => { const p = l[l.length - 1]; if (p && a - p[1] < 0.75) p[1] = b; else l.push([a, b]); return l; }, []);
/** The tune of the race was mixed softer than the other two. */
const RACE = 1.6;
/** How loud: the tunes alone, the tunes under the voice, and how deep the hollow made for it, in decibels. */
const OPEN = 2, UNDER = 0.76, HOLLOW = -7, VOICED = 1.35;
const AHEAD = 0.25;

/** Fetched once, however many times the film is played. */
const shelf = new Map<string, Promise<AudioBuffer>>();
function get(url: string, ch: number) { let b = shelf.get(url); if (!b) { b = fetch(url).then((r) => { if (!r.ok) throw new Error(`${r.status}`); return r.arrayBuffer(); }).then((d) => new OfflineAudioContext(ch, 1, 32000).decodeAudioData(d)); shelf.set(url, b); b.catch(() => shelf.delete(url)); } return b; }

/** Everything that is heard. The film asks it what time it is: the voice cannot wait, so the pictures follow it. */
export class Sound {
  private cues: Cue[]; private next = 0; private S: Studio | null = null; private zero = 0; private desk: AudioNode[] = []; private voice: AudioBuffer | null = null; private race: AudioBuffer | null = null; private tune: AudioBuffer | null = null; private live = new Set<AudioBufferSourceNode>(); private over = false;
  constructor(private mix: Mix = MIX) { this.cues = score(TUNES[mix.tune].key); }
  /** Fetches the recordings. Never fails: offline, the film is silent. */
  async load() {
    const put = (url: string | undefined, ch: number, f: (b: AudioBuffer) => void) => (url ? get(url, ch).then(f, () => { /* the rest plays on */ }) : null);
    await Promise.all([put(VOICE, 1, (b) => { this.voice = b; }), put(TUNES[this.mix.tune].url, 2, (b) => { this.tune = b; }), this.mix.race ? put(audio.FIRST_TUNE, 2, (b) => { this.race = b; }) : null]);
  }
  /** Plays a stretch of a recording, or what is left of it at the moment `t`. */
  private spin(b: AudioBuffer | null, [from, to, start, rise = 0.015, fall = 0.015]: Part, t: number, out: AudioNode, g: number) {
    if (!b || to <= t) return; const S = this.S!, late = Math.max(0, t - from), left = Math.min(to - from, b.duration - start) - late; if (left <= 0) return; const at = this.zero + from + late, s = S.ac.createBufferSource(), v = S.ac.createGain(), up = Math.min(rise, left / 2), down = Math.min(fall, left / 2);
    s.buffer = b; s.connect(v); v.connect(out); v.gain.setValueAtTime(0, at); v.gain.linearRampToValueAtTime(g, at + (late ? 0.03 : up)); v.gain.setValueAtTime(g, at + left - down); v.gain.linearRampToValueAtTime(0, at + left); s.start(at, start + late, left + 0.02); this.live.add(s); s.onended = () => this.live.delete(s);
  }
  /** To be called with every picture, with the time the film believes it is. Returns the time it really is. */
  sync(t: number): number {
    if (this.over) return t; if (!this.S) { // sound may only be allowed later: it then joins in where the film is
      const G = studio(); if (!G || G.ac.state !== 'running') return t; const now = G.ac.currentTime + 0.03, music = G.ac.createGain(), sfx = G.ac.createGain(), hollow = G.ac.createBiquadFilter(); hollow.type = 'peaking'; hollow.frequency.value = 1700; hollow.Q.value = 0.55; music.connect(hollow); hollow.connect(G.music); sfx.connect(G.sfx); this.desk = [music, hollow, sfx]; // of its own, to be cut at once
      this.S = { ...G, music, sfx, tone: (f, d, o) => G.tone(f, d, { out: sfx, ...o }), noise: (d, f, o) => G.noise(d, f, { out: sfx, ...o }) }; this.zero = now - t; while (this.next < this.cues.length && this.cues[this.next][0] < t) this.next++;
      if (this.voice) { for (const [a, b, at] of PIECES) this.spin(this.voice, [at, at + b - a, a], t, sfx, VOICED); this.duck(t, music.gain, hollow.gain); } else music.gain.value = OPEN;
      const T = TUNES[this.mix.tune], run: Part[] = this.mix.race && this.race ? [] : T.run; for (const p of [...T.parts, ...run, ...T.end]) this.spin(this.tune, p, t, music, 1); if (this.mix.race) this.spin(this.race, [RUN, HALT, 0, 0.005, 0.2], t, music, RACE);
    }
    const S = this.S, real = S.ac.currentTime - this.zero;
    while (this.next < this.cues.length && this.cues[this.next][0] < real + AHEAD) { const [k, f] = this.cues[this.next++]; if (k > real - 0.1) f(Math.max(S.ac.currentTime, this.zero + k), S); }
    return Math.max(0, real);
  }
  private duck(t: number, level: AudioParam, hollow: AudioParam) {
    const now = SPOKEN.some(([a, b]) => t >= a - 0.25 && t < b), put = (at: number, low: boolean, d: number) => { for (const [p, up, down] of [[level, OPEN, UNDER], [hollow, 0, HOLLOW]] as const) { p.setValueAtTime(low ? up : down, this.zero + at); p.linearRampToValueAtTime(low ? down : up, this.zero + at + d); } };
    level.setValueAtTime(now ? UNDER : OPEN, 0); hollow.setValueAtTime(now ? HOLLOW : 0, 0); for (const [a, b] of SPOKEN) { if (a - 0.25 > t) put(a - 0.2, true, 0.22); if (b > t) put(b, false, 0.5); }
  }
  stop() { this.over = true; for (const s of this.live) { try { s.stop(); } catch { /* already over */ } } this.live.clear(); for (const g of this.desk) g.disconnect(); }
}
