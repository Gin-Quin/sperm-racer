// How long does a racer swim without meeting anything? `bun scripts/density.ts [seeds]`
import { mulberry } from '../shared/rng';
import { Level } from '../src/level';
import { makeWorld, SHAPES } from '../src/world';

const N = Number(process.argv[2] ?? 60), gaps: number[] = [], rows: string[] = [];
for (const shape of SHAPES) {
  let len = 0, things = 0, dull = 0, worst = 0; const kinds: Record<string, number> = {};
  for (let s = 0; s < N; s++) {
    const w = makeWorld({ seed: s * 7919 + 13, diff: (s % 5) * 0.2, shape }), L = new Level(w), r = mulberry(s); let x = L.cx(300), last = 300;
    // Swims down the middle of a random path, and notes whatever is close enough to matter.
    for (let y = 300; y < L.len; y += 20) {
      const [a, b] = L.span(x, y); x = (a + b) / 2 + (r() - 0.5) * 8; let hit = false;
      L.near(y - 10, y + 10, (e) => { if (e.x > a - 60 && e.x < b + 60) { hit = true; things++; kinds[e.k] = (kinds[e.k] ?? 0) + 1; } });
      for (const q of L.bandsNear(y)) if (y > q.y0 && y < q.y1 && q.xs[Math.floor((y - q.y0) / 20)] > a - 20 && q.xs[Math.floor((y - q.y0) / 20)] < b + 20) hit = true;
      if (hit) { const g = y - last; if (g > 0) gaps.push(g); if (g > 600) dull += g - 600; worst = Math.max(worst, g); last = y; }
    }
    len += L.len;
  }
  rows.push(`${shape.padEnd(6)} ${(things / len * 1000).toFixed(2)} objets pour 1000 unités, ${(dull / len * 100).toFixed(1)}% du parcours vide, pire trou ${worst}  | ` + Object.entries(kinds).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${(v / N).toFixed(0)}`).join(' '));
}
gaps.sort((a, b) => a - b); console.log(rows.join('\n')); console.log('trous : médiane', gaps[gaps.length >> 1], '90%', gaps[Math.floor(gaps.length * 0.9)], '99%', gaps[Math.floor(gaps.length * 0.99)], 'max', gaps[gaps.length - 1]);
