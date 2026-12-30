// Checks the levels of the story: bun scripts/story.ts [plan|open|play|all] [races each] [level, from 1]
//   plan: length, content, and that nothing shows up before it has been explained   open: there is always a way through   play: synthetic players
import { TAUGHT, LESSONS, STORY, makeStory, playable, sight, storyBots, type Lesson } from '../src/story';
import { Level, bandX, type Ent } from '../src/level';
import { Track } from '../src/tracks';
import { PODIUM } from '../src/solo';
import { makeRacer, Race } from '../src/race';
import { EGG, play, SKILLS, type Skill } from './balance';
import { faults } from './open';
const what = process.argv[2] ?? 'all', N = Number(process.argv[3] ?? 24), only = Number(process.argv[4] ?? 0) - 1, shard = process.argv[5], of = Number(process.env.JOBS ?? 8);
const list = STORY.map((_, i) => i).filter((i) => playable(i) && (only < 0 || only === i)), name = (i: number) => `${String(i + 1).padStart(2)}. ${STORY[i].name[0]}`;
/** Things that hurt or chase: banned from the first three levels. */
const NASTY = ['spike', 'picket', 'bact', 'gate', 'rotor', 'boulder', 'worm', 'acid', 'whirl', 'curtain', 'juggle', 'amp', 'valve', 'pane'];
/** Somebody who has raced here dozens of times: knows what comes next, takes the shortcuts, never dawdles. */
const EXPERT: Skill = { name: 'expert', rate: 5.6, jitter: 0.05, react: 0.1, blunder: 0.01, sprint: 9.2, knows: true };
const CAST = [...SKILLS.filter((s) => !s.lazy), EXPERT, ...SKILLS.filter((s) => s.lazy)];
type Row = ReturnType<typeof play> & { i: number; who: string };

if (shard !== undefined) {
  if (what === 'open') {
    const out: { i: number; n: number; bad: string[] }[] = [];
    for (const i of list) for (const v of [450, 600, 750, 900, 1100, 1400]) for (let k = Number(shard); k < 24; k += of) { const l = new Level(makeStory(i, 1)), act = new Race({ level: l, racers: [makeRacer('me', 'me', 'me', { pack: EGG, trail: 0 }, {})] }).act, f = faults(l, v, k * 0.73, act?.shuts?.bind(act)); out.push({ i, n: 1, bad: f.out.map((q) => `y ${Math.round(q.y / 60) * 60} ${q.kind}${q.path ? ' (chemin)' : ''}`) }); }
    console.log(JSON.stringify(out));
  } else {
    const out: Row[] = []; for (const i of list) for (const sk of CAST) for (let s = Number(shard); s < N; s += of) { const world = makeStory(i, s * 77 + 3); out.push({ i, who: sk.name, ...play({ world, hard: 0, stars: 1, prize: 'eyes' as never, level: 6 }, sk, s, storyBots(i, s * 77 + 3)) }); }
    console.log(JSON.stringify(out));
  }
  process.exit(0);
}
const fan = async <T>(job: string) => (await Promise.all(Array.from({ length: of }, async (_, k) => { const p = Bun.spawn(['bun', import.meta.path, job, String(N), String(only + 1), String(k)], { stdout: 'pipe', stderr: 'inherit' }); return JSON.parse(await new Response(p.stdout).text()) as T[]; }))).flat();
let wrong = 0; const oops = (s: string) => { wrong++; console.log('   ✗ ' + s); };

if (what === 'plan' || what === 'all') {
  const known = new Set<Lesson>();
  for (const i of STORY.map((_, i) => i).filter(playable)) {
    for (const k of STORY[i].news) { if (known.has(k)) oops(`${k} expliqué deux fois`); known.add(k); } if (!list.includes(i)) continue;
    const l = new Level(makeStory(i, 1)), n: Record<string, number> = {}; for (const e of l.ents) n[e.k] = (n[e.k] ?? 0) + 1; for (const b of l.bands) n[b.k] = (n[b.k] ?? 0) + 1; for (const z of l.zones) if (z.k !== 'mood' && z.k !== 'own') n[z.k] = (n[z.k] ?? 0) + 1; if (l.forks.length) n.fork = l.forks.length;
    // How much there is to look at: things within the height of a screen, on average and at worst.
    let sum = 0, top = 0, c = 0; for (let y = 1000; y < l.len - 1000; y += 200) { let k = l.bands.filter((b) => b.y0 < y + 900 && b.y1 > y).length; l.near(y, y + 900, () => { k++; }); sum += k; top = Math.max(top, k); c++; }
    console.log(`\n${name(i)} : ${l.len} de long, reste ${Track.left.toFixed(0)}, ${(sum / c).toFixed(1)} choses à l’écran (${top} au plus)\n   ${Object.entries(n).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', ')}`);
    if (Track.left < 250 || Track.left > 2600) oops(`reste ${Track.left.toFixed(0)} : ajuster la longueur`);
    for (const e of l.ents) { if (e.k === 'own') continue; /* a level explains its own things by itself */ const k = TAUGHT.ent[e.k]; if (!k || !known.has(k)) { oops(`${e.k} jamais expliqué`); break; } }
    for (const b of l.bands) if (!known.has(TAUGHT.band[b.k])) oops(`${b.k} jamais expliqué`);
    for (const z of l.zones) { const k = TAUGHT.zone[z.k]; if (k && !known.has(k)) oops(`${z.k} jamais expliqué`); }
    if (l.forks.length && !known.has('fork') && !STORY[i].signs) oops('fourche jamais expliquée');
    if (i < 3) for (const k of NASTY) if (n[k]) oops(`${k} dans un niveau facile`);
    for (const k of STORY[i].news) { const s = sight(l, k); if (!s) oops(`${k} annoncé mais introuvable`); else console.log(`   ${LESSONS[k].n[0]} : à ${Math.round((s[1] / l.len) * 100)} %`); }
    // A picket line has no gap: the run-up must be clear, the way out too, and the next line far enough for a second dodge.
    const lines = l.ents.filter((e) => e.k === 'picket').sort((a, b) => a.y - b.y); lines.forEach((e, k) => {
      const y = e.y.toFixed(0), next = lines[k + 1]; if (next && next.y - e.y < 1400) oops(`piquets trop proches (y ${y})`); if (Math.abs(l.span(e.x, e.y)[0] - e.lo) > 14 || Math.abs(l.span(e.x, e.y)[1] - e.hi) > 14) oops(`piquet qui ne va pas d’une rive à l’autre (y ${y})`);
      l.near(e.y - 1000, e.y + 440, (q) => { if (q !== e && ((q.k !== 'picket' && NASTY.includes(q.k) && q.y > e.y - 440) || (q.k === 'tramp' && q.y < e.y))) oops(`${q.k} trop près d’un piquet (y ${y})`); }); });
    // Everything to pick up must be within reach.
    for (const h of l.holes) h.open = true;
    const lost = (e: Ent) => { const [a, b] = l.span(e.x, e.y); return e.x < a + 14 || e.x > b - 14; }; for (const e of l.ents) if (['nuc', 'shield', 'ring', 'baby', 'cannon', 'tramp'].includes(e.k) && lost(e)) oops(`${e.k} dans le mur (y ${e.y.toFixed(0)})`);
    for (const b of l.bands) if (b.k === 'rail' || b.k === 'flow') for (let y = b.y0 + 20; y < b.y1; y += 40) { const x = bandX(b, y), [p, q] = l.span(x, y); if (x < p + 6 || x > q - 6) { oops(`${b.k} dans le mur (y ${y.toFixed(0)})`); break; } }
  }
}
if (what === 'open' || what === 'all') {
  console.log(''); const rows = await fan<{ i: number; n: number; bad: string[] }>('open');
  for (const i of list) { const l = rows.filter((r) => r.i === i), bad = l.filter((r) => r.bad.length), at: Record<string, number> = {}; for (const r of bad) for (const k of r.bad) at[k] = (at[k] ?? 0) + 1; console.log(`${name(i)} : ${l.length - bad.length}/${l.length} passages toujours ouverts`); if (bad.length) oops(Object.entries(at).sort((p, q) => q[1] - p[1]).slice(0, 8).map(([k, n]) => `${n}× ${k}`).join(', ')); }
}
if (what === 'play' || what === 'all') {
  const rows = await fan<Row>('play');
  for (const i of list) {
    console.log(`\n${name(i)}`); for (const sk of CAST) {
      const l = rows.filter((r) => r.i === i && r.who === sk.name), avg = (f: (r: Row) => number) => l.reduce((a, r) => a + f(r), 0) / Math.max(1, l.length), c = (k: string) => avg((r) => r.count[k] ?? 0).toFixed(1), gone = l.filter((r) => r.siege);
      console.log(`   ${sk.name.padEnd(10)} podium ${(avg((r) => +(r.place <= PODIUM)) * 100).toFixed(0).padStart(3)} %, premier ${(avg((r) => +(r.place === 1)) * 100).toFixed(0).padStart(3)} %, durée ${avg((r) => r.time).toFixed(0)} s, Ovule ${(gone.reduce((a, r) => a + r.siege, 0) / Math.max(1, gone.length)).toFixed(0)} s (arrivée ${avg((r) => r.came).toFixed(1)}e, enchaînements ${avg((r) => r.combos).toFixed(1)}, ratés ${avg((r) => r.slips).toFixed(1)}), perdu ${(avg((r) => +!!r.lost) * 100).toFixed(0)} %, vitesse ${avg((r) => r.avg).toFixed(0)}, chocs ${avg((r) => r.hits).toFixed(1)}, piquets passés ${c('slipped')}, bosses ${c('bump')}, géant ${c('sequence')}, passages ${c('burst')}, dépassements ${avg((r) => r.swaps).toFixed(0)}`);
      // A level that ends in the air: how long each part takes.
      const up = l.filter((r) => r.when['mine:off']), mean = (f: (r: Row) => number) => (up.reduce((a, r) => a + f(r), 0) / Math.max(1, up.length)).toFixed(1); if (up.length) console.log(`              course ${mean((r) => r.when['mine:dash'])} s, sprint ${mean((r) => r.when['mine:off'] - r.when['mine:dash'])} s, vol ${mean((r) => r.time - r.when['mine:off'])} s, ${mean((r) => r.flown)} m, pointe ${mean((r) => r.top / 4)} km/h`);
    }
  }
}
console.log(wrong ? `\n${wrong} problème(s)` : '\nTOUT EST BON'); process.exit(wrong ? 1 : 0);
