// Seen from above. Nothing breaks the white until the first green patch appears.
import { n2 } from '../../../shared/rng';
import * as audio from '../../audio';
import { drawCreature } from '../../beast/draw';
import { TINTS } from '../../beast/kit';
import { partOf } from '../../beast/parts';
import { BODY, INK, Pen, type C2 } from '../../draw/ink';
import type { Board } from '../../draw/siege';
import type { View } from '../../draw/things';
import { tr } from '../../i18n';
import { at, ease, lerp, span } from '../../intro/cast';
import { partner } from '../../intro/valley';
import type { Race } from '../../race';
import { remaining, type Glide } from '../l12-sky';
import { contact, DETAIL, diving, height, NOSE, rally, ZOOM } from './l12-landing';

const { min, sin, PI } = Math;

const motion = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)');
export function launchHaptics() {
  if (audio.prefs.haptics) try { navigator.vibrate?.([90, 30, 60, 30, 30]); } catch { /* not supported */ }
}

/** Large green islands passing under the camera. The last one is the cheek
 * itself, drawn in the same coordinates as the first frame of the film. */
function surface(c: C2, H: number, x: number, left: number, still: boolean) {
  const b = partner(0);
  if (left > 1.15) {
    const scroll = still ? x * 1.45 - 420 : x * 5.7 - 1660;
    c.fillStyle = TINTS[b.col].a; c.fillRect(-220, -H - 20, 440, H * 2 + 40);
    c.fillStyle = '#406ac522';
    for (let i = 0; i < 10; i++) {
      const y = (scroll + 140 * i) % 1400;
      c.beginPath(); c.ellipse(i % 2 ? 110 : -95, (y + 1400) % 1400 - 700, 25, 30, 0, 0, 7); c.fill();
    }
    const green = TINTS[b.layers.find(l => partOf(l.p).cat === 'skin')!.c].a;
    const i = Math.floor(scroll / 1480);
    for (const j of [i, i + 1]) {
      const p = new Pen(c, 21 + j, 0, INK, 0);
      const dx = (j % 2 ? -1 : 1) * (180 + n2(j, 2) * 260);
      p.blob(dx, scroll - j * 1480, 570, 455, { f: green, lw: 10, rot: dx * 0.0007, w: 0.1 });
    }
  }
  if (left < 2.1) {
    const [tx, ty] = contact(x), turn = ease(span(left, 0, 1.25));
    const zoom = ZOOM + 33 * turn, distance = min(11, left * 8.6);
    c.save();
    const rim = new Path2D();
    if (left > 1.15) {
      const edge = lerp(H + 130, -H - 130, span(left, 1.15, 2.1));
      rim.moveTo(-225, -H - 150); rim.lineTo(225, -H - 150);
      rim.lineTo(225, edge - 85); rim.quadraticCurveTo(10, edge + 100, -225, edge + 55); rim.closePath();
      c.clip(rim);
    }
    c.translate(0, height(H)); c.scale(zoom, zoom);
    c.translate(-lerp(tx, 26, turn), -ty - distance);
    drawCreature(c, b, { t: 1, boil: 0, calm: true, bare: true, skinInk: 4 / zoom });
    c.restore();
    if (left > 1.15) { c.strokeStyle = INK; c.lineWidth = 10; c.stroke(rim); }
  }
}

/** A foreshortened silhouette. Its offset, penumbra and size all follow altitude. */
function shadow(c: C2, x: number, y: number, altitude: number, phase: number, alpha: number) {
  const lift = altitude / (altitude + 58), radius = 18 - 8 * lift, blur = 1 + 6 * lift;
  c.save(); c.translate(x + 0.34 * altitude, y + 0.78 * altitude);
  c.fillStyle = c.strokeStyle = INK; c.lineCap = 'round';
  c.globalAlpha = alpha * (0.4 - 0.15 * lift) / 4;
  for (let i = 0; i < 4; i++) {
    const r = radius + blur * (i - 1) * 0.65;
    c.beginPath(); c.ellipse(0, 0, r, r * 0.65, 0, 0, 7); c.fill();
    c.beginPath(); c.moveTo(0, r * 0.59);
    for (let j = 1; j <= 10; j++) c.lineTo(sin(phase - 0.54 * j) * j * 0.055 * r, r * (0.6 + j * 0.21));
    c.lineWidth = r * 0.36; c.stroke();
  }
  c.restore();
}

/** Long streaks at the edges, then a tighter slipstream splitting round the head. */
function rush(c: C2, H: number, g: Glide, pressure: number, fade: number) {
  c.save(); c.lineCap = 'round';
  for (let i = 0; i < 36; i++) {
    const u = (n2(i, 8) + g.x * (0.007 + 0.009 * n2(i, 9))) % 1;
    const x = (i % 2 ? 1 : -1) * (56 + 142 * n2(i, 11)), y = (u * 2 - 1) * (H + 150);
    const length = (48 + n2(i, 12) * 152) * (0.78 + 0.38 * pressure);
    c.globalAlpha = sin(u * PI) * (0.24 + 0.58 * n2(i, 21)) * fade;
    c.lineWidth = 1 + 3.8 * n2(i, 17); c.strokeStyle = i % 6 === 0 ? '#466ac0' : '#fff';
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + x * 0.047, y + length); c.stroke();
  }
  c.restore();
}

function slipstream(c: C2, t: number, wind: number) {
  const p = new Pen(c, 3, 0, INK, 0);
  for (const d of [-1, 1]) {
    const shake = sin(t * 34 + d) * 1.5;
    for (let i = 0; i < 3; i++) {
      const a = 22 + i * 5 + shake, len = 42 + (sin(31 * t + 5 * i + d) + 1) * 14 + i * 12;
      p.ribbon([[d * (7 + 7 * i), -21], [d * a, -15], [d * a, 9], [d * (a + 4), 20], [d * (a + 2), len]],
        u => (1 - u) * (i === 0 ? 3.6 : 1.9), { f: '#fff', s: false, off: 0, a: wind * (0.95 - i * 0.24) });
    }
    // A tear drawn out by the air on either side of the face.
    const u = (t * 5 + d * 0.19) % 1;
    p.ribbon([[d * 10, -1], [d * 17, 7], [d * (18 + shake), 20 + 18 * u]],
      f => (1 - f) * 2.6, { f: '#e1fbff', off: 0, s: false, a: wind });
    p.blob(d * (18 + shake + 8 * u), 23 + 31 * u, 1.5, 3.4, { f: '#fff', off: 0, s: false, a: wind * (1 - u) });
  }
}

export function flight(c: C2, v: View, race: Race, g: Glide) {
  const { t, x } = g, k = v.W / 400, H = v.H / (2 * k), left = remaining(g);
  const still = motion && motion.matches;
  const clear = ease(span(t, 1.45, 3.05)), lift = g.h / (g.h + 58);
  const pulse = Math.exp(-7 * (t - g.last)), rise = ease(span(t, 0, 1.4));
  const approach = ease(span(left, 1.25, 0.25)), strike = span(left, 0.65, 0) ** 2;
  const pressure = span(g.vx, 65, 210) + 0.25 * pulse, fade = ease(span(left, 0, 0.23));
  const wind = (still ? 0.3 : 1) * rise * fade * (0.66 + 0.34 * pressure);
  const tremor = still ? 0 : wind * (sin(45 * t) + 0.6 * sin(t * 71));
  // The camera follows from above. Height changes the scale and the shadow,
  // never the direction of travel. At contact the leading edge is at height(H).
  const drift = still ? 0 : (sin(2 * t) * 21 + 2.1 * tremor) * (1 - approach);
  const hit = height(H) + NOSE * ZOOM / DETAIL;
  const y = lerp(0.39 * H, hit + H * (still ? 0.04 : 0.12), rise);
  const py = lerp(y, hit, strike) + (2.8 * tremor - 8 * pulse) * (1 - approach);
  const phase = g.phase;
  c.save(); c.translate(v.W / 2, v.H / 2); c.scale(k, k);
  if (clear) surface(c, H, x, left, still);
  if (clear < 1) {
    c.globalAlpha = 1 - clear; c.fillStyle = '#fff'; c.fillRect(-220, -H - 20, 440, H * 2 + 40); c.globalAlpha = 1;
  }
  shadow(c, drift, py, g.h, phase, 0.54 + 0.46 * clear);
  if (!still) rush(c, H, g, pressure, clear * fade);
  const scale = lerp(ZOOM / DETAIL, 1.24 + 0.68 * lift + 0.11 * pulse, fade);
  at(c, drift, py, scale, 0, () => {
    diving(c, race.me, v.boil, phase, wind, 0.54 + 0.55 * pulse * fade, t, left);
    if (wind) slipstream(c, t, wind);
  });
  rally(c, v.boil, t, H, drift, py);
  c.restore();
}

export function flightHud(b: Board, race: Race, g: Glide) {
  const { c, k, W, H } = b, beat = Math.exp(-8 * (g.t - g.last));
  const a = ease(span(g.t, 0.42, 0.88)) * ease(span(remaining(g), 0.38, 1));
  if (!a) return;
  c.save(); c.globalAlpha = a;
  const best = race.farthest > 0 && g.x > race.farthest;
  b.text(`${Math.round(g.x)} m`, W / 2, b.top + 48 + 37 * k, (43 + 3 * beat) * k, { f: best ? '#ffe45c' : '#fff', w: W * 0.66 });
  const y = H - b.bottom - Math.min(115 * k, H * 0.18);
  b.text(tr('Frétille !', 'Wiggle!'), W / 2, y, (42 + beat * 3) * k, { f: '#ffe45c' });
  b.text(tr('Va le plus loin possible !', 'Go as far as you can!'), W / 2, y + 42 * k, 24 * k, { f: '#fff', font: BODY, w: W - 44 * k });
  c.restore();
}
