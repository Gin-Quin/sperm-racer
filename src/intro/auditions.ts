// Loaded only by the local voice and music comparison screens.
export { endingMusic } from '../ui/ending-music';
export const files = import.meta.glob<string>('./voices/**/*.mp3', { eager: true, query: '?url', import: 'default' });
