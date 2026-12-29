// Proves that every path of every track always leaves a clean way through: bun scripts/open.ts [tracks per speed]
// Follows, at a given speed, every position a player could hold while touching nothing at all.
import { ampOut, ampX, at, barrier, DS, entX, entY, gateX, jugZ, Level, LOOSE, LOW, ROLL, SKIN, WORM, wormAt, type Ent } from '../src/level';
import { RUSH } from '../src/race';
import { BASE } from '../shared/genes';
import { CIRCUITS, makeCircuit, makeWorld } from '../src/world';

const R = 15 * 0.8 + 3, SIDE = 300, DY = 12;
type Iv = [number, number];
export interface Fault { y: number; kind: string; path: boolean }

/** Every place where a path that was open turns out to be a dead end. `shuts`: what a level of the story shuts by itself (see `acts.ts`). `lost`: forks where one side could not be chosen. */
export function faults(l: Level, v: number, t0: number, shuts?: (y: number, t: number, v: number) => [number, number][]) {
  const dt = DY / v, reach = SIDE * Math.max(1, v / 1100) * dt /* past 275 km/h, the thumb has to be a little livelier */, rush = Math.max(0, (v / BASE.vmax - 1) / RUSH), slip = Math.max(0, Math.min(0.5, (rush - 0.5) * 0.24));
  let ok: Iv[] = [], out: Fault[] = [], last = ''; const alive = new Map<string, boolean>(); let choices = 0, lost = 0;
  { const [a, b] = l.span(l.cx(400), 400); ok = [[a + R, b - R]]; }
  for (let y = 400 + DY; y < l.len; y += DY) {
    const fly = l.zone('fly', y); if (fly) { while (y < fly.y1) y += DY; const [a, b] = [at(l.lo, y), at(l.hi, y)]; ok = [[a + R, b - R]]; alive.clear(); } // everybody is in the air
    const t = t0 + y / v; l.now = t; const db = (l.bend(y) - l.bend(y - DY)) * slip;
    ok = ok.map(([a, b]): Iv => [a + l.flow(a, y - DY) * DY - db - reach, b + l.flow(b, y - DY) * DY - db + reach]);
    ok.sort((p, q) => p[0] - q[0]); const m: Iv[] = []; for (const i of ok) { const e = m[m.length - 1]; if (e && i[0] <= e[1]) e[1] = Math.max(e[1], i[1]); else m.push([i[0], i[1]]); } ok = m;
    const ban = (x0: number, x1: number, kind: string) => { const n: Iv[] = []; let hit = false; for (const [a, b] of ok) { if (x1 <= a || x0 >= b) { n.push([a, b]); continue; } hit = true; if (x0 > a) n.push([a, x0]); if (x1 < b) n.push([x1, b]); } if (hit) { last = kind; ok = n; } };
    let lo = l.edge(-1, y), hi = l.edge(1, y); const cuts: { p: number; q: number; id: number }[] = [];
    for (const h of l.holesNear(y)) {
      if (h.seal && y > h.y0 - SKIN && y <= h.y0) { const f = (y - h.y0 + SKIN) / SKIN; if (h.seal < 0) lo = Math.max(lo, lo + (h.lo[0] - lo) * f); else hi = Math.min(hi, hi + (h.lo[0] - hi) * f); }
      if (y > h.y0 && y < h.y1) { const p = at(h.lo, y - h.y0), q = at(h.hi, y - h.y0); if (h.seal < 0) lo = Math.max(lo, q); else if (h.seal > 0) hi = Math.min(hi, p); else cuts.push({ p, q, id: h.id }); }
    }
    ban(-1e5, lo + R, 'mur'); ban(hi - R, 1e5, 'mur'); for (const c of cuts) if (c.q > c.p) ban(c.p - R, c.q + R, 'île');
    const disc = (e: Ent, x: number, ey: number, m: number) => { const d = Math.abs(y - ey); if (d < m) { const q = Math.sqrt(m * m - d * d); ban(x - q, x + q, e.k); } };
    l.near(y - 340, y + LOOSE + 40, (e) => {
      if (e.k === 'boulder') { const tt = (y - e.y + LOOSE) / v; if (tt < 0) return; const yb = e.y - ROLL * tt; if (Math.abs(yb - y) < e.r + R + 4) disc(e, rollX(l, e, yb), yb, e.r + R); return; }
      if (Math.abs(e.y - y) > 200) return;
      const x = entX(e, t), ey = entY(e, t);
      if (['spike', 'bact', 'bubble', 'pillar', 'bumper', 'rotor'].includes(e.k)) disc(e, x, ey, e.r + R);
      else if (e.k === 'juggle') { if (jugZ(e, t) < LOW) disc(e, x, ey, e.r + R); }
      else if (e.k === 'pane') { if (!e.a && Math.abs(y - ey) < 16) ban(x - e.r - 2, x + e.r + 2, e.k); }
      else if (e.k === 'valve') { if (Math.abs(y - ey) < 18 && barrier(e, t) < 0.6) ban(x - e.r, x + e.r, e.k); }
      else if (e.k === 'amp') { if (Math.abs(y - ey) < e.r + R * 0.6 && ampOut(e, t) > 0.05) { const f = ampX(e, t); if (e.a < 0) ban(e.lo - 30, f + R * 0.8, e.k); else ban(f - R * 0.8, e.hi + 30, e.k); } }
      else if (e.k === 'whirl') disc(e, x, ey, 26 + R);
      else if (e.k === 'worm') for (let i = 0; i < WORM; i++) { const [wx, wy] = wormAt(e, t, i); disc(e, wx, wy, e.r + R); }
      else if (e.k === 'acid') { const d = Math.abs(y - ey), q = 1 - (d / (e.a + R)) ** 2; if (q > 0) ban(x - (e.r + R) * Math.sqrt(q), x + (e.r + R) * Math.sqrt(q), e.k); }
      else if (e.k === 'curtain') { if (Math.abs(y - ey) < e.a + R) ban(x - e.r - R, x + e.r + R, e.k); }
      else if (e.k === 'gate') { if (Math.abs(y - ey) < 20) { const g = gateX(e, t); ban(e.lo - 40, g - e.r + R, e.k); ban(g + e.r - R, e.hi + 40, e.k); } }
    });
    if (l.zones.length) l.traffic(y - 260, y + 260, t, (c) => { if (c.on < 0.6 || (c.k === 'giant' && c.v > 0)) return; const w = c.w + R * 0.8, h = c.l + R * 0.7, sn = Math.sin(c.a), cs = Math.cos(c.a), P = [[-w, -h], [w, -h], [w, h], [-w, h]].map(([px, py]) => [px * cs + py * sn, py * cs - px * sn]), dy = y - c.y; let x0 = 1e9, x1 = -1e9;
      for (let i = 0; i < 4; i++) { const [ax, ay] = P[i], [bx, by] = P[(i + 1) % 4]; if ((ay - dy) * (by - dy) > 0) continue; const f = Math.abs(by - ay) < 1e-6 ? 0 : (dy - ay) / (by - ay), x = ax + (bx - ax) * f; x0 = Math.min(x0, x, Math.abs(by - ay) < 1e-6 ? bx : x); x1 = Math.max(x1, x, Math.abs(by - ay) < 1e-6 ? bx : x); }
      if (x1 > x0) ban(c.x + x0, c.x + x1, c.k); });
    for (const [a, b] of shuts?.(y, t, v) ?? []) ban(a - R, b + R, 'niveau');
    // Each path keeps its own way through, from the split to the merge.
    cuts.sort((a, b) => a.p - b.p); let left = lo, name = 'L'; const now = new Set<string>();
    for (const c of [...cuts, null]) {
      const right = c ? c.p : hi, id = name + '>' + (c ? c.id : 'R'), has = ok.some(([a, b]) => b > left && a < right); now.add(id);
      if (!alive.has(id)) { alive.set(id, has); if (cuts.length) { choices++; if (!has) lost++; } } else if (alive.get(id) && !has) { out.push({ y, kind: last, path: cuts.length > 0 }); alive.set(id, false); }
      if (c) { left = c.q; name = String(c.id); }
    }
    for (const k of [...alive.keys()]) if (!now.has(k)) alive.delete(k);
    if (!ok.length) { const [a, b] = l.span(l.cx(y), y); ok = [[a + R, b - R]]; if (!out.some((f) => f.y === y)) out.push({ y, kind: last, path: false }); }
  }
  return { out, choices, lost };
}
/** Where a boulder is once it has rolled down to y: it follows the stream backwards. */
export function rollX(l: Level, e: Ent, y: number) { let x = e.x; for (let q = e.y; q > y; q -= DS) x -= l.flow(x, q) * Math.min(DS, q - y); return x; }

if (import.meta.main) {
  const N = Number(process.argv[2] ?? 40), shard = process.argv[3], of = 8;
  if (shard === undefined && process.argv[2] === 'circuits') {
    const rows = (await Promise.all(Array.from({ length: of }, async (_, i) => { const p = Bun.spawn(['bun', import.meta.path, 'circuits', String(i)], { stdout: 'pipe', stderr: 'inherit' }); return JSON.parse(await new Response(p.stdout).text()) as { i: number; n: number; bad: number; why: Record<string, number>; ex: string[] }[]; }))).flat(); let bad = 0;
    CIRCUITS.forEach((c, i) => { const l = rows.filter((r) => r.i === i), b = l.reduce((a, r) => a + r.bad, 0), at: Record<string, number> = {}; bad += b; for (const r of l) for (const e of r.ex) { const k = e.replace(/ v \d+/, ''); at[k] = (at[k] ?? 0) + 1; } console.log(`${c.name[0]} : ${l.reduce((a, r) => a + r.n, 0) - b}/${l.reduce((a, r) => a + r.n, 0)} passages toujours ouverts`); for (const [k, n] of Object.entries(at).sort((p, q) => q[1] - p[1]).slice(0, 9)) console.log(`   ${n}× ${k}`); });
    console.log(bad ? 'FERMÉ PAR ENDROITS' : 'TOUT PASSE'); process.exit(bad ? 1 : 0);
  }
  if (shard === undefined) {
    const rows = await Promise.all(Array.from({ length: of }, async (_, i) => { const p = Bun.spawn(['bun', import.meta.path, String(N), String(i)], { stdout: 'pipe', stderr: 'inherit' }); return JSON.parse(await new Response(p.stdout).text()) as Record<string, { n: number; bad: number; ch: number; lost: number; why: Record<string, number>; ex: string[] }>; }));
    let bad = 0; const why: Record<string, number> = {}, ex: string[] = [];
    for (const v of Object.keys(rows[0]).sort((a, b) => +a - +b)) { const s = rows.map((r) => r[v]), f = (k: 'n' | 'bad' | 'ch' | 'lost') => s.reduce((a, x) => a + x[k], 0); bad += f('bad'); console.log(`${v.padStart(5)} u/s : ${f('n') - f('bad')}/${f('n')} pistes toujours ouvertes, ${f('lost')} chemins hors d’atteinte sur ${f('ch')}`); for (const x of s) { for (const [k, q] of Object.entries(x.why)) why[k] = (why[k] ?? 0) + q; ex.push(...x.ex); } }
    console.log(bad ? 'FERMÉES ' + JSON.stringify(why) + '\n' + ex.slice(0, 6).join('\n') : 'TOUT PASSE'); process.exit(bad ? 1 : 0);
  }
  if (process.argv[2] === 'circuits') { // the five circuits, met at many different moments
    const out: { i: number; n: number; bad: number; why: Record<string, number>; ex: string[] }[] = [];
    for (let i = 0; i < CIRCUITS.length; i++) for (const v of [450, 600, 750, 900, 1100, 1400]) { let n = 0, bad = 0; const why: Record<string, number> = {}, ex: string[] = []; for (let k = Number(shard); k < 24; k += of) { const f = faults(new Level(makeCircuit(i, 1)), v, k * 0.73); n++; f.out = f.out.filter((q) => q.kind !== 'valve' || !q.path); // a valve shuts one gap, not the way
      if (f.out.length) bad++; for (const q of f.out) { why[q.kind] = (why[q.kind] ?? 0) + 1; ex.push(`${CIRCUITS[i].name[0]} v ${v} y ${q.y} ${q.kind}${q.path ? ' (chemin)' : ''}`); } } out.push({ i, n, bad, why, ex }); }
    console.log(JSON.stringify(out)); process.exit(0);
  }
  const res: Record<string, unknown> = {};
  for (const v of [400, 600, 800, 950, 1100, 1400]) {
    let n = 0, bad = 0, ch = 0, lost = 0; const why: Record<string, number> = {}, ex: string[] = [];
    for (let i = Number(shard); i < N * 6; i += of) { const diff = [0, 0.15, 0.3, 0.5, 0.75, 1][i % 6], w = makeWorld({ seed: i * 7919 + 13, diff, gentle: diff === 0, gold: i % 5 === 0 }), l = new Level(w), f = faults(l, v, i * 0.37); n++; ch += f.choices; lost += f.lost; if (f.out.length) { bad++; const q = f.out[0], k = q.kind + (q.path ? ' (chemin)' : ''); why[k] = (why[k] ?? 0) + 1; ex.push(`graine ${w.seed} diff ${diff} v ${v} y ${q.y} ${q.kind}`); } }
    res[v] = { n, bad, ch, lost, why, ex };
  }
  console.log(JSON.stringify(res));
}
