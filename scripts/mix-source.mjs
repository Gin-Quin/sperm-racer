// Let Vite resolve the audio engine and score together, even after hot reloads.
export { unlock } from '../src/audio.ts';
export { Sound } from '../src/intro/score.ts';
export { LINES, END } from '../src/intro/marks.ts';
export { narrationFor, LENGTH } from '../src/intro/ending.ts';
export { endingMusic } from '../src/ui/ending-music.ts';
