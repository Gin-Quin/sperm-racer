// Shared helpers for the browser checks: a phone-sized browser and a robot thumb.
import { chromium, webkit } from 'playwright-core';
import { readdirSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
const chrome = () => { const root = homedir() + '/.cache/ms-playwright/', dir = readdirSync(root).filter((d) => d.startsWith('chromium_headless_shell')).sort().pop(); return `${root}${dir}/chrome-headless-shell-linux64/chrome-headless-shell`; };
/** Sound is allowed from the start, except with `strict`, which behaves like a visitor's first visit. ENGINE=webkit is Safari's engine (see safari.sh). */
export const launch = (strict = false) => process.env.ENGINE === 'webkit' ? webkit.launch() : chromium.launch({ args: [`--autoplay-policy=${strict ? 'document-user-activation-required' : 'no-user-gesture-required'}`], executablePath: chrome() });
// Simulate an app launch for gameplay checks, including new tabs opened in the same context.
export const asApp = c => c.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true }));
export async function phone(b, o = {}) {
  const c = await b.newContext({ viewport: { width: o.w ?? 390, height: o.h ?? 844 }, deviceScaleFactor: o.dpr ?? 2, hasTouch: true, isMobile: true, locale: o.lang ?? 'fr-FR', /* to listen in from a check */ bypassCSP: !!o.free });
  if (!o.browser) await asApp(c);
  const p = await c.newPage(); p.errs = [];
  // Newcomers are shown the opening film: every check but its own skips it.
  if (!o.film) await p.addInitScript(() => new MutationObserver(() => document.querySelector('.cinema .skip')?.click()).observe(document, { childList: true, subtree: true }));
  p.on('pageerror', (e) => p.errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') p.errs.push(m.text()); });
  return p;
}
const ready = JSON.parse(readFileSync(new URL('./saves.json', import.meta.url), 'utf8')), hex = () => Math.random().toString(16).slice(2, 14).padEnd(12, '0');
/** Six creatures, from level 1 to level 91. */
export const zoo = () => structuredClone(ready.many);
/** A save of somebody who already plays, with one creature of level 4 (or `beasts`). */
export const player = (o = {}) => { const b = { ...zoo()[2], name: 'Gustave' }; return { key: hex() + hex(), name: 'Robot', lang: 'fr', music: true, sound: true, haptics: true, nuc: 340, own: [], trail: 0, beasts: [b], cur: (o.beasts ?? [b])[0]?.id ?? '', skill: 0.2, runs: 6, seed: 4242, seen: ready.seen, tracks: 2, homes: [0, 2, 5], tuto: true, v3: true, v4: true, v5: true, v6: true, lazy: false, shelf: '', ...o }; };
/** Story progress from level 1 up to and including n. */
export const finishedLevels = (n) => Array.from({ length: n }, () => ({ met: true, place: 1, far: 100, time: 45 }));
/** Safari keeps the sound off until a first touch: the game then opens on its title screen. */
export const enter = async (p) => { await p.locator('.screen').first().waitFor({ timeout: 15000 }); const t = p.locator('.screen.title'); if (await t.count()) await t.click(); };
/** Starts a page from a save. It survives reloads. */
export const boot = async (p, save, url, ready = true) => { await p.addInitScript((j) => { if (!localStorage.getItem('sperm-racer-1')) localStorage.setItem('sperm-racer-1', JSON.stringify(j)); }, save); await p.goto(url); if (ready) await p.waitForFunction(() => !!window.G); await enter(p); };
/** Everybody else stays at the start while the player lands close to the finish, or the other way round. */
export const finish = (p, win = true) => p.evaluate((win) => { const r = G.stage.race, L = r.level.len; for (const x of r.racers) if (x !== r.me) x.y = win ? Math.min(x.y, 300) : L - 40 - x.y * 0.1; if (win) { r.me.y = L - 150; r.me.x = r.level.cx(L - 150); r.me.inv = 20; }
  // The siege is cut short: whoever is close enough only has the last blow to give.
  const t = setInterval(() => { if (G.stage.race !== r || r.me.fin !== null) return clearInterval(t); for (const x of r.racers) if (x.dig > 0 && x.fin === null && (x === r.me) === win) { x.dig = Math.max(x.dig, 0.995); if (win) r.headbutt(x); } }, 60); }, win);
/** Places the evolution that was won, then the mutations that come with its level. False when nothing was won. */
export const evolve = async (p) => {
  const tap = (n) => p.getByRole('button', { name: n }).first().click(); await tap('Continuer'); if (!await p.evaluate(() => G.current().todo.length)) return 0;
  await tap('Je la veux'); await tap('parfait'); while (await p.getByRole('button', { name: /Choisir une mutation|Mutation suivante/ }).count()) { await tap(/Choisir une mutation|Mutation suivante/); await tap('Greffer'); } await tap('Continuer'); return 1;
};
/** Installs window.robot(): a thumb sending real pointer events at `hz` full wiggles per second. */
export const robot = (p) => p.evaluate(() => {
  const cv = document.getElementById('game'); let on = true, queue = [], cx = 195, id = 7, down = false;
  const send = (type, x, y) => cv.dispatchEvent(new PointerEvent(type, { pointerId: id, pointerType: 'touch', clientX: x, clientY: y, bubbles: true, cancelable: true, isPrimary: true }));
  window.robot = { hz: 2.1, amp: 38, steer: true, do: (g) => queue.push({ g, t: 0 }), stop: () => { on = false; send('pointerup', cx, 660); }, y: 660, /** Where the creature is on the screen. */ me: () => { const s = G.stage, v = s.view(), m = s.race.me, b = cv.getBoundingClientRect(); return [b.left + v.W / 2 + (m.x - v.camX) * v.S, b.top + v.H * v.anchor - (m.y - v.camY) * v.S]; } };
  let last = performance.now();
  const loop = (now) => {
    if (!on) return; requestAnimationFrame(loop); const dt = (now - last) / 1000; last = now; const R = window.robot;
    if (!down) { send('pointerdown', cx, R.y); down = true; }
    // With `duel`, the thumb answers the attacks of the Egg, after a human delay.
    const D = window.G?.stage.race?.duel; let push = 0, fast = 1; if (R.duel && D?.on) {
      const k = D.move, up = () => { if (down) { send('pointerup', cx, R.y); down = false; } }, step = D.n * 32 + D.at + (D.phase === 'act' ? -32 : 0); if (step !== R.step) { R.step = step; R.wait = 0; R.flicked = false; } R.wait = k ? R.wait + dt : 0;
      const live = D.phase === 'warn' || D.asks;
      // Thumb down: until the spikes are in, or until there is enough of a run-up.
      if ((k === 'back' && live && R.wait > 0.3) || (k === 'charge' && live && R.wait > 0.2 && G.stage.race.me.brake < D.combo[D.at].n * 1.35)) { R.pull = Math.min(1, (R.pull ?? 0) + dt / 0.12); send('pointermove', cx, R.y + R.pull * 110); return; }
      if (R.pull) { send('pointerup', cx, R.y + 110); down = false; R.pull = 0; return; }
      if (k === 'turn' && D.asks && D.t > 0.25) { const a = now / 1000 * (D.beat.n > 4 ? 15 : 11); send('pointermove', cx + Math.cos(a) * 42, R.y + Math.sin(a) * 42); return; }
      if (k === 'freeze' && live && (R.wait > 0.4 || D.phase === 'act')) return;
      if (k === 'up' && D.asks && !R.flicked && R.wait > 0.25) { R.flick = (R.flick ?? 0) + dt; const f = Math.min(1, R.flick / 0.12); send('pointermove', cx, R.y - 110 * f); if (R.flick > 0.16) { R.flicked = true; R.flick = 0; up(); } return; }
      if ((k === 'pop' || k === 'beat') && D.asks && D.t > 0.25) { const s = D.spots.find((x) => !x.hit); if (s && (k === 'beat' ? D.t >= s.at + 0.12 : now - (R.poked ?? 0) > 260)) { R.poked = now; const b = cv.getBoundingClientRect(); up(); send('pointerdown', b.left + s.u * b.width, b.top + s.v * b.height); send('pointerup', b.left + s.u * b.width, b.top + s.v * b.height); } return; }
      if (k === 'mash') fast = 1.5; if (k === 'goL' || k === 'goR') push = k === 'goL' ? -1 : 1;
    }
    R.side = (R.side ?? 0) + Math.max(-420 * dt, Math.min(420 * dt, push * 95 - (R.side ?? 0)));
    if (R.idle) { if (down) { send('pointerup', cx, R.y); down = false; } return; }
    // No way round a picket line: pull back.
    { const m = window.G?.stage.race?.me, L = window.G?.stage.race?.level; let line = 0; if (m && L && R.steer && !queue.length && m.dodge <= 0) L.near(m.y, m.y + 60 + m.v * 0.35, (e) => { if (e.k === 'picket') line = e.id + 1; }); if (line && line !== R.line) { R.line = line; queue.push({ g: 'back', t: 0 }); } }
    const q = queue[0];
    if (q) {
      q.t += dt; const f = q.t;
      if (q.g === 'dash') { send('pointermove', cx, R.y - Math.min(1, f / 0.12) * 130); if (f > 0.16) queue.shift(); }
      else if (q.g === 'back') { const y = R.y + Math.min(1, f / 0.12) * 110; if (f < 0.9) send('pointermove', cx, y); else { send('pointerup', cx, y); down = false; queue.shift(); } }
      else if (q.g === 'hold') { if (f > 1.1) queue.shift(); }
      return;
    }
    const s = window.G?.stage.race; if (s && R.steer) { const m = s.me, L = s.level, v = Math.max(200, m.v), look = 150 + v * 0.7, X = (y) => m.x + L.flow(m.x, m.y) * Math.min(260, y - m.y), yl = m.y + look * 0.6, [a, b] = L.span(X(yl), yl), w = Math.max(60, b - a), st = Math.min(0.1, 64 / w), u0 = Math.max(0.08 + 4 * st, Math.min(0.92 - 4 * st, (m.x - a) / w)); let best = u0, bc = 1e9;
      for (let i = 0; i < 9; i++) { const u = u0 + (i - 4) * st; let c = Math.abs(a + u * w - m.x) * 0.006;
        L.near(m.y + 5, m.y + look, (e) => { const eta = s.t + (e.y - m.y) / v, [p, q] = L.span(X(e.y), e.y), lx = p + u * (q - p), ex = e.a && ['spike', 'bact'].includes(e.k) ? e.x + e.a * Math.sin(eta * e.b + e.ph) : e.k === 'gate' ? e.x + e.a * Math.sin(eta * e.b + e.ph) : e.x, d = Math.abs(lx - ex);
          if (['spike', 'bact', 'bubble', 'pillar', 'rotor', 'acid', 'curtain'].includes(e.k) && d < e.r + 24) c += 3; if (['nuc', 'gene', 'shield'].includes(e.k)) c += d < 34 ? -1.6 : Math.min(0.8, d / 900); if (e.k === 'gate' && d > e.r - 14 && lx > e.lo && lx < e.hi) c += 1 + d * 0.012; if (e.k === 'whirl' && d < 50) c += 2; });
        for (const o of s.mobs) if (o.y > m.y && o.y < m.y + look * 1.4 && Math.abs(a + u * w - o.x) < o.r + 26) c += 3;
        if (c < bc) { bc = c; best = u; } }
      const [p, q] = L.span(m.x, m.y + 60); cx += Math.max(-420 * dt, Math.min(420 * dt, (p + best * (q - p) - m.x) * 0.09)); cx = Math.max(50, Math.min(innerWidth - 50, cx)); }
    R.beat = (R.beat ?? 0) + dt * R.hz * fast; send('pointermove', cx + R.side + Math.sin(R.beat * 6.283) * R.amp, R.y + Math.sin(R.beat * 12.566) * 4);
  };
  requestAnimationFrame(loop);
});
