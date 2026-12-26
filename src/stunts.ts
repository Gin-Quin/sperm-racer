// What only the circuits have: flights and cannons, traffic, Josiane, walls that dance, mirrors and the double.
// Runs without a display, like the race. Everything that moves on its own follows the clock of the race, so that all phones see the same thing.
import { ampOut, ampX, at, BEAT, barrier, entX, entY, gateX, jugZ, lit, LOW, sway, TILE, type Car, type Ent, type Level, type Zone } from './level';
import type { Racer } from './race';

/** A flight, from take-off to landing. `vx`: sideways push of a cannon. */
export interface Hop { y0: number; y1: number; h: number; v: number; vx: number; k: 'tramp' | 'gun' | 'fly' | 'ramp' | 'burp' }
/** The angler fish. `gap`: how far behind the player she is, `bite`: jaws closing, `full`: chewing, `gone`: on her way out. */
export interface Fish { x: number; y: number; v: number; bite: number; full: number; gone: number; t: number; lunge: number; snack: number; near: boolean }
/** What the stunts need from the race. */
export interface Ring {
  me: Racer; racers: Racer[]; level: Level; t: number;
  gain(r: Racer, a: number): void; hit(r: Racer, x: number, why: string): boolean; ev(k: string, r: Racer | null, a?: number, s?: string, x?: number, y?: number): void; take(r: Racer, e: Ent): void;
}

const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
/** How long a cannon waits before it goes off by itself, and the speed of what comes out. */
export const FUSE = 0.95, SHOT = 1500;
/** Being chewed: how long it takes, and how fast Josiane carries her meal along. */
const CHEW = 1.25, CARRY = 640;
/** Josiane pounces now and then: seconds between two attempts, the warning before, and the pounce itself. A clean racer gets away with a fright. */
const PAUSE = 5.2, POUNCE = 1.05; export const WIND = 0.9;
/** Speed that sets off a camera. */
export const LIMIT = 560;
/** Time it takes for a broken double to come back. */
const MEND = 3;

export class Stunts {
  /** Coins found, one bit each, and those of earlier days. */ coins = 0; had = 0;
  fish: Fish | null = null; /** Bounces in a row. */ boings = 0;
  /** Where the double stands, and whether it is there at all. */ twin = { on: false, x: 0, y: 0, t: 0, since: 0 };
  /** Lit tiles stepped on in a row. */ disco = 0;
  /** Cars sent flying: when, and which way. */ wrecks = new Map<number, [number, number]>();
  /** A car just ahead to hide behind. */ tow = false;
  private passed = new Map<number, number>(); private tile = ''; private beat = -1; private hics = -1; private zone: Partial<Record<string, Zone | null>> = {}; private landed = -9;
  /** Changes of colours and of music: all of them, and how many are behind the player. */
  readonly moods: Zone[]; private mooded = 0;
  constructor(private q: Ring) { this.moods = q.level.zones.filter((z) => z.k === 'mood').sort((a, b) => a.y0 - b.y0); }

  /** Once per tick, before anybody moves. */
  step(dt: number) {
    const { me, level: L } = this.q, t = this.q.t; L.now = t; if (t <= 0) return;
    const b = Math.floor(t / BEAT); if (b !== this.beat) { this.beat = b; this.q.ev('beat', me, b); }
    for (const k of ['chase', 'belly', 'mirror', 'dance', 'flip', 'dark', 'eq', 'road', 'circle'] as const) {
      const z = me.dig > 0 ? null : L.zone(k, me.y), was = this.zone[k] ?? null; if (z === was) continue; this.zone[k] = z;
      if (was) this.leave(was); if (z) this.enter(z);
    }
    while (this.mooded < this.moods.length && me.y >= this.moods[this.mooded].y0) this.q.ev('mood', me, this.mooded++);
    this.hunt(dt, t); this.hiccup(t); this.double(dt);
    for (const [k, w] of this.wrecks) if (t - w[0] > 6) this.wrecks.delete(k);
  }
  private enter(z: Zone) {
    const { me, ev } = this.q; ev('zone', me, z.n, z.k);
    if (z.k === 'chase') { this.fish = { x: me.x, y: me.y - 900, v: z.v, bite: 0, full: 0, gone: 0, t: 0, lunge: 3.6, snack: 0, near: false }; ev('hunt', me); }
    if (z.k === 'mirror') this.twin = { on: true, x: me.x, y: me.y, t: 0, since: 0 };
    if (z.k === 'dance') { this.disco = 0; this.tile = ''; }
  }
  private leave(z: Zone) {
    const { me, ev, gain } = this.q;
    if (z.k === 'chase' && this.fish) { this.fish.gone = 0.01; ev('lost', me); }
    if (z.k === 'mirror') { if (this.twin.on) { me.boost = Math.max(me.boost, 1.7); me.energy = Math.min(me.st.energy, me.energy + 1); gain(me, 0.45); ev('fusion', me); } this.twin.on = false; this.twin.t = 0; }
    ev('zoneout', me, z.n, z.k);
  }

  // ---------------------------------------------------------------- Josiane
  private hunt(dt: number, t: number) {
    const f = this.fish, { me, racers, level: L, ev, gain } = this.q; if (!f) return; f.t += dt; f.snack -= dt; f.bite = Math.max(0, f.bite - dt * 2.6);
    if (f.gone > 0) { f.gone += dt; f.y -= 120 * dt; if (f.gone > 2.4) this.fish = null; return; }
    const z = this.zone.chase, lead = me.y - f.y; if (!z) return;
    if (f.full > 0) { f.full -= dt; f.v = CARRY; }
    else {
      // She keeps her own pace, never lets herself be outrun for good, and slows down a little on her favourite snack.
      if (lead < 900 && !me.hop) { const was = f.lunge; f.lunge -= dt; if (was > WIND && f.lunge <= WIND) ev('windup', me); if (was > 0 && f.lunge <= 0) ev('lunge', me); if (f.lunge < -POUNCE) { f.lunge = PAUSE; f.bite = 1; ev('clack', me, lead); } }
      const want = me.gulp > 0 ? CARRY : f.lunge < 0 ? Math.max(me.v + 270, z.v + 160) : lead > z.h ? Math.max(z.v, me.v + (lead - z.h) * 1.1) : lead < 260 ? Math.max(z.v, me.v * 0.94) : z.v; f.v += (want - f.v) * (1 - Math.exp(-(f.lunge < 0 ? 7 : 3) * dt));
    }
    f.y += f.v * dt; f.x += (me.x - f.x) * (1 - Math.exp(-(lead < 300 ? 2.6 : 1.4) * dt));
    if (lead < 300 && me.gulp <= 0 && f.full <= 0) { gain(me, 0.34 * dt); me.boost = Math.max(me.boost, 0.06); if (!f.near) { f.near = true; ev('breath', me); } } else if (lead > 380) f.near = false;
    for (const r of racers) {
      if (r.kind === 'net' || r.gulp > 0 || r.dig > 0 || r.pipe || r.hop || r.fin !== null || r.y > f.y + 62 || r.y < f.y - 260 || f.full > 0.5 || (r !== me && f.snack > 0)) continue;
      if (r.mega > 0 || r.st.dashSmash && r.dash > 0) { if (f.bite <= 0) { f.bite = 1; f.y -= 340; ev('punch', r); } continue; }
      r.gulp = CHEW; r.strike = null; r.brake = 0; f.bite = 1; f.snack = 3; if (r === me) { f.full = CHEW + 0.25; r.hits++; } ev('gulp', r);
    }
  }
  /** Inside Josiane: a hiccup now and then, and everybody is thrown forward. */
  private hiccup(t: number) {
    const z = this.zone.belly; if (!z || !z.n) { this.hics = -1; return; } const n = Math.floor(t / z.n), { me, racers, ev, gain } = this.q;
    if (this.hics < 0) { this.hics = n; return; } if (n === this.hics) return; this.hics = n; ev('hiccup', me); gain(me, 0.08);
    for (const r of racers) if (r.kind !== 'net' && !r.hop && !r.gun && r.dig <= 0 && r.y > z.y0 && r.y < z.y1 - 700) r.hop = { y0: r.y, y1: r.y + 520, h: 70, v: 1000, vx: 0, k: 'burp' };
  }

  // ---------------------------------------------------------------- the double
  private double(dt: number) {
    const w = this.twin, z = this.zone.mirror, { me, level: L, gain, ev } = this.q; if (!z) return; w.x = 2 * L.cx(me.y) - me.x; w.y = me.y; w.since += dt;
    if (!w.on) { if ((w.t -= dt) <= 0) { w.on = true; w.since = 0; ev('twinon', me, 0, '', w.x, w.y); } return; }
    if (me.pipe || me.hop) return; gain(me, 0.1 * dt); const rad = me.st.radius, t = this.q.t;
    L.near(w.y - 150, w.y + 150, (e) => { // it picks up what it can reach
      const d = Math.hypot(e.x - w.x, e.y - w.y); if (d > e.r + rad + 10) return;
      if (e.k === 'nuc' || e.k === 'gene' || e.k === 'shield') this.q.take(me, e); else if (e.k === 'coin') this.coin(e);
      else if (e.k === 'baby') { e.dead = true; me.babies = Math.min(10, me.babies + 1); gain(me, 0.02); ev('baby', me, me.babies, '', e.x, e.y); }
      else if (e.k === 'ring' && !e.tt && Math.abs(e.y - w.y) < 20) { e.tt = 1; gain(me, 0.1); me.boost = Math.max(me.boost, 0.95); ev('ring', me, 0, '', e.x, e.y); }
    });
    if (w.since > 0.7 && me.inv <= 0 && this.solid(w.x, w.y, rad * 0.8, t)) { w.on = false; w.t = MEND; ev('twinoff', me, 0, '', w.x, w.y); }
  }
  /** Does anything stand at this place? Used for the double, who feels every shock. */
  solid(x: number, y: number, rad: number, t: number): boolean {
    let got = false; this.q.level.near(y - 130, y + 130, (e) => {
      if (got) return; const dx = x - entX(e, t), dy = y - entY(e, t), d = Math.hypot(dx, dy);
      if (e.k === 'spike' || e.k === 'bact' || e.k === 'pillar' || e.k === 'bubble') got = d < e.r * 0.86 + rad;
      else if (e.k === 'gate') got = Math.abs(dy) < 14 && x > e.lo - 20 && x < e.hi + 20 && Math.abs(x - gateX(e, t)) > e.r - rad * 0.4;
      else if (e.k === 'pane') got = !e.a && Math.abs(dy) < 12 && Math.abs(dx) < e.r - 4;
      else if (e.k === 'rotor') { const a = t * e.b + e.ph; if (d < e.r + rad) for (let k = 0; k < 2; k++) { const ax = Math.cos(a + (k * Math.PI) / 2), ay = Math.sin(a + (k * Math.PI) / 2), al = clamp(dx * ax + dy * ay, -e.r, e.r); if (Math.hypot(dx - al * ax, dy - al * ay) < 9 + rad) got = true; } }
    }); return got;
  }

  // ---------------------------------------------------------------- moving
  /** Flights, cannons and jaws take over the whole movement. Returns true when they did. */
  carry(r: Racer, dt: number, k: number): boolean {
    const { me, level: L, ev, gain } = this.q, t = this.q.t;
    if (r.gulp > 0) {
      const f = this.fish; r.gulp -= dt; r.rush = Math.max(0, r.rush - 0.5 * dt); const y = f ? f.y + 34 : r.y + CARRY * dt; r.v = CARRY; r.x += ((f?.x ?? r.x) - r.x) * Math.min(1, 14 * dt); r.y += (y - r.y) * Math.min(1, 14 * dt); r.tx = r.px = r.x; r.inv = 0.4;
      if (r.gulp <= 0) { r.hop = { y0: r.y, y1: r.y + 760, h: 120, v: 1350, vx: 0, k: 'burp' }; r.inv = 2; r.boost = Math.max(r.boost, 1.2); if (f) { f.v = 260; f.y -= 60; } ev('spit', r); }
      return true;
    }
    if (r.gun) {
      const e = r.gun, a = sway(e, t); r.gunT += dt; r.v = 0; r.x += (e.x - r.x) * Math.min(1, 20 * dt); r.y += (e.y - r.y) * Math.min(1, 20 * dt); r.tx = r.px = r.x; r.lean = a * 0.7; r.phase += dt * 8;
      if (r.gunT > (r.bot ? 0.3 + 0.62 * (1 - r.ai.skill * 0.6) : FUSE)) this.fire(r); return true;
    }
    const H = r.hop; if (!H) return false;
    const y0 = r.y; r.v = H.v; r.y = Math.min(H.y1, r.y + H.v * dt); const p = clamp((r.y - H.y0) / (H.y1 - H.y0), 0, 1), grip = r.st.handling, side = 640 * dt * k * (grip / 8); r.z = 4 * H.h * p * (1 - p);
    const lo = at(L.lo, r.y) + 26, hi = at(L.hi, r.y) - 26, carry = L.bend(r.y) - L.bend(y0) + H.vx * dt; r.tx += carry; r.x += carry; r.tx = clamp(r.tx, lo, hi); r.x = clamp(r.x + clamp((r.tx - r.x) * (1 - Math.exp(-grip * dt)), -side, side), lo, hi);
    r.lean += (clamp((r.x - r.px) / dt / 520, -1, 1) - r.lean) * (1 - Math.exp(-12 * dt)); r.px = r.x;
    if (r === me) gain(r, 0.1 * dt);
    L.near(y0, r.y, (e) => { if (e.k === 'hoop' && Math.abs(r.x - e.x) < e.r + 8 && !(r === me && e.tt)) { if (r === me) { e.tt = t; gain(r, 0.16); r.energy = Math.min(r.st.energy, r.energy + 0.34); ev('hoop', r, 0, '', e.x, e.y); } r.boost = Math.max(r.boost, 0.9); } });
    if (r === me) L.near(y0 - 70, r.y + 70, (e) => { if (e.k === 'coin' && e.b > 0 && Math.abs(r.x - e.x) < 44) this.coin(e); });
    if (r.y >= H.y1) this.land(r, H); return true;
  }
  fire(r: Racer) {
    const e = r.gun!, a = sway(e, this.q.t); r.gun = null; const time = e.a / SHOT; r.hop = { y0: r.y, y1: r.y + e.a, h: 130, v: SHOT, vx: (a * e.b) / time, k: 'gun' }; r.boost = Math.max(r.boost, 0.8); r.drive = 1; this.q.ev('shoot', r);
  }
  private land(r: Racer, H: Hop) {
    const { me, level: L, ev, gain } = this.q, t = this.q.t; r.hop = null; r.z = 0; r.tx = r.x; r.v = Math.max(H.v * 0.62, r.st.vmax * 1.4); r.inv = Math.max(r.inv, 0.35); let best = 0;
    L.near(r.y - 110, r.y + 110, (e) => { if (e.k !== 'bull') return; const d = Math.abs(r.x - e.x); if (d < e.r + 6) { best = Math.max(best, d < e.r * 0.42 ? 2 : 1); if (r === me) e.tt = t; } });
    if (best) { r.boost = Math.max(r.boost, best > 1 ? 1.5 : 0.8); if (r === me) { gain(r, best > 1 ? 0.3 : 0.12); if (best > 1) r.energy = Math.min(r.st.energy, r.energy + 0.5); } }
    if (r === me) this.landed = t; ev('land', r, best);
  }

  // ---------------------------------------------------------------- what the ground does
  /** Returns a factor for the wanted speed. */
  ground(r: Racer, dt: number): number {
    const { me, level: L, ev, gain } = this.q, t = this.q.t, y = r.y; let k = 1;
    const fly = L.zone('fly', y); if (fly && y < fly.y0 + 200) { r.brake = 0; r.hop = { y0: r.y, y1: fly.y1, h: fly.h, v: fly.v, vx: 0, k: fly.n ? 'burp' : 'fly' }; ev(fly.n ? 'burped' : 'leap', r); return 1; }
    if (r === me && this.twin.on) k *= 1.07;
    if (L.zone('road', y) || L.zone('circle', y)) k *= this.cars(r, dt);
    const d = r === me && L.zone('dance', y); if (d) {
      const [row, col] = this.tileOf(d, r.x, y), id = row + '/' + col; if (id !== this.tile) { this.tile = id; if (lit(d, row, col, t)) { this.disco++; gain(r, 0.045); r.boost = Math.max(r.boost, 0.25); ev('tile', r, this.disco); if (this.disco % 12 === 0) { r.boost = Math.max(r.boost, 1.2); r.energy = Math.min(r.st.energy, r.energy + 1); ev('disco', r, this.disco); } } else if (this.disco) { ev('offbeat', r, this.disco); this.disco = 0; } }
      if (this.disco > 3) k *= 1.05 + 0.06 * Math.min(1, this.disco / 12);
    }
    return k;
  }
  tileOf(z: Zone, x: number, y: number): [number, number] { const L = this.q.level, n = z.lanes.length || 5, a = at(L.lo, y), b = at(L.hi, y); return [Math.floor((y - z.y0) / TILE), clamp(Math.floor(((x - a) / (b - a)) * n), 0, n - 1)]; }

  private cars(r: Racer, dt: number): number {
    const { me, level: L, ev, gain, hit } = this.q, t = this.q.t, rad = r.st.radius, hard = r.mega > 0 || r.dash > 0 || !!r.strike; let k = 1; if (r === me) this.tow = false;
    L.traffic(r.y - 170, r.y + 330, t, (c) => {
      if (c.on < 0.6 || this.wrecks.has(c.id)) return; const dx = r.x - c.x, dy = r.y - c.y, s = Math.sin(c.a), q = Math.cos(c.a), lx = dx * q - dy * s, ly = dx * s + dy * q, same = c.v > 0;
      if (!c.round && same && ly < -c.l && ly > -c.l - 230 && Math.abs(lx) < c.w + 8) { k = Math.max(k, 1.12); if (r === me) { this.tow = true; gain(r, 0.1 * dt); } }
      const ox = c.w + rad * 0.72 - Math.abs(lx), oy = c.l + rad * 0.6 - Math.abs(ly);
      if (ox <= 0 || oy <= 0) { if (r === me && r.inv <= 0 && ox > -24 && Math.abs(ly) < c.l && !((this.passed.get(c.id) ?? -9) > t - 5)) { this.passed.set(c.id, t); r.energy = Math.min(r.st.energy, r.energy + 0.2); gain(r, 0.08); ev('honk', r, Math.sign(dx), c.k, c.x, c.y); } return; }
      if (r.hop) return; this.passed.set(c.id, t);
      if (c.k === 'ramp' && same && ly < 0 && Math.abs(lx) < c.w - 2) { r.brake = 0; r.hop = { y0: r.y, y1: r.y + 900, h: 115, v: Math.max(1080, r.v), vx: 0, k: 'ramp' }; ev('ramp', r); return; }
      if (hard) { this.wrecks.set(c.id, [t, Math.sign(-dx || 1)]); ev('crash', r, 0, c.k, c.x, c.y); return; }
      const out = Math.sign(lx || 1);
      if (same && !c.round && ly < 0 && oy < 34) { const free = 1 - Math.exp(-9 * dt); r.v = Math.min(r.v, c.v * 0.92); r.y -= Math.min(oy, 6); r.x += out * 150 * free; r.tx = r.x + out * 50; if (!((this.passed.get(-c.id) ?? -9) > t - 1)) { this.passed.set(-c.id, t); r.rush *= 0.7; if (r === me) ev('bump', r, 30, 'pillar', c.x, c.y); } return; }
      const px = out * ox; r.x += px * q * Math.min(1, 16 * dt); r.y -= px * s * Math.min(1, 16 * dt); r.tx = r.x + out * q * 26; if (!same || c.round) hit(r, c.x, 'car');
    });
    return k;
  }

  // ---------------------------------------------------------------- single things
  /** Returns true when the kind belongs here. */
  touch(r: Racer, e: Ent, dt: number): boolean {
    const { me, ev, gain, hit } = this.q, t = this.q.t, dx = r.x - e.x, dy = r.y - e.y, rad = r.st.radius, smash = r.mega > 0 || r.dash > 0;
    switch (e.k) {
      case 'tramp': if (Math.abs(dy) < 26 && Math.abs(dx) < e.r + rad * 0.5) {
        if (r === me) { this.boings = t - this.landed < 0.7 ? this.boings + 1 : 1; e.tt = t; gain(r, 0.06 + 0.02 * Math.min(4, this.boings)); } r.brake = 0; r.hop = { y0: r.y, y1: r.y + e.a, h: e.b, v: Math.max(960, r.v * 1.08), vx: 0, k: 'tramp' }; ev('boing', r, r === me ? this.boings : 0); } return true;
      case 'cannon': if (Math.hypot(dx, dy) < e.r + rad * 0.4 && !(r.gunId === e.id)) { r.gun = e; r.gunId = e.id; r.gunT = 0; r.brake = 0; r.dash = 0; ev('load', r, 0, '', e.x, e.y); } return true;
      case 'juggle': if (jugZ(e, t) < LOW && Math.hypot(dx, dy) < e.r + rad * 0.7) { if (smash) { e.dead = true; ev('pop', r, e.r, 'juggle', e.x, e.y); } else hit(r, e.x, 'juggle'); } return true;
      case 'coin': if (r === me && !e.b && Math.hypot(dx, dy) < e.r + rad + 12) this.coin(e); return true;
      case 'radar': if (r === me && !e.tt && dy > 0 && dy < 60) { e.tt = t; if (r.v > LIMIT) { r.boost = Math.max(r.boost, 1.2); gain(r, 0.2); r.energy = Math.min(r.st.energy, r.energy + 0.5); ev('flash', r, Math.round(r.v / 4)); } else ev('slow', r, Math.round(r.v / 4)); } return true;
      case 'toll': if (Math.abs(dy) < 15 && Math.abs(dx) < e.r && !(e.tt && t - e.tt < 1.2)) { const open = barrier(e, t); if (open < 0.6) { e.tt = t; if (!smash) { hit(r, r.x - 1, 'toll'); r.tx = r.x; } ev('snap', r, 0, '', e.x, e.y); } else if (r === me && e.a && !e.near) { e.near = true; r.boost = Math.max(r.boost, 0.8); gain(r, 0.1); ev('pass', r, 0, '', e.x, e.y); } } return true;
      case 'amp': {
        if (Math.abs(dy) > e.r + rad * 0.5) return true; const front = ampX(e, t), dir = e.a < 0 ? 1 : -1, in_ = (front - r.x) * dir + rad * 0.8; if (in_ <= 0) { if (r === me && !e.near && in_ > -26 && ampOut(e, t) > 0.7 && r.inv <= 0) { e.near = true; r.energy = Math.min(r.st.energy, r.energy + 0.2); gain(r, 0.08); ev('near', r); } return true; }
        if (r.mega <= 0) { r.x += dir * Math.min(in_, 900 * dt); r.tx = Math.max(r.tx * dir, r.x * dir + 34) * dir; if (ampOut(e, t) > 0.3 && in_ > 6) { if (r.dash > 0) return true; if (hit(r, r.x - dir * 9, 'amp')) r.tx = r.x + dir * 70; } } return true;
      }
      case 'pane': if (!e.a && Math.abs(dy) < 13 && Math.abs(dx) < e.r + 2) { e.dead = true; e.tt = t; if (r === me || r.kind === 'bot') { ev('glass', r, e.r, '', e.x, e.y); if (smash || r.spin > 0) { if (r === me) gain(r, 0.12); } else if (r.mega <= 0) { if (r.shield) hit(r, e.x, 'pane'); else { r.v *= 0.6; r.rush *= 0.74; r.inv = Math.max(r.inv, 0.45); } } } } else if (e.a && r === me && !e.near && Math.abs(dy) < 13 && Math.abs(dx) < e.r) { e.near = true; gain(r, 0.07); r.boost = Math.max(r.boost, 0.5); ev('door', r, 0, '', e.x, e.y); } return true;
      case 'hoop': case 'bull': return true;
    }
    return false;
  }
  private coin(e: Ent) { if (e.dead) return; e.dead = true; const { me, ev, gain } = this.q; this.coins |= 1 << e.ph; gain(me, 0.2); me.boost = Math.max(me.boost, 0.8); ev('coin', me, e.ph, '', e.x, e.y); }

  // ---------------------------------------------------------------- for rivals, who need to know what lies ahead
  /** Adds the danger (or the appeal) of each line. `line(i, y)`: where line i goes through at y. */
  scout(r: { x: number; y: number; v: number }, look: number, n: number, line: (i: number, y: number) => number, cost: number[], bold = 1) {
    const { level: L } = this.q, t = this.q.t, v = Math.max(150, r.v);
    L.near(r.y + 6, r.y + look, (e) => {
      const eta = t + (e.y - r.y) / v; for (let i = 0; i < n; i++) { const x = line(i, e.y), d = Math.abs(x - e.x); switch (e.k) {
        case 'tramp': if (d < e.r) cost[i] -= 0.9 * bold; break; case 'cannon': if (d < e.r) cost[i] -= 0.8 * bold; break;
        case 'juggle': if (d < e.r + 22 && jugZ(e, eta) < LOW + 34) cost[i] += 2.6; break;
        case 'toll': if (d < e.r + 6 && barrier(e, eta) < 0.75) cost[i] += 2.2; break;
        case 'pane': if (d < e.r + 14) cost[i] += e.a ? (d < e.r - 18 ? -0.8 : 1) : 2.4; break;
        case 'amp': { const dir = e.a < 0 ? 1 : -1, q = Math.max(ampOut(e, eta), ampOut(e, eta - 0.09), ampOut(e, eta + 0.09)), home = e.a < 0 ? e.lo : e.hi, f = home + (e.x - home) * (0.13 + 0.87 * q); if ((f - x) * dir > -26) cost[i] += 2.6; break; }
      } }
    });
    if (L.zone('road', r.y + look * 0.5) || L.zone('circle', r.y + look * 0.5) || L.zone('circle', r.y + 40)) this.ahead(r, look, (c, x, y) => { for (let i = 0; i < n; i++) { const d = Math.abs(line(i, y) - x), w = c.w * Math.abs(Math.cos(c.a)) + c.l * Math.abs(Math.sin(c.a)); if (c.k === 'ramp' && c.v > 0) { if (d < c.w - 6) cost[i] -= 1.2; else if (d < c.w + 20) cost[i] += 2; } else if (d < w + 22) cost[i] += c.v < 0 || c.round ? 3 : 2; } });
  }
  /** Cars that will be in the way within reach, and where they will be met. */
  private ahead(r: { x: number; y: number; v: number }, look: number, f: (c: Car, x: number, y: number) => void) {
    const { level: L } = this.q, t = this.q.t, v = Math.max(200, r.v), T = look / v;
    for (const q of [0.25, 0.55, 0.85]) { const dt = q * T, y = r.y + v * dt, m = 0.16 * T * v + 20; L.traffic(y - m - 90, y + m + 90, t + dt, (c) => { if (c.on > 0.3 && !this.wrecks.has(c.id) && Math.abs(c.y - y) < c.l + m) f(c, c.x, y); }); }
  }
}
