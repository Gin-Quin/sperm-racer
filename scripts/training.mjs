// The menu, the trail of each creature and the training room: node scripts/training.mjs [baseUrl] [menu,trail,speed,record,stats,life,rest,eggs,rematches,capote,small,new]
import { boot, enter, finishedLevels, launch, phone, player, robot, zoo } from './lib.mjs';
const url = process.argv[2] ?? 'http://localhost:8787/', only = process.argv[3]?.split(','), b = await launch(), all = []; let bad = 0;
const ok = (v, s) => { console.log((v ? 'ok   ' : 'FAIL ') + s); if (!v) bad++; };
const calm = () => zoo().map((x) => ({ ...x, todo: [], genes: '11213141--' }));
/** Every story has a phone of its own: they run side by side. */
const story = (name, save, f, o) => { if (!only || only.includes(name)) all.push(tell(name, save, f, o)); };
const tell = async (name, save, f, o) => { const p = await phone(b, o), tap = (n, exact = false) => p.getByRole('button', { name: n, exact }).first().click({ timeout: 9000 }), snap = (n) => p.screenshot({ path: `shots/${n}.png` }); try { await boot(p, player(save), url); await p.waitForTimeout(500); await f(p, tap, snap); ok(!p.errs.length, `${name}: no page errors ${p.errs}`); } catch (e) { ok(false, `${name}: ${e.message.split('\n')[0]}`); await snap('fail-' + name); } await p.context().close(); };
const cur = (p) => p.evaluate(() => G.current().name);

story('menu', { beasts: calm(), cur: 'bbbbbbbbbb' }, async (p, tap, snap) => {
  await snap('menu'); const names = await p.locator('.menu .btn').allInnerTexts(); ok(names.map((x) => x.split('\n')[0]).join() === 'Jouer avec des amis,Scénario,Entraînement,Vitrine,Réglages', 'five entries: ' + names); ok(await p.locator('.menu .btn canvas').count() === 5, 'each with a drawing');
  const a = await cur(p); await tap('Créature suivante'); const c = await cur(p); ok(a !== c && await p.locator('.hero .plate b').innerText() === c, `next creature: ${a}, then ${c}`); await tap('Créature précédente'); ok(await cur(p) === a, 'and back');
  await tap('Vitrine'); await p.locator('.case').nth(3).click(); await p.waitForTimeout(500); await snap('menu-sheet'); await p.evaluate(() => document.querySelector('.screen').scrollTo(0, 9999)); await p.waitForTimeout(200); await snap('menu-sheet2');
  ok(!/Cri|Régime|Peur|Montrer/.test(await p.locator('.inner').innerText()), 'no call, diet or fear'); const n = await p.locator('.sheet h2').innerText(); await tap(/Courir avec/); await p.locator('.menu').waitFor(); ok(await cur(p) === n && await p.locator('.hero .plate b').innerText() === n, `"race with" goes back to the menu with ${n}`);
  await tap('Réglages'); ok(!/lein écran/.test(await p.locator('.screen').innerText()), 'no full screen in the settings');
});
story('trail', { beasts: calm(), cur: 'bbbbbbbbbb', trail: 2, own: ['3:2'], nuc: 120 }, async (p, tap, snap) => {
  ok(await p.evaluate(() => G.save.beasts.every((x) => x.trail === 2)), 'the old trail went to every creature'); await p.evaluate(() => G.sheet(G.current())); await tap('Traînée'); await p.locator('.swatch').nth(9).click(); await tap(/^Étincelles/); await p.waitForTimeout(400); await snap('trail');
  ok(await p.evaluate(() => { const [x, ...l] = [G.current(), ...G.save.beasts.filter((q) => q !== G.current())]; return x.trail === (1 | (10 << 3)) && l.every((q) => q.trail === 2) && G.save.nuc === 20; }), 'colour and shape for this one only'); await tap(/^Musique/); ok(await p.evaluate(() => G.save.nuc === 20 && (G.current().trail & 7) === 1), 'too dear: nothing changes');
  await p.reload(); await p.waitForFunction(() => !!window.G); ok(await p.evaluate(() => G.current().trail === 81), 'kept after a reload'); await p.evaluate(() => G.run(G.trip({}))); await p.waitForFunction(() => G.stage.race.t > 0, null, { timeout: 20000 }); await robot(p); await p.waitForTimeout(7000); await snap('trail-race');
});
story('speed', { beasts: calm(), cur: 'bbbbbbbbbb', lazy: true }, async (p, tap, snap) => {
  await tap('Entraînement'); await p.waitForTimeout(400); await snap('training'); await tap('Frétiller', true); await p.waitForTimeout(700); await snap('speed0'); await robot(p); await p.waitForTimeout(11000); await snap('speed1'); await p.waitForTimeout(9000); await snap('speed2');
  const m = await p.evaluate(() => { const r = G.stage.race; return { v: r.me.v / 4, rate: r.me.rate, rush: r.me.rush, brake: r.me.brake, lazy: G.stage.thumb.lazy }; }); console.log(JSON.stringify(m)); ok(m.v > 60 && !m.lazy, 'it moves, by thumb only');
  await tap('Terminer'); await p.waitForTimeout(900); await snap('speed3'); const s = await p.evaluate(() => ({ ...G.current().speed, lazy: G.stage.thumb.lazy, runs: G.save.runs, mode: G.stage.mode })); console.log(JSON.stringify(s)); ok(s.top > 60 && s.acc > 20 && s.km > 0.3 && s.lazy && s.runs === 6 && s.mode === 'attract', 'records kept, races untouched, easy thumb back'); await p.evaluate(() => window.robot?.stop());
  await tap('Entraînement'); await p.waitForTimeout(400); await snap('training2');
});
story('record', { beasts: calm().map((x) => ({ ...x, speed: { top: 70.4, acc: 9, km: 1 } })), cur: 'bbbbbbbbbb', nuc: 100 }, async (p, tap, snap) => {
  await tap('Entraînement'); ok(/70/.test(await p.locator('.best').innerText()), 'the record stands out in the list'); await snap('record0'); await tap('Frétiller', true); ok(/à battre : 70 km/.test(await p.locator('.goal').innerText()), 'the mark to beat'); await p.waitForTimeout(500); await snap('record1');
  await robot(p); await p.locator('.goal.hot').waitFor({ timeout: 30000 }); await p.waitForTimeout(350); await snap('record2'); await p.waitForTimeout(4000); await snap('record3'); await tap('Terminer'); await p.locator('.best.hot').waitFor(); await p.waitForTimeout(700); await snap('record4');
  const s = await p.evaluate(() => ({ top: G.current().speed.top, fast: G.current().fast, nuc: G.save.nuc, kept: JSON.parse(localStorage.getItem('sperm-racer-1')).beasts.find((x) => x.id === 'bbbbbbbbbb').speed.top })); console.log(JSON.stringify(s)); ok(s.top > 71 && s.kept === s.top && s.nuc === 100 + Math.min(60, 20 + Math.round(s.top) - 70), 'kept and rewarded'); ok(s.fast === 0, 'training does not count as a race');
  await p.evaluate(() => { window.robot.stop(); G.current().speed.top = 9999; }); await tap('Recommencer'); await p.waitForTimeout(1500); await tap('Terminer'); await p.waitForTimeout(500); await snap('record5'); ok(await p.evaluate((n) => G.save.nuc === n, s.nuc) && !await p.locator('.best.hot').count(), 'nothing for a slower run');
});
story('stats', { beasts: calm().map((x, i) => ({ ...x, born: Date.now() - i * 864e5 * 6 })), cur: 'bbbbbbbbbb' }, async (p, tap, snap) => {
  const read = async () => (await p.locator('.stats .much').allInnerTexts()).map((x) => x.replace(/\s+/g, ' ')), open = () => p.evaluate(() => G.sheet(G.current())); await open(); const a = await read(); ok(a[0] === '6 jours' && a[1] === '91' && a[2] === '? km/h', 'days, evolutions, no speed yet: ' + a);
  await p.evaluate(() => G.run(G.trip({}))); await p.waitForFunction(() => G.stage.race.t > 0, null, { timeout: 20000 }); await robot(p); await p.waitForTimeout(5000); const top = await p.evaluate(() => { window.robot.stop(); return G.stage.topSpeed; }); await tap('Pause'); await tap('Abandonner'); await p.waitForTimeout(400);
  const fast = await p.evaluate(() => G.current().fast); ok(fast >= top && top > 40, `a real race is measured (${top}, ${fast})`); await open(); await p.waitForTimeout(400); ok((await read())[2] === fast + ' km/h', 'and shows on the card'); await p.locator('.stats').scrollIntoViewIfNeeded(); await p.waitForTimeout(200); await snap('stats');
  await p.evaluate(() => { G.save.lang = 'fr'; const b = G.current(); b.born = Date.now(); b.pack = b.pack.slice(0, 16); b.fast = 254; G.sheet(b); }); await p.locator('.stats').scrollIntoViewIfNeeded(); await p.waitForTimeout(200); await snap('stats2'); const c = await read(); ok(c[0] === '0 jour' && c[1] === '1', 'singular: ' + c);
}, { w: 360, h: 700 });
story('life', { beasts: calm(), cur: 'bbbbbbbbbb' }, async (p, tap, snap) => {
  const life = () => p.evaluate(() => JSON.parse(JSON.stringify(G.current().life))), read = async () => (await p.locator('.stats li').allInnerTexts()).map((x) => x.replace(/\s+/g, ' ')); ok(JSON.stringify(await life()) === '{"wiggles":0,"km":0,"rate":0,"butts":0,"chain":0,"eggs":[0,0,0,0,0]}', 'an older creature starts counting from nothing');
  await p.evaluate(() => { G.run(G.trip({ egg: 'plain' })); const r = G.stage.race, me = r.me; r.t = 0; r.started = true; me.y = r.level.len - 3000; me.x = me.tx = r.level.cx(me.y); }); await robot(p); await p.evaluate(() => { window.robot.hz = 3.5; }); await p.waitForFunction(() => G.stage.race.me.dig > 0.05, null, { timeout: 30000 });
  await p.waitForTimeout(6000); const seen = await p.evaluate(() => { const r = G.stage.race; r.butts = 3; r.best = 2; r.me.dig = 0.99; return { w: r.wiggles, peak: r.peak }; }); await p.getByRole('button', { name: 'Accueil' }).waitFor({ timeout: 25000 }); const l = await life(); console.log(JSON.stringify([seen, l])); await snap('life0');
  ok(l.wiggles >= seen.w && seen.w > 30 && l.km > 4 && l.rate > 3 && l.butts === 3 && l.chain === 2 && l.eggs.join() === '1,0,0,0,0', 'a race fills everything in'); await p.evaluate(() => { window.robot.stop(); G.sheet(G.current()); }); const t = await read(); console.log(t.join(' | ')); ok(t.length === 8 && /^Ovules percés victime préférée : L’Ovule 1$/.test(t[7]), 'eight lines on the card'); await p.locator('.stats').evaluate((e) => e.scrollIntoView({ block: 'end' })); await p.waitForTimeout(200); await snap('life1');
  await p.evaluate(() => { const b = G.current(); b.fast = 254; b.life = { wiggles: 1234567, km: 40080, rate: 11.4, butts: 23456, chain: 12, eggs: [3, 9, 1, 0, 2] }; G.sheet(b); }); await p.locator('.stats').evaluate((e) => e.scrollIntoView({ block: 'end' })); await p.waitForTimeout(200); await snap('life2');
  ok(await p.evaluate(() => [...document.querySelectorAll('.stats li')].every((x) => x.scrollWidth <= x.clientWidth && x.querySelector('.what').clientWidth > 90 && x.querySelector('canvas'))), 'big numbers leave room for the names');
}, { w: 360, h: 760 });
story('rest', { beasts: calm(), cur: 'cccccccccc' }, async (p, tap, snap) => {
  // The creature stays alone on a quiet track, and the page itself tries again at every picture.
  await p.evaluate(() => { G.speed(); const r = G.stage.race, m = r.me; r.drill = false; m.genome = {}; m.st.rest = 1; window.log = []; }); await p.waitForTimeout(400);
  const gap = await p.evaluate(async () => { const r = G.stage.race, m = r.me, t = []; for (const a = performance.now(); performance.now() - a < 15000 && t.length < 3;) { if (r.doMove(m, 'dash')) t.push(r.t + m.st.dashTime); await new Promise(requestAnimationFrame); } return t.slice(1).map((x, i) => x - m.st.dashTime - t[i]); }); ok(gap.length === 2 && gap.every((x) => x > 0.97 && x < 1.12), 'one second between two dashes: ' + gap.map((x) => x.toFixed(2)));
  await p.waitForFunction(() => G.stage.race.me.dash <= 0 && G.stage.race.me.butt < 0.6); await snap('rest0'); await p.waitForFunction(() => G.stage.race.me.butt <= 0);
  const spin = await p.evaluate(async () => { const r = G.stage.race, m = r.me, th = G.stage.thumb, read = th.read.bind(th); let want = true; th.read = (dt) => ({ ...read(dt), still: want ? 1 : 0 }); const until = async (f) => { const a = performance.now(); while (!f() && performance.now() - a < 4000) await new Promise(requestAnimationFrame); return r.t; }; await until(() => m.brake > 0.3); const free = r.doMove(m, 'dash'); m.dash = 0; want = false; const off = await until(() => m.brake === 0); want = true; const on = await until(() => m.brake > 0); want = false; await until(() => m.brake === 0); th.read = read; return { gap: on - off, free }; });
  ok(spin.gap > 0.95 && spin.gap < 1.12, 'one second between two reverses: ' + spin.gap.toFixed(2)); ok(spin.free, 'a dash right after a reverse is allowed'); await snap('rest1');
});
story('eggs', { beasts: calm().map((x) => ({ ...x, life: { wiggles: 0, km: 0, rate: 0, butts: 0, chain: 0, eggs: [1, 0, 0, 0, 0] } })), cur: 'bbbbbbbbbb', eggs: { plain: 0, guard: 0 }, laps: [71, null, null, null, null] }, async (p, tap, snap) => {
  ok(await p.evaluate(() => Object.keys(G.save.eggs).sort().join() === 'jar,plain'), 'an older save keeps wins and drops mere encounters'); await tap('Entraînement'); ok(await p.locator('.free-eggs .off').count() === 3, 'three classic Eggs still to beat'); await p.locator('.foeline.off').first().click(); ok(await p.evaluate(() => G.stage.mode === 'attract'), 'locked ones do not start');
  await p.locator('.free-eggs .foeline').first().click(); await p.waitForTimeout(1500); await snap('egg1'); await robot(p); await p.waitForFunction(() => G.stage.race.me.dig > 0.2, null, { timeout: 40000 }); await snap('egg2'); await p.waitForFunction(() => G.stage.race.me.fin !== null, null, { timeout: 90000 }); await p.getByRole('button', { name: 'Recommencer' }).waitFor({ timeout: 9000 }); await p.waitForTimeout(500); await snap('egg3');
  const s = await p.evaluate(() => ({ t: G.save.eggs.plain, runs: G.save.runs, todo: G.current().todo.length })); ok(s.t > 5 && s.runs === 6 && !s.todo, 'timed, nothing won ' + JSON.stringify(s)); await p.evaluate(() => window.robot?.stop());
  await tap('Recommencer'); await tap('Pause'); await tap('Arrêter le combat'); await p.locator('.foeline').first().waitFor(); ok(await p.evaluate(() => G.stage.mode === 'attract' && !G.stage.paused), 'stopping goes back to the list'); await tap('Rejouer le tutoriel'); await tap('Passer'); await p.locator('.foeline').first().waitFor(); ok(true, 'tutorial, then back to the list');
});
/** Answer the current duel, including a change of moves for the last push. */
const robotDuel = (p) => p.evaluate(() => {
  window.playDuel = () => {
    const r = G.stage.race, m = r.me;
    const wall = r.eggPractice ? null : r.act;
    for (let j = 0; j < 6000 && m.fin === null && !r.lost && wall?.scene !== 'free'; j++) {
      const d = r.duel, inp = { dx: 0, still: 0, strokes: [], moves: [] }, move = d.move;
      if (move === 'back' || move === 'charge' && (!d.asks || m.brake < d.beat.n * 1.2)) inp.still = 1;
      if (move === 'goL' || move === 'goR') inp.dx = ((move === 'goL' ? -1 : 1) - d.side) * 95;
      if (d.asks && move === 'up') inp.moves = ['dash'];
      if (d.asks && move === 'turn') inp.turn = 0.3;
      if (d.asks && (move === 'pop' || move === 'beat' && d.spots.some((q) => !q.hit && d.t >= q.at))) inp.pokes = [-1];
      if (j % 6 === 0 && !['freeze', 'back', 'charge', 'turn', 'beat', 'pop'].includes(move)) inp.strokes.push({ amp: 60, dt: 0.12 });
      r.step(r.pace(0.02), inp);
    }
  };
});
story('capote', { beasts: calm(), feats: [...finishedLevels(10), { met: true, place: 0, far: 0, time: 0 }] }, async (p, tap, snap) => {
  await tap('Entraînement');
  ok(!await p.getByText(/capote/i).count() && await p.evaluate(() => { G.fight('capote'); return G.stage.mode === 'attract'; }), 'the chapter alone reveals nothing and direct practice is locked');
  await p.evaluate(() => {
    G.run(G.trip({ story: 10 }));
    const s = G.stage, r = s.race, a = r.act, m = r.me; s.paused = true;
    r.t = 10; r.started = true; m.y = a.wall + 205; m.v = 900; m.x = m.tx = m.px = a.mid;
    r.step(0.02, { dx: 0, still: 0, moves: [], strokes: [] });
    if (a.scene !== 'shock') throw Error('did not touch the wall');
  });
  await p.reload(); await enter(p); await tap('Entraînement');
  ok(await p.evaluate(() => G.save.feats[10].capoteTime === 0) && await p.locator('.story-eggs .off').count() === 1, 'first contact survives quitting and leaves the Egg locked');
  await p.waitForTimeout(400); await snap('training-capote'); await robotDuel(p);
  const progress = () => p.evaluate(() => { const { capoteTime, ...f } = G.save.feats[10]; return JSON.stringify([f, G.save.eggs, G.save.runs, G.save.nuc, G.current().todo]); });
  const before = await progress();
  await tap('Affronter la capote');
  const best = await p.evaluate(() => {
    const s = G.stage, r = s.race, a = r.act; s.paused = true;
    window.playDuel();
    if (r.lost || a.scene !== 'free' || r.racers.length !== 10 || !a.practiceStart) throw Error('failed to break through with the pack');
    s.onTick(r, 5); return a.since - a.practiceStart;
  });
  ok(best > 0 && await p.evaluate(() => G.save.feats[10].capoteTime) === best, 'the timed fight ends at the wall');
  await tap('Recommencer');
  await p.evaluate(() => {
    const s = G.stage, r = s.race; s.paused = true;
    for (let i = 0; i < 3000 && !r.lost; i++) r.step(r.pace(0.02), { dx: 0, still: 0, strokes: [], moves: [] });
    if (!r.lost) throw Error('expected a timeout');
    s.onTick(r, 5);
  });
  ok(await p.getByText('Temps écoulé').isVisible() && before === await progress(), 'a loss times out and neither attempt counts as a race');
  await p.reload(); await enter(p); await tap('Entraînement');
  ok(await p.evaluate(() => G.save.feats[10].capoteTime) === best, 'the best time survives a loss and a reload');
  await tap('Affronter la capote'); await tap('Pause'); await tap('Arrêter le combat');
  ok(await p.getByRole('button', { name: 'Affronter la capote' }).isVisible(), 'stopping returns to training');
  await p.evaluate(() => { G.save.feats[10] = { met: true, place: 0, far: 90, time: 0 }; G.training(); });
  ok(await p.getByRole('button', { name: 'Affronter la capote' }).count() === 1 && await p.locator('.story-eggs .off').count() === 1, 'reaching the Egg proves contact on an older save without unlocking that Egg');
});
story('rematches', { beasts: calm(), feats: [...finishedLevels(4), { met: true, place: 0, far: 99, time: 0 }] }, async (p, tap, snap) => {
  await tap('Entraînement');
  const list = p.locator('.story-eggs .foeline');
  ok(await list.count() === 11 && await p.locator('.story-eggs .off').count() === 7, 'only completed chapters unlocked, no finale or bonus');
  await list.nth(4).click();
  ok(await p.evaluate(() => { G.fight(4); return G.stage.mode === 'attract'; }), 'an encounter does not unlock a rematch');
  await p.evaluate(() => {
    G.run(G.trip({ story: 4 }));
    const s = G.stage, r = s.race, m = r.me; s.paused = true;
    r.t = 110; r.started = true; m.y = r.level.len - 1; m.x = m.tx = r.level.cx(m.y); m.v = 900;
    r.racers.filter((x) => x !== m).slice(0, 4).forEach((x, i) => { x.fin = 100 + i; x.dig = 1; });
    r.step(0.02, { dx: 0, still: 0, moves: [], strokes: [] });
    if (!r.duel.on) throw Error('did not reach the Egg');
    m.dig = 0.9999; r.step(0.02, { dx: 0, still: 0, moves: [], strokes: [{ amp: 60, dt: 0.15 }] });
    s.onTick(r, 5);
  });
  await p.reload(); await enter(p); await tap('Entraînement');
  ok(await p.evaluate(() => G.save.feats[4].place === 5 && G.save.eggs.plain === undefined) && await p.locator('.story-eggs .off').count() === 6, 'a fifth-place finish unlocks just its story Egg after reload');
  await p.evaluate((feats) => { G.save.feats.splice(0, 12, ...feats); G.training(); }, finishedLevels(12).map((f) => ({ ...f, place: 5 })));
  await list.first().scrollIntoViewIfNeeded(); await snap('training-story');
  const before = await p.evaluate(() => JSON.stringify([G.save.eggs, G.save.runs, G.save.nuc, G.current().todo]));
  ok(await p.getByRole('button', { name: 'Affronter la capote' }).count() === 1, 'a completed chapter unlocks the wall on older saves');
  await robotDuel(p);
  ok(await p.evaluate(() => { G.fight(11); return G.stage.mode === 'attract'; }), 'the last jump has no rematch');
  for (let i = 0; i < 11; i++) {
    await list.nth(i).click();
    const result = await p.evaluate((i) => {
      const s = G.stage, r = s.race, m = r.me, d = r.duel; s.paused = true;
      const story = r.level.world.story;
      if (!r.eggPractice || !m.dig || story.id !== i || (story.fight ?? null) !== d.plan) return 'wrong duel';
      if (i === 0) {
        const start = m.dig;
        for (let j = 0; j < 200; j++) r.step(0.02, { dx: 0, still: 0, strokes: [], moves: [] });
        if (d.plan || !story.calm || m.stun || m.dig !== start) return 'unexpected attack by the Newborn Egg';
      } else if (!d.on) return 'missing duel';
      window.playDuel();
      if (!m.fin || r.racers.length !== 1 || r.flown || r.act?.flights?.size) return 'did not end at the Egg';
      s.onTick(r, 3);
      return G.save.feats[i].eggTime === m.fin - m.docked && G.save.feats[i].time === 45 ? 'ok' : 'record';
    }, i);
    ok(result === 'ok', `chapter ${i + 1} solo rematch and separate record (${result})`);
    if (result !== 'ok') break;
    await tap('Entraînement');
  }
  await p.reload(); await enter(p); await tap('Entraînement');
  ok(await p.evaluate(() => G.save.feats.slice(0, 11).every((f) => f.eggTime > 0) && !G.save.feats[11].eggTime), 'all eleven records survive a reload');
  ok(before === await p.evaluate(() => JSON.stringify([G.save.eggs, G.save.runs, G.save.nuc, G.current().todo])), 'no race, rewards or classic records from story practice');
}, { w: 360, h: 620 });
story('small', { beasts: calm().map((x) => ({ ...x, todo: [{ cat: 'hat', stars: 2, seed: 5, first: true, gift: true, egg: false }] })) }, async (p, tap, snap) => { await snap('menu-small'); await p.evaluate(() => G.training()); await p.waitForTimeout(400); await snap('training-small'); const [a, z] = await p.evaluate(() => { G.home(); const s = document.querySelector('.screen'); return [s.scrollHeight, s.clientHeight]; }); ok(a <= z + 1, `the menu fits a small phone (${a} in ${z})`); }, { w: 360, h: 620 });
story('new', { beasts: [], cur: '', runs: 0, eggs: undefined, tuto: false }, async (p, tap, snap) => { await tap('Éclosion'); await p.locator('.menu').waitFor(); ok(!await p.getByRole('button', { name: 'Créature suivante' }).count(), 'one creature: no arrows'); await tap('Entraînement'); await p.waitForTimeout(400); await snap('training-new'); ok(await p.locator('.foeline.off').count() === 16, 'no Egg beaten yet'); });
await Promise.all(all); await b.close(); process.exit(bad ? 1 : 0);
