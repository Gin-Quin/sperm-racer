// Follow the story cues through the real audio graph. Skip ahead along the tracks
// and through the layers so a check doesn't require winning a whole campaign.
import assert from 'node:assert/strict';
import { launch, phone, boot, player, finishedLevels } from './lib.mjs';
const url = process.argv[2] ?? 'http://localhost:8787/';
const levels = [
  [['starting-line-stampede'], 'final-boss'],
  [['the-beanstalk-sprint'], 'the-final-hour'],
  [['jelly-jump-racers'], 'flying-circus'],
  [['the-grand-chase', 25.955, 78.16], 'the-final-lap'],
  [[/^(toxic-marsh-energy|marsh-race-mayhem)$/], 'angry-egg-chase-2'],
  [['drum-machine'], 'drum-machine'],
  [['orbital-velocity'], 'the-final-hour-2'],
  [['ring-road', 84.928], 'subway-station-master'],
  [['phagocytosis-protocol', ['runaway-furnace', 14.275], 26.24, ['runaway-furnace', 63.985], 80.125, ['runaway-furnace', 106.815]], 'josiane'],
  [['infinite-mirror-madness'], 'hall-of-mirrors'],
  [['furnace-finish-line', 125.31], 'd-minor-final-boss'],
  [['flying-toward-the-light', 115.96]],
  [['1996-seaside-racer-2'], 'final-boss'],
];
const browser = await launch();
async function check(i, rematch = false) {
  const [[course, ...parts], boss] = levels[i], p = await phone(browser, { dpr: 1 });
  await p.addInitScript(() => {
    const files = new WeakMap(), read = Response.prototype.arrayBuffer, decode = OfflineAudioContext.prototype.decodeAudioData;
    Response.prototype.arrayBuffer = async function () {
      const data = await read.call(this);
      files.set(data, this.url.split('/').pop().replace(/(-[\w-]{8})?\.mp3.*/, ''));
      return data;
    };
    OfflineAudioContext.prototype.decodeAudioData = async function (data, ...args) {
      const buf = await decode.call(this, data, ...args);
      files.set(buf, files.get(data));
      return buf;
    };
    window.starts = [];
    const play = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      const file = files.get(this.buffer);
      if (file && this.buffer.duration > 20) {
        const at = args[1] ?? 0, x = this.buffer.getChannelData(0), off = Math.round(at * this.buffer.sampleRate);
        starts.push({ file, at, loop: this.loop, a: this.loopStart, b: this.loopEnd, duration: this.buffer.duration,
          audible: x.subarray(off, off + this.buffer.sampleRate).some((v) => Math.abs(v) > 0.01) });
        window.lastSource = this;
      }
      return play.apply(this, args);
    };
  });
  const feats = finishedLevels(levels.length).map((f) => ({ ...f, eggTime: 10, capoteTime: 15 }));
  await boot(p, player({ feats, sound: false }), url);
  await p.evaluate(([i, rematch]) => {
    if (rematch) G.fight(rematch === 'capote' ? rematch : i); else G.run(G.trip({ story: i }));
    window.R = G.stage.race;
  }, [i, rematch]);
  const wait = async (file, at, loop = true) => {
    await p.waitForFunction(([name, at, loop]) => {
      const s = starts.at(-1);
      return s && new RegExp(name).test(s.file) && s.loop === loop && (at === undefined || Math.abs(at - s.at) < 0.05);
    }, [file.source ?? '^' + file + '$', at, loop], { timeout: 8000 });
    const s = await p.evaluate(() => starts.at(-1));
    assert.ok(s.audible && s.at < s.duration, JSON.stringify(s));
    if (loop && s.b) assert.ok(s.a < s.b && s.at < s.b && s.b < s.duration, JSON.stringify(s));
  };
  const emit = (event) => p.evaluate((k) => R.ev(k, R.me), event);
  try {
    if (rematch === 'capote') {
      await wait('angry-egg-chase');
      await p.evaluate(() => R.act.burst());
      await wait('angry-egg-chase', 37.598, false);
      assert.deepEqual(p.errs, []);
      console.log('11 revanche capote > victoire');
      return;
    }
    if (!rematch) {
      await wait(course);
      const markers = await p.evaluate(() => R.stunts.moods.filter((z) => z.n > 1).map((z) => z.y0));
      if (course !== 'drum-machine') assert.equal(markers.length, parts.length);
      for (const [j, y] of markers.entries()) {
        await p.evaluate((y) => { R.t = Math.max(R.t, 0.1); R.started = true; R.me.inv = 10; R.me.y = y; R.me.x = R.level.cx(y); }, y);
        if (course === 'drum-machine') {
          await p.waitForFunction((b) => Math.abs(starts.at(-1)?.a - b) < 0.05, [22.88, 53, 60.62, 124.61][j], { timeout: 6000 });
        } else await wait(...(Array.isArray(parts[j]) ? parts[j] : [course, parts[j]]));
      }
      if (i === 10) {
        await p.evaluate(() => R.ev('mood', R.me, R.stunts.moods.findIndex((z) => z.look?.id === 's10.rub')));
        for (const k of ['mine:shock', 'mine:hush', 'mine:fight']) await emit(k);
        await wait('angry-egg-chase');
        await emit('mine:free');
      } else if (i === 11) {
        const cuts = await p.evaluate(async () => {
          const track = window.lastSource, stop = track.stop.bind(track), cuts = [];
          track.stop = (at) => { cuts.push(at - track.context.currentTime); stop(at); };
          R.ev('mine:dash', R.me);
          R.act.arrive(R.me);
          const glide = R.act.flights.get(R.me);
          const speed = async (vx) => {
            glide.vx = vx;
            await new Promise(resolve => setTimeout(resolve, 750));
            return track.playbackRate.value;
          };
          const slow = await speed(130), fast = await speed(205);
          const before = cuts.length;
          R.ev('finish', R.me);
          return { before, cuts, slow, fast };
        });
        assert.equal(cuts.before, 0, 'la piste continue pendant le sprint et le vol');
        assert.ok(cuts.slow > 1.13 && cuts.fast > cuts.slow + 0.03, 'le tempo et la hauteur suivent la vitesse en vol');
        assert.ok(cuts.cuts.length === 1 && cuts.cuts[0] < 0.06, 'arrêt au premier choc');
      } else {
        if (i === 12) {
          await p.evaluate(() => { lastSource.addEventListener('ended', () => { window.faded = true; }); R.ev('mine:dash', R.me); });
          await p.waitForFunction(() => window.faded, null, { timeout: 7000 });
        }
        await emit('warn');
      }
    }
    if (boss) {
      if (boss === 'drum-machine') await p.evaluate(() => { R.woke = R.t; });
      await wait(boss);
      const layered = !['flying-circus', 'josiane', 'hall-of-mirrors', 'drum-machine'].includes(boss);
      if (!rematch) {
        for (const dig of [0.05, 0.4, 0.75]) {
          const n = await p.evaluate((d) => { R.me.dig = d; return starts.length; }, dig);
          if (layered) await p.waitForFunction((n) => starts.length > n, n, { timeout: 3000 });
          else await p.evaluate(() => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok))));
          await wait(boss);
        }
        if (!layered && boss !== 'drum-machine') assert.equal(await p.evaluate((file) => starts.filter((s) => s.file === file).length, boss), 1);
      }
      if (rematch && layered) {
        const offsets = await p.evaluate((file) => starts.filter((s) => s.file === file).map((s) => s.at), boss);
        assert.equal(new Set(offsets).size, offsets.length, 'double départ en revanche');
      }
      await emit('finish');
      await wait(boss, undefined, false);
      if (i === 10 && rematch) {
        await p.evaluate(() => { lastSource.addEventListener('ended', () => { window.rang = true; }); G.home(); });
        await p.waitForFunction(() => starts.at(-1)?.file === 'cartoon-menu-cue', null, { timeout: 8000 });
        assert.ok(await p.evaluate(() => window.rang), 'le menu coupe les accords de victoire');
      }
    }
    const heard = await p.evaluate(() => starts.filter((x) => x.file !== 'cartoon-menu-cue').map((x) => x.file + '@' + x.at.toFixed(2)));
    assert.deepEqual(p.errs, []);
    console.log(i + 1, rematch ? 'revanche' : 'course', heard.join(' > '));
  } catch (e) {
    console.error(i + 1, rematch, p.errs, await p.evaluate(() => starts));
    throw e;
  } finally { await p.context().close(); }
}
try {
  for (const i of levels.keys()) await check(i);
  for (const i of [2, 5, 7, 10]) await check(i, true);
  await check(10, 'capote');
} finally { await browser.close(); }
