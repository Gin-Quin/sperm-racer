// Film sound, scheduled on the same clock as the animation.
import { n2 } from '../../shared/rng';
import { getLang, type Bi } from '../i18n';
import { prefs, studio, type Studio } from '../audio';
import { arrivals, voices } from '../levels/art/l12-crowd';
import waltz from './music/the-splash-and-the-waltz.mp3';
import openingEnglish from './voices/intro-en.mp3';
import closingEnglish from './voices/ending-en.mp3';
import openingVoice from './voices/radio/intro-montage.mp3';
import closingVoice from './voices/radio/ending-3.mp3';
import splosh from '../levels/art/l12-splosh.mp3';
import { LENGTH, narration } from './ending';
import { dayAt } from './camp';
import { CATCH, FALL, HAT } from './finale';
import goutte from './goutte.mp3';
import blows from './logo.mp3';
import intro from '../music/intro.mp3';
import outro from '../music/outro.mp3';
import { EGG, END, LIGHT, LINES, LOGO, M, SHOW } from './marks';
import { DIVE, LOOK, MEET, OUT, RISE } from './rush';
import { PLOP } from './valley';

// Only the approved takes ship with the game.
export const auditions = import.meta.env.DEV || import.meta.env.MODE === 'test' ? await import('./auditions') : null;
const files: Record<string, string> = auditions?.files ?? {};
export const takes = { intro: [1, 2, 4, 5], ending: [1, 2, 3] };
const selected = {
  fr: { intro: openingVoice, ending: closingVoice },
  en: { intro: openingEnglish, ending: closingEnglish },
};
export const styles = { chaud: ['Chaleureux', 'Warm'], radio: ['Radio', 'Radio'], cinema: ['Cinéma', 'Cinema'] } satisfies Record<string, Bi>;
export type VoiceStyle = keyof typeof styles;
export const openings = Object.keys(files)
  .flatMap(path => path.match(/^\.\/voices\/opening-([\da-z]+)\.mp3$/)?.[1] ?? [])
  .sort((a, b) => (Number(a) || Infinity) - (Number(b) || Infinity) || a.localeCompare(b));
const voiceFile = (name: string, style: VoiceStyle) =>
  files[`./voices/${style === 'chaud' ? '' : style + '/'}${name}.mp3`];
type FilmName = keyof typeof takes;
export interface MusicReview { urls: string[]; active: number; isolated: boolean }
type Cue = [number, (at: number, S: Studio) => void];

/** A stretch of a recording: from, to, both in the film, then where it starts in the recording, how long it takes to come in and to go. */
type Part = [number, number, number, number?, number?];
/** The green light. */
const RUN = M.go + 0.06;
const POOL = M.pool - 1.35;
interface Tune { url: string; /** The note the bells are tuned to. */ key: number; /** Where it starts in the recording: just before its first blow. */ skip: number; gain: number }
/** Played as it was recorded, always as loud, from the end of the first sentence. */
const TUNE: Tune = { url: intro, key: 86, skip: 0.32, gain: 0.99 };
/** The tune of the end: a blow on the podium, another one on the logo. */
const LAST: Tune = { url: outro, key: 84, skip: 0.16, gain: 0.88 };

/** Every noise of the film. The tunes are recordings: nothing here plays a melody over them. */
function score(first: number, last: number): Cue[] {
  const l: Cue[] = [], on = (t: number, f: Cue[1]) => { l.push([t, f]); };
  const every = (a: number, b: number, d: number, f: (t: number, i: number) => void) => { for (let i = 0, t = a; t < b - 0.01; t = a + ++i * d) f(t, i); };
  const slide = (t: number, d: number, f: number, to: number, g: number, type: OscillatorType = 'sine') => on(t, (at, S) => S.tone(f, d, { type, to, g, at }));
  const puffs = (t: number, d: number, f: number, g: number, o: { to?: number; q?: number; type?: BiquadFilterType } = {}) => on(t, (at, S) => S.noise(d, f, { ...o, g, at }));
  const ting = (t: number, g = 0.1) => { for (const [i, d] of [0, 7, 12].entries()) on(t + i * 0.045, (at, S) => S.tone(S.hz((t < LIGHT ? first : last) + d), 0.7, { type: 'triangle', g, at })); };

  // The drop, and the little bead that falls back 0.94 s later, have their own recording.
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

/** The chatter follows the balloons. All impacts use the same recorded splash. */
function commotion(): Cue[] {
  const cues: Cue[] = [];
  for (const [i, { from, to }] of voices.entries()) {
    const pitch = 340 + n2(i, 283) * 290;
    for (let j = 0; j < 5; j++) {
      const t = from + 0.08 + j * 0.14 + 0.05 * n2(i, j);
      if (t + 0.2 >= to) break;
      const f = pitch * (0.82 + 0.48 * n2(i + 10, j));
      cues.push([t, (at, S) => {
        S.tone(f, 0.19, { at, a: 0.032, type: 'triangle', g: 0.056, to: f * (j % 2 ? 0.55 : 2) });
        S.noise(0.2, f * 2, { at, g: 0.09, q: 3, to: f * 3 });
      }]);
    }
  }
  return cues.sort((a, b) => a[0] - b[0]);
}

// Both intro tracks share this gain, including under narration (+30% from 1.0948).
const MUSIC_LEVEL = { intro: 1.42324, ending: 0.7616 };
/** Leave room for diction in the midrange of the backing track. */
const HOLLOW = -5;
/** The drums of the logo, as they were recorded. `STROKE`: when the first one falls, in the recording. `HUSH`: once the four strokes are over, how long the rumble takes to fade. `GASP`: where the recording comes back, for the breath drawn in and the last blow that close the film. */
const BLOWS = 0.5, STROKE = 0.43, STROKES = 0.55, HUSH = 0.6, GASP = 4.2;
const AHEAD = 0.25;

/** The recordings, ready to be played again. */
const shelf = new Map<string, Promise<AudioBuffer>>();
// Four long mono takes already occupy about 65 MB at 44.1 kHz.
const recentIntros = new Set<string>();
function get(url: string, ch: number, rate: number) {
  let b = shelf.get(url);
  if (!b) {
    b = fetch(url).then((r) => {
      if (!r.ok) throw new Error(`${r.status}`);
      return r.arrayBuffer();
    }).then((d) => new OfflineAudioContext(ch, 1, rate).decodeAudioData(d));
    b.catch(() => shelf.delete(url));
    shelf.set(url, b);
  }
  return b;
}

/** Everything that is heard. The film asks it what time it is: the voice cannot wait, so the pictures follow it. */
export class Sound {
  constructor(readonly film: FilmName = 'intro', readonly take?: number, readonly solo = false,
              readonly style: VoiceStyle = 'radio', readonly opening = '') {
    this.cues = solo ? [] : film === 'intro' ? score(TUNE.key, LAST.key) : commotion();
  }
  private cues: Cue[]; private next = 0; private S: Studio | null = null; private zero = 0; private desk: AudioNode[] = []; private voice: AudioBuffer | null = null; private tune: AudioBuffer | null = null; private end: AudioBuffer | null = null; private live = new Set<AudioBufferSourceNode>(); private over = false;
  private drop: AudioBuffer | null = null; private blows: AudioBuffer | null = null;
  private firstLine: AudioBuffer | null = null;
  private review?: MusicReview;
  private scores: (AudioBuffer | null)[] = [];
  private switches: GainNode[] = [];
  /** All candidates share the film clock. A short fade switches just the
   * score, leaving the voice and the splashes playing uninterrupted. */
  switchMusic(index: number) {
    if (!this.S) return;
    const now = this.S.ac.currentTime;
    this.switches.forEach(({ gain }, i) => gain.setTargetAtTime(i === index ? 1 : 0, now, 0.012));
  }
  /** A slow connection can join the shot already in progress. */
  async load(review?: MusicReview) {
    const load = (url: string, channels: number, rate = 32000) => get(url, channels, rate).catch(() => null);
    // Only the audition screen requests individual takes and title swaps.
    const url = !auditions || this.take === undefined
      ? selected[getLang()][this.film]
      : voiceFile(`${this.film}-${takes[this.film].includes(this.take) ? this.take : 1}`, this.style);
    if (this.film === 'intro') {
      recentIntros.delete(url);
      recentIntros.add(url);
      if (recentIntros.size > 4) {
        const oldest = recentIntros.values().next().value!;
        shelf.delete(oldest);
        recentIntros.delete(oldest);
      }
    }
    // Keep the narration at its native rate until the device plays it.
    const voice = load(url, 1, 44100);
    const replace = this.film === 'intro' && openings.includes(this.opening);
    const firstLine = replace ? load(voiceFile('opening-' + this.opening, this.style), 1, 44100) : null;
    if (this.solo) this.voice = await voice;
    else if (this.film === 'ending' && review) {
      this.review = review;
      const [speech, drop, ...music] = await Promise.all([voice, load(splosh, 1), ...review.urls.map(url => load(url, 2))]);
      if (!speech || !drop || music.some(track => !track)) return false;
      this.scores = music;
      if (review.isolated) this.cues = [];
      else { this.voice = speech; this.drop = drop; }
    } else if (this.film === 'ending') {
      [this.voice, this.drop, this.tune] = await Promise.all([voice, load(splosh, 1), load(waltz, 2)]);
    } else {
      [this.voice, this.drop, this.blows, this.tune, this.end] = await Promise.all([
        voice, load(goutte, 2), load(blows, 2), load(TUNE.url, 2), load(LAST.url, 2),
      ]);
    }
    this.firstLine = await firstLine;
    if (this.S && !this.over) this.recordings(this.S.ac.currentTime - this.zero);
    return !!this.review || (!!this.voice && (!replace || !!this.firstLine));
  }
  /** Plays a stretch of a recording, or what is left of it at the moment `t`. */
  private spin(b: AudioBuffer | null, [from, to, start, rise = 0.015, fall = 0.015]: Part, t: number, out: AudioNode, g: number) {
    if (!b || to <= t) return; const S = this.S!, late = Math.max(0, t - from), left = Math.min(to - from, b.duration - start) - late; if (left <= 0) return; const at = this.zero + Math.max(from, t), s = S.ac.createBufferSource(), v = S.ac.createGain(), up = Math.min(rise, left / 2), down = Math.min(fall, left / 2);
    s.buffer = b; s.connect(v); v.connect(out); v.gain.setValueAtTime(0, at); v.gain.linearRampToValueAtTime(g, at + (late ? 0.03 : up)); v.gain.setValueAtTime(g, at + left - down); v.gain.linearRampToValueAtTime(0, at + left); s.start(at, start + late, left + 0.02); this.live.add(s); s.onended = () => this.live.delete(s);
  }
  private recordings(t: number) {
    const { ac, music, sfx } = this.S!;
    const start = this.film === 'ending' ? narration[0][0] : 0;
    // Keep the take at its recorded mix level, independent of the effects compressor.
    if (this.voice && prefs.sound) {
      if (this.firstLine) {
        // Rejoin in the silence after the drop. Never play the original title underneath.
        const at = LINES[0][0], resume = LINES[1][0] - 0.25;
        this.spin(this.firstLine, [at, at + this.firstLine.duration, 0], t, ac.destination, 1);
        this.spin(this.voice, [resume, this.voice.duration, resume], t, ac.destination, 1);
      } else {
        this.spin(this.voice, [start, start + this.voice.duration, 0], t, ac.destination, 1);
      }
    }
    if (this.solo) return;
    if (this.film === 'ending') {
      const drop = this.drop;
      if (drop) {
        const splashAt = (hit: number, gain: number) =>
          this.spin(drop, [hit, hit + drop.duration, 0, 0.002], t, sfx, gain);
        splashAt(0, 1);
        // Same sample, pitch and envelope. Only distance and the size of the
        // group change the gain as the splashes pile up during the pullback.
        for (const [i, { hit }] of arrivals.entries()) {
          const group = arrivals.filter(a => Math.abs(a.hit - hit) < 0.48).length;
          const gain = (i < voices.length ? 0.78 : 0.45) * Math.max(0.13, (19 - hit) / 13);
          splashAt(hit, gain / Math.sqrt(group));
        }
      }
      // The waltz master includes the silence before the woodwinds at 6.82 s.
      // Keep every score on the film clock, even after seeking.
      const dance: Part = [0, LENGTH, 0, 0.02, 0.45];
      if (this.review) {
        this.switches = this.scores.map((track, i) => {
          const out = ac.createGain();
          out.gain.value = this.review!.active === i ? 1 : 0;
          out.connect(music);
          this.spin(track, dance, t, out, 0.95);
          return out;
        });
      } else this.spin(this.tune, dance, t, music, 0.95);
    } else {
      if (this.drop) this.spin(this.drop, [PLOP, PLOP + this.drop.duration, 0, 0.002], t, sfx, 1);
      if (this.blows) for (const part of [[LOGO - STROKE, LOGO + STROKES + HUSH, 0, 0.002, HUSH], [LOGO - STROKE + GASP, END, GASP, 0.4, 0.3]] as Part[]) this.spin(this.blows, part, t, sfx, BLOWS);
      this.spin(this.tune, [PLOP, LIGHT, TUNE.skip, 0.01, 0.02], t, music, TUNE.gain);
      this.spin(this.end, [SHOW - 0.04, END, LAST.skip, 0.01, 0.3], t, music, LAST.gain);
    }
  }
  /** To be called with every picture, with the time the film believes it is. Returns the time it really is. */
  sync(t: number): number {
    if (this.over) return t; if (!this.S) { // sound may only be allowed later: it then joins in where the film is
      const G = studio(); if (!G || G.ac.state !== 'running') return t;
      const now = G.ac.currentTime + 0.03, music = G.ac.createGain(), sfx = G.ac.createGain();
      // Straight to the speaker: the limiter of the game would push the tune down whenever somebody speaks.
      music.gain.value = MUSIC_LEVEL[this.film] * G.music.gain.value;
      sfx.connect(G.sfx); this.desk = [music, sfx];
      if (this.film === 'intro') {
        const hollow = G.ac.createBiquadFilter();
        hollow.type = 'peaking'; hollow.frequency.value = 1700; hollow.Q.value = 0.55; hollow.gain.value = HOLLOW;
        music.connect(hollow); hollow.connect(G.ac.destination); this.desk.push(hollow);
      } else {
        // The closing score has the same level and tone with or without narration.
        music.connect(G.ac.destination);
      }
      this.S = { ...G, music, sfx, tone: (f, d, o) => G.tone(f, d, { out: sfx, ...o }), noise: (d, f, o) => G.noise(d, f, { out: sfx, ...o }) }; this.zero = now - t; while (this.next < this.cues.length && this.cues[this.next][0] < t) this.next++;
      if (this.film === 'intro' && prefs.sound && !this.solo) {
        const from = 0, until = M.over;
        // Leave the voice alone. Lower the backing during the spoken passage,
        // including when the audition starts in the middle of a fade.
        const dip = (param: AudioParam, normal: number, under: number) => {
          const amount = Math.max(0, Math.min(1, (t - from + 0.4) / 0.4, (until + 0.7 - t) / 0.7));
          param.setValueAtTime(normal + (under - normal) * amount, now);
          for (const [time, gain] of [[from - 0.4, normal], [from, under], [until, under], [until + 0.7, normal]]) {
            if (time > t) param.linearRampToValueAtTime(gain, this.zero + time);
          }
        };
        dip(music.gain, music.gain.value, music.gain.value * 0.65);
        dip(sfx.gain, 1, 0.5);
      }
      this.recordings(t);
    }
    const S = this.S, real = S.ac.currentTime - this.zero;
    while (this.next < this.cues.length && this.cues[this.next][0] < real + AHEAD) { const [k, f] = this.cues[this.next++]; if (k > real - 0.1) f(Math.max(S.ac.currentTime, this.zero + k), S); }
    return Math.max(0, real);
  }
  stop() { this.over = true; for (const s of this.live) { try { s.stop(); } catch { /* already over */ } } this.live.clear(); for (const g of this.desk) g.disconnect(); }
}
