// How different rivals are from one another, headless: `bun scripts/field.ts [races per line] [other copy of the project to compare with]`.
// Whole races with the three synthetic thumbs of `balance.ts`, at the difficulty where each of them usually plays, then run until everybody is through the Egg.
import { resolve } from 'node:path';
import { mulberry } from '../shared/rng';

const N = Number(process.argv[2] ?? 30), roots = [resolve(import.meta.dir, '..'), ...process.argv.slice(3).map((p) => resolve(p))], job = process.env.JOB;
const PLAYERS = [['slow thumb', 3.0, 3.4], ['beginner', 3.0, 4.8], ['average', 3.8, 6.3], ['good', 4.6, 7.8]] as const, HARD = [0.05, 0.2, 0.4, 0.7];
if (!job) {
  const jobs = roots.flatMap((root) => PLAYERS.flatMap((_, p) => HARD.map((h) => JSON.stringify({ root, p, h })))), out = new Map<string, string>(); let at = 0;
  await Promise.all(Array.from({ length: 6 }, async () => { while (at < jobs.length) { const j = jobs[at++], c = Bun.spawn(['bun', import.meta.path, String(N)], { env: { ...process.env, JOB: j }, stdout: 'pipe', stderr: 'inherit' }); out.set(j, (await new Response(c.stdout).text()).trim()); } }));
  let root = ''; for (const j of jobs) { const r = JSON.parse(j).root; if (r !== root) console.log(root = r); console.log('  ' + out.get(j)); }
} else {
  const { root, p, h } = JSON.parse(job), [name, , sprint] = PLAYERS[p], { makeRacer, Race } = await import(root + '/src/race.ts'), { soloBots, trackOf } = await import(root + '/src/solo.ts'), { makeWorld } = await import(root + '/src/world.ts');
  const rng = mulberry(4242 + p), rank: number[] = [], gaps: number[] = [], pace = [[], [], []] as number[][], order: number[] = [], through = [[], [], []] as number[][], dt = 0.02;
  for (let i = 0; i < N; i++) {
    const world = makeWorld({ egg: 'plain', seed: Math.floor(rng() * 1e9), diff: h * 0.85, gold: i % 5 === 4 }), level = trackOf({ world }), me = makeRacer('me', 'me', 'me', { pack: 'AQAAAAAA', trail: 0 }, {}), bots = soloBots({ world, hard: h }), race = new Race({ level, racers: [...bots, me] });
    // The last stretch before the Egg, at the pace of the player, is enough for the pack to take its places.
    race.t = 10; race.started = true; race.racers.forEach((r: any, k: number) => { r.y = level.len - 7000 - k * 25; r.x = r.tx = r.px = level.cx(r.y); r.v = 500 + 40 * p; r.gate = 1e9; r.rush = 1; });
    let next = 0; const sum = new Map<any, [number, number]>();
    while (race.t < 130 && race.racers.some((r: any) => r.fin === null)) {
      const strokes = []; if ((next -= dt) <= 0) { strokes.push({ amp: 60, dt: 0 }); next += 1 / (me.dig > 0 ? sprint : PLAYERS[p][1]); } const [a, b] = level.span(me.x, me.y + 60); me.inv = 1;
      race.step(dt, { dx: Math.max(-8, Math.min(8, (a + b) / 2 - me.tx)), strokes, moves: [], still: 0 }); for (const r of bots) if (r.dig > 0 && r.fin === null) { const s = sum.get(r) ?? [0, 0]; sum.set(r, [s[0] + r.rate, s[1] + 1]); }
    }
    const fin = (r: any) => r.fin ?? 200, fins = bots.map(fin).sort((x: number, y: number) => x - y); rank.push(1 + fins.filter((f: number) => f < fin(me)).length / 1); gaps.push(fins[fins.length - 1] - fins[0]);
    // Does the pecking order hold? Share of pairs, two places apart or more, where the stronger one finishes first.
    let ok = 0, all = 0; bots.forEach((x: any, a: number) => bots.forEach((y: any, b: number) => { if (b > a + 1) { all++; if (fin(y) < fin(x)) ok++; } })); order.push(ok / all);
    bots.forEach((r: any, k: number) => { const t = Math.min(2, Math.floor((k / bots.length) * 3)), s = sum.get(r); if (s) pace[t].push(s[0] / s[1]); if (me.fin !== null) through[t].push(+(fin(r) > me.fin)); });
  }
  const avg = (l: number[]) => l.reduce((a, b) => a + b, 0) / Math.max(1, l.length), pct = (v: number) => Math.round(v * 100) + ' %';
  console.log(`${name} (${sprint}/s), hard ${h}: podium ${pct(avg(rank.map((r) => +(r <= 3))))}, average rank ${avg(rank).toFixed(1)}; wiggles/s weak ${avg(pace[0]).toFixed(1)}, middle ${avg(pace[1]).toFixed(1)}, strong ${avg(pace[2]).toFixed(1)}; beats weak ${pct(avg(through[0]))}, middle ${pct(avg(through[1]))}, strong ${pct(avg(through[2]))}; ${avg(gaps).toFixed(0)}s from first to last, order kept ${pct(avg(order))}`);
}
