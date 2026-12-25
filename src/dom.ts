import { emblem } from './draw/clades';
import { Pen, type C2 } from './draw/ink';
import type { Clade } from '../shared/genes';
import * as audio from './audio';

type Kid = Node | string | number | null | undefined | false | Kid[];
type Props = { class?: string; onclick?: (e: MouseEvent) => void; [k: string]: unknown };
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props | null, ...kids: Kid[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props ?? {})) {
    if (v === undefined || v === false || v === null) continue;
    if (k === 'class') e.className = String(v);
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v as EventListener);
    else if (k in e && k !== 'list' && !k.startsWith('data') && !k.startsWith('aria')) (e as unknown as Record<string, unknown>)[k] = v;
    else e.setAttribute(k, v === true ? '' : String(v));
  }
  const put = (k: Kid) => { if (Array.isArray(k)) k.forEach(put); else if (k !== null && k !== undefined && k !== false) e.append(k instanceof Node ? k : String(k)); };
  kids.forEach(put); return e;
}
export function btn(label: Kid, on: () => void, cls = '', props: Props = {}) {
  return h('button', { type: 'button', class: 'btn ' + cls, ...props, onclick: () => { audio.unlock(); audio.fx.ui(); on(); } }, label);
}

// Animated canvases redraw while they are on screen, and only then.
const lives = new Set<{ cv: HTMLCanvasElement; draw: (c: C2, t: number, boil: number) => void; w: number; h: number; seen: boolean; still: boolean; done: boolean }>();
let lastDraw = 0;
function loop(ts: number) {
  requestAnimationFrame(loop); if (ts - lastDraw < 30) return; lastDraw = ts;
  const t = ts / 1000;
  for (const l of lives) {
    if (!l.cv.isConnected) { if (l.seen) lives.delete(l); continue; }
    l.seen = true; if (l.still && l.done) continue; l.done = true;
    const c = l.cv.getContext('2d')!, d = l.cv.width / l.w; c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, l.w, l.h); c.translate(l.w / 2, l.h / 2); l.draw(c, t, Math.floor(t * 7) % 3);
  }
}
requestAnimationFrame(loop);
export function live(w: number, hh: number, draw: (c: C2, t: number, boil: number) => void, still = false) {
  const d = Math.min(2.5, window.devicePixelRatio || 1), cv = h('canvas', { class: 'live', width: Math.round(w * d), height: Math.round(hh * d) });
  cv.style.width = w + 'px'; cv.style.aspectRatio = `${w}/${hh}`; lives.add({ cv, draw, w, h: hh, seen: false, still, done: false }); return cv;
}
export const emblemView = (size: number, c: Clade) => live(size, size, (x, _t, boil) => { x.scale(size / 46, size / 46); emblem(new Pen(x, 7, boil), c); });
