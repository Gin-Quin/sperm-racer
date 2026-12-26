// Synthetic players on the five circuits, next to the same players on random tracks: bun scripts/circuits.ts [races each] [circuit]
import { CIRCUITS, makeCircuit, makeWorld } from '../src/world';
import { Level } from '../src/level';
import { PODIUM } from '../src/solo';
import { Track } from '../src/tracks';
import { play, SKILLS } from './balance';
const N = Number(process.argv[2] ?? 8), only = process.argv[3], shard = process.argv[4], of = 8, HARD: Record<string, number> = { debutant: 0.05, moyen: 0.35, bon: 0.75, tranquille: 0.35 };
type Row = ReturnType<typeof play> & { i: number; who: string };
if (shard !== undefined) {
  const out: Row[] = []; for (let i = -1; i < CIRCUITS.length; i++) if (only === 'all' ? true : +only! === i) for (const sk of SKILLS) for (let s = Number(shard); s < N; s += of) out.push({ i, who: sk.name, ...play({ world: i < 0 ? makeWorld({ seed: s * 771 + 3, diff: 0.4 }) : makeCircuit(i, s * 77 + 3), hard: HARD[sk.name], stars: 1, prize: 'eyes' as never, level: 6 }, sk, s) });
  console.log(JSON.stringify(out)); process.exit(0);
}
const all = (await Promise.all(Array.from({ length: of }, async (_, k) => { const p = Bun.spawn(['bun', import.meta.path, String(N), only ?? 'all', String(k)], { stdout: 'pipe', stderr: 'inherit' }); return JSON.parse(await new Response(p.stdout).text()) as Row[]; }))).flat();
for (let i = -1; i < CIRCUITS.length; i++) {
  if (!all.some((r) => r.i === i)) continue;
  if (i < 0) console.log('\n=== Pistes au hasard'); else {
    const l = new Level(makeCircuit(i, 1)), n: Record<string, number> = {}; for (const e of l.ents) n[e.k] = (n[e.k] ?? 0) + 1;
    const bad = l.ents.filter((e) => e.k === 'coin').map((e) => { const [a, b] = l.span(e.x, e.y); return e.x > a + 15 && e.x < b - 15 ? '' : `pièce ${e.ph} dans le mur (y ${e.y.toFixed(0)} x ${e.x.toFixed(0)} rive ${a.toFixed(0)}..${b.toFixed(0)})`; }).filter(Boolean);
    console.log(`\n=== ${CIRCUITS[i].name[0]} : ${l.len} de long, reste ${Track.left.toFixed(0)}, ${JSON.stringify(n)} ${bad.join(' ')}`);
  }
  for (const sk of SKILLS) {
    const rows = all.filter((r) => r.i === i && r.who === sk.name), avg = (f: (r: Row) => number) => rows.reduce((a, r) => a + f(r), 0) / rows.length, c: Record<string, number> = {}; for (const r of rows) for (const [k, v] of Object.entries(r.count)) c[k] = (c[k] ?? 0) + v / rows.length;
    const hide = ['stroke', 'dig', 'beat', 'go', 'reverse', 'relaunch', 'touch', 'rub', 'roll', 'zone', 'zoneout', 'mood', 'skin', 'near', 'ring', 'baby', 'strike', 'dash', 'transe', 'transeOff', 'pop', 'cannon', 'egg', 'warn', 'stretch', 'layer', 'finish', 'bosswarn', 'bossact', 'hunt', 'lost', 'scatter', 'slap', 'nuc', 'gene', 'rail', 'shieldgot', 'shieldpop', 'leap', 'bossoff', 'swept', 'held', 'bosspop'];
    console.log(`${sk.name.padEnd(10)} podium ${(avg((r) => +(r.place <= PODIUM)) * 100).toFixed(0)}% durée ${avg((r) => r.time).toFixed(0)}s vitesse ${avg((r) => r.avg).toFixed(0)} chocs ${avg((r) => r.hits).toFixed(1)} lettres ${avg((r) => r.letters).toFixed(1)} pièces ${avg((r) => [0, 1, 2].filter((b) => r.coins & (1 << b)).length).toFixed(1)} arrivée ${avg((r) => r.came).toFixed(1)}e siège ${avg((r) => r.siege).toFixed(0)}s creux ${avg((r) => r.lull).toFixed(1)}s` + (i < 0 ? '' : ' | ' + Object.entries(c).filter(([k]) => !hide.includes(k)).map(([k, v]) => `${k} ${v.toFixed(1)}`).join(', ')));
  }
}
