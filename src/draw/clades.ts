import type { Clade } from '../../shared/genes';
import type { Pen, P } from './ink';

export const CLADE_COLOR: Record<Clade, { a: string; b: string; c: string }> = {
  octo: { a: '#a06cf0', b: '#6f3fc4', c: '#ffc2e6' },
  frog: { a: '#7ed957', b: '#3f9e3a', c: '#eaffb0' },
  hen: { a: '#fff4e0', b: '#ff5a4d', c: '#ffc338' },
  cactus: { a: '#3fb984', b: '#1f7d5c', c: '#ff8fb5' },
  eel: { a: '#3d9bf5', b: '#1d56b8', c: '#ffe94a' },
  tardi: { a: '#d9a08a', b: '#a8654f', c: '#ffe0d0' },
  bread: { a: '#f0b04f', b: '#b8702a', c: '#fff0c4' },
};

/** Small emblem of each clade, used for icons, eggs, cards and the power button. Fits a 40px box. */
export function emblem(p: Pen, c: Clade, s = 1) {
  const k = CLADE_COLOR[c], o = (v: number) => v * s;
  switch (c) {
    case 'octo':
      for (let i = -2; i <= 2; i++) p.limb([[o(i * 4), o(4)], [o(i * 6.5), o(11)], [o(i * 8 + 2), o(16)]], o(3.5), k.a, o(1.6));
      p.blob(0, o(-4), o(12), o(13), { f: k.a, dots: k.b, dr: 1.2, lw: o(2.4) });
      p.dot(o(-4), o(-2), o(2.6)); p.dot(o(4), o(-2), o(2.6)); break;
    case 'frog':
      p.blob(o(-8), o(-9), o(6), o(6), { f: k.a, lw: o(2.4) }); p.blob(o(8), o(-9), o(6), o(6), { f: k.a, lw: o(2.4) });
      p.blob(0, o(3), o(16), o(12), { f: k.a, dots: k.b, dr: 1.1, lw: o(2.4) });
      p.dot(o(-8), o(-9), o(2.6)); p.dot(o(8), o(-9), o(2.6)); p.line([[o(-9), o(5)], [0, o(9)], [o(9), o(5)]], o(2.2)); break;
    case 'hen':
      p.blob(o(-4), o(-13), o(4), o(5), { f: k.b, lw: o(2) }); p.blob(o(3), o(-14), o(4), o(5), { f: k.b, lw: o(2) });
      p.blob(0, o(2), o(13), o(14), { f: k.a, lw: o(2.4) }); p.dot(o(-4), o(-2), o(2.3)); p.dot(o(5), o(-2), o(2.3));
      p.poly([[o(-3), o(3)], [o(5), o(3)], [o(1), o(10)]], { f: k.c, lw: o(2) }); break;
    case 'cactus':
      p.limb([[o(-8), o(4)], [o(-13), o(3)], [o(-13), o(-5)]], o(5), k.a, o(2)); p.limb([[o(8), o(7)], [o(13), o(6)], [o(13), o(-3)]], o(5), k.a, o(2));
      p.blob(0, o(2), o(8), o(16), { f: k.a, dots: k.b, dr: 1.2, lw: o(2.4) }); p.star(0, o(-14), o(7), { f: k.c, n: 6, in: 0.6, lw: o(1.8) }); break;
    case 'eel':
      p.poly([[o(3), o(-17)], [o(-10), o(3)], [o(-1), o(3)], [o(-4), o(17)], [o(11), o(-4)], [o(2), o(-4)]], { f: k.c, lw: o(2.6) }); break;
    case 'tardi':
      for (const x of [-1, 1]) for (const y of [-2, 6, 13]) p.blob(o(x * 13), o(y), o(4), o(3.5), { f: k.a, lw: o(2) });
      p.blob(0, o(1), o(12), o(16), { f: k.a, lw: o(2.4) }); p.line([[o(-9), o(3)], [0, o(5)], [o(9), o(3)]], o(1.5)); p.line([[o(-9), o(9)], [0, o(11)], [o(9), o(9)]], o(1.5));
      p.blob(0, o(-7), o(5), o(4), { f: k.c, lw: o(1.8) }); p.dot(o(-6), o(-10), o(1.7)); p.dot(o(6), o(-10), o(1.7)); break;
    case 'bread': {
      const b: P[] = [[o(-14), o(13)], [o(-16), o(6)], [o(6), o(-16)], [o(14), o(-14)], [o(16), o(-6)], [o(-6), o(16)]];
      p.shape(b, { f: k.a, dots: k.b, dr: 1, lw: o(2.4) });
      for (const d of [-7, 0, 7]) p.line([[o(d - 4), o(-d - 2)], [o(d + 3), o(-d + 3)]], o(2.4), k.c); break;
    }
  }
}
