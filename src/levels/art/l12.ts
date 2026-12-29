// Pictures, sounds and words of the last level: the doormen, the dash towards the light, then what comes after (`l12-flight.ts` and `l12-meadow.ts`).
import { n2 } from '../../../shared/rng';
import * as audio from '../../audio';
import type { Art } from '../../draw/acts';
import { BODY, INK, Pen, sprite, type C2, type P } from '../../draw/ink';
import { put, X, Y, type View } from '../../draw/things';
import { bi, ordinal, tr, type Bi } from '../../i18n';
import type { Ent } from '../../level';
import type { Race, Racer } from '../../race';
import type { Stage } from '../../stage';
import type { Look } from '../../world';
import { barred, BOSS, bossOf, type Finale } from '../l12';
import { flight, flightSound, launchSound, lines } from './l12-flight';
import { landing, landingSound, prepare, SHOW } from './l12-meadow';

const { min, max, abs, sin, cos, PI, floor } = Math, clamp = (v: number, a = 0, b = 1) => min(b, max(a, v));
const of = (r: Race) => r.act as Finale, away = (r: Race) => r.me.fin !== null || !!of(r)?.flights.has(r.me), dashing = (r: Race) => !!of(r)?.brawl && !away(r);

// ------------------------------------------------------------------ the doormen
const SKIN = ['#8fd6ff', '#ffc08a', '#b9e88f', '#f0b2ee'];
/** One doorman, 60 units wide. `mood`: 0 smug, 1 worried, 2 scared out of the glasses. */
function guard(p: Pen, col: string, mood: number) {
  for (const s of [-1, 1]) p.shape([[s * 5, 34], [s * 6, 46], [s * 21, 47], [s * 18, 35]], { f: '#120b2c', lw: 3 });
  p.shape([[-30, 38], [-34, 8], [-22, -6], [22, -6], [34, 8], [30, 38], [0, 42]], { f: '#3b3270', lw: 3.4 }); p.shape([[-9, -4], [9, -4], [5, 24], [-5, 24]], { f: '#fff', lw: 2.4 });
  p.blob(0, -21, 25, 22, { f: col, lw: 3.4 }); p.poly([[-11, 0], [0, 5], [11, 0], [11, 11], [0, 6], [-11, 11]], { f: '#ffe45c', lw: 2.4 });
  if (mood < 2) { for (const s of [-1, 1]) p.shape([[s * 2, -29], [s * 21, -30], [s * 20, -18], [s * 10, -15], [s * 3, -19]], { f: '#120b2c', lw: 2.6 }); p.line([[-4, -28], [4, -28]], 4); for (const s of [-1, 1]) p.line([[s * 9, -26], [s * 13, -21]], 2.2, '#8f7fc4'); }
  else for (const s of [-1, 1]) { p.blob(s * 10, -26, 9.5, 11, { f: '#fff', lw: 2.8 }); p.dot(s * 10, -25, 3); }
  if (mood === 0) { p.line([[-9, -8], [0, -10], [10, -8]], 3.2); p.limb([[-31, 12], [-12, 20], [14, 14]], 9, '#3b3270', 2.8); p.limb([[31, 12], [12, 22], [-13, 17]], 9, '#3b3270', 2.8); p.dot(-15, 17, 5.4, INK); p.dot(-15, 17, 3.4, col); }
  else if (mood === 1) { p.line([[-9, -9], [-3, -6], [3, -9], [9, -6]], 3); for (const s of [-1, 1]) p.limb([[s * 31, 12], [s * 38, 22], [s * 34, 34]], 9, '#3b3270', 2.8); p.blob(27, -34, 4, 6, { f: '#9fe4ff', lw: 2 }); }
  else { p.blob(0, -6, 7, 7.5, { f: '#9c2a48', lw: 2.8 }); for (const s of [-1, 1]) { p.limb([[s * 30, 10], [s * 44, -12], [s * 38, -38]], 9, '#3b3270', 2.8); p.dot(s * 38, -41, 6.6, INK); p.dot(s * 38, -41, 4.4, col); } }
}
const glasses = (p: Pen) => { for (const s of [-1, 1]) p.shape([[s * 2, -6], [s * 21, -7], [s * 20, 5], [s * 10, 8], [s * 3, 4]], { f: '#120b2c', lw: 2.8 }); p.line([[-4, -5], [4, -5]], 4); };
const RUDE: Bi[] = [['T’es pas sur la liste.', 'You’re not on the list.'], ['Pas de baskets.', 'No sneakers.'], ['C’est complet.', 'We’re full.'], ['Soirée privée.', 'Private party.']];
const MEEK: Bi[] = [['Par ici !', 'This way!'], ['Entrez, entrez !', 'Come in, come in!'], ['Il freine PAS !', 'NOT slowing down!'], ['Maman !', 'Mummy!']];
function speak(c: C2, v: View, x: number, y: number, s: string, a: number) {
  put(c, v, x, y, 1.15 * a, 0, () => { c.font = `700 15px ${BODY}`; const w = c.measureText(s).width / 2 + 10; new Pen(c, 7, v.boil).shape([[-w, -14], [0, -17], [w, -14], [w, 9], [6, 12], [0, 23], [-5, 12], [-w, 9]], { f: '#fff6e6', lw: 2.8 }); c.fillStyle = INK; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, 0, -2); });
}
function crew(c: C2, v: View, b: Look, race: Race, e: Ent, t: number) {
  const a = of(race), y = Y(v, e.y), S = v.S; if (y < -90 || y > v.H + 90) return;
  const ahead = e.y - race.me.y, near = clamp(1.25 - abs(ahead) / 900), fear = clamp((a.nerve - 450) / 380) * near, mood = fear > 0.62 ? 2 : fear > 0.25 ? 1 : 0, gone = ahead < -10, shy = sin(v.t * 40 + e.id) * fear * 2.4;
  if (e.a === BOSS) return boss(c, v, race, e, near);
  const spans = barred(e, a.nerve, t);
  // The way through is lit: that is where to look.
  let open = e.lo; for (const [p, q] of [...spans, [e.hi, e.hi] as [number, number]]) { if (p - open > 20) { const x0 = X(v, open), x1 = X(v, p), h = 26 * S; c.globalAlpha = 0.34 + 0.12 * sin(v.t * 9); c.fillStyle = b.accent; c.beginPath(); c.moveTo(x0, y + h); c.lineTo(x0 + 14 * S, y - h); c.lineTo(x1 - 14 * S, y - h); c.lineTo(x1, y + h); c.fill(); c.globalAlpha = 1; } open = max(open, q); }
  for (const [p0, q0] of spans) {
    const p = max(p0, e.lo - 16), q = min(q0, e.hi + 16), w = q - p; if (w < 6) continue; const left = p0 > e.lo, right = q0 < e.hi, two = left && right && w > 92, one = left && right && !two;
    // A velvet rope, as thick as it is final.
    const n = max(1, Math.round(w / 74)), sag = (u: number) => sin(((u * n) % 1) * PI) * 9; if (w > 24) { const pts: P[] = []; for (let i = 0; i <= n * 6; i++) { const u = i / (n * 6); pts.push([X(v, p + u * w), y + (sag(u) - 4) * S]); }
      c.lineCap = c.lineJoin = 'round'; for (const [lw, col] of [[17, INK], [11, b.danger], [3, b.danger2]] as const) { c.strokeStyle = col; c.lineWidth = lw * S; c.beginPath(); pts.forEach(([px, py], i) => (i ? c.lineTo(px, py - (lw === 3 ? 2.4 * S : 0)) : c.moveTo(px, py - (lw === 3 ? 2.4 * S : 0)))); c.stroke(); } }
    for (let i = left ? 1 : 0; i <= n - (right ? 1 : 0); i++) { const x = p + (i / n) * w; put(c, v, x, e.y, 1, 0, () => sprite(c, 'l12post', 40, 60, 0, (g) => { g.blob(0, 18, 13, 6, { f: '#f0ae2c', lw: 2.8 }); g.poly([[-4, -10], [4, -10], [4, 18], [-4, 18]], { f: '#ffcf4a', lw: 2.6 }); g.blob(0, -14, 8, 8, { f: '#ffe88a', lw: 2.8 }); })); }
    const man = (x: number, side: number, id: number, s = 1) => {
      put(c, v, x + shy, e.y - 4 + (mood === 2 ? abs(sin(v.t * 17 + id)) * 9 : sin(v.t * 2.4 + id) * 1.5), s * 1.04, side * (0.05 + fear * 0.34) + (gone ? sin(v.t * 13 + id) * 0.2 * near : 0), () => sprite(c, `l12guard${id % 4}.${mood}`, 104, 116, v.boil + id, (g) => guard(g, SKIN[id % 4], mood)));
      if (mood === 2) put(c, v, x + side * -10 * fear, e.y + 44 + fear * 26 + abs(sin(v.t * 9 + id)) * 12, s, sin(v.t * 8 + id) * 0.6, () => sprite(c, 'l12glasses', 60, 30, 0, glasses));
    };
    if (one) man((p + q) / 2, sin(e.id) > 0 ? 1 : -1, e.id, clamp(w / 56, 0.7, 1)); else { if (left) man(p + 26, 1, e.id + 1); if (right) man(q - 26, -1, e.id + 2); }
    if (!v.hush && ahead > 90 && ahead < 620 && (e.id * 7) % 5 < 2 && w > 60 && spans[0][0] === p0) speak(c, v, clamp((p + q) / 2, v.camX - v.W / S / 2 + 90, v.camX + v.W / S / 2 - 90), e.y + 84, bi((mood ? MEEK : RUDE)[e.id % 4]), clamp((620 - ahead) / 90));
  }
}
/** Three metres of neck, and no nerves at all. He breathes in as far as he can, then he runs. */
function boss(c: C2, v: View, race: Race, e: Ent, near: number) {
  const w = bossOf(e, of(race).nerve) / e.r, run = w <= 0 && near > 0, left = race.me.x > e.x ? -1 : 1, mood = w < 0.12 ? 2 : w < 0.6 ? 1 : 0;
  put(c, v, e.x + (run ? left * -(e.hi - e.lo) * 0.44 : 0), e.y + (run ? 30 + abs(sin(v.t * 15)) * 26 : 0), 1, run ? left * -0.5 : sin(v.t * 30) * 0.03 * (1 - w), () => { c.scale(run ? 1.9 : max(1, (2 * w * e.r + 24) / 68), (run ? 0.55 : 1 + (1 - w) * 0.22) * 4); c.translate(0, -6); sprite(c, `l12boss${mood}`, 104, 116, v.boil, (g) => { g.lk = 0.6; guard(g, '#ffb3c8', mood); }, 2.6); });
  if (mood === 2) put(c, v, e.x + sin(v.t * 7) * 14, e.y + 190, 3.6, sin(v.t * 6) * 0.5, () => sprite(c, 'l12glasses', 60, 30, 0, glasses));
  const d = e.y - race.me.y; if (!v.hush && d > 200 && d < 900) speak(c, v, e.x, e.y + 230, mood ? tr('Je… je rentre le ventre !', 'I’m… I’m breathing in!') : tr('Personne. Ne. Passe.', 'Nobody. Gets. Past.'), clamp((900 - d) / 120) * 1.25);
}

// ------------------------------------------------------------------ the dash
let halo: HTMLCanvasElement | null = null;
/** The light at the end: painted once, then only stretched. */
export function glow(): HTMLCanvasElement { if (halo) return halo; halo = document.createElement('canvas'); halo.width = halo.height = 256; const c = halo.getContext('2d')!, g = c.createRadialGradient(128, 128, 6, 128, 128, 128); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.34, 'rgba(255,255,255,.93)'); g.addColorStop(0.62, 'rgba(255,253,232,.5)'); g.addColorStop(1, 'rgba(255,250,215,0)'); c.fillStyle = g; c.fillRect(0, 0, 256, 256); return halo; }
/** Everything fades but the speed. */
function dashOver(c: C2, v: View, race: Race) {
  const a = of(race), { W, H } = v, d = a.dash, q = clamp(a.rate / 11), y0 = Y(v, a.edge), r = W * (0.35 + 1.5 * d * d + 0.1 * q) * (1 + sin(v.t * 21) * 0.018 * (1 + q * 2));
  c.fillStyle = '#fffdf0'; c.globalAlpha = 0.5 * d; c.fillRect(-30, -30, W + 60, H + 60); c.globalAlpha = 1; if (y0 > -40) c.fillRect(-30, -30, W + 60, y0 + 30);
  const cy = max(y0, -H * 0.03 * (1 - d)); c.save(); c.translate(W / 2, cy); c.globalAlpha = 0.35 + 0.35 * d; c.fillStyle = '#fff'; c.beginPath(); for (let i = 0; i < 11; i++) { const g = v.t * 0.25 + (i / 11) * PI * 2, w = 0.07 + 0.05 * sin(i * 3 + v.t * 3), R = H * (0.5 + 0.9 * d + 0.12 * sin(i * 5)); c.moveTo(0, 0); c.lineTo(cos(g - w) * R, sin(g - w) * R); c.lineTo(cos(g + w) * R, sin(g + w) * R); } c.fill(); c.globalAlpha = 1; c.drawImage(glow(), -r, -r, r * 2, r * 2); c.restore();
  lines(c, W, H, W / 2, cy, v.t, 0.25 + 0.75 * q, race.level.world.look.dark ? '#fff' : '#ff8f45');
}
const RAGE = ['#5fd3f3', '#8ee06a', '#ffe45c', '#ff8a3c', '#ff4fa0'];

// ------------------------------------------------------------------ what has already been said during this race
interface Told { race: Race | null; /** When the sound barrier went. */ wall: number; drum: number }
const told: Told = { race: null, wall: -1, drum: 0 };
const RUNS: Record<number, Bi> = { 5: ['VIP !', 'VIP!'], 12: ['SUPER VIP !', 'SUPER VIP!'], 20: ['ILS TE CONNAISSENT !', 'THEY KNOW YOU NOW!'], 30: ['LA TERREUR DES VIDEURS !', 'TERROR OF THE DOORMEN!'] };

export const art: Art = {
  won: SHOW,
  quiet: (r) => dashing(r) || away(r),
  hides: (_, r) => away(r),
  scene: (c, v, race) => { if (!away(race)) return false; c.fillStyle = '#7fcf7a'; c.fillRect(-30, -30, v.W + 60, v.H + 60); return true; },
  thing: crew,
  over(c, v, race) { if (race.me.fin !== null) return; if (away(race)) flight(c, v, race, of(race)); else if (dashing(race)) dashOver(c, v, race); },
  cover: (b, race, age, how) => { if (how === 'won') landing(b, race, age); },
  hud(b, race) {
    if (!dashing(race)) return; const { c, W, H, k, t } = b, a = of(race), me = race.me, q = clamp(a.rate / 10), v = Math.round(me.v / 4), j = q * 5 * k, x = W / 2 + (n2(floor(t * 30), 3) - 0.5) * j, y = b.top + 150 * k + (n2(floor(t * 30), 4) - 0.5) * j, col = RAGE[min(4, floor(q * 5))];
    // The faster the thumb, the hotter the arc.
    const R = 104 * k, a0 = PI * 0.86, a1 = PI * 2.14; c.lineCap = 'round'; for (const [lw, s, to] of [[25, INK, 1], [15, 'rgba(255,255,255,.35)', 1], [15, col, q]] as const) { c.strokeStyle = s; c.lineWidth = lw * k; c.beginPath(); c.arc(W / 2, y + 12 * k, R, a0, a0 + (a1 - a0) * max(0.001, to)); c.stroke(); }
    b.text(String(v), x, y, (74 + 20 * q) * k, { f: '#fff', w: 176 * k }); b.text('km/h', x, y + 54 * k, 20 * k, { f: col });
    b.text(ordinal(me.rank), 16 * k, b.top + 26 * k, 40 * k, { a: 'left', f: me.rank <= 3 ? '#ffe45c' : '#ff8fa3' });
    const beat = 1 + 0.09 * abs(sin(t * (7 + q * 9))), word = a.rate < 3.2 ? tr('FRÉTILLE !', 'WIGGLE!') : a.rate < 5.5 ? tr('PLUS VITE !', 'FASTER!') : a.rate < 8 ? tr('ENCORE !', 'MORE!') : tr('À FOND !', 'FLAT OUT!'); b.text(word, W / 2, H * 0.8, 50 * k * beat, { f: a.rate < 3.2 ? '#fff' : col, w: W - 40 * k });
    const boom = race.t - told.wall; if (told.wall >= 0 && boom < 1.3) { c.globalAlpha = clamp((1.3 - boom) * 4); b.text(tr('MUR DU SON !', 'SOUND BARRIER!'), W / 2, H * 0.46, (46 + 40 * max(0, 0.2 - boom) * 5) * k, { f: '#ffe45c', w: W - 30 * k }); c.globalAlpha = 1; }
    if (a.rate < 3.4) { const g = sin(t * 13) * 66 * k; c.save(); c.translate(W / 2 + g, H * 0.9); c.scale(k, k); c.rotate(g / k / 400); sprite(c, 'thumb', 90, 130, floor(t * 7) % 3, (p) => { p.shape([[-17, 58], [-20, 10], [-17, -18], [0, -30], [17, -18], [20, 10], [17, 58]], { f: '#ffd0b0', lw: 3.6 }); p.shape([[-10, -8], [-8, -20], [0, -23], [8, -20], [10, -8], [0, -3]], { f: '#fff0e4', lw: 2.4 }); p.line([[-9, 16], [0, 19], [9, 16]], 2.4); }); c.restore(); }
  },
  event(e, stage) {
    const race = stage.race!, me = race.me, mine = e.r === me, S = audio.studio(), f = audio.fx; if (away(race) && e.k !== 'mine:off' && e.k !== 'mine:roll' && e.k !== 'finish') return e.k !== 'mood';
    switch (e.k) {
      case 'stretch': return true; case 'transe': return dashing(race); // the dash speaks for itself
      case 'hit': if (!mine || e.s !== 'crew') return false; f.hit(e.a ?? 0); f.thud(); stage.shake = 12; stage.flashIt('#ff4f6d', 0.4); stage.burst(e.x, e.y, 12, ['#ffe45c', '#fff'], 300, 6); stage.pop(tr('Refoulé !', 'Not tonight!'), '#ff8fa3'); return true;
      case 'mine:through': if (mine) through(stage, e.a ?? 1, e.s ?? '', me); return true;
      case 'mine:boss': f.crash(); f.sequence(); stage.shake = 15; stage.flashIt('#ffe45c', 0.5); stage.burst(e.x, e.y, 40, ['#ffe45c', '#fff', '#ff9ad0'], 560, 9, 1); stage.pop(tr('IL A FUI !', 'HE RAN FOR IT!'), '#ffe45c', true); return true;
      case 'mine:dash': f.stretch(); f.transe(); stage.shake = 10; stage.flashIt('#fff', 0.6); audio.fade(2.4); return true;
      case 'stroke': if (!mine || !dashing(race)) return false; if (S) { const q = clamp(of(race).rate / 11); S.tone(120 + q * 60, 0.13, { to: 46, g: 0.34 + 0.2 * q }); S.noise(0.05, 1800 + 2600 * q, { g: 0.1 + 0.12 * q }); S.tone(S.hz(50 + Math.round(of(race).dash * 24)), 0.12, { type: 'sawtooth', g: 0.05 + 0.05 * q }); } stage.shake = max(stage.shake, 3 + 7 * clamp(of(race).rate / 11)); return true;
      case 'mine:off': if (mine) { stage.flashIt('#fff', 1); stage.shake = 0; launchSound(e.a ?? 0); } else if (dashing(race)) f.gust(1); return true;
      case 'mine:roll': f.spin(); return true;
      case 'finish': return away(race) || dashing(race);
    } return false;
  },
  tick(race, stage) {
    const a = of(race); if (told.race !== race) { Object.assign(told, { race, wall: -1, drum: 0 } satisfies Told); prepare(stage.H / 2 / (stage.W / 400)); }
    if (dashing(race)) {
      // Rolling drums, closer and closer, and a sound barrier on the way.
      const S = audio.studio(); if (race.t > told.drum) { told.drum = race.t + 0.27 - 0.17 * a.dash; if (S) { S.tone(88, 0.12, { to: 44, g: 0.2 + 0.3 * a.dash, out: S.music }); S.noise(0.07, 900 + 2600 * a.dash, { g: 0.06 + 0.2 * a.dash, out: S.music }); S.tone(S.hz(38 + a.dash * 24), 0.34, { type: 'sawtooth', g: 0.05 + 0.08 * a.dash, out: S.music, a: 0.04 }); S.tone(S.hz(45 + a.dash * 24), 0.34, { type: 'sawtooth', g: 0.04 + 0.07 * a.dash, out: S.music, a: 0.04 }); } }
      stage.shake = max(stage.shake, 1.5 + 5 * a.dash * clamp(a.rate / 7));
      if (told.wall < 0 && race.me.v > 1240) { told.wall = race.t; audio.fx.shoot(); stage.shake = 24; stage.flashIt('#fff', 0.85); stage.burst(race.me.x, race.me.y, 40, ['#fff', '#8fe3ff'], 900, 9); }
    }
    if (race.me.fin !== null) landingSound(race); else if (away(race)) { flightSound(race, a); if (a.flights.get(race.me)!.T - (race.t - a.flights.get(race.me)!.t0) < 0.35) stage.shake = 5; }
  },
};
/** One crew after the other: a scale that goes up for as long as nobody gets touched. */
function through(stage: Stage, n: number, how: string, me: Racer) {
  const S = audio.studio(), m = 62 + [0, 2, 4, 7, 9][(n - 1) % 5] + 12 * (floor((n - 1) / 5) % 3); if (S) { S.tone(S.hz(m), 0.2, { type: 'triangle', g: 0.2 }); S.tone(S.hz(m + 7), 0.16, { type: 'square', g: 0.06, at: S.ac.currentTime + 0.04 }); S.noise(0.16, 900, { to: 3200, g: 0.2 }); if (how === 'mid') S.tone(S.hz(m + 12), 0.3, { type: 'triangle', g: 0.16, at: S.ac.currentTime + 0.07 }); }
  stage.burst(me.x, me.y, how === 'mid' ? 14 : 6, ['#ffe45c', '#fff'], 340, 5, 1); stage.shake = max(stage.shake, 3); if (RUNS[n]) { stage.pop(bi(RUNS[n]), '#ffe45c', true); audio.fx.perfect(); } else if (how === 'close') stage.pop(tr('Frôlé !', 'So close!'), '#8ee06a');
}
