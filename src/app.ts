// What every screen shares: the page, the race canvas, navigation, small messages.
import * as audio from './audio';
import { btn, h, live } from './dom';
import { helix } from './draw/world';
import { Pen } from './draw/ink';
import { tr } from './i18n';
import type { Guest } from './solo';
import { Stage } from './stage';
import { persist, save } from './store';

export const ui = document.getElementById('ui')!, stage = new Stage(document.getElementById('game') as HTMLCanvasElement);
/** Easy mode, straight from the settings. */
export const setLazy = (on: boolean) => { save.lazy = stage.thumb.lazy = on; persist(); };
stage.thumb.lazy = save.lazy;
/** Filled in by the screens themselves, so that they can send people to each other. */
export const nav: { home(): void; /** Straight to the races, against the creatures of somebody else's showcase if there are any. */ play(guests?: Guest[]): void } = {} as never;

/** Swaps the screen. Refreshing the same one (lobby, settings…) keeps its scroll and skips the entrance. */
export function show(...e: HTMLElement[]) {
  const old = ui.querySelector('.screen'), neu = e.find((x) => x.classList.contains('screen')), t = (x?: Element | null) => x?.querySelector('h2')?.textContent;
  const same = !!old && !!neu && !!t(old) && t(old) === t(neu), y = old?.scrollTop ?? 0;
  stage.covered = !!neu && /\b(solid|night)\b/.test(neu.className);
  // A message on its way out outlives the screen that sent it.
  const said = ui.querySelector('.toast'); if (same) neu.classList.add('still'); ui.replaceChildren(...e, ...(said ? [said] : [])); if (same) neu.scrollTop = y;
}
type Kids = Parameters<typeof h>[2][];
export const screen = (cls: string, ...kids: Kids) => h('section', { class: 'screen ' + cls }, ...kids);
export const myName = () => save.name || tr('Toi', 'You');
export function toast(s: string) { ui.querySelector('.toast')?.remove(); const t = h('div', { class: 'toast', role: 'status' }, s); ui.append(t); setTimeout(() => t.remove(), 2600); }
export const coin = (n: number) => h('span', { class: 'coin' }, live(22, 22, (c, _t, b) => { c.scale(0.95, 0.95); helix(new Pen(c, 3, b), 0.42); }), n);
export const close = (on: () => void) => btn('✕', on, 'round s', { 'aria-label': tr('Fermer', 'Close') });
/** Title bar of a full screen. */
export const head = (title: string, back: () => void, ...more: Kids) => h('div', { class: 'row between' }, h('h2', null, title), ...more, close(back));
/** Small window on top of the current screen. */
export function dialog(...kids: Kids) { const box = h('section', { class: 'screen veil center over' }, h('div', { class: 'paper mid' }, ...kids)); ui.append(box); return () => box.remove(); }
export function ask(title: string, text: string, yes: string, on: () => void) { const shut = dialog(h('h2', null, title), h('p', null, text), btn(yes, () => { shut(); on(); }, 'pink'), btn(tr('Annuler', 'Cancel'), () => shut(), 's')); }
/** Confetti over whatever screen is up. */
export function party(n = 70) {
  audio.fx.win(); if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; const W = ui.clientWidth, H = ui.clientHeight, cv = h('canvas', { class: 'party', width: W, height: H }), c = cv.getContext('2d')!, cols = ['#ff5d6c', '#4aa8ff', '#ffc93c', '#4fd08a', '#b78bff'];
  const l = Array.from({ length: n }, (_, i) => ({ x: Math.random() * W, y: -Math.random() * H * 0.7, v: 190 + Math.random() * 190, w: Math.random() * 6, r: 5 + Math.random() * 5, c: cols[i % 5] })); let t0 = 0; ui.append(cv);
  const step = (ts: number) => { t0 ||= ts; const t = (ts - t0) / 1000; if (t > 4.5 || !cv.isConnected) return cv.remove(); c.clearRect(0, 0, W, H); for (const p of l) { c.save(); c.translate(p.x + Math.sin(t * 2 + p.w) * 24, p.y + p.v * t); c.rotate(p.w + t * 4); c.fillStyle = p.c; c.fillRect(-p.r * 0.8, -p.r * 0.4, p.r * 1.6, p.r * 0.8 * Math.abs(Math.cos(t * 7 + p.w)) + 1); c.restore(); } requestAnimationFrame(step); };
  requestAnimationFrame(step);
}

// The phone lets go of the lock each time the page is hidden, for instance while an invitation is being sent: it has to be asked for again.
interface Lock { release(): Promise<void>; addEventListener(n: 'release', f: () => void): void }
let wake: Lock | null = null, awake = false;
export async function keepAwake(on: boolean) {
  awake = on; const old = wake; if (!on) { wake = null; await old?.release().catch(() => 0); return; }
  if (old || document.hidden) return;
  try { const w = (await (navigator as unknown as { wakeLock?: { request(t: 'screen'): Promise<Lock> } }).wakeLock?.request('screen')) ?? null; if (!w) return; if (!awake || wake) { await w.release(); return; } wake = w; w.addEventListener('release', () => { if (wake === w) wake = null; }); } catch { /* not allowed right now */ }
}
document.addEventListener('visibilitychange', () => { if (awake) void keepAwake(true); });

/** Stays above every screen for as long as the connection is lost. A cut too short to notice shows nothing. */
let lost: { el: HTMLElement | null; timers: number[] } | null = null;
export function offline(quit: (() => void) | null) {
  const was = !!lost?.el; if (lost && quit) return false; lost?.timers.forEach((x) => clearTimeout(x)); lost?.el?.remove(); lost = null; if (!quit) return was;
  const l = lost = { el: null as HTMLElement | null, timers: [] as number[] }, later = (ms: number, f: () => void) => l.timers.push(window.setTimeout(f, ms));
  later(900, () => { l.el = h('div', { class: 'offline', role: 'status' }, h('i', null), h('span', null, tr('Connexion perdue. On te ramène…', 'Connection lost. Bringing you back…'))); ui.parentElement!.append(l.el); });
  later(12_000, () => l.el?.append(btn(tr('Quitter', 'Leave'), quit, 's'))); return false;
}
export function nameInput(on?: () => void) { return h('input', { value: save.name, maxLength: 14, placeholder: tr('Ton prénom ou pire', 'Your name, or worse'), 'aria-label': tr('Ton nom', 'Your name'), autocomplete: 'off', spellcheck: false, oninput: (e: Event) => { save.name = (e.target as HTMLInputElement).value.trim(); on?.(); } }); }
