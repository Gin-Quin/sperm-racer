// Pictures, sounds and words of level 12: the pink arrows, the walls of doubt, the flowers, the crowd that turns into an arrow, and the sprint. What comes next is in `l12-flight.ts` and `l12-meadow.ts`.
import { n2 } from '../../../shared/rng';
import * as audio from '../../audio';
import type { Art } from '../../draw/acts';
import { BODY, INK, Pen, sprite, type C2, type P } from '../../draw/ink';
import { highest, lowest, put, X, Y, type View } from '../../draw/things';
import { bi, ordinal, tr, type Bi } from '../../i18n';
import { tad } from '../../intro/cast';
import type { Ent } from '../../level';
import type { Race } from '../../race';
import type { Stage } from '../../stage';
import type { Look } from '../../world';
import { green, loveOf, ROUND, STEP, trailX, trust, type Finale, type Heart } from '../l12';
import { flight, flightEvent, flightSound, flightTick, launchSound, lines, prepare, rose } from './l12-flight';
import { landing, landingSound, SHOW } from './l12-meadow';

const { min, max, abs, sin, cos, exp, PI, floor, atan2 } = Math, clamp = (v: number, a = 0, b = 1) => min(b, max(a, v)), ease = (u: number) => u * u * (3 - 2 * u);
const of = (r: Race) => r.act as Finale, away = (r: Race) => r.me.fin !== null || !!of(r)?.flights.has(r.me), dashing = (r: Race) => !!of(r)?.brawl && !away(r), mine = (r: Race): Heart | undefined => of(r)?.hearts.get(r.me);
export const PINK = '#ff4fae', PALE = '#ffd0ec', DEEP = '#d9208a', SICK = '#7fbf2a';

// ------------------------------------------------------------------ the arrows
/** One arrow, 70 units long, pointing up: its feathers are the two halves of a heart. `k`: 0 as usual, 1 underfoot, 2 somebody else's. */
export function dart(c: C2, k: number) {
  sprite(c, 'l12dart' + k, 76, 92, 0, (p) => {
    p.jit = 0; const f = k === 2 ? SICK : k ? '#ff86cf' : PINK, d = k === 2 ? '#d9f08a' : '#fff';
    p.shape([[0, 38], [-19, 24], [-23, 8], [-11, 2], [0, 13], [11, 2], [23, 8], [19, 24]], { f, lw: 3.6 }); p.poly([[-6, 16], [-6, -8], [-25, -5], [0, -40], [25, -5], [6, -8], [6, 16]], { f, lw: 3.8 }); p.line([[0, 10], [0, -26]], 4.6, d);
  }, 1);
}
/** A pair of eyes that would rather be looking at something else. `l`: where to, from -1 to 1. */
function envy(c: C2, l: number, shut: number) { sprite(c, `l12envy${Math.round(l)}${shut > 0.5 ? 'z' : ''}`, 84, 46, 0, (p) => { p.jit = 0; for (const s of [-1, 1]) { p.blob(s * 18, 0, 15, 13, { f: '#eaff9a', lw: 3.2 }); if (shut > 0.5) p.line([[s * 18 - 13, 0], [s * 18 + 13, 0]], 4); else { p.blob(s * 18 + Math.round(l) * 7, 1, 5, 9, { f: '#2f6b12', s: false }); p.dot(s * 18 + Math.round(l) * 7, 0, 2.6); } p.shape([[s * 34, -14], [s * 18, -13], [s * 3, -4], [s * 5, -13], [s * 20, -20]], { f: '#7fbf2a', lw: 3 }); } }, 0.9); }
function trails(c: C2, v: View, race: Race) {
  const h = mine(race), love = loveOf(race.level), S = v.S, y0 = lowest(v) - 60, y1 = highest(v) + 60, me = race.me, t = race.t;
  for (const q of love.trails) {
    if (q.y1 < y0 || q.y0 > y1) continue; const sick = !!h && green(h, q), own = !!h?.on && h.on === q && !sick, near = abs(trailX(q, clamp(me.y + 200, q.y0, q.y1)) - me.x), jade = sick ? clamp((300 - near) / 170) : 0, lure = sick ? 1 - jade : 0, a = max(q.y0, y0), b = min(q.y1, y1);
    // The bed they lie in: soft, wide, brighter underfoot.
    c.lineCap = c.lineJoin = 'round'; const path = () => { c.beginPath(); for (let y = a, i = 0; ; y = min(b, y + 60), i++) { const x = X(v, trailX(q, y)), yy = Y(v, y); if (i) c.lineTo(x, yy); else c.moveTo(x, yy); if (y >= b) break; } };
    path(); const col = jade > 0.5 ? '#8fd13a' : '#ff5fb8'; c.strokeStyle = col; c.globalAlpha = (own ? 0.4 : 0.24) + 0.14 * lure; c.lineWidth = q.r * 1.9 * S; c.stroke(); c.globalAlpha = (own ? 0.5 : 0.22) + 0.2 * lure; c.strokeStyle = jade > 0.5 ? '#cdf07a' : '#ffc4e8'; c.lineWidth = q.r * (own ? 0.95 : 0.6) * S; c.stroke(); c.globalAlpha = 1;
    // They all move on together, a little faster when somebody follows.
    const run = ((t * (own ? 330 : 170)) % STEP + STEP) % STEP; for (let y = q.y0 + run + STEP * Math.ceil((a - q.y0 - run) / STEP); y < b; y += STEP) {
      const i = floor((y - q.y0 - run) / STEP + 0.01), x = trailX(q, y), g = atan2(trailX(q, y + 24) - trailX(q, y - 24), 48), beat = 1 + 0.13 * max(0, sin(t * 9 - i * 0.8)) + (own ? 0.1 : 0) + 0.12 * lure, fade = clamp((y - q.y0) / 90) * clamp((q.y1 - y) / 90);
      put(c, v, x, y, 0.92 * beat * max(0.2, fade), g, () => dart(c, jade > 0.5 ? 2 : own || lure > 0.5 ? 1 : 0));
      if (lure > 0.4 && i % 3 === 0) put(c, v, x + 26 * sin(i * 2.4), y + 20, 0.9 + 0.3 * sin(v.t * 9 + i), v.t + i, () => sprite(c, 'l12glint', 44, 44, 0, (p) => p.star(0, 0, 17, { f: '#fff6c0', n: 4, in: 0.22, lw: 2.4 })));
      if (sick && i % 7 === 3) put(c, v, x, y + STEP * 0.5, 0.85, 0, () => envy(c, clamp((me.x - x) / 90, -1, 1), sin(v.t * 1.7 + i) > 0.96 ? 1 : 0));
    }
  }
}

// ------------------------------------------------------------------ the walls
const FEARS: Bi[] = [['Et si c’était fermé ?', 'What if it’s shut?'], ['T’es sûr de toi, là ?', 'Are you sure about this?'], ['On devrait ralentir…', 'We should slow down…'], ['Et si ça faisait mal ?', 'What if it hurts?'], ['C’est un mur. Je crois.', 'It’s a wall. I think.'], ['Demi-tour, vite !', 'Turn back, quick!']];
function speak(c: C2, v: View, x: number, y: number, s: string, a: number) {
  if (a <= 0) return; put(c, v, x, y, 1.3 * a, 0, () => { c.font = `700 15px ${BODY}`; const w = c.measureText(s).width / 2 + 11; new Pen(c, 7, v.boil).shape([[-w, -14], [0, -17], [w, -14], [w, 9], [6, 12], [0, 24], [-5, 12], [-w, 9]], { f: '#fff6e6', lw: 2.8 }); c.fillStyle = INK; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, 0, -2); });
}
/** One of the many who make up a wall: a fretful cushion, 74 units wide. `m`: 0 worried, 1 terrified, 2 relieved. */
export const cushion = (c: C2, i: number, m: number, boil: number) => sprite(c, `l12fear${i % 3}.${m}`, 100, 124, boil, (p) => {
  const f = ['#8f84c4', '#7b72b4', '#a096d2'][i % 3]; p.shape([[-40, 46], [-43, -8], [-34, -44], [0, -56], [34, -44], [43, -8], [40, 46], [0, 53]], { f, dots: '#6a60a4', dr: 1.3, lw: 4 });
  const e = m === 1 ? 13 : 10; if (m === 2) for (const s of [-1, 1]) p.line([[s * 22, -8], [s * 14, -15], [s * 6, -8]], 3.6); else for (const s of [-1, 1]) { p.blob(s * 14, -12, e, e * 1.1, { f: '#fff', lw: 3 }); p.dot(s * 14 + (m ? 0 : [-4, 4, 0][i % 3]), -9 + m * 3, m ? 3 : 4.6); p.line([[s * 5, -30 + m * -3], [s * 23, -25 + m * 2]], 3.4); }
  if (m === 0) p.line([[-10, 18], [-4, 14], [2, 18], [9, 14]], 3.2); else if (m === 1) p.blob(0, 20, 9, 11, { f: '#4a2360', lw: 3 }); else p.line([[-9, 14], [0, 20], [9, 14]], 3.4);
}, 1);
function wallArt(c: C2, v: View, race: Race, e: Ent) {
  const w = loveOf(race.level).walls.get(e.id); if (!w) return; const h = mine(race), me = race.me, S = v.S, y = Y(v, e.y), ahead = e.y - me.y, past = e.tt ? race.t - e.tt : -1, t = v.t, big = w.giant ? 2.1 : 1, brave = h ? trust(h, me) : 0, near = clamp((1150 - ahead) / 700); if (y < -260 * S * big || y > v.H + 200 * S) return;
  // How far each door is ajar for the player: a crack of light at first, wide open at the last moment.
  const doors = w.doors.map((d) => ({ x: d.x, o: past >= 0 && abs((e.b || d.x) - d.x) < 5 ? 1 : h && d.t && green(h, d.t) ? 0 : ahead > 0 ? near * near * (w.giant ? 1 : brave) : 0, half: w.giant ? 64 + 190 * of(race).mass : 64 }));
  const cuts: [number, number][] = [...w.gaps.map(([p, q]) => [p, q] as [number, number]), ...doors.map((d) => [d.x - d.half * d.o, d.x + d.half * d.o] as [number, number])].sort((a, b) => a[0] - b[0]);
  let x = e.lo - 24; const spans: [number, number][] = []; for (const [p, q] of cuts) { if (p > x) spans.push([x, p]); x = max(x, q); } if (x < e.hi + 24) spans.push([x, e.hi + 24]);
  c.fillStyle = 'rgba(10,5,30,.3)'; for (const [p, q] of spans) c.fillRect(X(v, p), y + 26 * S, (q - p) * S, 46 * S);
  for (const d of doors) if (d.o > 0.02) { const r = (d.half * d.o + 30) * S, g = 330 * S; c.globalAlpha = 0.5 * d.o; c.fillStyle = '#ffd6f0'; c.beginPath(); c.moveTo(X(v, d.x) - r * 0.6, y - 40 * S); c.lineTo(X(v, d.x) + r * 0.6, y - 40 * S); c.lineTo(X(v, d.x) + r * 1.3, y + g); c.lineTo(X(v, d.x) - r * 1.3, y + g); c.fill(); c.globalAlpha = 1; }
  let k = 0; const mood = past >= 0 ? 2 : w.giant ? (ahead < 900 ? 1 : 0) : brave > 0.5 && ahead < 620 && ahead > -40 ? 1 : 0;
  for (const [p, q] of spans) {
    const len = q - p, n = max(1, Math.round(len / (72 * big))); if (len < 12) continue; for (let i = 0; i < n; i++, k++) { const z = len / n / 72, bx = p + (i + 0.5) * (len / n), shy = mood === 1 ? sin(t * 38 + k * 2) * 2.4 : 0; put(c, v, bx + shy, e.y + 6 + sin(t * 2.6 + k * 1.3) * 4 * big, 1, sin(t * 2 + k) * 0.03, () => { c.scale(z * 1.04, big * 1.02); cushion(c, k + e.id, mood, v.boil + k); }); }
  }
  // What gets said behind it, just loud enough.
  if (!w.giant && ahead > 260 && ahead < 1200 && past < 0) { const s = FEARS[e.id % FEARS.length], half = v.W / S / 2, bx = clamp(e.lo + (e.hi - e.lo) * (0.3 + 0.4 * ((e.id * 7) % 5) / 4), v.camX - half + 130, v.camX + half - 130); speak(c, v, bx, e.y + 96, bi(s), clamp((1200 - ahead) / 160) * clamp((ahead - 260) / 90)); }
  if (w.giant && ahead > 300 && ahead < 1700 && past < 0) speak(c, v, clamp(e.x, v.camX - 60, v.camX + 60), e.y + 200, tr('JAMAIS vous ne passerez !', 'You will NEVER get through!'), clamp((1700 - ahead) / 200) * 1.45);
}

// ------------------------------------------------------------------ the flowers
function roundArt(c: C2, v: View, race: Race, e: Ent) {
  const h = mine(race), s = h?.spin?.e === e ? h.spin : null, y = Y(v, e.y); if (y < -260 * v.S || y > v.H + 260 * v.S) return; const t = race.t, R = e.r, sweet = s ? clamp(s.done / 1.2) : 0, ill = s ? clamp((s.done - 1.3) / 1.3) : 0;
  put(c, v, e.x, e.y, 1, 0, () => {
    c.globalAlpha = 0.28; c.fillStyle = '#fff2b0'; c.beginPath(); c.arc(0, 0, R + 62 + 10 * sin(v.t * 5), 0, 7); c.fill(); c.globalAlpha = 1;
    c.save(); c.rotate(t * 1.1 * -e.b); const z = 1 + 0.05 * sin(v.t * 6) + 0.12 * sweet; c.scale(z * R / 122, z * R / 122);
    sprite(c, 'l12rose' + (ill > 0.5 ? 1 : 0), 330, 330, v.boil, rose(ill > 0.5 ? 1 : 0), 0.8); c.restore();
    // Arrows all the way round: they never get anywhere.
    c.strokeStyle = ill > 0.5 ? '#c79ad8' : '#ff8fce'; c.globalAlpha = 0.7; c.lineWidth = 40; c.beginPath(); c.arc(0, 0, R, 0, 7); c.stroke(); c.globalAlpha = 1;
    for (let i = 0; i < 9; i++) { const a = (i / 9) * PI * 2 - t * 2.6 * e.b; c.save(); c.translate(cos(a) * R, sin(a) * R); c.rotate(a + (e.b > 0 ? 0 : PI)); c.scale(0.7, 0.7); dart(c, s ? 1 : 0); c.restore(); }
    sprite(c, `l12face${ill > 0.5 ? 2 : s ? 1 : 0}`, 150, 130, v.boil, (p) => { p.blob(0, 0, 56, 52, { f: '#fff3c8', lw: 4 }); if (ill > 0.5) for (const s of [-1, 1]) p.line([[s * 20 - 9, -14], [s * 20 + 9, -4], [s * 20 - 9, 4], [s * 20 + 8, 10]], 4); else for (const q of [-1, 1]) p.line([[q * 30, -8], [q * 20, s ? -18 : -2], [q * 10, -8]], 4.6); for (const q of [-1, 1]) p.blob(q * 34, 12, 9, 6, { f: '#ffb0a0', s: false }); p.shape(s ? [[-18, 14], [0, 18], [18, 14], [10, 34], [-10, 34]] : [[-13, 16], [0, 26], [13, 16], [0, 31]], { f: '#b0405c', lw: 3.4 }); });
  });
  // The way out, and when: one arrow straight up the track, beside the flower.
  const side = e.b > 0 ? 1 : -1, near = clamp(1.4 - abs(race.me.y - e.y) / 700), blink = s ? 1 + 0.35 * max(0, sin(v.t * 11)) : 1; if (near > 0) for (let i = 0; i < 3; i++) put(c, v, e.x + side * R, e.y + 90 + i * 74, (0.95 + 0.1 * i) * blink * near, 0, () => { c.globalAlpha = s ? 1 : 0.8; dart(c, 1); c.globalAlpha = 1; });
}

// ------------------------------------------------------------------ the crowd
const N = 170;
/** Where everybody goes, seen from the player: a heart first, then one single arrow with the player for a tip. */
const HEART: P[] = [], ARROW: P[] = [];
for (let i = 0; i < N; i++) { const a = (i / N) * PI * 2, k = 0.86 + 0.2 * n2(i, 3); HEART.push([16 * sin(a) ** 3 * 17 * k, (13 * cos(a) - 5 * cos(2 * a) - 2 * cos(3 * a) - cos(4 * a)) * 17 * k + 30]); const u = n2(i, 5), q = n2(i, 6); if (i % 5 < 3) { const s = i % 2 ? 1 : -1; ARROW.push([s * u * 270 + (q - 0.5) * 30, 60 - u * 300 + (n2(i, 7) - 0.5) * 60]); } else ARROW.push([(q - 0.5) * 110, -120 - u * 640]); }
function crowd(c: C2, v: View, race: Race) {
  const a = of(race), [y0, y1] = loveOf(race.level).swarm, me = race.me; if (me.y < y0 - 700 || me.y > y1 + 1500 || away(race)) return; const m = a.mass, over = clamp((me.y - y1 + 100) / 900), t = race.t, w = ease(clamp((m - 0.55) / 0.3));
  for (let i = 0; i < N; i++) {
    const lag = n2(i, 11) * 0.42, come = ease(clamp((m - lag) / 0.16)), side = i % 2 ? 1 : -1, hx = HEART[i][0] * (1 - w) + ARROW[i][0] * w + sin(t * 3 + i) * 7, hy = HEART[i][1] * (1 - w) + ARROW[i][1] * w + sin(t * 4 + i * 2) * 8;
    // Those who have not joined yet swim along the banks, and look on.
    const hx0 = side * (560 - 90 * n2(i, 12)), hy0 = ((n2(i, 13) * 2400 + (t * 120) % 2400) % 2400) - 1100; const x = (race.level.cx(me.y) + hx0 - me.x) * (1 - come) + hx * come + side * over * over * 1500, y = hy0 * (1 - come) + hy * come + over * (900 * n2(i, 14) - 200); if (come <= 0 && (me.y < y0 || me.y > y1)) continue;
    put(c, v, me.x + x, me.y + y, 0.74 * v.fat * (1 - 0.5 * over), clamp(sin(t * 3 + i) * 0.16 + side * over * 0.8, -1, 1), () => tad(c, i % 5, t * 26 + i));
  }
}

// ------------------------------------------------------------------ the sprint
let halo: HTMLCanvasElement | null = null;
/** The light at the end: painted once, then only stretched. */
function glow(): HTMLCanvasElement { if (halo) return halo; halo = document.createElement('canvas'); halo.width = halo.height = 256; const c = halo.getContext('2d')!, g = c.createRadialGradient(128, 128, 6, 128, 128, 128); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.34, 'rgba(255,255,255,.93)'); g.addColorStop(0.62, 'rgba(255,240,250,.5)'); g.addColorStop(1, 'rgba(255,225,245,0)'); c.fillStyle = g; c.fillRect(0, 0, 256, 256); return halo; }
/** Every arrow there is comes in from the sides, and they all agree at last. */
function rush(c: C2, v: View, race: Race) {
  const a = of(race), S = v.S, y0 = max(a.from, lowest(v) - 60), y1 = min(a.edge, highest(v) + 60), t = race.t; if (race.me.y < a.from - 1500 || y1 < y0) return;
  for (let k = 0; k < 7; k++) { const off = k - 3; for (let y = y0 - ((y0 - a.from) % STEP) + ((t * 420) % STEP); y < y1; y += STEP) { const u = clamp((y - a.from) / (a.edge - a.from)), gap = 128 * (1 - ease(clamp(u * 1.35))), wob = 40 * sin(u * 22 + k * 1.7) * (1 - u), x = race.level.cx(y) + off * gap + wob; if (abs(off * gap) > 190 && u > 0.02 && gap < 20) continue; put(c, v, x, y, (off ? 0.8 : 1.05) + 0.12 * sin(t * 12 - y / 90), 0, () => { c.globalAlpha = clamp((y - a.from) / 500) * (off ? 0.8 : 1); dart(c, off % 2 ? 0 : 1); c.globalAlpha = 1; }); } }
  // The ramp: ten arrows side by side. Whoever takes off uses one up.
  const left = 10 - a.flights.size, ry = a.edge - 90; if (Y(v, ry) > -200) { const cx = race.level.cx(a.edge); c.fillStyle = '#ffd0ec'; c.strokeStyle = INK; c.lineWidth = 5 * S; c.beginPath(); c.moveTo(X(v, cx - 190), Y(v, ry - 130)); c.lineTo(X(v, cx + 190), Y(v, ry - 130)); c.lineTo(X(v, cx + 230), Y(v, a.edge)); c.lineTo(X(v, cx - 230), Y(v, a.edge)); c.closePath(); c.fill(); c.stroke(); for (let i = 0; i < left; i++) put(c, v, cx + (i - (left - 1) / 2) * 40, ry - 40, 0.75, 0, () => dart(c, 1)); }
}
/** Everything fades but the speed. */
function dashOver(c: C2, v: View, race: Race) {
  const a = of(race), { W, H } = v, d = a.dash, q = clamp(a.rate / 11), y0 = Y(v, a.edge), r = W * (0.35 + 1.4 * d * d + 0.1 * q) * (1 + sin(v.t * 21) * 0.018 * (1 + q * 2)), cy = max(y0, -H * 0.03 * (1 - d));
  c.fillStyle = '#fff6fc'; c.globalAlpha = 0.45 * d * d; c.fillRect(-30, -30, W + 60, H + 60); c.globalAlpha = 1; if (y0 > -40) c.fillRect(-30, -30, W + 60, y0 + 30); c.drawImage(glow(), W / 2 - r, cy - r, r * 2, r * 2); lines(c, W, H, W / 2, cy, v.t, 0.25 + 0.75 * q, '#ff6fc0');
}
const HEAT = ['#ffc4e6', '#ff9ad8', '#ff6fc4', '#ff4fae', '#ffe45c'];

// ------------------------------------------------------------------ what has already been said during this race
interface Told { race: Race | null; drum: number; note: number; wall: number; step: number; turns: number }
const told: Told = { race: null, drum: 0, note: 0, wall: -1, step: 0, turns: 0 };
const SCALE = [0, 2, 4, 7, 9];
const thumbFlick = (c: C2, W: number, H: number, t: number) => { const k = W / 400, u = (t * 1.4) % 1, f = u < 0.3 ? 0 : u < 0.5 ? (u - 0.3) / 0.2 : 1; c.save(); c.globalAlpha = u > 0.8 ? (1 - u) * 5 : 1; c.translate(W / 2, H * 0.86 - 120 * k * f); c.scale(k, k); sprite(c, 'thumb', 90, 130, floor(t * 7) % 3, thumb); c.restore(); };
/** The usual ghost thumb. */
export const thumb = (p: Pen) => { p.shape([[-17, 58], [-20, 10], [-17, -18], [0, -30], [17, -18], [20, 10], [17, 58]], { f: '#ffd0b0', lw: 3.6 }); p.shape([[-10, -8], [-8, -20], [0, -23], [8, -20], [10, -8], [0, -3]], { f: '#fff0e4', lw: 2.4 }); p.line([[-9, 16], [0, 19], [9, 16]], 2.4); };

export const art: Art = {
  won: SHOW,
  quiet: (r) => dashing(r) || away(r),
  hides: (_, r) => away(r),
  scene: (c, v, race) => { if (!away(race)) return false; c.fillStyle = '#7fcf7a'; c.fillRect(-30, -30, v.W + 60, v.H + 60); return true; },
  floor(c, v, race) { trails(c, v, race); rush(c, v, race); },
  thing(c, v, _b: Look, race, e) { if (e.a === ROUND) roundArt(c, v, race, e); else wallArt(c, v, race, e); },
  under(c, v, race) {
    if (away(race)) return; crowd(c, v, race); const h = mine(race), m = race.me; if (!h || race.t < 0) return;
    // The more they carry you, the longer the train of pink behind you.
    const n = min(7, floor(h.elan * 1.7 + (h.on ? 1 : 0))); for (let i = n; i > 0; i--) { const s = h.spin; put(c, v, m.x - m.lean * i * 16, m.y - 34 - i * 27, (0.8 - i * 0.055) * v.fat, m.lean * 0.5, () => { c.globalAlpha = s ? 0 : 0.62 - i * 0.07; sprite(c, 'l12wake', 90, 60, 0, (p) => { p.jit = 0; p.poly([[0, -24], [36, 14], [22, 20], [0, -4], [-22, 20], [-36, 14]], { f: '#ff7cc8', s: false }); }); c.globalAlpha = 1; }); }
  },
  over(c, v, race) {
    if (race.me.fin !== null) return; if (away(race)) return flight(c, v, race, of(race)); if (dashing(race)) return dashOver(c, v, race); const h = mine(race); if (!h) return;
    const g = clamp((h.elan - 0.6) / 3.4), sick = clamp(1 - (race.t - h.bit) / 0.9); if (g > 0.02) lines(c, v.W, v.H, v.W / 2, v.H * 0.2, v.t, 0.16 + 0.5 * g, race.level.world.look.dark ? '#ffc4e8' : '#ff5fb8');
    if (sick > 0 && h.bit > 0) { c.globalAlpha = 0.4 * sick; c.fillStyle = '#6fbf2a'; c.fillRect(-30, -30, v.W + 60, v.H + 60); c.globalAlpha = 1; } if (h.spin && h.spin.done > 0.5) thumbFlick(c, v.W, v.H, v.t);
  },
  /** Further back than usual, and lower: at that speed, what counts is what comes next. */
  camera(race, q, dt) {
    const m = race.me, L = race.level, a = of(race); if (away(race) || race.t < 0 || !a) return false; const h = mine(race), s = h?.spin, hall = m.y > loveOf(L).swarm[0] && m.y < loveOf(L).swarm[1], fast = clamp((m.v - 520) / 900), far = m.y + min(800, 170 + m.v * 0.5); let lo = 1e9, hi = -1e9;
    for (const y of [m.y - 30, (m.y + far) / 2, far]) { const [p, r] = L.span(m.x, y); lo = min(lo, p); hi = max(hi, r); } const need = max(420, min(760, hi - lo + 90)), k = (r: number) => 1 - exp(-r * dt);
    const z = s ? 0.66 : hall ? 0.5 : max(0.49, min(400 / need, 0.94 - 0.44 * fast)), low = s ? 0.56 : hall ? 0.62 - 0.16 * clamp(a.mass * 1.6) : dashing(race) ? 0.7 : 0.62 + 0.14 * fast;
    q.z += (z - q.z) * k(z < q.z ? 2.6 : 1.4); q.low += (low - q.low) * k(1.8); const y = s ? s.e.y + 60 : m.y + min(60, m.v * 0.06); q.y += (y - q.y) * k(s ? 5 : 15); if (!s) q.y = max(q.y, m.y - 40);
    const free = max(0, (hi - lo + 90 - 400 / q.z) / 2), mid = (lo + hi) / 2, off = m.x - mid, x = s ? s.e.x : mid + max(-free, min(free, off)) + max(-34, min(34, off * 0.18)); q.x += (x - q.x) * k(6); return true;
  },
  cover: (b, race, age, how) => { if (how === 'won') landing(b, race, age); },
  hud(b, race) {
    if (!dashing(race)) return; const { c, W, H, k, t } = b, a = of(race), m = race.me, q = clamp(a.rate / 10), v = Math.round(m.v / 4), j = q * 5 * k, x = W / 2 + (n2(floor(t * 30), 3) - 0.5) * j, y = b.top + 130 * k + (n2(floor(t * 30), 4) - 0.5) * j, col = HEAT[min(4, floor(q * 5))];
    b.text(String(v), x, y, (80 + 24 * q) * k, { f: '#fff', w: 200 * k }); b.text('km/h', x, y + 58 * k, 21 * k, { f: col }); b.text(ordinal(m.rank), 16 * k, b.top + 26 * k, 40 * k, { a: 'left', f: m.rank <= 3 ? '#ffe45c' : '#ffb0dc' });
    // Hearts that beat as fast as the thumb.
    const beat = 1 + 0.1 * abs(sin(t * (7 + q * 9))), word = a.rate < 3.2 ? tr('FRÉTILLE !', 'WIGGLE!') : a.rate < 5.5 ? tr('PLUS VITE !', 'FASTER!') : a.rate < 8 ? tr('ENCORE !', 'MORE!') : tr('À LA FOLIE !', 'MADLY!'); b.text(word, W / 2, H * 0.82, 50 * k * beat, { f: a.rate < 3.2 ? '#fff' : col, w: W - 40 * k });
    if (a.rate < 3.4) { const g = sin(t * 13) * 66 * k; c.save(); c.translate(W / 2 + g, H * 0.92); c.scale(k, k); c.rotate(g / k / 400); sprite(c, 'thumb', 90, 130, floor(t * 7) % 3, thumb); c.restore(); }
  },
  event(e, stage) {
    const race = stage.race!, m = race.me, yours = e.r === m, S = audio.studio(), f = audio.fx; if (away(race) && !e.k.startsWith('mine:') && e.k !== 'finish') return e.k !== 'mood';
    switch (e.k) {
      case 'stretch': return true; case 'transe': return dashing(race) || !!mine(race)?.on;
      case 'hit': if (!yours || e.s !== 'doubt') return false; f.hit(e.a ?? 0); f.thud(); stage.shake = 13; stage.flashIt('#8f84c4', 0.55); stage.burst(e.x, e.y, 16, ['#c9c0ee', '#fff'], 360, 8); return true;
      case 'mine:dart': dartSound(race, e.a ?? 1); if ((e.a ?? 0) % 4 === 0) stage.burst(e.x, e.y, 2, ['#ff8fd0', '#fff'], 190, 5, 2); return true;
      case 'mine:mine': if (yours && S) { S.tone(S.hz(79), 0.3, { type: 'triangle', g: 0.16 }); S.tone(S.hz(86), 0.4, { type: 'triangle', g: 0.14, at: S.ac.currentTime + 0.09 }); } return true;
      case 'mine:bite': if (yours) { stage.shake = 8; if (S) { S.tone(420, 0.5, { type: 'sawtooth', to: 130, g: 0.2 }); S.tone(445, 0.5, { type: 'square', to: 118, g: 0.07 }); } stage.burst(m.x, m.y, 14, ['#a4e04a', '#5f9a1c'], 330, 6); stage.pop(tr('Pas les tiennes !', 'Not yours!'), '#c6f06a'); } return true;
      case 'mine:trust': if (yours) burst(stage, e.x, e.y); return true;
      case 'mine:doubt': if (yours && !e.a) stage.pop(e.s === 'late' ? tr('Il fallait y croire !', 'You had to believe!') : tr('Boum.', 'Bonk.'), '#d8d0ff'); return true;
      case 'mine:round-it': return true;
      case 'mine:round': if (yours) { f.whirl(); told.turns = 0; if (S) S.tone(S.hz(74), 0.6, { type: 'triangle', to: S.hz(86), g: 0.18 }); } return true;
      case 'mine:turn': if (yours) { const n = e.a ?? 0; if (S) for (const [i, q] of [0, 4, 7].entries()) S.tone(S.hz((n < 2 ? 74 : 71 - n * 2) + q), 0.5, { type: n < 2 ? 'triangle' : 'sawtooth', g: n < 2 ? 0.13 : 0.06, at: S.ac.currentTime + i * 0.07 }); if (n === 2) stage.pop(tr('Encore un tour…', 'Just one more…'), '#ffd0ec'); else if (n === 3) stage.pop(tr('Allez, un dernier…', 'OK, last one…'), '#e0b8f0'); } return true;
      case 'mine:tear': if (yours) { const n = e.a ?? 0; f.shoot(); stage.shake = 11; stage.burst(e.x, e.y - 20, 26, n < 2 ? ['#ffb07a', '#ffe45c', '#fff'] : ['#c79ad8', '#fff'], 460, 8, 2); if (n === 0) { stage.flashIt('#fff', 0.35); stage.pop(tr('LIBRE !', 'FREE!'), '#ffe45c', true); f.perfect(); } } return true;
      case 'mine:giant': if (yours) { burst(stage, e.x, e.y); f.sequence(); f.crash(); stage.shake = 24; stage.flashIt('#fff', 0.9); for (let i = -4; i <= 4; i++) stage.burst(e.x + i * 60, e.y, 12, ['#c9c0ee', '#ff8fd0', '#ffe45c', '#fff'], 760, 11, i % 2 ? 2 : 1); stage.pop(tr('TOUS ENSEMBLE !', 'ALL TOGETHER!'), '#ffe45c', true); } return true;
      case 'mine:dash': f.stretch(); f.transe(); stage.shake = 10; stage.flashIt('#fff', 0.7); audio.fade(2.4); return true;
      case 'stroke': if (!yours || !dashing(race)) return false; if (S) { const a = of(race), q = clamp(a.rate / 11); S.tone(120 + q * 60, 0.13, { to: 46, g: 0.34 + 0.2 * q }); S.noise(0.05, 1800 + 2600 * q, { g: 0.1 + 0.12 * q }); S.tone(S.hz(62 + SCALE[floor(a.dash * 24) % 5] + 12 * floor(a.dash * 2)), 0.14, { type: 'triangle', g: 0.1 + 0.08 * q }); } stage.shake = max(stage.shake, 3 + 7 * clamp(of(race).rate / 11)); stage.burst(m.x, m.y - 40, 2, ['#ff8fd0', '#fff'], 300, 7, 2); return true;
      case 'mine:off': if (yours) { stage.flashIt('#fff', 1); stage.shake = 0; launchSound(e.a ?? 1); } else if (dashing(race)) f.gust(1); return true;
      case 'mine:sky': flightEvent(e, stage, race); return true;
      case 'finish': return away(race) || dashing(race);
    } return e.k.startsWith('mine:');
  },
  tick(race, stage) {
    const a = of(race); if (told.race !== race) { Object.assign(told, { race, drum: 0, note: 0, wall: -1, step: 0, turns: 0 } satisfies Told); prepare(); }
    if (dashing(race)) {
      const S = audio.studio(); if (race.t > told.drum) { told.drum = race.t + 0.27 - 0.17 * a.dash; if (S) { S.tone(88, 0.12, { to: 44, g: 0.2 + 0.3 * a.dash, out: S.music }); S.noise(0.07, 900 + 2600 * a.dash, { g: 0.06 + 0.2 * a.dash, out: S.music }); for (const m of [38, 45, 50]) S.tone(S.hz(m + a.dash * 24), 0.34, { type: 'sawtooth', g: 0.03 + 0.05 * a.dash, out: S.music, a: 0.04 }); } }
      stage.shake = max(stage.shake, 1.5 + 5 * a.dash * clamp(a.rate / 7));
    }
    if (race.me.fin !== null) landingSound(race); else if (away(race)) { flightTick(race, a, stage); flightSound(race, a); }
  },
};
/** A wall that gives way to somebody who never doubted it would. */
function burst(stage: Stage, x: number, y: number) {
  const S = audio.studio(); audio.fx.burst(); if (S) for (const [i, m] of [74, 78, 81, 86].entries()) S.tone(S.hz(m), 0.36, { type: 'triangle', g: 0.17, at: S.ac.currentTime + i * 0.05 }); stage.shake = max(stage.shake, 12); stage.flashIt('#ffd6f0', 0.5); stage.burst(x, y, 30, ['#ff8fd0', '#fff', '#c9c0ee'], 560, 9, 2); stage.burst(x, y, 12, ['#8f84c4', '#a096d2'], 620, 10, 3);
}
/** One arrow after the other: a tune that climbs for as long as nobody lets go. */
function dartSound(race: Race, n: number) {
  const S = audio.studio(); if (!S || race.t < told.note) return; told.note = race.t + 0.105; const i = told.step = n < 3 ? 0 : told.step + 1, m = 69 + SCALE[i % 5] + 12 * min(2, floor(i / 5) % 4); S.tone(S.hz(m), 0.16, { type: 'triangle', g: 0.1 }); S.tone(S.hz(m + 12), 0.08, { g: 0.04 });
}
