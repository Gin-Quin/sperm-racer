// The incubator, circuit 5: tanks, airlocks and scanners. Only the casings stretch to fit a lane. The arrows and swimmers keep their proportions.
import { INK, sprite, type C2 } from './ink';
import type { View } from './things';

const MINT = '#7dffe0', PINK = '#ff9ad0', STEEL = '#6579a8';

/** An open airlock. Its two chevrons move up the clear strip between the lights. */
export function airlock(c: C2, v: View, x: number, y: number, w: number) {
  c.save(); c.translate(x, y);
  c.save(); c.scale(w / 63, v.S);
  sprite(c, 'labDoor', 154, 190, v.boil, (p) => {
    p.poly([[-39, -70], [39, -70], [39, 90], [-39, 90]], { f: '#13ce87', s: false, a: 0.62 });
    for (const s of [-1, 1]) {
      p.line([[s * 37, -58], [s * 37, 74]], 3, '#d6ff94');
      p.poly([[s * 64, -59], [s * 37, -59], [s * 37, -44], [s * 49, -32], [s * 49, 8], [s * 64, 8]], { f: STEEL, lw: 4 });
      p.limb([[s * 55, -46], [s * 55, -4]], 9, '#aaff65', 2.6);
      p.blob(s * 47, -49, 8, 8, { f: '#aaff65', lw: 3 }); p.dot(s * 45, -52, 2.5, '#fff');
    }
  });
  c.restore(); c.scale(v.S, v.S);
  for (let i = 0; i < 2; i++) {
    c.save(); c.translate(0, 70 - ((v.t * 1.6 + i * 0.5) % 1) * 90);
    sprite(c, 'labArrow', 50, 42, v.boil, (p) => {
      p.poly([[-17, -4], [0, -19], [17, -4], [17, 7], [0, -6], [-17, 7]], { f: '#fff', lw: 3.2, off: 0 });
    });
    c.restore();
  }
  c.restore();
}

/** The moving copy is drawn behind this glass. The tank and its level marks fit all lane widths. */
export function tank(c: C2, v: View, x: number, y: number, w: number) {
  c.save(); c.translate(x, y - 27 * v.S); c.scale(w / 63, v.S);
  const scan = 25 * Math.sin(v.t * 3);
  c.fillStyle = 'rgba(255,255,255,.28)'; c.fillRect(-62, scan - 6, 124, 7);
  c.fillStyle = '#d2fffc'; c.fillRect(-62, scan, 124, 2);
  sprite(c, 'labTank', 142, 94, v.boil, (p) => {
    p.line([[-54, -20], [-54, -3]], 4, '#fff');
    for (const i of [-2, -1, 0, 1, 2]) p.line([[i % 2 ? 55 : 50, i * 9], [62, i * 9]], 2.6, '#674497');
    for (const [bx, by, r] of [[-47, 19, 5], [-39, 6, 3], [40, -15, 5]]) p.blob(bx, by, r, r, { s: '#f5eaff', lw: 2 });
    for (const cy of [-34, 34]) {
      p.limb([[-58, cy], [58, cy]], 12, STEEL, 3.8);
      for (const s of [-1, 1]) p.dot(56 * s, cy, 2.8, '#d8f6ff');
    }
    p.limb([[-18, -34], [18, -34]], 9, '#ff5772', 2.6);
    p.line([[-14, -36], [0, -36]], 2, '#fff7de');
  });
  c.restore();
}

/** The four corners of a scanner distinguish the copy from a shielded racer. */
export function cloneFrame(c: C2, v: View, k: number) {
  c.save(); c.scale(k, k); c.translate(0, 4);
  sprite(c, 'labFrame', 82, 82, v.boil, (p) => {
    p.blob(0, 0, 34, 34, { f: MINT, a: 0.55, s: false });
    for (const s of [-1, 1]) for (const d of [-1, 1]) p.limb([[s * 17, d * 32], [s * 32, d * 32], [s * 32, d * 17]], 4.5, MINT, 2.5);
  });
  c.lineWidth = 3.4; c.strokeStyle = '#fff'; c.setLineDash([9, 7]); c.lineDashOffset = -v.t * 30 / k;
  c.beginPath(); c.arc(0, 0, 34, 0, 7); c.stroke(); c.restore();
}

/** A pink scan flips the picture. A mint scan pairs you with a copy. */
export function scanner(c: C2, v: View, a: number, b: number, y: number, flip: boolean) {
  const col = flip ? PINK : MINT, key = flip ? 'flip' : 'clone', w = (b - a) / v.S;
  c.save(); c.translate(a, y); c.scale(v.S, v.S);
  c.fillStyle = col; c.globalAlpha = 0.35; c.fillRect(0, -33, w, 33);
  c.fillStyle = INK; c.fillRect(0, -8, w, 16); c.globalAlpha = 1;
  c.fillStyle = col; c.fillRect(0, -5, w, 10);
  c.fillStyle = '#fff'; c.fillRect(0, -2, w, 4); c.fillRect(0, -19 - Math.sin(v.t * 7) * 12, w, 3);
  for (const s of [-1, 1]) {
    c.save(); c.translate(s < 0 ? 0 : w, -12); c.scale(-s, 1);
    sprite(c, 'labEmitter' + key, 66, 78, v.boil, (p) => {
      p.poly([[-18, -27], [8, -27], [19, -15], [19, 17], [9, 28], [-18, 28]], { f: STEEL, lw: 4 });
      p.limb([[11, -16], [11, 16]], 9, col, 3);
      for (const i of [-1, 0, 1]) p.line([[-10, i * 10], [-4, i * 10]], 3.4);
    });
    c.restore();
  }
  c.translate(w / 2, -6);
  const pulse = 1.1 + Math.sin(v.t * 6) * 0.06; c.scale(pulse, pulse);
  sprite(c, 'labScan' + key, 110, 82, v.boil, (p) => {
    p.shape([[-42, -28], [0, -31], [42, -28], [44, 0], [42, 28], [0, 31], [-42, 28], [-44, 0]], { f: col, lw: 4.5 });
    p.line([[0, -21], [0, 21]], 3);
    for (const s of [-1, 1]) {
      if (flip) p.poly([[s * 36, 0], [s * 19, -15], [s * 19, -6], [s * 7, -6], [s * 7, 6], [s * 19, 6], [s * 19, 15]], { f: '#fff', lw: 3, off: 0 });
      else {
        const x = s * 19;
        p.line([[x, 3], [x + 9 * s, 9], [x - 6 * s, 14], [x, 19]], 3);
        p.blob(x, -6, 11, 12, { f: '#fff', lw: 3 }); p.dot(x - 3.5, -6, 2.1); p.dot(x + 3.5, -6, 2.1);
      }
    }
  });
  c.restore();
}
