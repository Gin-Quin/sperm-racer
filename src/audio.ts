// One recorded tune per world, speeding up with the player, one per circuit, following the track down to its own ending, and one per Egg, following the fight. Every effect is synthesised.
import { CHORDS, FINALE, reel, type Reel } from './beat';
import menuTune from './music/cartoon-menu-cue.mp3';
import stampede from './music/starting-line-stampede.mp3';
import toxicMarsh from './music/toxic-marsh-energy.mp3';
import marshRace from './music/marsh-race-mayhem.mp3';
import underwood from './music/enchanted-underwood.mp3';
import midnight from './music/midnight-pursuit.mp3';
import takeoff from './music/d-lydian-takeoff.mp3';
import finalBoss from './music/final-boss.mp3';
import angryChase from './music/angry-egg-chase.mp3';
import angryChase2 from './music/angry-egg-chase-2.mp3';
import finalHour from './music/the-final-hour.mp3';
import finalHour2 from './music/the-final-hour-2.mp3';
import flyingCircus from './music/flying-circus.mp3';
import ringRoad from './music/ring-road.mp3';
import josiane from './music/josiane.mp3';
import belly from './music/josiane-belly.mp3';
import drumMachine from './music/drum-machine.mp3';
import hallOfMirrors from './music/hall-of-mirrors.mp3';
import { STORY_SCENES, STORY_SCORES, type Tune, type BossTune, type Scene, type Finale, type Score } from './music/story';

let ac: AudioContext | null = null, master: GainNode, music: GainNode, veil: BiquadFilterNode, sfx: GainNode, noiseBuf: AudioBuffer;
let wind: GainNode, windF: BiquadFilterNode;
export const prefs = { music: true, sound: true, haptics: true };

export function unlock() {
  if (!ac) {
    const A = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext; if (!A) return;
    ac = new A();
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5; comp.connect(ac.destination);
    master = ac.createGain(); master.gain.value = 0.85; master.connect(comp);
    music = ac.createGain(); sfx = ac.createGain(); music.connect(master); sfx.connect(master);
    veil = ac.createBiquadFilter(); veil.type = 'lowpass'; veil.frequency.value = CLEAR; veil.connect(music);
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

/** For whoever writes a score of its own (the opening film): the two buses and the two instruments. Null before the first touch. */
export interface Studio { ac: AudioContext; music: GainNode; sfx: AudioNode; hz: typeof hz; tone: typeof tone; noise: typeof noise }
export const studio = (): Studio | null => ac && { ac, music, sfx, hz, tone, noise };

// ------------------------------------------------------------------ music
/** Tunes of each world, in stage order. A world with several plays them in turn. */
const TUNES = [[stampede], [toxicMarsh, marshRace], [underwood], [midnight], [takeoff]];
/** The tune of a circuit leaps along with the track (`tune` in tracks.ts): for each part, where to in the file. Then it plays on, into the finale. `loop`: bars that come round again instead. `soft`: without a crash of cymbals. */
const scenes = (url: string, ...at: number[]): Scene[] => at.map((a) => ({ url, at: a }));
/** Josiane: something stirs, she hunts, lights out, inside her, the burp, and the last hunt. */
const [stir, hunt, dark, burp, last] = scenes(josiane, 6.857, 20.19, 80.19, 46.857, 53.523);
/** The world played by the drum machine: that tune alone keeps in time with the race. Its parts are in beat.ts. */
const DRUMS = 8;
const SCENES: Record<Tune, Scene[]> = {
  ...STORY_SCENES,
  5: scenes(flyingCircus, 0, 58.365),
  6: scenes(ringRoad, 0, 84.928),
  7: [stir, hunt, { ...dark, soft: true }, { url: belly, at: 0.177, loop: [0.177, 26.657], soft: true }, burp, last],
  9: scenes(hallOfMirrors, 0, 65.84, 87.85),
};
/** How the tune of a circuit ends: no Egg has a theme of its own there. `loop`: the last section, played from the moment somebody reaches the Egg, unless the tune got there first; it comes round again for as long as the fight takes. `end`: the last chords, kept for the finish. `key` as below. */
const FINALES: Record<number, Finale> = {
  5: { url: flyingCircus, loop: [120.687, 139.887], end: 140.077, key: -2 },
  6: { url: ringRoad, loop: [132.332, 152.702], end: 152.892, key: -6 },
  7: { url: josiane, loop: [96.857, 130.19], end: 130.38, key: 3 },
  [DRUMS]: { url: drumMachine, loop: [0, 0], end: 0, key: 4 },
  9: { url: hallOfMirrors, loop: [118.537, 131.153], end: 131.343, key: 0 },
};
/** Less than this many seconds before the finale, the tune is left to get there by itself. */
const CLOSE = 1.2;
let groove = 0, world: Tune | null = null, wanted = '', turn = Math.floor(Math.random() * 2);
/** The tune of one Egg. Times are seconds in the file: where the music leaps to when the nose hits the shell, then when the first and the second layer give way; the bars that come round again for as long as it takes; the last chords, kept for the finish. `key` is in semitones from B, for the jingles played on top. */
const SCORES: Record<BossTune, Score> = {
  ...STORY_SCORES,
  circus: FINALES[5],
  josiane: FINALES[7],
  mirrors: { ...FINALES[9], start: SCENES[9][2].at },
  plain: { url: finalBoss, at: [11.688, 18.09, 24.488], loop: [11.688, 30.888], end: 31.078, key: 5 },
  spots: { url: angryChase2, at: [5.247, 20.902, 31.331], loop: [20.902, 41.75], end: 41.94, key: 0 },
  urchin: { url: angryChase, at: [6.18, 21.71, 34.222], loop: [21.74, 37.408], end: 37.598, key: 5 },
  jar: { url: finalHour, at: [6.364, 18.674, 37.136], loop: [37.136, 55.595], end: 55.785, key: 3 },
  guard: { url: finalHour2, at: [6.905, 20.294, 26.915], loop: [20.294, 33.555], end: 33.745, key: -4 },
};
/** The Egg waiting at the end of this race. `act`: how far the fight has gone, 0 on the way, then one act per layer, and the finish; on a circuit, the part being played, or 0, then `FINALE` and `CHORDS`. `push`: how much faster the band of a circuit plays during the fight, or 0. */
let planned: Score | null = null, score: Score | null = null, act = 0, tempo = 1, pace = 1, push = 0, won = true, hushed = false;
const EGG = -9, FINISH = 4, CLEAR = 20000, MUFFLED = 260, FAINT = 0.35;
let drum: Reel | null = null;
/** `pos`: where the tune is in its file, at the time `seen`, playing at `rate`. */
let deck: { url: string; act: number; src: AudioBufferSourceNode; out: GainNode; loop?: [number, number]; pos: number; seen: number; rate: number } | null = null;
/** The last chords of a circuit or chapter are ringing: nothing else starts before they are over, then `next` does. */
let ringing = false, next: (() => void) | null = null;
function rung() { ringing = false; const f = next; next = null; f?.(); }
const shelf = new Map<string, Promise<AudioBuffer>>(), here = (): Scene[] | undefined => SCENES[world ?? -1], finale = (): Finale | undefined => typeof world === 'number' ? FINALES[world] : undefined;

function load(url: string): Promise<AudioBuffer> {
  let b = shelf.get(url); if (b) return b;
  // Decoded audio is heavy on phones: 32 kHz is plenty for them, and only the menu, the latest world and its Egg are kept.
  for (const k of shelf.keys()) if (k !== menuTune && k !== wanted && k !== planned?.url && !here()?.some((s) => s.url === k)) shelf.delete(k);
  b = fetch(url).then((r) => { if (!r.ok) throw new Error(`music ${r.status}`); return r.arrayBuffer(); }).then((d) => new OfflineAudioContext(2, 1, 32000).decodeAudioData(d));
  shelf.set(url, b); b.catch(() => shelf.delete(url)); return b;
}
function lift(fade: number) { if (!ac || !deck) return; const { src, out } = deck, t = ac.currentTime; deck = null; out.gain.setTargetAtTime(0, t, fade); src.stop(t + fade * 7); }
function silence() { drum?.stop(); drum = null; }
/** Puts a tune on, from the top. The Egg's starts wherever the fight is, a circuit's wherever the race is, and they go round their own bars. */
function drop(buffer: AudioBuffer) {
  if (!ac) return;
  if (world === DRUMS) { lift(0.12); silence(); drum = reel(ac, veil, buffer, rung); return; }
  const S = world === EGG ? score : null, C = spot(), src = ac.createBufferSource(), out = ac.createGain(), t = ac.currentTime;
  const ending = S ? act === FINISH : C && act === CHORDS, loop = S?.loop ?? C?.loop;
  lift((S && act) || (C && act > 1 && !C.soft) ? 0.015 : 0.12);
  src.buffer = buffer; src.loop = !ending && (!!loop || !C);
  if (loop) [src.loopStart, src.loopEnd] = loop;
  src.connect(out); out.connect(S || C ? veil : music);
  const gain = (S || C) && hushed ? FAINT : 1;
  let at = C?.at ?? 0;
  if (S) at = ending ? S.end : S.at ? [0, ...S.at][act] : S.start ?? S.loop[0];
  if (at) { // ease in jumps into the middle of a recording
    out.gain.setValueAtTime(0, t); out.gain.linearRampToValueAtTime(gain, t + (C?.soft ? 0.12 : 0.006));
  } else out.gain.value = gain;
  if (S || C) src.playbackRate.value = S ? tempo : pace;
  if (ending) {
    src.playbackRate.setTargetAtTime(won ? 1 : 0.7, t, won ? 0.2 : 0.9);
    src.onended = () => { if (deck?.src !== src) return; deck = null; rung(); };
  }
  src.start(t, at); deck = { url: wanted, act, src, out, loop: C?.loop, pos: at, seen: t, rate: pace };
}
/** Story parts carry their own loop. On a circuit they lead into its finale. */
function spot(): Scene | undefined {
  const F = finale();
  if (F && act === CHORDS) return { url: F.url, at: F.end };
  if (F && act === FINALE) return { url: F.url, at: F.loop[0], loop: F.loop };
  const s = here()?.[Math.max(1, act) - 1];
  return s && F && !s.loop ? { ...s, loop: F.loop } : s;
}
/** Puts the wanted tune on, once it is loaded and the browser allows sound. With `hold`, the one before goes on until then. */
function cue(hold = false) {
  const url = prefs.music ? wanted : '';
  // A menu fetch started before a quick rematch can resolve during its victory chord.
  const waiting = () => world === -1 && ringing;
  if (url && waiting()) return;
  if (deck && deck.url !== url && !hold) lift(0.12);
  if (!url) { silence(); if (ringing) rung(); return; }
  const idle = () => prefs.music && !waiting() && wanted === url && deck?.url !== url && !drum && (!here() || (act > 0 && act < CHORDS));
  if (deck?.url !== url) load(url).then((buffer) => { if (idle()) drop(buffer); }, () => { /* offline: the race goes on without music */ });
}
/** -1 is the menu tune, null stops the music. */
export function play(biome: Tune | null) {
  if (biome === world) { // back to a circuit where others are still fighting, once the last chords are over
    const again = () => { if (world === biome && act === CHORDS) skip(FINALE); }; if (act === CHORDS && !next) { if (ringing) next = again; else again(); } return;
  }
  const wait = biome === -1 && ringing; world = biome; act = 0; push = 0; if (wait) { const f = next = () => { silence(); cue(); }; setTimeout(() => { if (next === f) rung(); }, 11000); } else { ringing = false; next = null; silence(); } hush(false);
  const c = here(), tracks = typeof biome === 'number' ? TUNES[biome] : undefined;
  if (biome === null) wanted = '';
  else if (biome === DRUMS) wanted = drumMachine;
  else if (tracks) wanted = tracks.length > 1 ? tracks[turn++ % tracks.length] : tracks[0];
  else wanted = c?.[0].url ?? menuTune;
  setGroove(0); if (!wait) cue(); if (c && prefs.music) load(wanted).then(() => { if (here() === c) for (const s of c) load(s.url).catch(() => { /* asked for again in time */ }); }, () => { /* offline */ });
}
/** The music dies away over `s` seconds, and nothing comes after it until somebody asks for a tune. */
export function fade(s = 2) { world = null; wanted = ''; act = 0; push = 0; ringing = false; next = null; lift(s / 4); silence(); }
/** To be called with every picture: `t` is the clock of the race, `part` the one its track has reached, `reached` whether somebody is already at the Egg. */
export function beat(t: number, part: number, reached: boolean) {
  const F = finale();
  if (!F && !here()) return;
  if (act < FINALE) { if (F && reached) arrive(F); else if (part !== act) skip(part); }
  if (ac?.state === 'running') drum?.tick(t, act); if (!ac || !deck || deck.act === CHORDS) return;
  // Track the playhead so that arriving near the finale lets the recording play on.
  const d = deck, now = ac.currentTime, dt = now - d.seen; d.seen = now; d.pos += dt * d.rate; if (d.loop) while (d.pos >= d.loop[1]) d.pos -= d.loop[1] - d.loop[0];
  d.rate += (pace - d.rate) * (1 - Math.exp(-dt / 0.35)); d.src.playbackRate.value = d.rate;
}
/** Somebody has reached the Egg: straight to the finale, unless the tune is already there. */
function arrive(F: Finale) { if (deck && deck.url === F.url && deck.pos > F.loop[0] - CLOSE) { act = deck.act = FINALE; return; } skip(FINALE); }
/** On the very spot: the tune of a circuit leaps to the bars that go with what happens there. */
function skip(to: number) {
  const first = !act, mine = world; act = to;
  if (world === DRUMS) { ringing = to === CHORDS && !!drum; return; }
  const c = spot(); if (!c) return;
  wanted = c.url; if (!prefs.music) return;
  if (!first && !c.soft) crash();
  ringing = to === CHORDS && !!deck;
  load(c.url).then((buffer) => { if (prefs.music && world === mine && act === to && (deck?.url !== c.url || deck.act !== to)) drop(buffer); }, () => { if (ringing) rung(); /* offline */ });
}
/** Load a mid-course fight without displacing the final Egg from the cache. */
export function prepareBoss(kind: BossTune) {
  if (prefs.music) load(SCORES[kind].url).catch(() => { /* asked for again at the alarm */ });
}
/** Fetch the Egg's theme after the race music. */
export function egg(kind: BossTune | null) {
  planned = kind && SCORES[kind];
  if (!kind) return;
  const mine = planned;
  setTimeout(() => {
    if (planned !== mine || !prefs.music) return;
    const ready = () => { if (planned === mine) prepareBoss(kind); };
    if (wanted) load(wanted).then(ready, ready); else ready();
  });
}
/** The alarm: the world's tune gives way to the Egg's, or a mid-course fight. */
export function boss(kind?: BossTune) {
  if (world === EGG) return;
  score = kind ? SCORES[kind] : planned;
  if (!score) return;
  world = EGG; act = 0; tempo = 1; silence(); hush(false); wanted = score.url; cue(true);
}
const crash = () => noise(1.3, 3600, { type: 'highpass', g: 0.3, out: music });
/** The fight has moved on: the tune leaps straight to the bars that go with it, on the very blow. */
function leap(to: number) {
  act = to;
  // A borrowed circuit ending runs continuously across all three layers.
  if (!prefs.music || !score || (!score.at && to !== FINISH)) return;
  crash(); const { url } = score;
  load(url).then((buffer) => { if (prefs.music && world === EGG && wanted === url && act === to && (deck?.url !== url || deck.act !== to)) drop(buffer); }, () => { if (world === EGG && act === FINISH && wanted === url) rung(); });
}
export function hush(on: boolean) { if (on === hushed || !ac) return; hushed = on; const t = ac.currentTime, k = on ? 0.03 : 0.05; veil.frequency.setTargetAtTime(on ? MUFFLED : CLEAR, t, k); deck?.out.gain.setTargetAtTime(on ? FAINT : 1, t, k); }
/** To be called with every picture of the fight. `layer`: -1 on the way, then 0 to 2. `rate`: strokes per second. `quiet`: everybody holds their breath. */
export function siege(layer: number, rate: number, quiet: boolean) {
  if (finale() && act < CHORDS) { if (layer >= 0 || push) hush(layer >= 0 && quiet); push = layer < 0 ? 0 : 1.02 + 0.005 * Math.min(12, rate); return; } // a circuit plays its finale to the end
  if (world !== EGG || !ac || act === FINISH) return; if (layer + 1 > act) leap(layer + 1); hush(quiet);
  if (act) deck?.src.playbackRate.setTargetAtTime(tempo = 1 + 0.025 * (act - 1) + 0.005 * Math.min(12, rate), ac.currentTime, 0.4);
}
/** Through the shell: the last chords, slowing down for whoever comes too late. */
export function bossEnd(podium: boolean, story = false) {
  won = podium;
  if (finale()) { push = 0; hush(false); skip(CHORDS); }
  if (world !== EGG) return;
  hush(false); ringing = story && prefs.music && deck?.url === wanted; leap(FINISH);
}
export function setGroove(g: number, rush = 0, speed = 0) {
  groove = g; if (!ac) return; const t = ac.currentTime;
  const air = world === 'arrows' ? 0 : Math.max(0, Math.min(1, (speed - 380) / 650));
  wind.gain.setTargetAtTime(air * air * 0.3, t, 0.15); windF.frequency.setTargetAtTime(350 + air * 1700, t, 0.15);
  // The band gets carried away too: up to 12% faster, and back to earth after a crash.
  pace = push || 1 + 0.035 * Math.min(3.5, rush); if (world !== EGG && !here() && !finale() && !ringing) deck?.src.playbackRate.setTargetAtTime(pace, t, 0.35);
}

/** In the white sky the swimmer's actual airspeed replaces the ground rush.
 * beat() smooths the playback rate, so pitch and tempo rise together. */
export function flightSpeed(metresPerSecond: number) {
  if (world === 'arrows') pace = 1.14 + 0.22 * Math.max(0, Math.min(1, (metresPerSecond - 95) / 125));
}

// ------------------------------------------------------------------ effects
let alt = false;
/** Jingles of the fight are played in the key of its tune. */
const key = () => (world === EGG && score ? score.key : finale()?.key ?? 0);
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
  /** The bubble gives way: a pop, then splinters that ring on their way down. */
  unshield(me: boolean) { const g = me ? 1 : 0.35; tone(620, 0.12, { type: 'square', to: 1500, g: 0.15 * g }); noise(0.2, 4200, { g: 0.4 * g, q: 0.8, type: 'highpass' }); [96, 91, 88, 84, 79].forEach((m, i) => tone(hz(m), 0.2, { type: 'triangle', g: 0.13 * g, at: ac ? ac.currentTime + 0.03 + i * 0.045 : 0 })); if (me) buzz([30, 20, 15]); },
  goo() { tone(160, 0.2, { to: 70, g: 0.2, type: 'triangle' }); noise(0.18, 350, { g: 0.2, q: 3 }); },
  count(go: boolean) { tone(go ? 880 : 440, go ? 0.45 : 0.16, { type: 'square', g: 0.16 }); buzz(go ? 40 : 10); },
  /** One blow against the shell: duller on the outside, sharper as it gives way. */
  dig(f: number, rate: number) { const h = Math.min(1, rate / 10); tone(150 + f * 120 + h * 60, 0.08, { to: 60, g: 0.22 + h * 0.12 }); noise(0.05, 700 + f * 1900, { g: 0.12 + h * 0.12, q: 2.2 }); buzz(rate > 7 ? 12 : 7); },
  siren() { for (let i = 0; i < 3; i++) { const at = ac ? ac.currentTime + i * 0.52 : 0; tone(330, 0.46, { type: 'sawtooth', to: 740, g: 0.13, at }); tone(334, 0.46, { type: 'square', to: 748, g: 0.06, at }); } buzz([90, 60, 90, 60, 90]); },
  /** Nose first into the biggest cell of the body. */
  impact() { tone(120, 0.7, { to: 28, g: 0.8 }); noise(0.5, 900, { to: 120, g: 0.6, q: 0.6 }); tone(300, 0.35, { type: 'triangle', to: 90, g: 0.3 }); buzz([80, 30, 40]); },
  layer(n: number) { noise(0.55, 2600, { to: 300, g: 0.6, q: 0.5 }); tone(140, 0.6, { to: 32, g: 0.8 }); for (let i = 0; i < 7; i++) noise(0.05, 2200 + Math.random() * 4200, { g: 0.24, q: 6, at: ac ? ac.currentTime + 0.05 + i * 0.05 : 0 }); [0, 7, 12].forEach((d, i) => tone(hz(71 + key() + n * 5 + d), 0.4, { type: 'square', g: 0.1, at: ac ? ac.currentTime + 0.06 + i * 0.06 : 0 })); buzz([70, 30, 110]); },
  inhale() { noise(1.35, 260, { to: 2600, g: 0.3, q: 2.4 }); tone(110, 1.3, { type: 'triangle', to: 420, g: 0.1, a: 0.4 }); },
  blow() { noise(1.8, 1900, { to: 240, g: 0.62, q: 0.6 }); tone(170, 1.5, { type: 'sawtooth', to: 62, g: 0.13, a: 0.08 }); buzz([20, 10, 20, 10, 20, 10, 60]); },
  /** A picket line has seen somebody coming: two blasts of a whistle. */
  whistle() { for (const d of [0, 0.17]) { const at = ac ? ac.currentTime + d : 0; tone(2150, d ? 0.26 : 0.11, { type: 'square', to: 2050, g: 0.07, at }); tone(2240, d ? 0.26 : 0.11, { type: 'triangle', to: 2320, g: 0.09, at }); } buzz([12, 40, 24]); },
  /** The Egg is up to something. */
  menace(k: string) { const T = ac ? ac.currentTime : 0; if (k === 'guard') { tone(hz(76), 0.3, { type: 'triangle', g: 0.24 }); return; } if (k === 'jar') { noise(0.4, 900, { to: 3200, g: 0.24, q: 3 }); return; } for (let i = 0; i < (k === 'urchin' ? 7 : 4); i++) tone((k === 'urchin' ? 620 : 210) + i * (k === 'urchin' ? 90 : 60), 0.1, { type: k === 'urchin' ? 'square' : 'triangle', to: 300 + i * 120, g: 0.13, at: T + i * 0.12 }); buzz([20, 40, 20, 40, 20]); },
  attack(k: string) { if (k === 'urchin') { for (const f of [1900, 2500, 3100]) tone(f, 0.24, { type: 'sawtooth', to: f * 0.5, g: 0.08 }); noise(0.25, 5200, { to: 1500, g: 0.45 }); } else if (k === 'jar') { for (const f of [523, 787, 1170]) tone(f, 0.55, { type: 'square', to: f * 0.98, g: 0.08 }); noise(0.12, 3000, { g: 0.5 }); tone(110, 0.3, { to: 50, g: 0.6 }); } else if (k === 'guard') { for (const m of [64, 67, 70, 73]) tone(hz(m), 0.7, { type: 'sawtooth', g: 0.09 }); tone(80, 0.4, { to: 40, g: 0.6 }); } else for (let i = 0; i < 3; i++) tone(180 + i * 70, 0.16, { type: 'sine', to: 420 + i * 90, g: 0.24, at: ac ? ac.currentTime + i * 0.07 : 0 }); buzz([60, 30, 60]); },
  squish(n: number) { tone(260 + n * 70, 0.16, { type: 'triangle', to: 900 + n * 120, g: 0.24 }); noise(0.16, 1100, { to: 320, g: 0.4, q: 1.6 }); buzz(22); },
  bosswin() { [71, 75, 78, 83, 87].forEach((m, i) => tone(hz(m + key()), 0.22, { type: 'square', g: 0.11, at: ac ? ac.currentTime + i * 0.045 : 0 })); noise(0.4, 900, { to: 5200, g: 0.3 }); buzz([20, 20, 60]); },
  /** A combo goes on: a dry tick for each move announced, a note higher for each one answered. */
  cue(n: number) { tone(hz(64 + key() + Math.min(9, n) * 2), 0.09, { type: 'square', to: hz(66 + key() + Math.min(9, n) * 2), g: 0.12 }); noise(0.05, 2400, { g: 0.16, q: 3 }); buzz(8); },
  step(n: number) { const m = 71 + key() + [0, 4, 7, 12, 16, 19, 24, 28][Math.min(7, n)]; tone(hz(m), 0.16, { type: 'square', g: 0.13 }); tone(hz(m + 12), 0.12, { type: 'triangle', g: 0.12, at: ac ? ac.currentTime + 0.04 : 0 }); tone(150, 0.12, { to: 60, g: 0.4 }); noise(0.12, 1500, { to: 3600, g: 0.25 }); buzz(18); },
  /** A glove that hits nothing, and a head that hits something. */
  whoosh() { noise(0.3, 500, { to: 2600, g: 0.4, q: 1 }); tone(240, 0.2, { type: 'triangle', to: 90, g: 0.16 }); buzz(14); },
  thud() { tone(170, 0.34, { to: 38, g: 0.85 }); noise(0.2, 1100, { to: 180, g: 0.6, q: 0.7 }); buzz([45, 15, 20]); },
  laugh() { for (let i = 0; i < 4; i++) tone(330 - i * 28, 0.13, { type: 'sawtooth', to: 230 - i * 22, g: 0.13, at: ac ? ac.currentTime + 0.22 + i * 0.15 : 0 }); },
  through() { [71, 66].forEach((m, i) => tone(hz(m), 0.2, { type: 'square', g: 0.1, at: ac ? ac.currentTime + i * 0.1 : 0 })); noise(0.2, 1400, { to: 400, g: 0.2 }); },
  win() { noise(1.2, 700, { to: 6500, g: 0.4, q: 0.5 }); tone(90, 0.9, { to: 34, g: 0.7 }); [59, 63, 66, 71, 66, 71, 75, 83].forEach((m, i) => tone(hz(m + key()), 0.26, { type: 'square', g: 0.12, at: ac ? ac.currentTime + i * 0.09 : 0 })); buzz([30, 30, 30, 30, 80]); },
  lose() { [60, 59, 58, 53].forEach((m, i) => tone(hz(m), 0.4, { type: 'triangle', g: 0.2, at: ac ? ac.currentTime + i * 0.2 : 0 })); },
  ui() { tone(520, 0.07, { type: 'triangle', to: 700, g: 0.14 }); },
  baby(n: number) { const m = 76 + [0, 2, 4, 7, 9, 12, 14, 16, 19, 21][Math.min(9, n - 1)]; tone(hz(m), 0.1, { type: 'triangle', to: hz(m + 3), g: 0.17 }); tone(hz(m + 12), 0.08, { g: 0.07, at: ac ? ac.currentTime + 0.05 : 0 }); buzz(8); },
  scatter() { [88, 83, 79, 74, 71].forEach((m, i) => tone(hz(m), 0.09, { type: 'triangle', to: hz(m + 5), g: 0.12, at: ac ? ac.currentTime + 0.05 + i * 0.05 : 0 })); },
  /** Another hand of cards. */
  shuffle() { noise(0.12, 1500, { to: 3800, g: 0.32, q: 0.8 }); tone(260, 0.09, { type: 'square', to: 520, g: 0.13 }); buzz(12); },
  /** Letting go of the spring: lighter than a dash. */
  relaunch() { noise(0.24, 700, { to: 2800, g: 0.22, q: 0.9 }); tone(260, 0.2, { type: 'triangle', to: 620, g: 0.13 }); buzz(14); },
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
  // ---------------------------------------------------------------- circuits
  boing(n: number) { const f = 190 * Math.pow(1.122, Math.min(9, n - 1)); tone(f, 0.34, { type: 'triangle', to: f * 3.4, g: 0.3 }); tone(f * 2, 0.2, { type: 'sine', to: f * 5, g: 0.14, at: ac ? ac.currentTime + 0.05 : 0 }); buzz(18); },
  land(q: number) { noise(0.16, 700, { to: 180, g: 0.34 }); tone(130, 0.16, { to: 52, g: 0.4 }); if (q) [0, 4, 7, 12].slice(0, q === 2 ? 4 : 2).forEach((d, i) => tone(hz(74 + d), 0.2, { type: 'square', g: 0.11, at: ac ? ac.currentTime + 0.03 + i * 0.045 : 0 })); buzz(q === 2 ? [20, 20, 40] : 16); },
  load() { tone(240, 0.1, { type: 'square', to: 130, g: 0.16 }); for (let i = 0; i < 8; i++) noise(0.05, 4200, { g: 0.09, q: 4, at: ac ? ac.currentTime + 0.12 + i * 0.1 : 0 }); buzz(14); },
  shoot() { tone(190, 0.5, { to: 30, g: 0.95 }); noise(0.42, 1500, { to: 160, g: 0.75, q: 0.5 }); noise(0.6, 900, { to: 4800, g: 0.2, at: ac ? ac.currentTime + 0.05 : 0 }); buzz([70, 20, 20]); },
  hoop() { [72, 79, 84].forEach((m, i) => tone(hz(m), 0.22, { type: 'triangle', g: 0.17, at: ac ? ac.currentTime + i * 0.04 : 0 })); noise(0.3, 700, { to: 3400, g: 0.2 }); buzz(12); },
  leap() { tone(150, 1, { type: 'triangle', to: 900, g: 0.22, a: 0.02 }); noise(1.1, 400, { to: 4200, g: 0.34, q: 0.8 }); [60, 64, 67, 72, 76].forEach((m, i) => tone(hz(m), 0.3, { type: 'sawtooth', g: 0.08, at: ac ? ac.currentTime + i * 0.07 : 0 })); buzz([20, 10, 40]); },
  coin() { [83, 88, 95].forEach((m, i) => tone(hz(m), i === 2 ? 0.7 : 0.1, { type: 'square', g: 0.12, at: ac ? ac.currentTime + i * 0.075 : 0 })); buzz([14, 30, 40]); },
  /** Squeezing past somebody: a wet squeak, deeper for the big ones. */
  squeeze(k: string) { const f = { chubby: 460, lacto: 620, mucus: 300, giant: 170, conga: 210, pill: 760 }[k] ?? 460, at = ac ? ac.currentTime : 0; tone(f, 0.12, { type: 'triangle', to: f * 1.7, g: 0.16, at }); tone(f * 1.5, 0.16, { type: 'sine', to: f * 0.8, g: 0.13, at: at + 0.09 }); buzz(9); },
  /** Somebody is sent flying: a big wet splat, then drops. */
  crash() { noise(0.32, 900, { to: 160, g: 0.75, q: 0.7 }); tone(210, 0.28, { type: 'sine', to: 46, g: 0.5 }); for (let i = 0; i < 5; i++) { const m = 340 + Math.random() * 500; tone(m, 0.08, { type: 'sine', to: m * 1.8, g: 0.12, at: ac ? ac.currentTime + 0.1 + i * 0.06 : 0 }); } buzz([50, 20, 30]); },
  /** The timekeeper: two clicks of the watch, then a bell that goes up. */
  timer() { const at = ac ? ac.currentTime : 0; for (const d of [0, 0.08]) noise(0.03, 4200, { g: 0.4, q: 2, at: at + d }); [76, 83, 88].forEach((m, i) => tone(hz(m), 0.22, { type: 'triangle', g: 0.17, at: at + 0.14 + i * 0.06 })); buzz(22); },
  /** Straight through the flaps of a valve. */
  snap() { noise(0.09, 1300, { to: 380, g: 0.6 }); tone(260, 0.16, { type: 'triangle', to: 80, g: 0.35 }); buzz(26); },
  door() { [76, 83].forEach((m, i) => tone(hz(m), 0.16, { type: 'triangle', g: 0.17, at: ac ? ac.currentTime + i * 0.05 : 0 })); },
  glass() { noise(0.25, 5200, { g: 0.5, q: 0.7, type: 'highpass' }); for (let i = 0; i < 9; i++) tone(1800 + Math.random() * 3600, 0.16, { type: 'triangle', g: 0.07, at: ac ? ac.currentTime + i * 0.028 : 0 }); buzz([20, 15, 30]); },
  flip() { tone(300, 0.4, { type: 'triangle', to: 1200, g: 0.16 }); tone(1200, 0.4, { type: 'triangle', to: 300, g: 0.16 }); noise(0.4, 1200, { to: 3600, g: 0.14 }); buzz([15, 25, 15]); },
  twin(on: boolean) { (on ? [72, 76, 79, 84] : [79, 75, 70, 63]).forEach((m, i) => { const at = ac ? ac.currentTime + i * 0.05 : 0; tone(hz(m), 0.2, { type: 'triangle', g: 0.15, at }); tone(hz(m) * 1.008, 0.2, { type: 'triangle', g: 0.12, at: at + 0.03 }); }); },
  fusion() { [60, 67, 72, 76, 79, 84].forEach((m, i) => { const at = ac ? ac.currentTime + i * 0.035 : 0; tone(hz(m), 0.5, { type: 'sawtooth', g: 0.09, at }); tone(hz(m + 12), 0.4, { type: 'triangle', g: 0.12, at }); }); tone(80, 0.6, { to: 36, g: 0.6 }); buzz([30, 20, 70]); },
  /** In C minor, like the drum machine. */
  tile(n: number) { const m = 72 + [0, 3, 5, 7, 10][n % 5] + 12 * Math.min(1, Math.floor((n % 10) / 5)); tone(hz(m), 0.13, { type: 'square', g: 0.09 }); tone(hz(m + 12), 0.09, { type: 'triangle', g: 0.09 }); },
  disco() { [72, 75, 79, 84, 87, 91].forEach((m, i) => tone(hz(m), 0.24, { type: 'sawtooth', g: 0.1, at: ac ? ac.currentTime + i * 0.04 : 0 })); noise(0.5, 2000, { to: 8000, g: 0.2 }); buzz([20, 15, 20, 15, 40]); },
  /** Josiane has woken up. */
  roar() { tone(92, 1.5, { type: 'sawtooth', to: 38, g: 0.5, a: 0.12 }); tone(97, 1.4, { type: 'square', to: 41, g: 0.2, a: 0.1 }); noise(1.4, 340, { to: 110, g: 0.6, q: 1.2 }); buzz([80, 40, 120]); },
  growl() { tone(70, 0.85, { type: 'sawtooth', to: 165, g: 0.3, a: 0.2 }); noise(0.85, 180, { to: 620, g: 0.4, q: 2.5 }); buzz([14, 14, 14, 14, 14, 14]); },
  clack() { for (const d of [0, 0.035]) { noise(0.05, 3400, { g: 0.6, q: 1.2, at: ac ? ac.currentTime + d : 0 }); tone(210, 0.09, { type: 'square', to: 70, g: 0.3, at: ac ? ac.currentTime + d : 0 }); } buzz([45, 20, 20]); },
  gulp() { tone(420, 0.25, { to: 90, g: 0.5 }); for (let i = 0; i < 4; i++) { const at = ac ? ac.currentTime + 0.25 + i * 0.24 : 0; noise(0.1, 700, { to: 260, g: 0.4, q: 2, at }); tone(150, 0.09, { type: 'triangle', to: 80, g: 0.3, at }); } buzz([60, 60, 40, 60, 40, 60, 40]); },
  heart() { for (const d of [0, 0.17]) tone(74, 0.13, { to: 42, g: d ? 0.42 : 0.6, at: ac ? ac.currentTime + d : 0 }); buzz(10); },
  hiccup() { tone(210, 0.13, { type: 'triangle', to: 860, g: 0.42 }); noise(0.1, 900, { to: 2600, g: 0.36 }); buzz([30, 20]); },
  burp(big: boolean) { const d = big ? 1.5 : 0.6; tone(78, d, { type: 'sawtooth', to: 46, g: 0.55, a: 0.03 }); tone(83, d, { type: 'square', to: 52, g: 0.24, a: 0.03 }); noise(d, 260, { to: 130, g: 0.6, q: 3 }); buzz(big ? [120, 30, 120] : 60); },
};
