// Development page: contact sheets of body parts and random creatures.
import '@fontsource-variable/grandstander';
import { unpackGenome } from '../shared/genes';
import { drawCreature, extent } from './beast/draw';
import { drawSperm, spermExtent } from './beast/sperm';
import { TINTS, type Cat } from './beast/kit';
import { ofCat, PARTS } from './beast/parts';
import { wild } from './beast/wild';
import { Pen, setSpriteRes } from './draw/ink';

const q = new URLSearchParams(location.search), g = document.getElementById('g')!, D = 2, size = +(q.get('size') ?? 150), t0 = +(q.get('t') ?? 1.3);
setSpriteRes(2);
function cell(name: string, w: number, h: number, draw: (c: CanvasRenderingContext2D, t: number) => void) {
  const f = document.createElement('figure'), cv = document.createElement('canvas'), k = document.createElement('figcaption');
  cv.width = w * D; cv.height = h * D; cv.style.width = `${w}px`; f.style.width = `${w}px`; k.textContent = name; f.append(cv, k); g.append(f);
  const c = cv.getContext('2d')!, go = (t: number) => { c.setTransform(D, 0, 0, D, 0, 0); c.clearRect(0, 0, w, h); draw(c, t); };
  go(t0); if (q.has('live')) { const loop = (n: number) => { go(n / 1000); requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
}
await document.fonts.load('900 15px "Grandstander Variable"');
const cat = q.get('cat'), genome = unpackGenome(q.get('genes') ?? '');
if (cat) for (const p of cat === 'all' ? PARTS : ofCat(cat as Cat)) cell(`${p.id} ${p.n[0]}`, size, size, (c, t) => {
  const [w, h] = p.box, s = Math.min(size / 2 / (w + 6), size / 2 / (h + 6), 1.5); c.translate(size / 2, size / 2); c.scale(s, s);
  if (q.has('frame')) { c.strokeStyle = 'rgba(255,0,80,.4)'; c.lineWidth = 1 / s; c.strokeRect(-w, -h, w * 2, h * 2); }
  p.draw(new Pen(c, p.id * 7, Math.floor(t * 7) % 3), TINTS[p.tints[0] ?? +(q.get('c') ?? (p.id * 5) % 12)], +(q.get('v') ?? 0), t);
});
else { const n = +(q.get('wild') ?? 12), lv = (q.get('level') ?? '30').split(','), sd = +(q.get('seed') ?? 1); for (let i = 0; i < n; i++) { const b = wild(sd + i, +lv[i % lv.length]), sperm = q.get('form') === 'sperm', [l, t1, r, d] = sperm ? spermExtent(b, genome) : extent(b); cell(`niv. ${b.layers.length} · ${b.layers.length * 8 + 8} c.`, size, size, (c, t) => { const s = Math.min(size / (r - l + 10), size / (d - t1 + 10)); c.translate(size / 2 - ((l + r) / 2) * s, size / 2 - ((t1 + d) / 2) * s); c.scale(s, s); if (sperm) drawSperm(c, b, genome, { t }); else drawCreature(c, b, { t }, true); }); } }
document.body.dataset.ready = '1';
