// Checks the levels of the story: bun scripts/story.ts [plan|open|play|all] [races each] [level, from 1]
//   plan: length, content, and that nothing shows up before it has been explained   open: there is always a way through   play: synthetic players
import { FINALE, TAUGHT, LESSONS, STORY, makeStory, playable, sight, storyBots, type Lesson } from '../src/story';
import { Level, bandX, type Ent } from '../src/level';
import { Track } from '../src/tracks';
import { BEAT_LIFE, Duel, type Layer, type Step } from '../src/boss';
import type { Marsh } from '../src/levels/l05';
import { slamEdge } from '../src/levels/l06';
import { PODIUM } from '../src/solo';
import { makeRacer, Race, standing } from '../src/race';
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

// Directions vary within one gesture. Only the moves requested in a combo count.
function gesture(s: Step) {
  const m = typeof s === 'string' ? s : 'm' in s ? s.m : s[0];
  return m === 'goL' || m === 'goR' ? 'dodge' : m;
}
const expected = [
  'wiggle', 'dodge pop', 'dodge mash up', 'charge dodge turn', 'beat dodge mash',
  'beat dodge mash turn', 'dodge freeze mash turn', 'beat charge dodge mash',
  'back charge dodge mash turn', 'beat charge dodge turn up', 'back charge dodge mash turn',
];

// A plain stroke and a correct combo must scale together, exactly once.
function checkHealth(i: number) {
  const hp = [1.5, 1.5, 1.3, 1.25, 1.35, 1.35][i] ?? 1.25;
  const damage = (base: boolean) => {
    const world = makeStory(i, 1), layer: Layer = { calm: [1, 1], combos: [['up']] };
    if (base) world.story!.hp = 1;
    world.story!.fight = { layers: [layer, layer, layer] };
    const me = makeRacer('me', 'me', 'me', { pack: EGG, trail: 0 }, {});
    const race = new Race({ level: new Level(world), racers: [me] }), d = race.duel;
    race.practiceEgg(); const start = me.dig;
    race.step(0.02, { dx: 0, still: 0, moves: [], strokes: [{ amp: 60, dt: 0.15 }] });
    const after = me.dig;
    d.step(d.len, 0); d.step(d.len, 0);
    d.answer(me, 0.02, { dx: 0, still: 0, moves: ['dash'], strokes: [] });
    return [after - start, me.dig - after];
  };
  const base = damage(true), actual = damage(false);
  if (base.some((v, j) => v <= 0 || Math.abs(actual[j] * hp - v) > 1e-8)) oops(name(i) + ' · résistance de l’Ovule incorrecte');
}

// A leader, the player and a late rival enter in three different surf windows.
function checkSurf() {
  const level = new Level(makeStory(4, 1)), racers = ['first', 'me', 'late'].map((id) => makeRacer(id, id === 'me' ? 'me' : 'bot', id, { pack: EGG, trail: 0 }, {}));
  const lifted: number[] = [], thrown: number[] = [], breaks: number[] = [];
  const race = new Race({ level, racers, emit: (e) => {
    if (e.k === 'mine:lift') lifted.push(race.t);
    if (e.k === 'mine:thrown') thrown.push(race.t);
    if (e.k === 'mine:break') breaks.push(race.t);
  } });
  const a = race.act as Marsh, start = a.surf!.y0;
  for (const r of racers) { r.y = start - 5000; r.x = r.tx = r.px = level.cx(start); }
  for (let tick = 0; tick < 750; tick++) {
    race.t = 1 + tick / 50;
    if (tick % 100 === 0 && tick <= 200) racers[tick / 100].y = start;
    a.step();
    for (const r of racers) a.carry(r, 0.02, 1);
    if (tick === 50 && (a.rides.size !== 1 || !a.rides.has(racers[0]))) return oops('La vague doit partir sans attendre le joueur');
    if (tick === 250 && new Set([...a.rides.values()].map((q) => q.wave)).size !== 3) return oops('Les trois vagues doivent avancer indépendamment');
  }
  if (lifted.join() !== '1,3,5' || thrown.length !== 3 || thrown.some((t, i) => Math.abs(t - thrown[0] - 2 * i) > 0.03) || breaks.length !== 1 || breaks[0] !== thrown[1] || a.rides.size) oops('Marais · départs et arrivées toutes les deux secondes, une seule secousse pour le joueur');
}

// Taps count from the first frame, in order, even when two arrive in one frame.
function checkBeat() {
  const me = makeRacer('me', 'me', 'me', { pack: EGG, trail: 0 }, {}); me.dig = 0.8;
  const lengths = [2, 4, 5, 6, 8, 9];
  const layer: Layer = { pace: 0.85, calm: [1, 1], combos: [lengths.map((n) => ['beat', n])] };
  const d = new Duel('plain', { me, racers: [me], bite() {}, ev() {} }, { layers: [layer, layer, layer] });
  const tap = (...pokes: number[]) => d.answer(me, 0, { dx: 0, still: 0, moves: [], strokes: [], pokes });
  d.reset(); d.step(d.len, 2);
  for (const n of lengths) {
    if (d.phase !== 'warn' || d.len < (n === 2 ? 1 : 0.8)) return oops('Annonce des numéros trop courte');
    d.step(d.len, 2);
    const spots = d.spots;
    if (spots.length !== n || spots.some((s, i) => s.v < 0.6 || s.v > 0.8 || Math.abs(s.at! - 0.4 * i) > 1e-6)) return oops('Apparition ou position des numéros incorrecte');
    for (const [i, s] of spots.entries()) {
      if (spots.slice(0, i).some((q) => s.at! - q.at! < BEAT_LIFE && Math.hypot((s.u - q.u) * 400, (s.v - q.v) * 720) < 113)) return oops('Deux numéros visibles se chevauchent');
    }
    if (n === 2) {
      tap(0, 1, -1);
      if (!spots[0].hit || spots[1].hit) return oops('Seul le premier numéro est disponible dès le début');
      d.step(spots[1].at!, 2); tap(1);
    } else {
      d.step(spots[1].at!, 2); tap(1);
      if (spots.some((s) => s.hit)) return oops('Numéro validé dans le désordre');
      tap(0, 1, 1);
      if (!spots[0].hit || !spots[1].hit || spots[2].hit) return oops('Deux frappes consécutives refusées');
      for (let i = 2; i < n; i++) { d.step(spots[i].at! + BEAT_LIFE - 0.02 - d.t, 2); tap(i); }
    }
  }
  if (d.streak !== 1) return oops('Série de numéros refusée');
  d.step(d.len, 2); d.step(d.len, 2); d.step(BEAT_LIFE + 0.01, 2);
  if (d.result !== 'lost') oops('Un numéro manqué doit interrompre la série');
}

// The clerk's drawers and disco boots use the same line, even as the head gets closer to the yolk.
function checkSlam() {
  for (const move of ['goL', 'goR'] as const) {
    const world = makeStory(5, 1), layer: Layer = { calm: [1, 1], combos: [[move]] };
    world.story!.fight = { layers: [layer, layer, layer] };
    const level = new Level(world), dir = move === 'goL' ? -1 : 1, edge = slamEdge(level, move);
    if (dir * (edge - level.cx(level.len)) <= 0) return oops('Guichet · le centre doit rester dans la zone rouge');
    for (const dig of [0.02, 0.5, 0.85]) for (const slide of [-60, 0, 15, 20, 25, 30]) {
      const me = makeRacer('me', 'me', 'me', { pack: EGG, trail: 0 }, {}), race = new Race({ level, racers: [me] }), d = race.duel;
      race.practiceEgg(); me.dig = dig;
      let gap = 0;
      for (let i = 0; i < 250 && !d.result; i++) {
        gap = dir * (standing(level, me)[0] - edge);
        const dx = d.phase === 'warn' && d.t === 0 ? dir * slide : 0;
        race.step(0.02, { dx, still: 0, moves: [], strokes: [] });
      }
      if (slide === 30 && gap <= 0) return oops('Guichet · le geste doit permettre de franchir le trait');
      if (d.result !== (gap >= 0 ? 'won' : 'lost')) oops(`Guichet · ${move} à ${dig * 100} % : esquive mal jugée à ${gap.toFixed(1)} du trait`);
    }
  }
}

function checkTurns() {
  const me = makeRacer('me', 'me', 'me', { pack: EGG, trail: 0 }, {}); me.dig = 0.8;
  const layer: Layer = { pace: 0.86, calm: [1, 1], combos: [[['turn', 10]]] };
  const d = new Duel('plain', { me, racers: [me], bite() {}, ev() {} }, { layers: [layer, layer, layer] });
  const spin = (turns: number) => d.answer(me, 0, { dx: 0, still: 0, moves: [], strokes: [], turn: turns * Math.PI * 2 });
  d.reset();
  for (const dir of [-1, 1]) {
    d.step(d.len, 2); d.step(d.len, 2);
    d.step(4.5, 2); spin(9 * dir);
    if (!d.asks) return oops('Il faut dix tours entiers');
    d.step(0.5, 2); spin(dir);
    if (d.result !== 'won') return oops('Dix tours en cinq secondes doivent suffire dans les deux sens');
  }
  d.step(d.len, 2); d.step(d.len, 2); spin(9); d.step(d.len, 2);
  if (d.result !== 'lost') oops('Une rotation inachevée doit expirer');
}

// The bonus sprint ends at the shell, even at full speed.
function checkBonus(i: number) {
  const level = new Level(makeStory(i, 1)), me = makeRacer('me', 'me', 'me', { pack: EGG, trail: 0 }, {});
  const events: string[] = [];
  const race = new Race({ level, racers: [me], emit: (e) => {
    if (['mine:dash', 'warn', 'egg', 'layer', 'mine:off', 'finish'].includes(e.k)) events.push(e.k);
  } });
  race.t = 10; me.y = level.len - 3000; me.x = me.tx = me.px = level.cx(me.y); me.v = 1600;
  const tick = (i: number) => race.step(0.02, { dx: 0, still: 0, moves: [], strokes: i % 5 ? [] : [{ amp: 60, dt: 0.1 }] });
  for (let k = 0; k < 500 && !me.dig; k++) tick(k);
  if (!me.dig || me.fin !== null || race.act?.brawl || events.join() !== 'mine:dash,warn,egg') return oops('Bonus · le sprint doit mener à l’Ovule');
  for (let k = 0; k < 1500 && me.fin === null; k++) tick(k);
  if (me.fin === null || me.dig !== 1 || race.flown || events.join() !== 'mine:dash,warn,egg,layer,layer,finish') oops('Bonus · il faut percer les trois couches pour finir');
}

// The final sprint launches directly into a single, playable jump.
function checkFlight() {
  const jump = (active: boolean) => {
    const level = new Level(makeStory(FINALE, 1)), me = makeRacer('me', 'me', 'me', { pack: EGG, trail: 0 }, {});
    const events: string[] = [];
    const race = new Race({ level, racers: [me], emit: (e) => {
      if (['warn', 'egg', 'mine:off', 'finish'].includes(e.k)) events.push(e.k);
    } });
    race.t = 10; me.y = level.len - 1; me.x = me.tx = level.cx(me.y); me.v = 1600;
    const tick = (stroke = false) => race.step(0.02, { dx: 0, still: 0, moves: [], strokes: stroke ? [{ amp: 60, dt: 0.14 }] : [] });
    tick();
    if (race.duel.on || me.fin !== null || events.join() !== 'mine:off') oops('Niveau 12 · le sprint doit mener directement au vol');
    for (let i = 0; i < 1000 && me.fin === null; i++) tick(active && i % 7 === 0);
    if (race.woke !== null || me.fin === null || !(race.flown > 0) || events.join() !== 'mine:off,finish') oops('Niveau 12 · arrivée incorrecte après le vol');
    return race.flown;
  };
  if (!(jump(true) > jump(false))) oops('Niveau 12 · frétiller doit permettre d’aller plus loin');
}

if (what === 'plan' || what === 'all') {
  for (const i of list) if (!STORY[i].bare) checkHealth(i);
  if (list.includes(4)) { checkSurf(); checkBeat(); }
  if (list.includes(5)) checkSlam();
  if (list.includes(10)) checkTurns();
  if (list.includes(FINALE)) checkFlight();
  const known = new Set<Lesson>();
  for (const i of STORY.map((_, i) => i).filter(playable)) {
    for (const k of STORY[i].news) { if (known.has(k)) oops(`${k} expliqué deux fois`); known.add(k); } if (!list.includes(i)) continue;
    const l = new Level(makeStory(i, 1)), n: Record<string, number> = {}; for (const e of l.ents) n[e.k] = (n[e.k] ?? 0) + 1; for (const b of l.bands) n[b.k] = (n[b.k] ?? 0) + 1; for (const z of l.zones) if (z.k !== 'mood' && z.k !== 'own') n[z.k] = (n[z.k] ?? 0) + 1; if (l.forks.length) n.fork = l.forks.length;
    // How much there is to look at: things within the height of a screen, on average and at worst.
    let sum = 0, top = 0, c = 0; for (let y = 1000; y < l.len - 1000; y += 200) { let k = l.bands.filter((b) => b.y0 < y + 900 && b.y1 > y).length; l.near(y, y + 900, () => { k++; }); sum += k; top = Math.max(top, k); c++; }
    console.log(`\n${name(i)} : ${l.len} de long, reste ${Track.left.toFixed(0)}, ${(sum / c).toFixed(1)} choses à l’écran (${top} au plus)\n   ${Object.entries(n).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', ')}`);
    const { fight, bare, bonus, egg, calm } = STORY[i];
    if (i === FINALE) {
      if (!bare || fight || STORY[i].host) oops('Le dernier chapitre se joue sans Ovule');
    } else if (bonus) {
      checkBonus(i);
    } else {
      const steps = fight?.layers.flatMap((layer) => layer.combos.flat()) ?? [];
      const moves = new Set(fight ? steps.map(gesture) : egg === 'plain' && calm ? ['wiggle'] : []);
      const turns = steps.filter((s) => gesture(s) === 'turn').map((s) => typeof s === 'string' ? 2 : 'm' in s ? s.n ?? 2 : s[1]);
      if (turns.some((n) => !Number.isInteger(n) || n < 1) || Math.max(0, ...turns) !== [0, 0, 0, 3, 0, 4, 4, 0, 6, 8, 9][i]) oops('Nombre de tours incorrect');
      const actual = [...moves].sort().join(' ');
      if (bare || actual !== expected[i]) oops(`Gestes attendus « ${expected[i]} », obtenus « ${actual} »`);
      console.log(`   Ovule · ${moves.size} geste${moves.size > 1 ? 's' : ''} · ${actual}`);
    }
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
      const up = l.filter((r) => r.when['mine:off']), mean = (f: (r: Row) => number) => (up.reduce((a, r) => a + f(r), 0) / Math.max(1, up.length)).toFixed(1); if (up.length) console.log(`              course ${mean((r) => r.when['mine:dash'])} s, sprint ${mean((r) => r.when['mine:off'] - r.siege - r.when['mine:dash'])} s, vol ${mean((r) => r.time - r.when['mine:off'])} s, ${mean((r) => r.flown)} m, pointe ${mean((r) => r.top / 4)} km/h`);
    }
  }
}
console.log(wrong ? `\n${wrong} problème(s)` : '\nTOUT EST BON'); process.exit(wrong ? 1 : 0);
