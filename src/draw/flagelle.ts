// The aquatic stadium, seen from above.
import { n2 } from '../../shared/rng';
import { at, type Level, type Zone } from '../level';
import { INK, sprite, type C2, type Pen } from './ink';
import { highest, lowest, put, X, Y, type View } from './things';

const GOLD = '#ffc732', BLUE = '#2853bd', AQUA = '#55e6e1';

/** A swimmer surging out of a wave, on the mats and the launchers. */
function emblem(p: Pen, colour: string) {
  p.line([[-16, 11], [-8, -4], [-1, 6], [8, -8]], 4.5, colour);
  p.blob(9, -9, 7, 10, { f: colour, s: false, off: 0, rot: 0.7 });
  p.line([[-11, 15], [-3, 10], [4, 17], [12, 12]], 3.2, colour);
}

/** Thin lane markings on the bottom. The ticks on the sides move with the banks. */
export function lanes(c: C2, v: View, L: Level) {
  const y0 = Math.floor(lowest(v) / 40) * 40, y1 = highest(v) + 40, S = v.S;
  c.save(); c.strokeStyle = '#fff'; c.lineCap = 'round';
  c.beginPath();
  for (const s of [-1, 1]) {
    for (let y = y0; y <= y1; y += 40) {
      const x = X(v, L.cx(y) + s * L.hw(y) / 3);
      if (y === y0) c.moveTo(x, Y(v, y)); else c.lineTo(x, Y(v, y));
    }
  }
  c.lineWidth = S * 4; c.globalAlpha = L.world.look.dark ? 0.09 : 0.38; c.stroke();
  c.beginPath();
  for (const s of [-1, 1]) for (let y = y0; y <= y1; y += 40) {
    const x = X(v, at(s < 0 ? L.lo : L.hi, y)), yy = Y(v, y);
    c.moveTo(x, yy); c.lineTo(x - s * S * (y % 200 ? 9 : 24), yy);
  }
  c.lineWidth = S * 5; c.globalAlpha = L.world.look.dark ? 0.4 : 0.88; c.stroke();
  c.restore();
  // The starting grid carries the same crest as the targets, framed by laurels.
  const y = L.start + 134;
  if (y0 < y + 80) for (const side of [-1, 1]) put(c, v, L.cx(y) + side * L.hw(y) * 2 / 3, y, 0.76, 0, () => {
    c.globalAlpha = 0.46;
    sprite(c, 'games.laurels', 150, 128, 0, (p, ctx) => {
      for (const s of [-1, 1]) {
        p.line([[s * 6, 48], [s * 62, 33], [s * 50, -33]], 4, '#fff');
        for (let i = 0; i < 5; i++) {
          const a = i * 0.4, x = s * (24 + 36 * Math.sin(a)), y = 44 - 73 * (1 - Math.cos(a));
          p.blob(x, y, 6, 12, { f: '#fff', s: false, rot: -s * (1.65 - a * 0.66) });
        }
      }
      ctx.scale(2, 2); emblem(p, BLUE);
    });
  });
}

/** The diving pool passes far below the jump. The stands and lanes share the same parallax. */
export function pool(c: C2, v: View, L: Level, z: Zone, outline: Path2D) {
  const mid = (z.y0 + z.y1) / 2;
  c.save(); c.clip(outline); c.fillStyle = '#10234e'; c.fill(outline);
  put(c, v, L.cx(mid), mid + (v.camY - mid) * 0.55, 1, 0, () => {
    c.fillStyle = '#0c719a'; c.fillRect(-180, -720, 360, 1440);
    c.lineWidth = 6; c.strokeStyle = '#105685'; c.beginPath();
    for (let i = -2; i <= 2; i++) {
      const x = i * 72; c.moveTo(x, -646); c.lineTo(x, 646);
      for (const y of [-646, 646]) { c.moveTo(x - 17, y); c.lineTo(x + 17, y); }
    }
    c.stroke(); c.beginPath();
    for (let i = -2; i < 2; i++) { const x = (i + 0.5) * 72; c.moveTo(x, -720); c.lineTo(x, 720); }
    c.lineWidth = 5; c.strokeStyle = '#58c0ce'; c.setLineDash([12, 12]); c.stroke(); c.setLineDash([]);
    c.lineWidth = 12; c.strokeStyle = '#6193c5'; c.strokeRect(-186, -726, 372, 1452);
    c.globalAlpha = 0.44;
    for (const s of [-1, 1]) for (let i = -4; i <= 4; i++) {
      c.save(); c.translate(s * 235, i * 180); c.scale(s, 1);
      sprite(c, 'games.stands', 90, 180, 0, (p) => {
        const caps = ['#9df4ef', GOLD, '#f0d7ff', '#69a5ff'];
        for (let row = 0; row < 3; row++) {
          const x = row * 22 - 20;
          p.line([[x + 9, -82], [x + 9, 82]], 3, '#5685b3');
          for (let k = 0; k < 9; k++) {
            const y = k * 18 - 72, a = n2(k, row);
            p.dot(x, y, 7, caps[Math.floor(a * caps.length)]); p.dot(x - 3, y - 2, 2, '#fff');
          }
        }
        p.line([[15, -20], [-32, -40]], 3, '#fff');
        p.poly([[-33, -40], [-24, -4], [-13, -32]], { f: GOLD, lw: 2 });
      });
      c.restore();
    }
  });
  c.restore();
  // The white edges of the two decks mark the exact take-off and landing lines.
  for (const y of [z.y0, z.y1]) put(c, v, L.cx(y), y, 1, 0, () => {
    const h = L.hw(y); c.scale(1, y === z.y0 ? 1 : -1);
    c.fillStyle = INK; c.fillRect(-h, -3, h * 2, 29);
    c.fillStyle = '#fff'; c.fillRect(-h, 0, h * 2, 22);
    c.fillStyle = BLUE; for (let x = -h; x < h - 24; x += 48) c.fillRect(x, 0, 24, 22);
  });
}

export function target(c: C2, boil: number, hit: boolean) {
  sprite(c, hit ? 'games.landed' : 'games.mat', 160, 160, boil, (p) => {
    p.blob(0, 0, 70, 70, { f: hit ? GOLD : '#fff', lw: 4, n: 16, w: 0.02 });
    p.blob(0, 0, 57, 57, { f: BLUE, lw: 2.4, n: 16, w: 0.02 });
    p.blob(0, 0, 43, 43, { f: '#fff', lw: 2.4, w: 0.02 });
    for (const s of [-1, 1]) {
      p.line([[s * 48, 0], [s * 63, 0]], 5, AQUA); p.line([[0, s * 48], [0, s * 63]], 5, AQUA);
    }
    p.blob(0, 0, 70 * 0.42, 70 * 0.42, { f: hit ? '#fff28b' : GOLD, lw: 3, w: 0.02 });
    emblem(p, INK);
  });
}

export function trampoline(c: C2, boil: number) {
  sprite(c, 'games.trampoline', 140, 130, boil, (p) => {
    for (const s of [-1, 1]) for (const k of [-1, 1]) p.limb([[s * 34, k * 24], [s * 44, k * 37]], 6, '#fff', 2);
    p.blob(0, 5, 54, 42, { f: '#dc8c26', lw: 4, n: 14, w: 0.02 });
    p.blob(0, 0, 54, 42, { f: GOLD, lw: 4, n: 14, w: 0.02 });
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6, x = Math.cos(a), y = Math.sin(a);
      p.line([[x * 41, y * 31], [x * 48, y * 37]], 4, '#fff');
    }
    p.blob(0, 0, 40, 30, { f: BLUE, dots: '#1e3997', lw: 3, n: 14, w: 0.02 });
    for (const y of [9, -6]) p.poly([[-20, y], [0, y - 14], [20, y], [20, y + 10], [0, y - 3], [-20, y + 10]], { f: y > 0 ? AQUA : '#fff', lw: 2.4 });
  });
}

export function base(c: C2, boil: number) {
  sprite(c, 'games.blocks', 150, 120, boil, (p) => {
    p.poly([[-50, 5], [50, 5], [50, 35], [-50, 35]], { f: BLUE, lw: 4 });
    for (const s of [-1, 1]) {
      p.shape([[s * 21, -16], [s * 56, -16], [s * 58, 38], [s * 24, 38]], { f: '#fff', lw: 4 });
      for (const y of [3, 17]) p.line([[s * 36, y + 6], [s * 46, y - 4]], 5, BLUE);
    }
  });
}

export function cannon(c: C2, boil: number) {
  sprite(c, 'games.cannon', 110, 160, boil, (p, ctx) => {
    p.shape([[-30, 45], [-28, -48], [28, -48], [30, 45], [0, 57]], { f: BLUE, lw: 4 });
    p.line([[-19, -36], [-19, -7]], 5, AQUA);
    p.limb([[-27, 31], [0, 43], [27, 31]], 8, GOLD, 2);
    p.limb([[-29, -29], [0, -21], [29, -29]], 7, '#fff', 2);
    p.blob(0, -48, 31, 14, { f: GOLD, lw: 3.6 }); p.blob(0, -48, 22, 8.6, { f: INK, lw: 2 });
    ctx.translate(0, 6); emblem(p, '#fff');
  });
}

/** The stripes turn red with the existing low-ball warning on the floor. */
export function ball(c: C2, boil: number, low: boolean) {
  sprite(c, low ? 'games.poloLow' : 'games.polo', 84, 84, boil, (p) => {
    const colour = low ? '#ff4f6d' : BLUE;
    const q = p.blob(0, 0, 34, 34, { f: '#ffda42', lw: 4, w: 0.02 });
    p.clip(q, () => {
      p.limb([[-31, 31], [-9, 6], [-17, -23], [2, -37]], 11, colour, 2.4);
      p.limb([[4, 39], [22, 12], [12, -17], [30, -32]], 11, colour, 2.4);
      p.line([[-42, -4], [-4, 15], [40, -8]], 2.8);
      p.blob(-13, -20, 10, 4, { f: '#fff', s: false, rot: -0.5 });
    });
  });
}

/** Half of a gilt hoop, with white grip tape and a glint that follows the rim. */
export function hoop(c: C2, rx: number, ry: number, angle: number, t: number) {
  c.beginPath(); c.ellipse(0, 0, rx, ry, 0, angle, angle + Math.PI);
  c.strokeStyle = INK; c.lineWidth = 16; c.stroke();
  c.strokeStyle = GOLD; c.lineWidth = 10; c.stroke();
  c.strokeStyle = '#fff696'; c.lineWidth = 4; c.stroke();
  c.lineCap = 'butt';
  for (const a of [angle + 0.55, angle + Math.PI - 0.55]) {
    c.beginPath(); c.ellipse(0, 0, rx, ry, 0, a - 0.2, a + 0.2);
    c.strokeStyle = BLUE; c.lineWidth = 10; c.stroke();
    c.beginPath(); c.ellipse(0, 0, rx, ry, 0, a - 0.08, a + 0.08);
    c.strokeStyle = '#fff'; c.stroke();
  }
  const a = (t * 3) % (2 * Math.PI);
  if (a >= angle && a < angle + Math.PI) {
    c.translate(Math.cos(a) * rx, Math.sin(a) * ry);
    sprite(c, 'games.shine', 36, 36, 0, (p) => p.star(0, 0, 14, { f: '#fff', s: false, n: 4, in: 0.35 }));
  }
}
