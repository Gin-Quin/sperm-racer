// The sound of the opening film: the voice, a tune laid under it, the tune of the first race, the one of the end, and noises.
import * as audio from '../audio';
import { studio, type Studio } from '../audio';
import { dayAt } from './camp';
import { CATCH, FALL, HAT } from './finale';
import creme from './gouttes/09-creme.mp3';
import blows from './logo.mp3';
import { EGG, END, LIGHT, LOGO, M, PIECES, SHOW } from './marks';
import { DIVE, LOOK, MEET, OUT, RISE } from './rush';
import { PLOP } from './valley';

/** The voice is not in the repository until its final recording: without it, the film plays with its subtitles. */
const VOICE = Object.values(import.meta.glob<string>('./voice.mp3', { eager: true, query: '?url', import: 'default' }))[0];
type Cue = [number, (at: number, S: Studio) => void];
/** What is chosen on the review page, and what players hear. `tune`, `end`: places in TUNES and ENDS. `race`: the tune of the first race, from the start to the species. */
export interface Mix { tune: number; race: boolean; end: number; drop?: string; solo?: boolean }
export const MIX: Mix = { tune: 6, race: false, end: 0, drop: creme };

/** A stretch of a recording: from, to, both in the film, then where it starts in the recording, how long it takes to come in and to go. */
type Part = [number, number, number, number?, number?];
/** The green light. */
export const RUN = M.go + 0.06;
const POOL = M.pool - 1.35;
interface Tune { url: string; /** The note the bells are tuned to. */ key: number; /** Where it starts in the recording: just before its first blow. */ skip: number; /** To be as loud as the first one. */ gain: number }
const files = import.meta.glob<string>('../music/{intro,outro}-*.mp3', { eager: true, query: '?url', import: 'default' });
const tune = (name: string, key: number, skip: number, gain: number): Tune => ({ url: files[`../music/${name}.mp3`], key, skip, gain });
/** Each tune is played as it was recorded, always as loud, from the end of the first sentence. */
export const TUNES = [tune('intro-1', 87, 0.3, 1), tune('intro-2', 83, 0, 1), tune('intro-3', 85, 0.3, 0.92), tune('intro-4', 86, 0.32, 0.92), tune('intro-5', 84, 0, 0.94), tune('intro-6', 86, 0.32, 0.89), tune('intro-7', 86, 0.32, 0.99), tune('intro-8', 86, 0.32, 1.02)];
/** The tunes of the end: a blow on the podium, another one on the logo. */
export const ENDS = [tune('outro-1', 84, 0.16, 0.88), tune('outro-2', 89, 0.08, 0.93), tune('outro-3', 84, 0.22, 0.86)];

/** Every noise of the film. The tunes are recordings: nothing here plays a melody over them. */
function score(first: number, last: number, recordedDrop: boolean): Cue[] {
  const l: Cue[] = [], on = (t: number, f: Cue[1]) => { l.push([t, f]); };
  const every = (a: number, b: number, d: number, f: (t: number, i: number) => void) => { for (let i = 0, t = a; t < b - 0.01; t = a + ++i * d) f(t, i); };
  const slide = (t: number, d: number, f: number, to: number, g: number, type: OscillatorType = 'sine') => on(t, (at, S) => S.tone(f, d, { type, to, g, at }));
  const puffs = (t: number, d: number, f: number, g: number, o: { to?: number; q?: number; type?: BiquadFilterType } = {}) => on(t, (at, S) => S.noise(d, f, { ...o, g, at }));
  const ting = (t: number, g = 0.1) => { for (const [i, d] of [0, 7, 12].entries()) on(t + i * 0.045, (at, S) => S.tone(S.hz((t < LIGHT ? first : last) + d), 0.7, { type: 'triangle', g, at })); };

  // The recorded takes already include the little bead that falls back 0.94 s later.
  if (!recordedDrop) {
    slide(PLOP, 0.16, 190, 620, 0.5); slide(PLOP + 0.05, 0.3, 480, 150, 0.35, 'triangle'); puffs(PLOP, 0.22, 420, 0.5, { to: 1500, q: 3 }); puffs(PLOP + 0.2, 0.35, 900, 0.2, { to: 260, q: 5 }); slide(PLOP + 0.94, 0.09, 330, 980, 0.2); puffs(PLOP + 0.94, 0.12, 700, 0.1, { to: 1700, q: 4 });
  }
  // Birds. Then somebody leaves, step by step, and everything goes under.
  const A = M.all - 0.2; for (const t of [A + 0.5, A + 0.62, A + 1.7, A + 1.8, A + 1.92]) slide(t, 0.07, 2500, 3300, 0.03); for (let i = 0; i < 4; i++) slide(M.pearl - 0.2 + i * 0.3, 0.12, 95, 50, 0.22);
  every(M.pearl + 1.2, M.pool, 0.27, (t, i) => { const f = 180 + ((i * 97) % 260); slide(t, 0.13, f, f * 2.3, 0.07); }); puffs(M.pool - 2, 1, 260, 0.26, { to: 1500, q: 1.4 }); slide(POOL, 0.5, 520, 120, 0.2);
  // The whistle of the coach, and what is left of the fourth push-up.
  every(M.raw + 0.1, M.raw + 2.3, 0.84, (t) => { slide(t, 0.12, 2300, 2500, 0.05, 'square'); }); slide(M.raw + 2.5, 0.35, 170, 45, 0.55); puffs(M.raw + 2.5, 0.2, 500, 0.4, { to: 160 }); slide(M.raw + 2.75, 0.4, 700, 260, 0.08, 'triangle');
  for (const k of [-0.49, 0.3]) slide(M.drill + k, 0.28, 240, 760, 0.1, 'triangle');
  // One page a day, then a pencil round the last one.
  for (let t = M.pages, d = -1; t < M.months + 0.1; t += 0.045) { const n = Math.floor(dayAt(t) * 89); if (n > d) puffs(t, 0.04, 2300 + (n % 5) * 180, 0.15, { q: 2 }); d = n; } puffs(M.months + 0.02, 0.24, 1900, 0.2, { to: 3400, q: 3 }); slide(M.months + 0.02, 0.3, 300, 900, 0.1, 'triangle');
  every(M.stern, M.stern + 1.7, 0.6, (t) => slide(t, 0.35, 95, 42, 0.42)); for (let i = 0; i < 9; i++) slide(M.stern + 1.25 + i * 0.05, 0.06, i % 2 ? 2700 : 2350, i % 2 ? 2350 : 2700, 0.07, 'square');
  // A blade.
  puffs(M.samurai + 2.35, 0.5, 5200, 0.16, { to: 8200, type: 'highpass' }); slide(M.samurai + 2.35, 0.8, 2900, 3300, 0.05, 'triangle');
  // A crowd, and its hats.
  every(M.ripe + 0.25, M.ready - 0.6, 0.42, (t, i) => { puffs(t, 0.9, 900 + (i % 3) * 260, 0.13, { to: 1300, q: 0.8 }); if (i % 2) slide(t + 0.1, 0.3, 620 + (i % 4) * 90, 1100, 0.025, 'triangle'); });
  puffs(M.love - 0.76, 0.9, 1500, 0.24, { to: 300, q: 1 }); slide(M.love + 1.52, 0.16, 300, 900, 0.14, 'triangle'); slide(M.go - 0.72, 0.42, 400, 1500, 0.09, 'triangle');
  // On your marks.
  for (const k of [0, 0.13, 0.26]) slide(M.go - 0.24 + k, 0.08, 440, 440, 0.12, 'square'); slide(RUN, 0.4, 880, 880, 0.12, 'square'); puffs(M.go + 0.3, 1.1, 500, 0.34, { to: 3200, q: 0.6 }); slide(M.go + 0.3, 0.7, 90, 40, 0.34);
  // Fast asleep, while the race goes on without them.
  slide(M.done - 0.25, 0.25, 150, 48, 0.5); puffs(M.done - 0.25, 0.14, 700, 0.34, { to: 200 }); for (const k of [0.35, 1.45]) { puffs(M.done + k, 0.55, 150, 0.28, { to: 260, q: 4 }); puffs(M.done + k + 0.55, 0.4, 900, 0.06, { to: 500, q: 2 }); }
  puffs(M.fight - 0.25, 0.8, 400, 0.4, { to: 3800, q: 0.7 }); for (const k of [1.9, 2.35, 2.7]) { slide(M.fight + k, 0.14, 240, 80, 0.26, 'sawtooth'); puffs(M.fight + k, 0.1, 1700, 0.24); }
  // The camera looks up, flies, comes out into something larger than all of us.
  puffs(LOOK, 1.3, 260, 0.2, { to: 900, q: 0.8 }); puffs(OUT - 1.3, 1.35, 420, 0.4, { to: 4200, q: 0.7 }); slide(OUT, 1.9, 66, 34, 0.4); puffs(OUT, 1.1, 2600, 0.14, { to: 500, q: 0.6 });
  every(M.crowd - 0.1, M.wiggle - 0.3, 0.11, (t, i) => puffs(t, 0.1, i % 2 ? 620 : 860, 0.07, { to: i % 2 ? 1200 : 480, q: 1.4 }));
  // Tails, slowly, then not slowly at all.
  for (let t = M.wiggle + 0.3, i = 0; t < M.stage - 0.2; i++) { const k = Math.min(1, Math.max(0, (t - M.wiggle - 0.8) / 0.8)); puffs(t, 0.09, i % 2 ? 700 : 1000, 0.1 + 0.1 * k, { to: i % 2 ? 1600 : 480, q: 1.6 }); t += 0.3 - 0.235 * k; } puffs(M.drone - 0.15, 1.9, 380, 0.3, { to: 1900, q: 0.8 }); puffs(DIVE, MEET - DIVE + 0.1, 320, 0.42, { to: 3600, q: 0.8 }); slide(DIVE + 0.3, MEET - DIVE - 0.2, 70, 210, 0.16, 'triangle'); puffs(RISE, 1.3, 2800, 0.32, { to: 420, q: 0.7 });
  // A switch, a drum roll… and a light that hides nothing: no more music, only a creak and a hat.
  slide(M.stage - 0.05, 0.06, 900, 200, 0.3, 'square'); every(M.stage + 0.2, LIGHT - 0.1, 0.052, (t, i) => puffs(t, 0.06, 230, 0.05 + i * 0.003, { q: 1.4 }));
  slide(LIGHT - 0.05, 0.07, 1100, 260, 0.26, 'square'); slide(LIGHT + 0.25, 0.34, 210, 520, 0.14, 'triangle'); slide(LIGHT + HAT, 0.1, 900, 600, 0.12, 'square'); slide(LIGHT + HAT + 0.35, 0.07, 1000, 700, 0.07, 'square'); for (const k of [0.75, 1.3]) for (let i = 0; i < 4; i++) slide(LIGHT + k + i * 0.045, 0.03, 4300, 4500, 0.045, 'square');
  // Alone with you.
  puffs(SHOW, 1.2, 2600, 0.13, { to: 700, q: 0.8 }); slide(SHOW + 0.25, 0.5, 1000, 420, 0.05, 'triangle'); slide(FALL, CATCH - FALL - 0.02, 1700, 500, 0.06); puffs(CATCH - 0.24, 0.22, 700, 0.2, { to: 2400, q: 1.2 }); slide(CATCH, 0.07, 700, 260, 0.24, 'square'); ting(CATCH + 0.12);
  // The name of the game has its own recording. Then an egg.
  slide(EGG, 0.42, 1500, 260, 0.1); slide(EGG + 0.42, 0.22, 170, 60, 0.5); slide(EGG + 0.48, 0.3, 200, 560, 0.18, 'triangle'); for (const k of [1, 1.45, 1.85]) { puffs(EGG + k, 0.06, 3200, 0.5, { q: 1.2 }); puffs(EGG + k + 0.05, 0.05, 2300, 0.34, { q: 1.6 }); slide(EGG + k, 0.06, 320, 120, 0.2, 'square'); }
  ting(EGG + 2.06, 0.14); slide(EGG + 2.5, 0.14, 900, 1500, 0.1, 'triangle'); slide(EGG + 2.68, 0.12, 1100, 1700, 0.09, 'triangle');
  return l.sort((a, b) => a[0] - b[0]);
}

/** How loud, once and for all: nothing changes during the film. The tune of the race was mixed softer than the other two. `HOLLOW`: decibels taken out of the tunes where a voice lives. */
const LEVEL = 0.68, RACE = 1.6, HOLLOW = -5, VOICED = 1.35;
/** The two blows of the logo, one for each word: half a beat of the last tune apart, in one recording. */
const BLOWS = 1.5;
const AHEAD = 0.25;

/** The last recordings that were heard, ready to be played again. Not all of them: a phone has little memory. */
const shelf = new Map<string, Promise<AudioBuffer>>();
function get(url: string, ch: number) { let b = shelf.get(url); if (!b) { b = fetch(url).then((r) => { if (!r.ok) throw new Error(`${r.status}`); return r.arrayBuffer(); }).then((d) => new OfflineAudioContext(ch, 1, 32000).decodeAudioData(d)); b.catch(() => shelf.delete(url)); } shelf.delete(url); shelf.set(url, b); for (const old of shelf.keys()) { if (shelf.size <= 8) break; shelf.delete(old); } return b; }
/** For the review page: brings every tune closer, one after the other, so that a choice is heard at once. */
export async function warm() { for (const { url } of [...ENDS, ...TUNES]) await fetch(url).then((r) => r.arrayBuffer()).catch(() => { /* it will be asked for again */ }); }

/** Everything that is heard. The film asks it what time it is: the voice cannot wait, so the pictures follow it. */
export class Sound {
  private cues: Cue[]; private next = 0; private S: Studio | null = null; private zero = 0; private desk: AudioNode[] = []; private voice: AudioBuffer | null = null; private race: AudioBuffer | null = null; private tune: AudioBuffer | null = null; private end: AudioBuffer | null = null; private live = new Set<AudioBufferSourceNode>(); private over = false;
  private drop: AudioBuffer | null = null; private blows: AudioBuffer | null = null;
  constructor(private mix: Mix = MIX) { this.cues = mix.solo ? [] : score(TUNES[mix.tune].key, ENDS[mix.end].key, !!mix.drop); }
  /** Fetches the recordings. Never fails: offline, the film is silent. */
  async load() {
    const put = (url: string | undefined, ch: number, f: (b: AudioBuffer) => void) => (url ? get(url, ch).then(f, () => { /* the rest plays on */ }) : null);
    const drop = put(this.mix.drop, 2, (b) => { this.drop = b; });
    if (this.mix.solo) { await drop; return; }
    await Promise.all([drop, put(blows, 2, (b) => { this.blows = b; }), put(VOICE, 1, (b) => { this.voice = b; }), put(TUNES[this.mix.tune].url, 2, (b) => { this.tune = b; }), put(ENDS[this.mix.end].url, 2, (b) => { this.end = b; }), this.mix.race ? put(audio.FIRST_TUNE, 2, (b) => { this.race = b; }) : null]);
  }
  /** Plays a stretch of a recording, or what is left of it at the moment `t`. */
  private spin(b: AudioBuffer | null, [from, to, start, rise = 0.015, fall = 0.015]: Part, t: number, out: AudioNode, g: number) {
    if (!b || to <= t) return; const S = this.S!, late = Math.max(0, t - from), left = Math.min(to - from, b.duration - start) - late; if (left <= 0) return; const at = this.zero + from + late, s = S.ac.createBufferSource(), v = S.ac.createGain(), up = Math.min(rise, left / 2), down = Math.min(fall, left / 2);
    s.buffer = b; s.connect(v); v.connect(out); v.gain.setValueAtTime(0, at); v.gain.linearRampToValueAtTime(g, at + (late ? 0.03 : up)); v.gain.setValueAtTime(g, at + left - down); v.gain.linearRampToValueAtTime(0, at + left); s.start(at, start + late, left + 0.02); this.live.add(s); s.onended = () => this.live.delete(s);
  }
  /** To be called with every picture, with the time the film believes it is. Returns the time it really is. */
  sync(t: number): number {
    if (this.over) return t; if (!this.S) { // sound may only be allowed later: it then joins in where the film is
      const G = studio(); if (!G || G.ac.state !== 'running') return t; const now = G.ac.currentTime + 0.03, music = G.ac.createGain(), sfx = G.ac.createGain(), hollow = G.ac.createBiquadFilter(); hollow.type = 'peaking'; hollow.frequency.value = 1700; hollow.Q.value = 0.55; hollow.gain.value = HOLLOW;
      // Straight to the speaker: the limiter of the game would push the tune down whenever somebody speaks.
      music.gain.value = LEVEL * G.music.gain.value; music.connect(hollow); hollow.connect(G.ac.destination); sfx.connect(G.sfx); this.desk = [music, hollow, sfx]; // of its own, to be cut at once
      this.S = { ...G, music, sfx, tone: (f, d, o) => G.tone(f, d, { out: sfx, ...o }), noise: (d, f, o) => G.noise(d, f, { out: sfx, ...o }) }; this.zero = now - t; while (this.next < this.cues.length && this.cues[this.next][0] < t) this.next++;
      for (const [a, b, at] of PIECES) this.spin(this.voice, [at, at + b - a, a], t, sfx, VOICED);
      if (this.drop) this.spin(this.drop, [PLOP, PLOP + this.drop.duration, 0, 0.002], t, sfx, 1);
      if (this.blows) this.spin(this.blows, [LOGO - 0.006, LOGO + this.blows.duration, 0, 0.002], t, sfx, BLOWS);
      // The tune, up to the race if the race has its own. Then nothing at all, for as long as it takes to name the species. Then the end.
      const main = TUNES[this.mix.tune], last = ENDS[this.mix.end], own = this.mix.race && this.race;
      this.spin(this.tune, own ? [PLOP, RUN + 0.04, main.skip, 0.01, 0.12] : [PLOP, LIGHT, main.skip, 0.01, 0.02], t, music, main.gain); if (own) this.spin(this.race, [RUN, LIGHT, 0, 0.005, 0.02], t, music, RACE);
      this.spin(this.end, [SHOW - 0.04, END, last.skip, 0.01, 0.3], t, music, last.gain);
    }
    const S = this.S, real = S.ac.currentTime - this.zero;
    while (this.next < this.cues.length && this.cues[this.next][0] < real + AHEAD) { const [k, f] = this.cues[this.next++]; if (k > real - 0.1) f(Math.max(S.ac.currentTime, this.zero + k), S); }
    return Math.max(0, real);
  }
  stop() { this.over = true; for (const s of this.live) { try { s.stop(); } catch { /* already over */ } } this.live.clear(); for (const g of this.desk) g.disconnect(); }
}
