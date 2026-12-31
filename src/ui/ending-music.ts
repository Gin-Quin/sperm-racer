import { tr } from '../i18n';
import { h } from '../dom';
import type { MusicReview } from '../intro/score';
import call from '../intro/music/a-distant-two-note-call.mp3';
import answer from '../intro/music/a-shy-answer.mp3';
import waltz from '../intro/music/the-splash-and-the-waltz.mp3';

const tracks = [
  { title: 'A Distant Two-Note Call', short: 'Distant Call', url: call },
  { title: 'A Shy Answer', short: 'Shy Answer', url: answer },
  { title: 'The Splash and the Waltz', short: 'The Waltz', url: waltz },
];

export function endingMusic(ask: URLSearchParams) {
  const index = tracks.findIndex((_, i) => String(i + 1) === ask.get('musique'));
  const mix: MusicReview = { urls: tracks.map(x => x.url), active: Math.max(0, index), isolated: false };
  function controls(deck: HTMLElement, change: (index: number) => void, seek: (t: number) => void, restart: () => void) {
    const buttons = tracks.map(({ title, short }, i) => h('button', {
      type: 'button', title, 'aria-label': title, onclick: () => {
        mix.active = i;
        ask.set('musique', String(i + 1));
        history.replaceState(null, '', '?' + ask);
        update();
        change(i);
      },
    }, h('span', null, String(i + 1)), short));
    const isolate = h('button', { type: 'button', onclick: () => {
      mix.isolated = !mix.isolated;
      update();
      restart();
    } }, tr('Musique seule', 'Music only'));
    const marks: [number, string][] = [[0, tr('Choc', 'Impact')], [6.4, tr('Cohue', 'Crowd')], [14.7, tr('Voix', 'Voice')], [34.4, tr('Dézoom', 'Zoom out')], [51.3, tr('Cœur', 'Heart')]];
    function update() {
      buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(mix.active === i)));
      isolate.setAttribute('aria-pressed', String(mix.isolated));
    }
    deck.prepend(h('div', { class: 'row between' }, h('strong', null, tr('Musique du final', 'Ending music')), isolate),
      h('div', { class: 'row tracks', role: 'group', 'aria-label': tr('Musique', 'Music') }, buttons));
    deck.append(h('div', { class: 'row effects', role: 'group', 'aria-label': tr('Passages', 'Scenes') },
      marks.map(([t, label]) => h('button', { type: 'button', onclick: () => seek(t) }, label))));
    update();
  }
  return { mix, controls, title: () => tracks[mix.active].title };
}
