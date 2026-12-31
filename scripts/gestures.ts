// Recognition rates for thumb figures, with sloppy human-like input: bun scripts/gestures.ts
let clock = 0; const H: Record<string, ((e: any) => void)[]> = {};
const add = (n: string, f: any) => (H[n] ??= []).push(f);
Object.assign(globalThis, { window: { addEventListener: add }, performance: { now: () => clock } });
const { Thumb } = await import('../src/input');
const el = { addEventListener: add } as unknown as HTMLElement;
const fire = (n: string, x: number, y: number) => H[n].forEach((f) => f({ pointerId: 1, pointerType: 'touch', clientX: x, clientY: y, preventDefault() {} }));
const R = Math.random, rr = (a: number, b: number) => a + R() * (b - a);
type Path = (t: number) => [number, number] | null; // seconds -> units, null when finished
const wiggle = (hz: number, amp: number, arc: number, dur: number): Path => (t) => t > dur ? null : [Math.sin(t * hz * 6.283) * amp, Math.abs(Math.sin(t * hz * 6.283)) * arc + Math.sin(t * hz * 12.5) * 4];
const flick = (up: boolean, slant = 0.25): Path => { const len = rr(95, 190), d = rr(0.09, 0.2), tilt = rr(-slant, slant), bow = rr(-0.12, 0.12); return (t) => { const f = t / d; if (f > 1) return null; const e = f * f * (3 - 2 * f); return [len * (tilt * e + bow * Math.sin(e * Math.PI)), (up ? -1 : 1) * len * e]; }; };
/** Pulls down, then stays there while still steering a little. */
const pull = (stay = rr(0.3, 1.2)): Path => { const go = flick(false), sway = rr(-45, 45); let end: [number, number] | null = null, d = 0; return (t) => { const q = go(t); if (q) { end = q; d = t; return q; } return t - d > stay ? null : [end![0] + sway * (t - d), end![1]]; }; };
const rest = (): Path => { const d = rr(0.35, 1.2); return (t) => (t > d ? null : [0, 0]); };
const drift = (): Path => { const dx = rr(-120, 120), dy = rr(-50, 50), d = rr(0.4, 0.9); return (t) => t > d ? null : [dx * t / d, dy * t / d]; };
function run(mid: Path | null, after = 0.6) {
  for (const k of Object.keys(H)) H[k] = []; const T = new Thumb(el, () => ({ k: 1, left: 0, top: 0 })); T.enabled = true; const got: string[] = []; let strokes = 0, x = 200, y = 600, back = 0, late = 0, then = 0;
  const hz = rr(1.6, 2.8), amp = rr(18, 45), arc = rr(0, 16), step = 1 / (R() < 0.5 ? 60 : 120); fire('pointerdown', x, y);
  const play = (p: Path) => { const x0 = x, y0 = y, q0 = p(0)!; for (let t = 0; ; t += step) { const q = p(t); if (!q) break; clock += step * 1000; x = x0 + q[0] - q0[0] + rr(-0.8, 0.8); y = y0 + q[1] - q0[1] + rr(-0.8, 0.8); fire('pointermove', x, y); const i = T.read(step); got.push(...i.moves); strokes += i.strokes.length; if (i.still) { back += step; if (!got.includes('recul')) got.push('recul'); if (then) late = clock - then; } } };
  play(wiggle(hz, amp, arc, rr(0.8, 1.4))); if (mid) { play(mid); then = clock; } play(wiggle(hz, amp, arc, after)); fire('pointerup', x, y); clock += 2000; return { got, strokes, back, late };
}
const N = 1500, table = (name: string, f: () => Path | null, want: string | null) => {
  let hit = 0, wrong = 0; const free: number[] = [], c: Record<string, number> = {};
  for (let i = 0; i < N; i++) { const { got, late } = run(f()); free.push(late); if (want && got.includes(want)) hit++; const o = got.filter((g) => g !== want); if (o.length) wrong++; for (const g of o) c[g] = (c[g] ?? 0) + 1; }
  console.log(name.padEnd(12), want ? `reconnu ${(hit / N * 100).toFixed(1)}%` : '              ', ` parasites ${(wrong / N * 100).toFixed(1)}%`, JSON.stringify(c), want === 'recul' ? `repart ${free.sort((a, b) => a - b)[N >> 1].toFixed(0)} ms après avoir refrétillé (95 % : ${free[Math.floor(N * 0.95)].toFixed(0)} ms)` : ''); return { hit: hit / N, wrong: wrong / N };
};
table('frétiller', () => null, null); table('déplacer', drift, null); table('dash', () => flick(true), 'dash'); table('dash visé', () => flick(true, 1.2), 'dash'); table('recul', () => pull(), 'recul'); table('pouce posé', rest, 'recul');
{ let ok = 0; for (let i = 0; i < N; i++) { for (const k of Object.keys(H)) H[k] = []; const T = new Thumb(el, () => ({ k: 1, left: 0, top: 0 })); T.enabled = true; const x = 200, y = 600, p = pull(0.4); fire('pointerdown', x, y); for (let t = 0; ; t += 1 / 60) { const q = p(t); if (!q) break; clock += 1000 / 60; fire('pointermove', x + q[0], y + q[1]); T.read(1 / 60); } const was = T.read(1 / 60).still; fire('pointerup', x, y); if (was && !T.read(1 / 60).still) ok++; clock += 2000; } console.log('pouce levé'.padEnd(12), `repart aussitôt ${(ok / N * 100).toFixed(1)}%`); }
// Very fast thumbs, on a 60 Hz screen that bundles its touches four by four: every wiggle has to be counted.
for (const hz of [8, 12, 16, 20, 24]) {
  let n = 0; const secs = 40; for (const k of Object.keys(H)) H[k] = []; const T = new Thumb(el, () => ({ k: 1, left: 0, top: 0 })); T.enabled = true; fire('pointerdown', 200, 600);
  const at = (ms: number) => ({ pointerId: 1, pointerType: 'touch', clientX: 200 + Math.sin((ms / 1000) * hz * Math.PI) * 24 + rr(-0.8, 0.8), clientY: 600 + rr(-3, 3), timeStamp: ms, preventDefault() {} });
  for (let f = 0; f < secs * 60; f++) { clock += 1000 / 60; const all = [3, 2, 1, 0].map((q) => at(clock - (q * 1000) / 240)); H.pointermove.forEach((g) => g({ ...all[3], getCoalescedEvents: () => all })); n += T.read(1 / 60).strokes.length; }
  const got = n / secs; console.log(`${hz} par seconde`.padEnd(16), `compté ${got.toFixed(1)}`); if (Math.abs(got / hz - 1) > 0.05) { console.log('RATÉ : des frétillements se perdent'); process.exitCode = 1; }
}
// A continuous spin begins and ends at the same point. Count the last circle before the thumb lifts.
for (const turns of [1, 4, 8, 9, 10]) for (const dir of [-1, 1]) {
  for (const k of Object.keys(H)) H[k] = [];
  const T = new Thumb(el, () => ({ k: 1, left: 0, top: 0 })); T.enabled = true;
  let angle = 0; fire('pointerdown', 250, 600);
  for (let i = 1; i <= 30 * turns; i++) {
    const a = dir * 2 * Math.PI * i / 30; clock += 1000 / 60;
    fire('pointermove', 200 + 50 * Math.cos(a), 600 + 50 * Math.sin(a)); angle += T.read(1 / 60).turn!;
  }
  fire('pointerup', 250, 600);
  if (Math.abs(angle - dir * turns * 2 * Math.PI) > 0.001) throw new Error(`${turns} tours, angle mesuré ${angle}`);
}
console.log('Cercles complets dans les deux sens à deux tours par seconde');
