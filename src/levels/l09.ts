// 9. The Teeth of the White Blood Cell. A monster film, and she is in every scene: signs, a glimpse, a hunt, a lull, the dark, a joke, and the last chase.
// One idea, turned over and over: she pounces in a straight line, so swerve at the last moment, and she does not fit through small holes. Until she does.
import { NODE } from '../world';
import type { Act } from '../acts';
import type { G } from '../generate';
import { DS, type Ent, type Level, type Zone } from '../level';
import type { Race, Racer } from '../race';
import type { Fish } from '../stunts';
import type { Fight } from '../boss';
import { cross, letters, mine, needle, one, rings, row, shut, weave, type Chapter, type Tale } from './kit';

/** Her jaws, laid along the track (`a` of an `own` thing). `BREACH`: out of the floor, round. `JAW`: out of a bank, over a share `b` of the width, from the left below zero. `MOUTH`: wide open across a whole path, and the way through is down her throat of jelly. */
export const BREACH = 1, JAW = 2, MOUTH = 3;
/** Stretches of her own (`n` of an `own` zone). `HUNT`: she is right behind. `h`: how far, `v`: her slowest pace, `x`: seconds between two pounces, `r`: pounces in a row.
 *  `WALL`: small holes, where she gets stuck, or with `h` above zero, where she does not. `CHARGE`: she comes down the track, `r` times. `SIGNS`: her feeler prowls. `SNATCH`: a rival vanishes. `FLEE`: everybody comes running the other way. */
export const HUNT = 1, WALL = 2, CHARGE = 3, SIGNS = 4, SNATCH = 5, FLEE = 6;
/** Jaws along the track: the warning before they come up, and how long they stay. */
export const UP = 0.7, STAY = 0.85;
/** A pounce: the warning, the moment she stops aiming, how long it lasts, and half the width of the bite. */
export const WIND = 0.95, LOCK = 0.46, POUNCE = 0.36, BITE = 112;
/** Coming down the track: her pace, how far ahead she makes up her mind, and half the width of what she takes. */
const DOWN = 640, AIM = 1000, GRAB = 128;
const CHEW = 1.3, CARRY = 600;
const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);

/** How far out some jaws are, from 0 to 1, and whether they bite. */
export const out = (e: Ent, t: number) => { if (e.tt === undefined) return 0; const q = t - e.tt - UP; return clamp(q / 0.13, 0, 1) * clamp((STAY + 0.4 - q) / 0.4, 0, 1); };
/** Where the jaws of a bank reach: from, to. */
export const span = (e: Ent): [number, number] => { const w = (e.hi - e.lo) * Math.abs(e.b); return e.b < 0 ? [e.lo, e.lo + w] : [e.hi - w, e.hi]; };

/** The white blood cell, as its pictures need to know it. */
export interface Jo extends Act {
  /** Aiming, or pouncing: the lane she has chosen, from its foot, and since when. */ lane: { x: number; y: number; t: number; go: boolean } | null;
  /** Coming down at the player. `fear`: she has met a giant, since when. */ down: { x: number; y: number; v: number; set: boolean; fear: number; gone: number; rot: number } | null;
  /** Head first into a wall: since when, and where. */ stuck: { x: number; y: number; t: number; through: boolean } | null;
  /** The rival about to vanish. */ prey: { r: Racer | null; x: number; y: number; t: number } | null;
  /** When the runaways were seen, and when she turned up at the Egg. */ fled: number; back: number;
  /** Bites dodged in a row, and in all; times swallowed. */ dodged: number; near: number; eaten: number;
  zones: Zone[]; at(n: number, y: number): Zone | null;
}

function act(race: Race): Jo {
  const L = race.level, me = race.me, S = race.stunts!, zones = L.zones.filter((z) => z.k === 'own'), done = new Set<number>(), ways = new Map<Racer, { t: number; y: number }>();
  let wait = 2, burst = 0, zone: Zone | null = null, judged = true, charges = 0, calm = 0;
  const at = (n: number, y: number) => zones.find((z) => z.n === n && y >= z.y0 && y < z.y1) ?? null;
  const free = (r: Racer) => !r.hop && !r.pipe && r.gulp <= 0 && r.dig <= 0 && r.fin === null && r.kind !== 'net';
  /** A lane follows the stream. */
  const along = (l: { x: number; y: number }, y: number) => l.x + L.bend(y) - L.bend(l.y);
  /** She only pounces when there is somewhere to go: no island, nothing nasty, and room on one side at least. */
  const room = () => {
    const y1 = me.y + 200 + me.v * (WIND + POUNCE); if (y1 > zone!.y1 - 150) return false;
    for (let y = me.y; y < y1; y += 120) if (L.holesNear(y).some((h) => y > h.y0 - 60 && y < h.y1) || L.hw(y) < 215) return false;
    let ok = true; L.near(me.y + me.v * 0.5, y1, (e) => { if (['spike', 'bact', 'pillar', 'worm', 'gate', 'rotor', 'own', 'boulder'].includes(e.k)) ok = false; }); return ok;
  };
  /** What being between her teeth does to a racer. A shield costs her a tooth, and a spinning top makes her miss. */
  const swallow = (r: Racer, t = CHEW): boolean => {
    if (!free(r) || r.inv > 0) return false;
    if (r.spin > 0) { if (r === me) { race.gain(me, 0.2); race.ev('mine:spun', me); } r.inv = 0.6; return false; }
    if (r.mega > 0) return false;
    if (r.shield) { r.shield = false; r.shieldT = 0; r.inv = 1; race.ev('shieldpop', r); if (r === me) race.ev('mine:tooth', me); return false; }
    r.gulp = t; r.strike = null; r.brake = 0; r.dash = 0; r.rush *= r.bot ? 0.8 : 0.5; if (r === me) { r.hits++; jo.eaten++; jo.dodged = 0; } race.ev('gulp', r); return true;
  };
  /** The closer the teeth, the better. */
  const escaped = (gap: number) => {
    if (me.gulp > 0) return; const close = gap < 78; jo.dodged++; if (close) { jo.near++; me.boost = Math.max(me.boost, 1 + 0.15 * Math.min(4, jo.dodged)); race.gain(me, 0.16 + 0.03 * Math.min(4, jo.dodged)); }
    race.ev(close ? 'mine:hair' : 'mine:missed', me, jo.dodged);
  };
  const appear = (y: number): Fish => S.fish = { x: me.x, y, v: me.v, bite: 0, full: 0, gone: 0, t: 0, lunge: 9, snack: 1, near: false, pose: { rot: 0, sx: 1, sy: 1, fear: 0 } };

  // ---------------------------------------------------------------- right behind
  function hunt(dt: number, t: number) {
    const z = me.dig > 0 ? null : at(HUNT, me.y); let f = S.fish;
    if (z !== zone) {
      if (z && (!f || f.gone > 0)) { f = appear(me.y - 760); wait = 1.5; burst = 0; race.ev('mine:hunt', me, zones.filter((q) => q.n === HUNT).indexOf(z)); }
      if (!z && zone && f) { const w = at(WALL, zone.y1 + 1); if (!w) { f.gone = 0.01; race.ev('mine:lost', me); } }
      zone = z; jo.lane = null; judged = true;
    }
    if (!f || f.gone > 0) return; const p = f.pose!, k = (q: number) => 1 - Math.exp(-q * dt), lead = me.y - f.y;
    // Head first into the holes that are too small for her.
    const wall = zones.find((w) => w.n === WALL && f!.y < w.y0 && f!.y + Math.max(0, f!.v) * dt >= w.y0 - 46 && !done.has(w.id));
    if (jo.stuck && !jo.stuck.through) { f.v = 0; f.lunge = 9; const q = t - jo.stuck.t; p.sy = 1 - 0.34 * Math.exp(-q * 5) * Math.abs(Math.cos(q * 17)); p.sx = 1 + 0.3 * Math.exp(-q * 5); if (q > 2.2) { f.gone = 0.01; jo.stuck = null; } return; }
    if (wall) { done.add(wall.id); jo.stuck = { x: f.x, y: wall.y0, t, through: wall.h > 0 }; jo.lane = null; judged = true; race.ev(wall.h ? 'mine:through' : 'mine:stuck', me, 0, '', f.x, wall.y0); if (wall.h) { wait = 1.2; if (!zone) f.gone = 0.01; } else { me.gulp = Math.min(me.gulp, 0.01); return; } }
    if (f.full > 0) { f.full -= dt; f.v = CARRY; f.lunge = 9; jo.lane = null; if (f.full <= 0) { f.v = 200; wait = 2.6; } }
    else {
      const h = zone?.h ?? 340, slow = zone?.v ?? 520, l = jo.lane; p.fear += ((me.mega > 0 ? 1 : 0) - p.fear) * k(6);
      if (l?.go) { // the pounce itself
        const q = (t - l.t) / POUNCE; f.v = q < 1 ? me.v + (lead + 96) / Math.max(0.05, POUNCE - (t - l.t)) : me.v * 0.35; f.lunge = q < 1 ? -0.1 : 9; f.x += (along(l, f.y) - f.x) * k(22); p.sx += ((q < 1 ? 0.76 : 1.1) - p.sx) * k(16); p.sy += ((q < 1 ? 1.36 : 0.86) - p.sy) * k(16);
        if (!judged && (q >= 1 || f.y > me.y - 34)) {
          judged = true; f.bite = 1; const dx = Math.abs(me.x - along(l, me.y)), had = me.spin > 0; race.ev('clack', me, 999); // the word is for those who are caught
          if (dx < BITE - 4 && swallow(me)) { f.full = CHEW + 0.2; f.y = me.y - 34; } else if (!had && me.gulp <= 0 && me.inv <= 0.9 && dx >= BITE - 4) escaped(dx - BITE);
          burst--;
        }
        if (q > 1.7) { jo.lane = null; if (burst <= 0) wait = zone?.x || 2.6; else wait = 0.12; }
      } else if (l) { // she aims, then makes up her mind
        const q = t - l.t, warn = burst < (zone?.r || 1) ? WIND * 0.82 : WIND; f.lunge = Math.max(0.01, (0.9 * (warn - q)) / warn); if (q < warn - LOCK) { l.x = clamp(me.x, L.cx(me.y) - L.hw(me.y) + 60, L.cx(me.y) + L.hw(me.y) - 60); l.y = me.y; f.x += (along(l, f.y) - f.x) * k(7); } else f.x += (along(l, f.y) - f.x) * k(12);
        p.sx += (1.12 - p.sx) * k(5); p.sy += (0.84 - p.sy) * k(5); f.v = clamp(me.v + (lead - Math.min(h, 300)) * 2.4, slow * 0.8, 2400);
        if (q >= warn) { l.t = t; l.go = true; judged = false; race.ev('mine:pounce', me); } if (!free(me) || me.mega > 0) jo.lane = null;
      } else {
        p.sx += (1 - p.sx) * k(7); p.sy += (1 - p.sy) * k(7); f.lunge = 9;
        const want = me.mega > 0 ? me.v - 260 : me.gulp > 0 ? CARRY : lead > h ? Math.max(slow, me.v + (lead - h) * 1.7) : Math.max(slow, me.v + (lead - h) * 1.1); f.v += (want - f.v) * k(6); f.x += (me.x - f.x) * k(lead < 300 ? 2.4 : 1.5);
        // One last dive at whoever slips into a hole.
        const w = zones.find((q) => q.n === WALL && !done.has(q.id) && me.y > q.y0 - 30 && f!.y < q.y0); if (w) { f.v = Math.max(f.v, me.v + 520); f.lunge = -0.1; }
        if (zone && free(me) && me.mega <= 0 && me.stun <= 0 && lead < h + 130 && (wait -= dt) <= 0 && room()) { if (burst <= 0) burst = zone.r || 1; jo.lane = { x: me.x, y: me.y, t, go: false }; race.ev('windup', me); }
        // Whoever dawdles gets caught without a pounce.
        if (lead < 40 && Math.abs(me.x - f.x) < BITE && swallow(me)) { f.bite = 1; f.full = CHEW + 0.2; }
      }
    }
    f.y += f.v * dt; if (jo.stuck?.through) crumble(f.y);
    if (f.full <= 0 && f.snack <= 0) for (const r of race.racers) if (r !== me && Math.abs(r.x - f.x) < BITE && r.y < f.y + 50 && r.y > f.y - 200 && swallow(r)) { f.bite = 1; f.snack = 2.4; break; }
  }

  /** What she has gone through is no longer a wall. */
  const crumble = (y: number) => { for (const h of L.holes) if (h.y0 >= jo.stuck!.y - 60 && h.y0 < y) for (let i = 0; i < h.lo.length && h.y0 + i * DS < y + 40; i++) h.lo[i] = h.hi[i] = (h.lo[i] + h.hi[i]) / 2; if (y > jo.stuck!.y + 1600) jo.stuck = null; };

  // ---------------------------------------------------------------- out of the floor, out of the banks
  function jaws(t: number) {
    L.near(me.y - 200, me.y + 1500, (e) => {
      if (e.k !== 'own' || e.a === MOUTH) return; if (e.tt === undefined && me.y > e.y - Math.max(460, me.v * 1.25) && free(me)) { e.tt = t; e.near = false; race.ev('mine:rise', me, e.a, '', e.x, e.y); }
      if (e.tt !== undefined && !e.near && t - e.tt >= UP) { e.near = true; race.ev('mine:snap', me, e.a, '', e.x, e.y); }
    });
    const z = at(SNATCH, me.y); if (z && !done.has(z.id)) { // somebody ahead, all alone, whistling
      done.add(z.id); let r: Racer | null = null; for (const o of race.racers) if (o !== me && free(o) && o.y > me.y + 260 && o.y < me.y + 760 && (!r || Math.abs(o.y - me.y - 430) < Math.abs(r.y - me.y - 430))) r = o;
      jo.prey = { r, x: r?.x ?? L.cx(me.y + 900), y: (r?.y ?? me.y + 500) + 400, t }; race.ev('mine:rise', me, 0, '', jo.prey.x, jo.prey.y);
    }
    const p = jo.prey; if (!p) return; const q = t - p.t; if (p.r && q < UP) { const left = UP - q; p.y = p.r.y + p.r.v * left; p.x = p.r.x + (L.bend(p.y) - L.bend(p.r.y)); if (left < 0.12) p.r.inv = 0; }
    if (p.t > 0 && q >= UP && !judged2.has(p)) { judged2.add(p); race.ev('mine:snap', me, 0, '', p.x, p.y); if (p.r && free(p.r)) { p.r.shield = false; p.r.spin = p.r.mega = 0; if (swallow(p.r, 2.6)) race.ev('mine:gone', me, 0, p.r.name); } } if (q > 3) jo.prey = null;
  }
  const judged2 = new WeakSet<object>();

  // ---------------------------------------------------------------- straight at the player
  function charge(dt: number, t: number) {
    const z = me.dig > 0 ? null : at(CHARGE, me.y), k = (q: number) => 1 - Math.exp(-q * dt); let d = jo.down;
    if (z && !d && charges < (z.r || 1) && (calm -= dt) <= 0 && free(me)) { charges++; jo.down = d = { x: me.x, y: me.y + 1500, v: -DOWN * [0.7, 0.88, 1][charges - 1], set: false, fear: 0, gone: 0, rot: Math.PI }; race.ev('mine:charge', me, charges, '', d.x, d.y); }
    if (!d) return; const gap = d.y - me.y;
    if (d.gone > 0) { d.gone += dt; d.y += d.v * dt; if (d.fear) d.rot += dt * 13; if (d.gone > 1.6) { jo.down = null; calm = z?.x || 1; } return; }
    if (!d.fear && me.mega > 0 && gap < 1000 && gap > 100) { d.fear = t; charges = 9; race.ev('mine:scared', me, 0, '', d.x, d.y); }
    if (d.fear) { // a germ that size was not in the manual
      const q = t - d.fear; d.rot += (0 - d.rot) * k(9); me.mega = Math.max(me.mega, 0.9); const want = q < 0.35 ? 0 : q < 2.6 ? me.v + (620 - gap) * 1.6 : me.v * 0.72; d.v += (want - d.v) * k(7); d.y += d.v * dt; const [a, b] = L.span(d.x, d.y); d.x += ((a + b) / 2 + (b - a) * 0.26 * Math.sin(t * 5) - d.x) * k(5);
      if (gap < 340) { d.gone = 0.01; d.v = me.v + 1300; me.boost = Math.max(me.boost, 2.2); race.gain(me, 0.5); race.ev('mine:punch', me, 0, '', d.x, d.y); } return;
    }
    if (!d.set) { const to = clamp(me.x + L.bend(d.y) - L.bend(me.y), L.cx(d.y) - L.hw(d.y) + 90, L.cx(d.y) + L.hw(d.y) - 90); d.x += (to - d.x) * k(5); if (gap < AIM) { d.set = true; race.ev('mine:set', me, 0, '', d.x, d.y); } }
    const y = d.y; d.y += d.v * dt; if (d.set) d.x += L.bend(d.y) - L.bend(y);
    for (const r of race.racers) if (free(r) && Math.abs(r.y - d.y + 30) < 90 && Math.abs(r.x - d.x) < GRAB - 8) swallow(r, r === me ? 1 : CHEW);
    if (gap < -40) { d.gone = 0.01; race.ev('clack', me, 999); const dx = Math.abs(me.x - along(d, me.y)); if (me.spin <= 0 && dx >= GRAB - 8) escaped(dx - GRAB); }
  }

  // ---------------------------------------------------------------- at the Egg
  /** For the last layer, she is back: everybody is thrown off balance, and those who lead the most. */
  function siege(t: number) {
    const d = race.duel; if (me.dig > 0 && S.fish) S.fish = null; if (me.dig <= 0 || me.fin !== null) return; WORDS(d.plan!, d.heat);
    if (d.heat === 2 && !jo.back) { jo.back = t; race.ev('mine:back', me); for (const r of race.racers) if (r !== me && r.dig > 0 && r.fin === null) { r.slip = 2; r.stun = 0.9; r.open = 0; r.dig = Math.max(Math.floor(r.dig * 3) / 3 + 0.003, r.dig - 0.03); } }
    // She has a taste for leaders: whoever is ahead of the player in that half gets nibbled. Nobody ahead, nobody nibbled.
    if (d.heat === 2 && (d.move === 'goL' || d.move === 'goR') && d.phase === 'act' && d.len - d.t < 0.08 && bitten !== d.n * 9 + d.at) {
      bitten = d.n * 9 + d.at; const s = d.move === 'goL' ? 1 : -1, l = race.racers.filter((r) => r !== me && r.dig > 0 && r.fin === null && r.turn * s > 0.05 && r.dig > me.dig).sort((p, q) => q.dig - p.dig), r = l[0];
      if (r) { r.stun = 1.7; r.slip = 2; r.open = 0; r.dig = Math.max(0.01, r.dig - 0.1); race.ev('mine:bitten', me, 0, r.name); }
    }
  }
  let bitten = -1;
  // Rivals have their good days and their bad ones: fear does not agree with everybody.
  const day = 0.66 + 0.84 * Math.random(); for (const r of race.racers) if (r.bot) r.ai.wrist *= day;

  const jo: Jo = {
    lane: null, down: null, stuck: null, prey: null, fled: 0, back: 0, dodged: 0, near: 0, eaten: 0, zones, at,
    step(dt) {
      const t = race.t; if (t <= 0) return; if (me.dig > 0) { jo.down = jo.prey = null; siege(t); return; }
      hunt(dt, t); jaws(t); charge(dt, t); if (!jo.fled && at(FLEE, me.y)) { jo.fled = t; race.ev('mine:flee', me); }
    },
    carry(r, dt) { // down her throat, and out of the other end
      const w = ways.get(r); if (!w) return false; r.v = 0; r.inv = 0.5; r.gulp = 0.1; if ((w.t -= dt) > 0) return true;
      ways.delete(r); r.gulp = 0; r.hop = { y0: r.y, y1: w.y, h: 210, v: 2150, vx: 0, k: 'burp' }; race.ev('burped', r); return true;
    },
    touch(r, e) {
      if (!free(r)) return; const dx = Math.abs(r.x - e.x), dy = r.y - e.y;
      if (e.a === MOUTH) { if (Math.abs(dy + 40) < 40 && dx < e.r && !r.pipe) { r.strike = null; r.brake = r.dash = 0; r.mega = 0; ways.set(r, { t: r === me ? 0.8 : 1.1, y: e.b }); race.ev('mine:inside', r); } return; }
      const o = out(e, race.t); if (o < 0.55) { if (r === me && o === 0 && e.tt !== undefined && race.t - e.tt > 1) return; }
      if (e.a === BREACH) { const d = Math.hypot(dx, dy); if (o > 0.55 && d < e.r * 0.86 + 8) { if (swallow(r)) e.dead = false; } else if (r === me && o > 0.55 && dy > 0 && !done.has(-1 - e.id) && d < e.r + 90) { done.add(-1 - e.id); escaped(d - e.r - 12); } return; }
      const [a, b] = span(e), in_ = Math.min(r.x - a, b - r.x) + 8; if (Math.abs(dy) < 74 && o > 0.55 && in_ > 0) swallow(r); else if (r === me && o > 0.55 && dy > 0 && in_ > -92 && !done.has(-1 - e.id)) { done.add(-1 - e.id); escaped(-in_ - 8); }
    },
    scout(r, look, n, line, cost) {
      // The deeper inside, the worse, and better the side with more room: nobody hesitates between left and right.
      const t = race.t, l = jo.lane, f = S.fish, d = jo.down, far = (i: number, y: number, x: number, w: number) => { const p = line(i, y) - x, q = Math.abs(p); if (q < w) cost[i] += 3.2 + 1.6 * (1 - q / w); else if (q < w + 150 && p * (L.cx(y) - x) < 0) cost[i] += 0.7; };
      if (l && f && r.y > f.y - 40 && r.y < f.y + 900 && (l.go ? t - l.t < POUNCE : t - l.t > WIND - LOCK - 0.12)) for (let i = 0; i < n; i++) far(i, r.y + 150, along(l, r.y + 150), BITE + 26);
      if (d && !d.fear && !d.gone && d.set && d.y > r.y - 60 && d.y < r.y + 1100) for (let i = 0; i < n; i++) far(i, r.y + 150, along(d, r.y + 150), GRAB + 30);
      L.near(r.y - 30, r.y + look, (e) => {
        if (e.k !== 'own' || e.a === MOUTH || (e.tt !== undefined && t - e.tt > UP + STAY)) return; if (e.a === BREACH) { for (let i = 0; i < n; i++) far(i, e.y, e.x, e.r + 26); return; }
        const [a, b] = span(e); for (let i = 0; i < n; i++) { const x = line(i, e.y), q = e.b < 0 ? b + 30 - x : x - a + 30; if (q > 0) cost[i] += 3 + Math.min(1.8, q / 160); }
      });
    },
    shuts(y) { const l: [number, number][] = []; L.near(y - 130, y + 130, (e) => { if (e.k !== 'own') return; const d = Math.abs(y - e.y); if (e.a === BREACH && d < e.r) { const q = Math.sqrt(e.r * e.r - d * d); l.push([e.x - q, e.x + q]); } if (e.a === JAW && d < 74) l.push(span(e)); }); return l; },
  };
  return jo;
}

// ------------------------------------------------------------------ the track
const breach = (g: G, u: number, dy: number, r = 104) => mine(g, BREACH, u, dy, r);
const jaw = (g: G, side: number, dy: number, share: number) => mine(g, JAW, 0, dy, 74, side * share);

function lay(t: Tale) {
  /** Small holes she cannot get through (or can, the last time): she has to be hunting right up to them. */
  const holes = (from: number, h: number, rows: Parameters<Tale['web']>[1], hunt: { h: number; v: number; x: number; r?: number }, through = 0) => {
    const y = t.web(h, rows), y0 = Math.ceil((y + 160) / 20) * 20; t.own(HUNT, from, y0, { r: 1, ...hunt }); t.own(WALL, y0, y0 + 900, { h: through }); return y0;
  };
  t.tune(1, 0); t.bare(500, 240);
  // Scene 1. Nothing to see here. Everybody seems to be going the other way.
  let a = t.y; t.part(300, 2700, (g) => { g.band('flow', 60, 2650, 96, weave(0.42, 1)); rings(g, [0.4, 0.1, -0.4], 500, 640); }); t.own(FLEE, a + 700, a + 1400);
  t.curve(-260, 205, 2100, (g) => { g.band('rail', 60, 2050, 24, weave(0.5, 1.1)); }); t.own(SIGNS, t.y - 900, t.y + 2700);
  // Scene 2. A feeler, sticking out of the floor. Then somebody is missing.
  t.part(470, 3500, (g) => { row(g, 'pillar', [-0.55, 0.5], 700, 700, 50); one(g, 'worm', 0, 2650, 27, 300, 0.85); letters(g, [0.86, 2150]); }); t.own(SNATCH, t.y - 2200, t.y - 1500);
  // Scene 3. There she is.
  a = t.y + 350; t.tune(2, a); t.part(560, 5000, (g) => { one(g, 'pillar', 0, 620, 62); one(g, 'ring', -0.5, 620, 42); one(g, 'ring', 0.5, 620, 42); g.band('flow', 3300, 4950, 120, () => 0); });
  const stuck = holes(a, 430, [{ len: 1000, veins: [{ f: (g, len) => g.band('rail', 0, len, 22, () => 0) }, { f: (g, len) => { one(g, 'spike', -0.35, len * 0.3, 17); one(g, 'spike', 0.35, len * 0.8, 17); } }, { f: (g, len) => { one(g, 'ring', 0, len * 0.5, 34); } }, { f: (g, len) => { one(g, 'spike', 0.35, len * 0.3, 17); one(g, 'spike', -0.35, len * 0.8, 17); } }, { f: (g, len) => g.band('flow', 0, len, 44, () => 0) }] }], { h: 330, v: 500, x: 1.5 });
  t.tune(3, stuck);
  // Scene 4. A gut so narrow that nobody could follow. It was all a bad dream: flat out.
  t.curve(170, 82, 700); t.curve(-240, 78, 800, (g) => { one(g, 'ring', 0, 400, 34); }); t.curve(150, 82, 600);
  t.curve(-280, 230, 3300, (g) => { g.band('flow', 40, 3250, 84, weave(0.42, 1.4)); rings(g, [0.25, 0.1, -0.3, 0.2], 500, 740); });
  // Scene 5. The node: a maze of small galleries. She has her head in some of them.
  t.web(540, [
    { len: 950, veins: [{ w: 1.5, f: (g, len) => jaw(g, -1, len * 0.6, 0.52) }, { f: (g, len) => g.band('rail', 0, len, 22, () => 0) }, { w: 1.3, f: (g, len) => cross(g, 'bact', len * 0.5, 0.5, 1.1) }, { w: 1.2, f: (g, len) => { one(g, 'ring', -0.3, len * 0.3, 34); one(g, 'spike', 0.4, len * 0.8, 17); } }] },
    { len: 1050, veins: [{ w: 0.9, f: (g, len) => { letters(g, [0, len * 0.55]); one(g, 'spike', -0.5, len * 0.15, 17); one(g, 'spike', 0.5, len * 0.9, 17); } }, { w: 1.3, f: (g, len) => { for (let i = 0; i < 3; i++) one(g, 'bumper', i % 2 ? 0.5 : -0.5, len * (0.15 + i * 0.35), 28); } }, { f: (g, len) => g.band('flow', 0, len, 50, () => 0) }, { w: 1.4, f: (g, len) => { jaw(g, 1, len * 0.55, 0.5); } }] },
    { len: 950, veins: [{ w: 1.2, f: (g, len) => needle(g, 0.1, len * 0.6, 126, 17) }, { w: 1.3, f: (g, len) => { cross(g, 'bact', len * 0.25, 0.5, 1.1, 2); one(g, 'ring', 0, len * 0.85, 34); } }, { w: 0.8, f: (g, len) => g.band('rail', 0, len, 22, () => 0) }, { w: 1.2, f: (g, len) => one(g, 'spike', 0, len * 0.5, 18) }] },
  ], { gap: 440, bend: 260 });
  // Scene 6. Lights out. White eyes, and teeth.
  a = t.y; t.part(330, 4850, (g) => { rings(g, [0.3, -0.45], 250, 2900); jaw(g, -1, 750, 0.53); jaw(g, 1, 1570, 0.53); breach(g, 0.5, 2400, 104); jaw(g, 1, 3270, 0.52); g.give('shield', -0.7, 3920); breach(g, 0.4, 3940, 108); breach(g, -0.4, 4520, 104); });
  // …and now she is behind.
  const b = t.y + 300; t.tune(4, b); t.part(400, 4300, (g) => { rings(g, [0, 0.3], 900, 2300); letters(g, [-0.8, 2300]); });
  const y = holes(b, 330, [{ len: 900, veins: [{ f: (g, len) => one(g, 'spike', 0.3, len * 0.55, 17) }, { f: (g, len) => g.band('rail', 0, len, 22, () => 0) }, { f: (g, len) => one(g, 'spike', -0.3, len * 0.4, 17) }, { f: (g, len) => one(g, 'ring', 0, len * 0.7, 32) }] }], { h: 320, v: 520, x: 1.15 });
  t.zone('dark', a - 200, y + 500);
  // Scene 7. Daylight. Three ways on: a skin, a brawl, and a lamp that looks friendly.
  t.tune(5, y); t.mood(1, y + 520);
  let exit = 0; t.cut(560, 2300, [
    { k: 'sealed', h: 160, f: (g, len) => { g.band('flow', 40, len - 40, 64, weave(0.3, 1)); needle(g, 0, len * 0.6, 128); } },
    { k: 'wrong', h: 178, f: (g, len) => { for (let i = 0; 260 + i * 560 < len - 100; i++) one(g, i % 2 ? 'spike' : 'pillar', i % 2 ? -0.4 : 0.4, 260 + i * 560, i % 2 ? 19 : 44); one(g, 'ring', -0.45, 260, 38); one(g, 'ring', 0.45, 820, 38); } },
    { k: 'calm', n: ['Par la gueule', 'Through its jaws'], h: 172, f: (g, len) => { exit = g.y + len + 1250; mine(g, MOUTH, 0, 900, 172, exit); } },
  ], -260); shut(t, -1, 3); { const m = t.l.ents.find((e) => e.k === 'own' && e.a === MOUTH)!; m.b = t.y + 500; }
  t.part(300, 900, (g) => { t.bulls(g, 340, [0]); });
  // Scene 8. The last letter, and here she comes, head on. What if the germ were bigger than her?
  t.part(500, 700, (g) => { letters(g, [0.35, 350]); }); a = t.y; t.part(540, 4600, (g) => { g.band('flow', 3000, 4550, 120, weave(0.3, 0.6)); }); t.own(CHARGE, a + 150, t.y - 1300, { r: 3, x: 0.5 });
  t.curve(300, 200, 2300, (g) => { g.band('rail', 60, 2250, 24, weave(0.5, 1.2)); one(g, 'spike', 0, 1200, 18); });
  t.curve(-160, 84, 700, (g) => one(g, 'ring', 0, 350, 34));
  // Last scene. All the way down with the whole jaw behind, and small holes will not stop her this time.
  a = t.y + 200; t.tune(6, a); t.part(400, 4000, (g) => { g.isle(0, 1500, 240, 90); breach(g, 0, 2900, 112); });
  const end = holes(a, 400, [{ len: 900, veins: [{ f: (g, len) => one(g, 'spike', -0.3, len * 0.5, 17) }, { f: (g, len) => g.band('rail', 0, len, 22, () => 0) }, { f: (g, len) => one(g, 'ring', 0, len * 0.4, 34) }, { f: (g, len) => { one(g, 'spike', 0.35, len * 0.3, 17); one(g, 'spike', -0.35, len * 0.75, 17); } }] }], { h: 300, v: 540, x: 1.1, r: 2 }, 1);
  a = end; t.part(330, 3600, (g) => { g.band('flow', 40, 3550, 100, weave(0.4, 1.2)); jaw(g, 1, 1900, 0.5); });
  t.own(HUNT, a, t.y, { h: 290, v: 560, x: 0.9, r: 2 }); a = t.y;
  t.curve(280, 215, 2300, (g) => { g.band('rail', 60, 2250, 24, weave(0.5, 1.2)); one(g, 'spike', 0.75, 700, 18); one(g, 'spike', -0.75, 1500, 18); }); t.own(HUNT, a, t.y, { h: 270, v: 580, x: 9 });
  t.done();
}

// ------------------------------------------------------------------ the fight
/** A hedgehog frightened out of its wits. Then she comes back, and it is her mouth that has to be dodged. */
const fight: Fight = {
  first: 1.8, gain: 0.6, layers: [
    { calm: [1.8, 2.3], combos: [['back', ['turn', 3], 'back', 'goL'], ['goL', 'back', ['turn', 3], 'goR'], [['mash', 7], 'back', ['turn', 3], 'goR']] },
    { calm: [1.5, 2], pace: 0.94, combos: [['goL', 'goR', 'back', ['turn', 4], ['mash', 7]], ['back', 'goR', 'back', ['turn', 5], 'charge'], ['goR', ['turn', 4], 'goL', 'back', 'charge']] },
    { calm: [1.2, 1.7], pace: 0.88, combos: [[['turn', 6], 'goL', 'goR', 'goL', 'back'], ['goR', 'goL', 'back', ['turn', 5], ['mash', 8], 'charge'], [['mash', 8], 'goR', ['turn', 6], 'goL', 'back', 'charge']] },
  ],
};
/** What is shouted depends on who is in the picture. */
function WORDS(f: Fight, heat: number) {
  f.words = heat < 2 ? { back: ['IL SURSAUTE !', 'IT JUMPS!'], mash: ['PROFITES-EN !', 'NOW’S YOUR CHANCE!'] }
    : { back: ['IL SURSAUTE !', 'IT JUMPS!'], goL: ['FILE À GAUCHE !', 'RUN LEFT!'], goR: ['FILE À DROITE !', 'RUN RIGHT!'], mash: ['SAUVE QUI PEUT !', 'RUN FOR IT!'], charge: ['Laisse-le approcher…', 'Let it come closer…'] };
}

export const node: Chapter = {
  name: ['Les Dents du Globule Blanc', 'Jaws of the White Blood Cell'], line: ['Ici, le microbe, c’est toi.', 'In here, you’re the germ.'], news: ['chase', 'dark', 'worm'],
  theme: 7, dress: NODE, tune: 'cell', score: 'josiane', len: 80200, diff: 0.48, egg: 'urchin', shell: 3, fight, how: ['Il sursaute : recule.', 'Drag down when it jumps.'],
  foes: { n: 9, hard: 0.9, gap: [-1300, 2700], wrist: [9.2, 15], tie: 1, pace: 0.14 },
  poster: 'chase', toys: ['hoops', 'babies', 'strand', 'drift'], lay, act,
  where: (l: Level, k) => { if (k !== 'chase') return null; const z = l.zones.find((q) => q.k === 'own' && q.n === HUNT)!; return [l.cx(z.y0 + 1500), z.y0 + 1500]; },
};
