// The tune of the Drum Machine, kept in time with the race to the hundredth of a second: walls, tiles and drums strike together.
import { BEAT } from './level';

/** Where each part starts in the file, in seconds, and how many beats it lasts before coming round again: verse, groove, silence, drop, way home, finale, last chords. Printed by scripts/tunes.py. */
const REEL = [[7.76, 32], [22.88, 64], [53, 16], [60.62, 64], [90.74, 32], [124.61, 40], [143.48, 6]];
/** What a circuit plays after its parts, six at most: `FINALE` once somebody is at the Egg, `CHORDS` once the player is through. */
export const FINALE = 7, CHORDS = 8;
/** Where they are in the table above. */
const LAST = 6, END = 7;
/** Beats before the verse, played during the countdown: its drums come in on GO. */
const LEAD = 16;
/** A part waits for the next bar, so that the tune stays a tune. Except the silence, the drops and the ending, too good to wait: the next beat will do. */
const WAIT = [4, 4, 1, 1, 4, 1, 1];
/** Beats skipped at the start of a part. The silence is a long build-up: this way, at a good pace, the drop falls close to its end. The last stretch, on the contrary, has 40 beats of its own before the finale: about the time it takes to reach the Egg. */
const RISE = [0, 0, 4, 0, 0, -40, 0];
/** Seconds: a click hidden at the very start of the file, how long a fade lasts, and how far from the race the tune may stray before it hurries, then before it jumps. */
const CLICK = 0.051, FADE = 0.012, STRAY = 0.015, LOST = 0.09;

export interface Reel { /** To be called with every picture. `t`: clock of the race. `part`: from 1 to 6, then `FINALE` and `CHORDS`. */ tick(t: number, part: number): void; stop(): void }

/** `rung`: called when the last chords are over. */
export function reel(ac: AudioContext, out: AudioNode, tape: AudioBuffer, rung: () => void): Reel {
  const bus = ac.createGain(), rate = tape.sampleRate, d = tape.getChannelData(0); bus.connect(out);
  // Browsers do not all cut the same few milliseconds at the head of an mp3: the click tells where the music really is.
  let top = 0; for (let i = 0; i < 0.2 * rate; i++) if (Math.abs(d[i]) > Math.abs(d[top])) top = i; const shift = top / rate - CLICK;
  /** What is playing: `p` beats into its part at the time `at`. */
  let head: { src: AudioBufferSourceNode; g: GainNode; part: number; at: number; p: number; speed: number } | null = null, clock: number | null = null, seen = 0, stopped = false;
  /** Puts a part on: at the time `at`, it is `p` beats in. */
  const start = (part: number, at: number, p: number) => {
    const [from, beats] = REEL[part - 1], a = from + shift, src = ac.createBufferSource(), g = ac.createGain(); src.buffer = tape; src.loop = part !== END; if (part === END) src.onended = () => { if (!stopped) rung(); }; src.loopStart = a; src.loopEnd = a + beats * BEAT;
    g.gain.setValueAtTime(0, at - FADE); g.gain.linearRampToValueAtTime(1, at); src.connect(g); g.connect(bus); src.start(at - FADE, a + (p < 0 ? p : p % beats) * BEAT - FADE);
    if (head) { head.g.gain.setValueAtTime(1, at - FADE); head.g.gain.linearRampToValueAtTime(0, at); head.src.stop(at + 0.02); } head = { src, g, part, at, p, speed: 1 };
  };
  return {
    tick(t, act) {
      const part = act === FINALE ? LAST : act === CHORDS ? END : act;
      const now = ac.currentTime, raw = t - now; if (clock === null || Math.abs(raw - clock) > 0.12) { clock = raw; seen = 0; } else clock += (raw - clock) * 0.06; if (seen++ < 8) return; // both clocks advance in small jumps
      /** Beat of the race that will be on the screen when a sound played at `x` reaches the ears. */
      const late = Math.min(0.25, ac.outputLatency || 0), race = (x: number) => (x + clock! + late) / BEAT, soon = now + 0.05;
      if (!head) { const b = race(soon); if (b > -LEAD) start(part, soon, b < 0 ? b : b % 4); return; } if (now < head.at) return;
      if (head.part === END) { if (part !== END && now > head.at + REEL[END - 1][1] * BEAT) start(part, soon, race(soon) % 4); return; }
      const p = head.p + ((now - head.at) * head.speed) / BEAT, b = race(now), off = b < 0 && head.part === 1 ? p - b : p - b - Math.round(p - b);
      // Somebody is at the Egg: the finale starts at once, unless the last stretch is about to run into it.
      if (part !== head.part || (act === FINALE && p < -4)) { const w = WAIT[part - 1], next = Math.ceil((p - off + 0.1) / w) * w; start(part, now + (next - p + off) * BEAT, act === FINALE ? 0 : RISE[part - 1]); return; }
      if (Math.abs(off) * BEAT > LOST) { start(part, soon, p - off + 0.05 / BEAT); return; } // after a pause
      const speed = Math.abs(off) * BEAT > STRAY ? 1 - Math.sign(off) * 0.012 : Math.abs(off) * BEAT < 0.004 ? 1 : head.speed; if (speed !== head.speed) { head.p = p; head.at = now; head.speed = head.src.playbackRate.value = speed; }
    },
    stop() { stopped = true; const t = ac.currentTime; bus.gain.setTargetAtTime(0, t, 0.08); try { head?.src.stop(t + 0.6); } catch { /* not started */ } setTimeout(() => bus.disconnect(), 700); },
  };
}
