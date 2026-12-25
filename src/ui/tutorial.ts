// The warm-up: one gesture at a time, on a quiet track, with the creature that has just hatched.
import { rivalPack } from '../beast/wild';
import * as audio from '../audio';
import { keepAwake, show, stage } from '../app';
import { btn, h } from '../dom';
import { tr } from '../i18n';
import { Level } from '../level';
import { makeRacer, Race, type Ev } from '../race';
import type { Guide } from '../stage';
import { current, persist, save } from '../store';
import { blankWorld } from '../world';

export function tutorial(then: () => void) {
  audio.unlock(); void keepAwake(true); audio.play(0);
  const b = current(), level = new Level(blankWorld(0, 400_000), true), me = makeRacer('me', 'me', b?.name ?? '', { pack: b?.pack ?? rivalPack('?', 3), trail: save.trail }), pal = makeRacer('b1', 'bot', 'Jean-Michel', { pack: rivalPack('Jean-Michel', 6), trail: 0 });
  me.st.rushGain = 0.075; pal.st.vmax = 1; pal.ai.base = 0.001;
  const race = new Race({ level, racers: [me, pal], tuto: true, emit: stage.handle }); stage.begin(race); race.t = 0.7; race.started = true; pal.y = me.y - 5000; me.energy = 0;
  const seen: Record<string, number> = {}; stage.onEvent = (e: Ev) => { if (e.r === me || !e.r) seen[e.k] = (seen[e.k] ?? 0) + 1; };
  interface Step { g: Guide; s: string; d: string; go?: () => void; tick?: (t: number) => void; ok: () => boolean }
  const steps: Step[] = [
    { g: 'wiggle', s: tr('Frétille !', 'Wiggle!'), d: tr('Pouce sur l’écran, gauche-droite, sans le lever.', 'Thumb on the screen, left and right, without lifting.'), ok: () => (seen.stroke ?? 0) >= 9 },
    { g: 'wiggle', s: tr('Ne t’arrête plus', 'Do not stop'), d: tr('L’arc à droite de ta tête se remplit : ta vitesse monte, monte, monte.', 'The arc right of your head fills up: your speed climbs and climbs.'), ok: () => me.rush >= 1.4 },
    { g: 'steer', s: tr('Attrape 4 lettres', 'Catch 4 letters'), d: tr('Frétille là où tu veux aller. La quatrième lettre te rend géant.', 'Wiggle towards where you want to go. The fourth letter makes you a giant.'), go: () => { for (let i = 0; i < 40; i++) { const y = me.y + 800 + i * 430; level.addLive('nuc', level.cx(y) + Math.sin(i * 1.7) * 80, y, 19, i % 4, 0, i); } }, ok: () => !!seen.sequence },
    { g: 'dash', s: tr('Ricoche !', 'Ricochet!'), d: tr('Un cercle tourne autour d’une bulle : coup sec vers elle.', 'A ring spins around a bubble: flick towards it.'), tick: () => { me.energy = Math.max(me.energy, 1.2); let near = false; level.near(me.y + 40, me.y + 900, (e) => { near ||= e.k === 'bubble'; }); if (!near) { const y = me.y + 780; level.addLive('bubble', level.cx(y) + (Math.random() < 0.5 ? -70 : 70), y, 38); } }, ok: () => !!seen.strike },
    { g: 'back', s: tr('Marche arrière', 'Reverse'), d: tr('Tire ton pouce vers le bas : tu tournes, plus lent mais intouchable. Lâche, et tu repars.', 'Pull your thumb down: you spin, slower but untouchable. Let go and off you go again.'), go: () => { seen.relaunch = 0; }, ok: () => !!seen.relaunch },
    { g: 'steer', s: tr('Attrape un cadeau', 'Grab a parcel'), d: tr('Il brille, et il cache un pouvoir. Lequel ? Surprise.', 'It shines, and it hides a power. Which one? Surprise.'), go: () => { seen.pocket = seen.gift = 0; for (let i = 0; i < 20; i++) for (const u of [-1, 0, 1]) { const y = me.y + 850 + i * 620; level.addLive('gift', level.cx(y) + u * 104, y, 27, 0, 0, i + u); } }, ok: () => !!seen.pocket },
    { g: 'tap', s: tr('Tape sur ta créature !', 'Tap your creature!'), d: tr('Le pouvoir attend tout en haut. Un seul à la fois, alors choisis ton moment.', 'The power waits at the very top. One at a time, so pick your moment.'), tick: () => { if (!me.pocket && !me.gift && !seen.gift) me.pocket = 'horn'; }, ok: () => !!seen.gift },
  ];
  let i = -1, wait = 0.4, t = 0; const box = h('div', { class: 'paper center' }), finish = () => { stage.onTick = stage.onEvent = null; stage.guide = null; save.tuto = save.v3 = save.v4 = true; persist(); then(); };
  show(h('div', { class: 'screen', style: 'pointer-events:none;height:auto;bottom:auto;top:var(--drop,0px)' }, box, h('div', { class: 'row', style: 'justify-content:center' }, btn(tr('Passer', 'Skip'), finish, 's', { style: 'pointer-events:auto;flex:none' }))));
  stage.onTick = (_, dt) => {
    me.nuc = 0; if (wait > 0) { wait -= dt; if (wait <= 0) { if (++i >= steps.length) return finish(); t = 0; const s = steps[i]; s.go?.(); stage.guide = s.g; box.replaceChildren(h('span', { class: 'tag' }, `${i + 1} / ${steps.length}`), h('h3', null, s.s), h('p', { class: 'sm' }, s.d)); } return; }
    t += dt; const s = steps[i]; if (!s) return; s.tick?.(t);
    if (t > 0.5 && s.ok()) { stage.guide = null; wait = i === steps.length - 1 ? 1.5 : 0.85; audio.fx.perfect(); stage.pop([tr('Joli !', 'Nice!'), tr('Voilà !', 'There you go!'), tr('Magnifique !', 'Beautiful!')][i % 3], '#8ee06a', true); }
  };
}
