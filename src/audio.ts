// One recorded tune per world, speeding up with the player. Every effect is synthesised, and so is the Egg's theme.
import { anthem, type Anthem } from './anthem';
import menuTune from './music/cartoon-menu-cue.mp3';
import stampede from './music/starting-line-stampede.mp3';
import toxicMarsh from './music/toxic-marsh-energy.mp3';
import marshRace from './music/marsh-race-mayhem.mp3';
import underwood from './music/enchanted-underwood.mp3';
import midnight from './music/midnight-pursuit.mp3';
import takeoff from './music/d-lydian-takeoff.mp3';

let ac: AudioContext | null = null, master: GainNode, music: GainNode, sfx: GainNode, noiseBuf: AudioBuffer;
let wind: GainNode, windF: BiquadFilterNode;
export const prefs = { music: true, sound: true, haptics: true };

export function unlock() {
  if (!ac) {
    const A = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext; if (!A) return;
    ac = new A();
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5; comp.connect(ac.destination);
    master = ac.createGain(); master.gain.value = 0.85; master.connect(comp);
    music = ac.createGain(); sfx = ac.createGain(); music.connect(master); sfx.connect(master);
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // Air rushing past: silent at rest, howling at full speed.
    const w = ac.createBufferSource(); w.buffer = noiseBuf; w.loop = true; windF = ac.createBiquadFilter(); windF.type = 'bandpass'; windF.Q.value = 0.9; windF.frequency.value = 400; wind = ac.createGain(); wind.gain.value = 0; w.connect(windF); windF.connect(wind); wind.connect(sfx); w.start();
    applyPrefs();
  }
  if (ac.state !== 'running') void ac.resume();
}
/** False while the browser holds the sound back, waiting for a first touch. */
export const awake = () => ac?.state === 'running';
export function applyPrefs() { if (!ac) return; music.gain.value = prefs.music ? 0.42 : 0; sfx.gain.value = prefs.sound ? 0.75 : 0; cue(); }
document.addEventListener('visibilitychange', () => { if (ac) void (document.hidden ? ac.suspend() : ac.resume()); });

const hz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);
function tone(f: number, dur: number, o: { type?: OscillatorType; g?: number; to?: number; at?: number; out?: AudioNode; a?: number } = {}) {
  if (!ac) return; const t = o.at ?? ac.currentTime, n = ac.createOscillator(), g = ac.createGain();
  n.type = o.type ?? 'sine'; n.frequency.setValueAtTime(f, t); if (o.to) n.frequency.exponentialRampToValueAtTime(Math.max(20, o.to), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(o.g ?? 0.2, t + (o.a ?? 0.005)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  n.connect(g); g.connect(o.out ?? sfx); n.start(t); n.stop(t + dur + 0.03);
}
function noise(dur: number, f: number, o: { q?: number; g?: number; to?: number; at?: number; out?: AudioNode; type?: BiquadFilterType } = {}) {
  if (!ac) return; const t = o.at ?? ac.currentTime, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = noiseBuf; s.loop = true; b.type = o.type ?? 'bandpass'; b.Q.value = o.q ?? 1; b.frequency.setValueAtTime(f, t); if (o.to) b.frequency.exponentialRampToValueAtTime(o.to, t + dur);
  g.gain.setValueAtTime(o.g ?? 0.2, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(b); b.connect(g); g.connect(o.out ?? sfx); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
}

// ------------------------------------------------------------------ music
/** Tunes of each world, in stage order. A world with several plays them in turn. */
const TUNES = [[stampede], [toxicMarsh, marshRace], [underwood], [midnight], [takeoff]];
let groove = 0, world: number | null = null, wanted = '', turn = Math.floor(Math.random() * 2);
/** The Egg's own theme, while it is being attacked. */
let hymn: Anthem | null = null;
let deck: { url: string; src: AudioBufferSourceNode; out: GainNode } | null = null;
const shelf = new Map<string, Promise<AudioBuffer>>();

function load(url: string): Promise<AudioBuffer> {
  let b = shelf.get(url); if (b) return b;
  // Decoded audio is heavy on phones: 32 kHz is plenty for them, and only the menu and the latest world are kept.
  for (const k of shelf.keys()) if (k !== menuTune) shelf.delete(k);
  b = fetch(url).then((r) => { if (!r.ok) throw new Error(`music ${r.status}`); return r.arrayBuffer(); }).then((d) => new OfflineAudioContext(2, 1, 32000).decodeAudioData(d));
  shelf.set(url, b); b.catch(() => shelf.delete(url)); return b;
}
/** Puts the wanted tune on, once it is loaded and the browser allows sound. */
function cue() {
  const url = prefs.music ? wanted : '';
  if (ac && deck && deck.url !== url) { const { src, out } = deck, t = ac.currentTime; deck = null; out.gain.setTargetAtTime(0, t, 0.12); src.stop(t + 0.8); }
  if (!url || deck) return;
  load(url).then((buffer) => {
    if (!ac || deck || !prefs.music || wanted !== url) return;
    const src = ac.createBufferSource(), out = ac.createGain(); src.buffer = buffer; src.loop = true; src.connect(out); out.connect(music); src.start(); deck = { url, src, out };
  }, () => { /* offline: the race goes on without music */ });
}
/** -1 is the menu tune, null stops the music. */
export function play(biome: number | null) {
  if (biome === world) return; world = biome; hymn?.stop(); hymn = null;
  const l = biome === null ? [] : TUNES[biome] ?? [menuTune]; wanted = l.length > 1 ? l[turn++ % l.length] : l[0] ?? '';
  setGroove(0); cue();
}
/** The world's tune gives way to the Egg's theme. */
export function boss() { if (world === EGG) return; world = EGG; wanted = ''; cue(); if (ac && prefs.music) hymn = anthem(ac, music); }
const EGG = -9;
export function siege(level: number, rate: number) { hymn?.set(level, rate); }
export function bossCrash() { hymn?.crash(); }
export function bossEnd(won: boolean) { hymn?.end(won); hymn = null; }
export function setGroove(g: number, rush = 0, speed = 0) {
  groove = g; if (!ac) return; const t = ac.currentTime, air = Math.max(0, Math.min(1, (speed - 380) / 650));
  wind.gain.setTargetAtTime(air * air * 0.3, t, 0.15); windF.frequency.setTargetAtTime(350 + air * 1700, t, 0.15);
  // The band gets carried away too: up to 12% faster, and back to earth after a crash.
  deck?.src.playbackRate.setTargetAtTime(1 + 0.035 * Math.min(3.5, rush), t, 0.35);
}

// ------------------------------------------------------------------ effects
let alt = false;
const buzz = (p: number | number[]) => { if (prefs.haptics) try { navigator.vibrate?.(p); } catch { /* not supported */ } };
export const fx = {
  stroke() { alt = !alt; noise(0.08, alt ? 700 : 950, { to: alt ? 1500 : 500, g: 0.1 + groove * 0.06, q: 1.6 }); },
  gene() { [60, 64, 67, 72, 76, 79, 84].forEach((m, i) => tone(hz(m), 0.3, { type: 'triangle', g: 0.2, at: ac ? ac.currentTime + i * 0.06 : 0 })); buzz([20, 30, 40]); },
  ring() { tone(330, 0.25, { type: 'triangle', to: 990, g: 0.2 }); noise(0.3, 900, { to: 4000, g: 0.1 }); },
  hit(had = 0) { if (had > 1) tone(900, 0.5 + had * 0.12, { type: 'sawtooth', to: 70, g: 0.16 }); tone(240, 0.24, { type: 'sawtooth', to: 60, g: 0.32 }); noise(0.2, 500, { g: 0.36 }); buzz([45, 25, 45]); },
  bump() { tone(180, 0.13, { to: 90, g: 0.3 }); buzz(14); },
  touch() { tone(420, 0.06, { to: 260, g: 0.08 }); },
  pop() { tone(520, 0.1, { type: 'square', to: 1100, g: 0.13 }); noise(0.09, 2400, { g: 0.2 }); buzz(10); },
  dash() { noise(0.36, 500, { to: 3600, g: 0.36, q: 0.8 }); tone(180, 0.3, { type: 'sawtooth', to: 720, g: 0.12 }); buzz(24); },
  spin() { for (let i = 0; i < 4; i++) tone(420 + i * 130, 0.12, { type: 'triangle', to: 760 + i * 130, g: 0.15, at: ac ? ac.currentTime + i * 0.065 : 0 }); buzz(18); },
  slap() { noise(0.16, 1400, { to: 280, g: 0.5 }); tone(320, 0.13, { type: 'square', to: 100, g: 0.17 }); buzz(26); },
  power(p: string) {
    const T = ac ? ac.currentTime : 0;
    if (p === 'octo') noise(0.6, 1600, { to: 180, g: 0.42 }); else if (p === 'frog') tone(150, 0.45, { type: 'square', to: 1300, g: 0.17 });
    else if (p === 'hen') [0, 0.1, 0.2].forEach((d, i) => tone(700 + i * 210, 0.09, { type: 'sawtooth', to: 500 + i * 300, g: 0.15, at: T + d }));
    else if (p === 'cactus') for (let i = 0; i < 5; i++) noise(0.06, 3300, { g: 0.26, at: T + i * 0.028 }); else if (p === 'eel') { noise(0.4, 4200, { to: 700, g: 0.4 }); tone(1500, 0.3, { type: 'sawtooth', to: 90, g: 0.2 }); }
    else if (p === 'tardi') [48, 55, 60].forEach((m) => tone(hz(m), 0.6, { type: 'square', g: 0.09 })); else [76, 72, 79].forEach((m, i) => tone(hz(m), 0.2, { type: 'triangle', g: 0.2, at: T + i * 0.1 }));
    buzz([20, 20, 30]);
  },
  /** Each ricochet of a chain rings one step higher. */
  strike(n: number) { const m = 64 + [0, 2, 4, 7, 9][(n - 1) % 5] + 12 * Math.floor((n - 1) / 5); tone(150, 0.14, { to: 50, g: 0.5 }); noise(0.1, 2600, { g: 0.3 }); [0, 7, 12].forEach((d, i) => tone(hz(m + d), 0.2, { type: 'square', g: 0.12, at: ac ? ac.currentTime + i * 0.035 : 0 })); buzz([22, 12, 14]); },
  letter(n: number) { [0, 4, 7, 12].forEach((d, i) => tone(hz(65 + n * 2 + d), 0.34, { type: 'triangle', g: 0.24, at: ac ? ac.currentTime + i * 0.05 : 0 })); tone(hz(89 + n * 2), 0.5, { g: 0.12, at: ac ? ac.currentTime + 0.2 : 0 }); noise(0.35, 2500, { to: 7000, g: 0.14 }); buzz([18, 20, 26]); },
  sequence() { [60, 64, 67, 72, 76, 79, 84, 88].forEach((m, i) => { const at = ac ? ac.currentTime + i * 0.055 : 0; tone(hz(m), 0.5, { type: 'sawtooth', g: 0.12, at }); tone(hz(m + 12), 0.4, { type: 'triangle', g: 0.16, at }); }); tone(90, 0.8, { to: 40, g: 0.55 }); noise(0.7, 500, { to: 6000, g: 0.26 }); buzz([40, 30, 40, 30, 120]); },
  brake() { tone(1250, 0.2, { type: 'triangle', to: 480, g: 0.12 }); noise(0.24, 2600, { to: 700, g: 0.2, q: 2.5 }); buzz(12); },
  stretch() { [67, 67, 67, 72].forEach((m, i) => { const at = ac ? ac.currentTime + i * 0.11 : 0; tone(hz(m), i === 3 ? 0.5 : 0.09, { type: 'square', g: 0.13, at }); tone(hz(m - 12), i === 3 ? 0.5 : 0.09, { type: 'sawtooth', g: 0.09, at }); }); buzz([20, 40, 20, 40, 60]); },
  near() { tone(1300, 0.07, { g: 0.09, to: 1800 }); },
  perfect() { [84, 91].forEach((m, i) => tone(hz(m), 0.16, { type: 'triangle', g: 0.18, at: ac ? ac.currentTime + i * 0.06 : 0 })); },
  transe() { [60, 67, 72, 79].forEach((m, i) => tone(hz(m), 0.35, { type: 'sawtooth', g: 0.09, at: ac ? ac.currentTime + i * 0.04 : 0 })); buzz([10, 20, 10, 20, 30]); },
  shield() { tone(880, 0.2, { type: 'triangle', to: 440, g: 0.2 }); noise(0.12, 3000, { g: 0.14 }); },
  goo() { tone(160, 0.2, { to: 70, g: 0.2, type: 'triangle' }); noise(0.18, 350, { g: 0.2, q: 3 }); },
  count(go: boolean) { tone(go ? 880 : 440, go ? 0.45 : 0.16, { type: 'square', g: 0.16 }); buzz(go ? 40 : 10); },
  /** One blow against the shell: duller on the outside, sharper as it gives way. */
  dig(f: number, rate: number) { const h = Math.min(1, rate / 10); tone(150 + f * 120 + h * 60, 0.08, { to: 60, g: 0.22 + h * 0.12 }); noise(0.05, 700 + f * 1900, { g: 0.12 + h * 0.12, q: 2.2 }); buzz(rate > 7 ? 12 : 7); },
  siren() { for (let i = 0; i < 3; i++) { const at = ac ? ac.currentTime + i * 0.52 : 0; tone(330, 0.46, { type: 'sawtooth', to: 740, g: 0.13, at }); tone(334, 0.46, { type: 'square', to: 748, g: 0.06, at }); } buzz([90, 60, 90, 60, 90]); },
  /** Nose first into the biggest cell of the body. */
  impact() { tone(120, 0.7, { to: 28, g: 0.8 }); noise(0.5, 900, { to: 120, g: 0.6, q: 0.6 }); tone(300, 0.35, { type: 'triangle', to: 90, g: 0.3 }); buzz([80, 30, 40]); },
  layer(n: number) { noise(0.55, 2600, { to: 300, g: 0.6, q: 0.5 }); tone(140, 0.6, { to: 32, g: 0.8 }); for (let i = 0; i < 7; i++) noise(0.05, 2200 + Math.random() * 4200, { g: 0.24, q: 6, at: ac ? ac.currentTime + 0.05 + i * 0.05 : 0 }); [0, 7, 12].forEach((d, i) => tone(hz(71 + n * 5 + d), 0.4, { type: 'square', g: 0.1, at: ac ? ac.currentTime + 0.06 + i * 0.06 : 0 })); buzz([70, 30, 110]); },
  inhale() { noise(1.35, 260, { to: 2600, g: 0.3, q: 2.4 }); tone(110, 1.3, { type: 'triangle', to: 420, g: 0.1, a: 0.4 }); },
  blow() { noise(1.8, 1900, { to: 240, g: 0.62, q: 0.6 }); tone(170, 1.5, { type: 'sawtooth', to: 62, g: 0.13, a: 0.08 }); buzz([20, 10, 20, 10, 20, 10, 60]); },
  through() { [71, 66].forEach((m, i) => tone(hz(m), 0.2, { type: 'square', g: 0.1, at: ac ? ac.currentTime + i * 0.1 : 0 })); noise(0.2, 1400, { to: 400, g: 0.2 }); },
  win() { noise(1.2, 700, { to: 6500, g: 0.4, q: 0.5 }); tone(90, 0.9, { to: 34, g: 0.7 }); [59, 63, 66, 71, 66, 71, 75, 83].forEach((m, i) => tone(hz(m), 0.26, { type: 'square', g: 0.12, at: ac ? ac.currentTime + i * 0.09 : 0 })); buzz([30, 30, 30, 30, 80]); },
  lose() { [60, 59, 58, 53].forEach((m, i) => tone(hz(m), 0.4, { type: 'triangle', g: 0.2, at: ac ? ac.currentTime + i * 0.2 : 0 })); },
  ui() { tone(520, 0.07, { type: 'triangle', to: 700, g: 0.14 }); },
  baby(n: number) { const m = 76 + [0, 2, 4, 7, 9, 12, 14, 16, 19, 21][Math.min(9, n - 1)]; tone(hz(m), 0.1, { type: 'triangle', to: hz(m + 3), g: 0.17 }); tone(hz(m + 12), 0.08, { g: 0.07, at: ac ? ac.currentTime + 0.05 : 0 }); buzz(8); },
  scatter() { [88, 83, 79, 74, 71].forEach((m, i) => tone(hz(m), 0.09, { type: 'triangle', to: hz(m + 5), g: 0.12, at: ac ? ac.currentTime + 0.05 + i * 0.05 : 0 })); },
  /** Another hand of cards. */
  shuffle() { noise(0.12, 1500, { to: 3800, g: 0.32, q: 0.8 }); tone(260, 0.09, { type: 'square', to: 520, g: 0.13 }); buzz(12); },
  /** Paper torn off, then a little fanfare. */
  gift() { const T = ac ? ac.currentTime : 0; noise(0.14, 2400, { to: 5200, g: 0.3 }); [72, 76, 79, 84].forEach((m, i) => tone(hz(m), i === 3 ? 0.3 : 0.08, { type: 'square', g: 0.12, at: T + 0.04 + i * 0.05 })); buzz([14, 12, 26]); },
  /** A power set free. */
  unleash() { const T = ac ? ac.currentTime : 0; noise(0.4, 600, { to: 5200, g: 0.4, q: 0.7 }); tone(110, 0.3, { to: 44, g: 0.5 }); [67, 74, 79, 86].forEach((m, i) => tone(hz(m), 0.2, { type: 'sawtooth', g: 0.1, at: T + i * 0.035 })); buzz([30, 15, 45]); },
  /** Letting go of the spring: lighter than a dash. */
  relaunch() { noise(0.24, 700, { to: 2800, g: 0.22, q: 0.9 }); tone(260, 0.2, { type: 'triangle', to: 620, g: 0.13 }); buzz(14); },
  toot(n: number, me: boolean) { const g = me ? 0.3 : 0.08; tone(118 - n * 12, 0.34 + n * 0.05, { type: 'sawtooth', to: 62 + n * 9, g }); noise(0.3, 240, { to: 130, g: g * 1.1, q: 5 }); if (me) buzz([18, 8, 18, 8, 30]); },
  quack(me: boolean) { const T = ac ? ac.currentTime : 0, g = me ? 0.2 : 0.05; for (const d of [0, 0.11]) tone(520, 0.09, { type: 'sawtooth', to: 330, g, at: T + d }); if (me) buzz(16); },
  boing(n: number, me: boolean) { const g = me ? 0.28 : 0.07; tone(150 + n * 40, 0.42, { type: 'triangle', to: 720 + n * 120, g }); tone(90, 0.12, { to: 50, g }); if (me) buzz(22); },
  honk() { const T = ac ? ac.currentTime : 0; for (const [d, l] of [[0, 0.12], [0.16, 0.34]]) for (const f of [233, 294, 349]) tone(f, l, { type: 'sawtooth', to: f * 0.985, g: 0.1, at: T + d }); buzz([30, 20, 60]); },
  tick(f: number) { tone(hz(72 + Math.round(f * 19)), 0.07, { type: 'square', g: 0.07 }); },
  pipe() { noise(0.7, 260, { to: 3400, g: 0.42, q: 1.4 }); tone(90, 0.6, { type: 'sawtooth', to: 620, g: 0.14 }); buzz([30, 20, 60]); },
  pipeout() { tone(140, 0.18, { to: 50, g: 0.5 }); noise(0.34, 3200, { to: 500, g: 0.36 }); buzz(40); },
  surf() { noise(0.9, 500, { to: 2600, g: 0.34, q: 0.7 }); [67, 71, 74, 79].forEach((m, i) => tone(hz(m), 0.26, { type: 'triangle', g: 0.16, at: ac ? ac.currentTime + i * 0.07 : 0 })); buzz([20, 20, 40]); },
  splash() { noise(0.5, 1800, { to: 260, g: 0.36, q: 0.8 }); tone(260, 0.3, { to: 90, g: 0.14 }); },
  burst() { noise(0.3, 900, { to: 5200, g: 0.5, q: 0.6 }); tone(110, 0.3, { to: 45, g: 0.5 }); [72, 79, 84, 91].forEach((m, i) => tone(hz(m), 0.26, { type: 'square', g: 0.1, at: ac ? ac.currentTime + 0.05 + i * 0.05 : 0 })); buzz([50, 20, 30]); },
  bumper(me: boolean) { const g = me ? 0.26 : 0.07; tone(200, 0.22, { type: 'triangle', to: 720, g }); tone(400, 0.12, { type: 'square', to: 1200, g: g * 0.4 }); if (me) buzz(20); },
  whirl() { tone(300, 0.5, { type: 'triangle', to: 900, g: 0.14 }); noise(0.5, 700, { to: 2400, g: 0.16, q: 4 }); },
  roll() { noise(0.8, 160, { to: 90, g: 0.5, q: 2 }); tone(70, 0.6, { type: 'sawtooth', to: 48, g: 0.14 }); buzz([15, 15, 15, 15, 15]); },
  gust(dir: number) { noise(1.6, dir > 0 ? 500 : 700, { to: dir > 0 ? 1500 : 1900, g: 0.22, q: 1.2 }); },
  graft() { noise(0.4, 300, { to: 2600, g: 0.24, q: 3 }); [55, 62, 67, 74].forEach((m, i) => tone(hz(m), 0.3, { type: 'triangle', g: 0.19, at: ac ? ac.currentTime + 0.1 + i * 0.07 : 0 })); buzz([15, 30, 50]); },
};
