// The picket line: urchins on strike, hand in hand from one bank to the other. Not a single gap: spin through it, or get stung.
import { n2 } from '../../shared/rng';
import type { Ent } from '../level';
import type { Look } from '../world';
import { tr } from '../i18n';
import { DISPLAY, INK, sprite, type C2 } from './ink';
import { put, X, Y, type View } from './things';
import { eyesOn } from './themes';

const STEP = 47;
/** What is written on their signs. The arrow is the way through, for whoever can read. */
const SIGNS = () => ['↓', tr('NON !', 'NO!'), '↓', tr('GRÈVE', 'STRIKE')];

export function picket(c: C2, v: View, b: Look, e: Ent, t: number) {
  const n = Math.max(3, Math.round((e.hi - e.lo) / STEP)), gap = (e.hi - e.lo) / n, S = v.S, q = e.tt ? Math.max(0, 1 - (t - e.tt) / 0.8) : 0;
  // Whoever goes through shoves the nearest two aside. They come back at once, seeing stars.
  const spots = Array.from({ length: n }, (_, i) => { const x = e.lo + (i + 0.5) * gap, d = x - e.b, k = q * Math.max(0, 1 - Math.abs(d) / 95); return { x: x + (Math.sign(d) || 1) * k * 34, y: e.y + Math.sin(v.t * 6 + i * 1.9) * 3, k }; });
  // Hazard tape on the floor, right across: this one cannot be swum round.
  const x0 = X(v, e.lo - 12), x1 = X(v, e.hi + 12), y = Y(v, e.y - 27); c.save(); c.lineCap = 'butt';
  for (const [w, col, dash] of [[15, INK, []], [10, '#ffd23c', []], [10, INK, [13 * S, 13 * S]]] as const) { c.setLineDash([...dash]); c.lineDashOffset = -v.t * 26 * S; c.strokeStyle = col; c.lineWidth = w * S; c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.stroke(); }
  c.setLineDash([]); c.lineCap = c.lineJoin = 'round';
  // Arms: fists up between two strikers, torn apart for a moment where somebody has just been.
  for (let i = 0; i <= n; i++) {
    const l = spots[i - 1], r = spots[i], a = l ? [l.x + 12, l.y] : [e.lo - 10, e.y], z = r ? [r.x - 12, r.y] : [e.hi + 10, e.y], cut = q > 0.25 && e.b > a[0] - 14 && e.b < z[0] + 14, m = (a[0] + z[0]) / 2, h = e.y + 15 + Math.sin(v.t * 6 + i) * 3;
    const arm = (p: number[], to: number[]) => { for (const [w, col] of [[10, INK], [5.5, b.danger2]] as const) { c.strokeStyle = col; c.lineWidth = w * S; c.beginPath(); c.moveTo(X(v, p[0]), Y(v, p[1])); c.lineTo(X(v, to[0]), Y(v, to[1])); c.stroke(); } };
    const fist = (x: number, yy: number) => { c.fillStyle = INK; c.beginPath(); c.arc(X(v, x), Y(v, yy), 8 * S, 0, 7); c.fill(); c.fillStyle = '#fff6e6'; c.beginPath(); c.arc(X(v, x), Y(v, yy), 5.4 * S, 0, 7); c.fill(); };
    if (cut) { arm(a, [a[0] + 5, h + 12]); arm(z, [z[0] - 5, h + 12]); fist(a[0] + 5, h + 12); fist(z[0] - 5, h + 12); } else { arm(a, [m, h]); arm(z, [m, h]); fist(m, h); }
  }
  c.restore();
  const words = SIGNS();
  spots.forEach((s, i) => {
    if (i % 2 === (n > 6 ? 1 : 0)) { // a sign, held up behind the head
      const k = (i >> 1) % words.length, w = words[k], arrow = w === '↓', wag = Math.sin(v.t * 7 + i * 1.3) * 0.13 + s.k * 0.6;
      put(c, v, s.x, s.y + 12, 1, wag, () => { c.translate(0, -34); sprite(c, `picket.${w}`, 96, 84, v.boil + i, (p) => {
        p.limb([[0, 8], [0, 36]], 5, '#b98a5a', 2.4); const W = arrow ? 19 : 37; p.poly([[-W, -26], [W, -28], [W, 8], [-W, 9]], { f: arrow ? '#ffe45c' : '#fff6e6', lw: 3.2 });
        if (arrow) p.poly([[-5, -22], [5, -22], [5, -10], [13, -10], [0, 5], [-13, -10], [-5, -10]], { f: INK, lw: 1.5 });
        else { p.c.fillStyle = INK; p.c.font = `19px ${DISPLAY}`; p.c.textAlign = 'center'; p.c.textBaseline = 'middle'; p.c.fillText(w, 0, -9, 66); }
      }); });
    }
    const kind = Math.floor(n2(i, e.id + 3) * 3);
    put(c, v, s.x, s.y, 1 + s.k * 0.1, Math.sin(v.t * 5 + i * 2) * 0.1 + s.k * s.k * 9, () => sprite(c, `@picket.${kind}.${s.k > 0.1 ? 1 : 0}`, 78, 78, v.boil + i, (p) => {
      p.star(0, 0, 30, { f: b.danger, n: 11, in: 0.6, lw: 3 }); p.blob(0, 1, 16.5, 16.5, { f: b.danger2, lw: 2.4 });
      if (s.k > 0.1) { for (const o of [-1, 1]) { p.line([[o * 6 - 3, -5], [o * 6 + 3, 1]], 2.4); p.line([[o * 6 + 3, -5], [o * 6 - 3, 1]], 2.4); } p.blob(0, 9, 3.4, 4, { f: INK, lw: 1 }); return; }
      eyesOn(p, 0, -1, 6, 4); p.line([[-11, -9], [-2, -5]], 2.8); p.line([[11, -9], [2, -5]], 2.8);
      if (kind === 0) { p.shape([[-15, -10], [-11, -21], [0, -25], [12, -21], [15, -10], [0, -13]], { f: '#4aa8ff', lw: 2.6 }); p.line([[-4, 9], [0, 7], [4, 9]], 2.4); } // a cap
      else if (kind === 1) { p.shape([[-10, 7], [-3, 4], [0, 6], [3, 4], [10, 7], [4, 10], [0, 8], [-4, 10]], { f: INK, lw: 1.5 }); } // a moustache
      else { p.blob(0, 9, 5.5, 4.6, { f: '#7a1f3d', lw: 2.2 }); p.line([[-3, 7.4], [3, 7.4]], 2, '#fff'); } // in the middle of a slogan
    }));
  });
}
