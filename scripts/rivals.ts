// How rivals dig into the Egg, headless: `bun scripts/rivals.ts [player's strokes per second] [races per difficulty] [other copy of the project to compare with]`.
import { resolve } from 'node:path';
import { mulberry } from '../shared/rng';

const HZ = Number(process.argv[2] ?? 7), N = Number(process.argv[3] ?? 40), roots = [resolve(import.meta.dir, '..'), ...process.argv.slice(4).map((p) => resolve(p))], dt = 0.02;
for (const root of roots) {
  const { makeRacer, Race } = await import(root + '/src/race.ts'), { soloBots, trackOf } = await import(root + '/src/solo.ts'), { makeWorld } = await import(root + '/src/world.ts');
  console.log(root);
  for (const hard of [0, 0.2, 0.4, 0.7, 1, 1.5]) {
    const rng = mulberry(99), speed: number[] = [], time: number[] = [], spread: number[] = [], wins: number[] = []; let top = 0, fast = 0, slow = 0, n = 0, swaps = 0;
    for (let i = 0; i < N; i++) {
      const world = makeWorld({ egg: 'plain', seed: Math.floor(rng() * 1e9), diff: Math.min(1, hard * 0.85), gold: i % 5 === 4 }), level = trackOf({ world }), me = makeRacer('me', 'me', 'me', { pack: 'AQAAAAAA', trail: 0 }, {});
      const race = new Race({ level, racers: [...soloBots({ world, hard }), me] }), bots = race.racers.filter((r: any) => r !== me); race.t = 0; race.started = true;
      race.racers.forEach((r: any, k: number) => { r.y = level.len - 60 - k * 12; r.x = r.tx = r.px = level.cx(r.y); r.v = 600; r.gate = 1e9; });
      const from = new Map<any, [number, number]>(), mean = new Map<any, [number, number]>(); let next = 0, eye = 0, first: any = null;
      while (race.t < 150 && bots.some((b: any) => b.fin === null)) {
        const strokes = []; if ((next -= dt) <= 0) { strokes.push({ amp: 60, dt: 1 / HZ }); next += 1 / HZ; }
        race.step(dt, { dx: 0, strokes, moves: [], still: 0 });
        for (const b of bots) if (b.dig > 0 && b.fin === null) { if (!from.has(b)) from.set(b, [race.t, b.dig]); if (race.t - b.docked > 1) { const m = mean.get(b) ?? [0, 0]; mean.set(b, [m[0] + b.rate, m[1] + 1]); top = Math.max(top, b.rate); if (race.air === 0) { const u = b.ai.wrist; n++; if (b.rate > u * 1.25) fast++; if (b.rate < u * 0.7) slow++; } } }
        if ((eye -= dt) <= 0) { eye = 1; const lead = race.order.find((r: any) => r !== me && r.fin === null && r.dig > 0.05); if (lead && lead !== first) { if (first && first.fin === null) swaps++; first = lead; } }
      }
      const fins: number[] = []; for (const b of bots) if (b.fin !== null) { const [t0, d0] = from.get(b)!; speed.push((1 - d0) / (b.fin - t0)); time.push(b.fin - t0); fins.push(b.fin); }
      fins.sort((a, b) => a - b); spread.push(fins[2] - fins[0]); wins.push(me.fin === null ? 99 : 1 + fins.filter((f) => f < me.fin!).length);
    }
    const avg = (l: number[]) => l.reduce((a, b) => a + b, 0) / l.length, q = (l: number[], k: number) => [...l].sort((a, b) => a - b)[Math.floor(l.length * k)];
    console.log(`  hard ${hard.toFixed(1)}: ${(avg(speed) * 100).toFixed(2)} % of the shell per second, siege ${q(time, 0.5).toFixed(1)}s (${q(time, 0.05).toFixed(1)}-${q(time, 0.95).toFixed(1)}), fastest wiggle ${top.toFixed(2)}/s, sprinting ${((fast / n) * 100).toFixed(0)} %, slumping ${((slow / n) * 100).toFixed(0)} % of the time, new leader (looking once a second) ${(swaps / N).toFixed(1)}, third ${avg(spread).toFixed(1)}s behind the first, player at ${HZ}/s on the podium ${((wins.filter((w) => w <= 3).length / N) * 100).toFixed(0)} %`);
  }
}
