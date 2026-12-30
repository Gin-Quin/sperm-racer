// Headless difficulty check: `bun scripts/balance.ts [creatures] [races each]`.
// A synthetic thumb (rhythm + reflexes) raises creatures from zero, choosing its races like a player would.
import { packBody } from '../shared/beast';
import { mulberry } from '../shared/rng';
import { bandX, entX, gateX, picketAhead, WORM, wormAt } from '../src/level';
import { makeRacer, Race, type Input } from '../src/race';
import { afterRace, trackOf, PODIUM, soloBots, trips, type Trip } from '../src/solo';

export const EGG = packBody({ shape: 0, col: 0, seed: 1, home: 0, layers: [] });
export interface Skill { name: string; rate: number; jitter: number; react: number; blunder: number; /** Strokes per second against the Egg, with nothing else to do. */ sprint: number; /** Plays in easy mode: keeps the thumb down, steers, and wiggles against the Egg only. */ lazy?: boolean; /** Knows the track by heart: heads for the secret passages, and flicks through them. */ knows?: boolean }
export const SKILLS: Skill[] = [
  { name: 'debutant', rate: 3.0, jitter: 0.3, react: 0.32, blunder: 0.32, sprint: 4.8 },
  { name: 'moyen', rate: 3.8, jitter: 0.16, react: 0.22, blunder: 0.13, sprint: 6.3 },
  { name: 'bon', rate: 4.6, jitter: 0.08, react: 0.15, blunder: 0.04, sprint: 7.8 },
  { name: 'tranquille', rate: 3.8, jitter: 0.16, react: 0.22, blunder: 0.13, sprint: 6.3, lazy: true },
];

export function play(trip: Trip, sk: Skill, salt = 7, bots = soloBots(trip)) {
  const level = trackOf(trip), rng = mulberry(trip.world.seed + salt), me = makeRacer('me', 'me', 'me', { pack: EGG, trail: 0 }, {}), count: Record<string, number> = {}, marks: number[] = [];
  const when: Record<string, number> = {}; const race: Race = new Race({ level, racers: [...bots, me], emit: (e) => { if (e.r === me && e.k.startsWith('mine:')) when[e.k] ??= race.t; if (e.r === me || !e.r) count[e.k] = (count[e.k] ?? 0) + 1; if (e.r === me && STRONG.includes(e.k)) marks.push(race.t); } });
  let next = -1, think = 0, goal = 0.5, danger = false, still = 0, eye = 0, top = 0, sum = 0, n = 0, wave = 0, off = 0, aimed = 0.5, swaps = 0, rank = 0, rest = 0, met = -1, tap = 0, noticed = 0, sure = true, step = -1, slip = 0; const late: [number, number][] = [], dt = 1 / 50;
  while (race.t < 330 && me.fin === null && !race.lost) {
    const inp: Input = { dx: 0, strokes: [], moves: [], still: 0 };
    if ((think -= dt) <= 0) {
      think = sk.react; danger = false;
      const look = 100 + me.v * 0.8, guess = (y: number) => me.x + level.flow(me.x, me.y) * Math.min(260, y - me.y), yl = me.y + look * 0.55, [a, b] = level.span(guess(yl), yl), w = Math.max(60, b - a), gap = Math.min(0.1, 64 / w), u0 = Math.max(0.08 + 4 * gap, Math.min(0.92 - 4 * gap, (me.x - a) / w)); let best = 1e9;
      const seen: Parameters<typeof level.near>[2] extends (e: infer E) => void ? E[] : never = []; if (rng() > sk.blunder) level.near(me.y + 5, me.y + look, (e) => { seen.push(e); });
      const extra = new Array<number>(9).fill(0); if (rng() > sk.blunder) { const line = (i: number, y: number) => { const [p, q] = level.span(guess(y), y); return p + (u0 + (i - 4) * gap) * (q - p); }; race.stunts?.scout(me, look, 9, line, extra); race.act?.scout?.(me, look, 9, line, extra); }
      for (let i = 0; i < 9; i++) {
        const u = u0 + (i - 4) * gap, x = a + u * w; let c = Math.abs(x - me.x) * 0.006 + rng() * 0.25 + extra[i];
        for (const e of seen) {
          const eta = race.t + (e.y - me.y) / Math.max(150, me.v), [p, q] = level.span(guess(e.y), e.y), lx = p + u * (q - p), d = Math.abs(lx - entX(e, eta));
          if (['spike', 'bact', 'bubble', 'pillar'].includes(e.k)) { if (d < e.r + 22) c += 3; } else if (e.k === 'bumper') { if (d < e.r + 14) c += 0.4; }
          else if (e.k === 'acid') { if (d < e.r) c += 3; } else if (e.k === 'rotor') { if (d < e.r) c += 2; } else if (e.k === 'whirl') { if (d < 45) c += 2; else if (d < e.r * 0.8) c -= 0.3; }
          else if (e.k === 'curtain') { if (d < e.r) c += 1.5; } else if (e.k === 'gate') { const g = Math.abs(lx - gateX(e, eta)); if (g > e.r - 14 && lx > e.lo && lx < e.hi) c += 1 + g * 0.012; }
          else if (e.k === 'worm') { for (let j = 0; j < WORM; j += 2) if (Math.abs(lx - wormAt(e, eta, j)[0]) < e.r + 22) { c += 3; break; } }
          else if (e.k === 'baby') { if (d < 30) c -= 0.5; } else if (e.k === 'nuc' || e.k === 'gene' || e.k === 'shield') { if (d < 34) c -= 1.6; else c += Math.min(1, d / 900) * 0.8; } else if (e.k === 'ring' && d < e.r) c -= 0.6;
        }
        for (const q of level.bandsNear(yl)) { if (q.k === 'pipe') { if (q.y0 > me.y && q.y0 < me.y + look && Math.abs(x - q.xs[0]) < 40) c -= 1.5; } else if (yl > q.y0 && yl < q.y1) { const d = Math.abs(x - bandX(q, yl)); if (d < q.r + 12) c += q.k === 'against' ? 1.2 : -0.9; else if (q.k !== 'against') c += Math.min(1, d / 400) * 0.4; } }
        for (const m of race.mobs) if (m.y > me.y && m.y < me.y + look * 1.3 && Math.abs(x - m.x) < m.r + 24) c += 3;
        if (c < best) { best = c; goal = u; }
      }
      late.push([race.t + sk.react * 0.7, goal]); danger = best > 2.3;
      if (danger && race.t > rest && rng() > sk.blunder * 2) { still = 0.4; rest = race.t + 1.6; }
    }
    // A picket line has no gap: pull back in time, unless it was seen too late.
    const line = me.dig <= 0 && picketAhead(level, me.x, me.y, me.v * (0.42 - sk.react * 0.5) + 40); if (line && line.id !== met) { met = line.id; if (rng() > sk.blunder * 1.2) { still = 0.45; rest = race.t + 1.6; } }
    if (sk.lazy) inp.auto = inp.held = true;
    const d = race.duel; if (race.act?.hand?.(inp, sk, dt, rng)) { /* only this level knows what to do */ }
    else if (me.dig > 0 || race.act?.brawl) {
      // In a fight: each move is seen after a while, now and then not at all.
      still = 0; const key = d.phase === 'calm' ? -1 : d.n * 32 + d.at + (d.phase === 'act' && !d.asks ? 0.5 : 0) - (d.phase === 'act' ? 32 : 0); if (key !== step) { step = key; noticed = 0; sure = rng() > sk.blunder * 0.8; slip = (rng() - 0.5) * 2 * (0.05 + sk.jitter * 0.75); }
      const m = d.on ? d.move : null, live = d.on && d.phase !== 'calm' && !(d.phase === 'act' && !d.asks), seen = live && sure && (noticed += dt) > sk.react + 0.12, asks = d.asks && seen; let busy = false;
      if (seen && m === 'back' && noticed > sk.react + 0.2) { inp.still = 1; busy = true; }
      if (seen && m === 'charge') { busy = true; if (d.beat && me.brake < d.beat.n * (1.7 - sk.blunder)) inp.still = 1; }
      if (asks && m === 'turn') { inp.turn = dt * (1.1 + sk.rate * 0.18) * 6.28; busy = true; }
      if (asks && m === 'pop') { busy = true; if ((tap -= dt) <= 0) { tap = sk.react + 0.2 + rng() * 0.2; if (rng() > sk.blunder) inp.pokes = [-1]; } }
      if (asks && m === 'beat') { busy = true; const s = d.spots.find((q) => !q.hit); if (s && d.t >= s.at! + slip) { inp.pokes = [-1]; slip = (rng() - 0.5) * 2 * (0.05 + sk.jitter * 0.75); } }
      if (seen && m === 'freeze') busy = noticed > sk.react + 0.25 || d.phase === 'act';
      if (asks && (m === 'up' || m === 'upL' || m === 'upR') && (tap -= dt) <= 0) { tap = 0.5; inp.moves.push('dash'); inp.aim = m === 'up' ? 0 : m === 'upL' ? -0.6 : 0.6; }
      if (seen && (m === 'goL' || m === 'goR')) { const to = m === 'goL' ? -0.85 : 0.85; inp.dx = Math.max(-7, Math.min(7, (to - d.side) * 95)); }
      if (!busy && (next -= dt) <= 0) { inp.strokes.push({ amp: 60, dt: 0 }); next = (1 / (sk.sprint * (race.air || m === 'mash' ? 1.12 : 1))) * (1 + (rng() - 0.5) * 2 * sk.jitter); }
    } else if (still > 0) { still -= dt; inp.still = 1; }
    else {
      while (late.length && late[0][0] <= race.t) aimed = late.shift()![1];
      // The thumb steers and wiggles at once: the head sways around the chosen line.
      const [a, b] = level.span(me.x, me.y + 60); wave += dt * Math.PI * sk.rate; const o = Math.sin(wave) * 26, tx = a + aimed * (b - a);
      inp.dx = (Math.max(-10, Math.min(10, tx - (me.tx - off))) + o - off) / 1.4; off = o;
      if ((next -= dt) <= 0) { inp.strokes.push({ amp: 60, dt: 0 }); next = (1 / sk.rate) * (1 + (rng() - 0.5) * 2 * sk.jitter); }
    }
    if (sk.knows && race.t > 0) for (const h of level.holesNear(me.y)) if (h.seal && !h.open && me.y > h.y0 - 900 && me.y < h.y0 - 20) { const [a, b] = level.span(me.x, me.y + 40); aimed = h.seal < 0 ? -0.12 : 1.12; late.length = 0; if (me.y > h.y0 - 330 && me.rush < 1.6 && me.butt <= 0 && Math.min(me.x - a, b - me.x) < 40) { inp.moves = ['dash']; inp.aim = h.seal * 0.5; } }
    // Ricochets: notice a target, then flick at it, missing now and then.
    if (me.butt <= 0 && !me.strike && race.t > 0) {
      const t = race.aimAt(null);
      if (t && (eye += dt) > sk.react + (race.rico > 0 ? 0.08 : 0.3 + sk.blunder)) { eye = 0; const [x, y] = race.posOf(t); if (rng() > sk.blunder * 0.8) { inp.moves = inp.moves.filter((m) => m !== 'dash').concat('dash'); inp.aim = Math.atan2(x - me.x, y - me.y) + (rng() - 0.5) * 0.4; } }
      if (!t) eye = 0;
    }
    race.step(race.pace(dt), inp); if (race.t > 3) { top = Math.max(top, me.v); sum += me.v; n++; if (rank && me.rank !== rank) swaps++; rank = me.rank; }
    if (race.racers.filter((r) => r.fin !== null).length >= PODIUM && me.fin === null) break;
  }
  const place = me.fin !== null ? race.racers.filter((r) => r.fin !== null && r.fin <= me.fin!).length : 99; let lull = 0; marks.sort((a, b) => a - b); for (let i = 1; i < marks.length; i++) lull = Math.max(lull, marks[i] - marks[i - 1]);
  return { place, lost: race.lost?.why ?? '', best: race.best, time: race.t, siege: me.docked > 0 ? (when['mine:off'] ?? race.t) - me.docked : 0, came: race.racers.filter((r) => r !== me && r.docked > 0 && r.docked < (me.docked || 1e9)).length + 1, blown: count.swept ?? 0, slips: count.bosslose ?? 0, combos: count.bosswin ?? 0, hits: me.hits, letters: me.letters, top, avg: sum / n, coins: race.stunts?.coins ?? 0, count, swaps, lull, marks: marks.length, when, flown: race.flown };
}
const STRONG = ['nuc', 'sequence', 'gene', 'ring', 'strike', 'perfect', 'transe', 'pipe', 'railend', 'rail', 'burst', 'bumper', 'surf', 'shieldgot', 'hit', 'relaunch', 'knock', 'whirl', 'near', 'bounce', 'baby'];

if (import.meta.main) {
  const N = Number(process.argv[2] ?? 24), M = Number(process.argv[3] ?? 25), shard = process.argv[4], of = 8;
  if (shard === undefined) {
    const rows = (await Promise.all(Array.from({ length: of }, async (_, i) => { const p = Bun.spawn(['bun', import.meta.path, String(N), String(M), String(i)], { stdout: 'pipe', stderr: 'inherit' }); return JSON.parse(await new Response(p.stdout).text()) as Row[]; }))).flat();
    for (const sk of SKILLS) {
      const all = rows.filter((r) => r.who === sk.name), avg = (l: Row[], f: (r: Row) => number) => l.reduce((a, r) => a + f(r), 0) / Math.max(1, l.length), q = (l: Row[], f: (r: Row) => number, k: number) => l.map(f).sort((a, b) => a - b)[Math.floor(l.length * k)] ?? 0;
      console.log(`\n${sk.name} : podium ${(avg(all, (r) => +(r.place <= PODIUM)) * 100).toFixed(0)}%, premier ${(avg(all, (r) => +(r.place === 1)) * 100).toFixed(0)}%, niveau atteint en ${M} courses ${avg(all.filter((r) => r.i === M - 1), (r) => r.level).toFixed(1)}`);
      for (const [a, b] of [[0, 3], [3, 8], [8, 15], [15, M]]) { const l = all.filter((r) => r.i >= a && r.i < b); if (l.length) console.log(`  courses ${a + 1}-${b} : podium ${(avg(l, (r) => +(r.place <= PODIUM)) * 100).toFixed(0)}%, premier ${(avg(l, (r) => +(r.place === 1)) * 100).toFixed(0)}%, dureté ${avg(l, (r) => r.hard).toFixed(2)}, durée ${avg(l, (r) => r.time).toFixed(0)}s (${q(l, (r) => r.time, 0.05).toFixed(0)}-${q(l, (r) => r.time, 0.95).toFixed(0)}), vitesse ${avg(l, (r) => r.avg).toFixed(0)} max ${avg(l, (r) => r.top).toFixed(0)}, siège ${avg(l.filter((r) => r.siege), (r) => r.siege).toFixed(1)}s (arrivée ${avg(l, (r) => r.came).toFixed(1)}e, soufflé ${avg(l, (r) => r.blown).toFixed(1)}×), chocs ${avg(l, (r) => r.hits).toFixed(1)}, lettres ${avg(l, (r) => r.letters).toFixed(1)}, dépassements ${avg(l, (r) => r.swaps).toFixed(0)}, creux ${q(l, (r) => r.lull, 0.5).toFixed(1)}s (pire ${q(l, (r) => r.lull, 0.95).toFixed(1)})`); }
      const keys = ['bosswin', 'bosslose', 'reverse', 'perfect', 'rail', 'railend', 'pipe', 'burst', 'skin', 'bumper', 'whirl', 'dizzy', 'shieldgot', 'gene', 'sequence', 'surf', 'splash', 'strike', 'roll', 'bounce', 'rub', 'near', 'baby', 'scatter']; console.log('  par course : ' + keys.map((k) => `${k} ${avg(all, (r) => r.count[k] ?? 0).toFixed(1)}`).join(', '));
      const tw: Record<string, Row[]> = {}; for (const r of all) (tw[r.twist] ??= []).push(r); console.log('  podium par règle : ' + Object.entries(tw).map(([k, l]) => `${k} ${(avg(l, (r) => +(r.place <= PODIUM)) * 100).toFixed(0)}% (${l.length})`).join(', '));
      const eg: Record<string, Row[]> = {}; for (const r of all) (eg[r.egg] ??= []).push(r); console.log('  par Ovule : ' + Object.entries(eg).map(([k, l]) => { const w = l.filter((r) => r.siege); return `${k} podium ${(avg(l, (r) => +(r.place <= PODIUM)) * 100).toFixed(0)}% siège ${avg(w, (r) => r.siege).toFixed(1)}s réussites ${avg(w, (r) => r.count.bosswin ?? 0).toFixed(1)} ratés ${avg(w, (r) => r.count.bosslose ?? 0).toFixed(1)} (${l.length})`; }).join(', '));
    }
    process.exit(0);
  }
  const out: Row[] = [];
  for (const sk of SKILLS) for (let i = Number(shard); i < N; i += of) {
    let level = 0, skill = 0; const r = mulberry(i * 991 + 5);
    for (let k = 0; k < M; k++) { const t = trips({ seed: Math.floor(r() * 1e9), races: k, skill, pack: EGG })[r() < 0.3 ? 0 : r() < 0.6 ? 1 : 2], o = play(t, sk, i); if (o.place <= PODIUM) level++; skill = afterRace(skill, o.place); out.push({ who: sk.name, i: k, level, hard: t.hard, twist: t.world.twist, egg: t.world.egg, ...o }); }
  }
  console.log(JSON.stringify(out));
}
interface Row extends ReturnType<typeof play> { who: string; i: number; level: number; hard: number; twist: string; egg: string }
