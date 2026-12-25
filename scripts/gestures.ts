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
const loop = (): Path => { const r = rr(24, 62), sq = rr(0.7, 1.3), T = rr(0.38, 0.75), s = R() < 0.5 ? 1 : -1, a0 = rr(0, 6.28), turns = rr(1.02, 1.25); return (t) => { const f = t / T; if (f > turns) return null; const a = a0 + s * f * 6.283; return [Math.cos(a) * r - Math.cos(a0) * r, (Math.sin(a) - Math.sin(a0)) * r * sq]; }; };
const drift = (): Path => { const dx = rr(-120, 120), dy = rr(-50, 50), d = rr(0.4, 0.9); return (t) => t > d ? null : [dx * t / d, dy * t / d]; };
function run(mid: Path | null, after = 0.6) {
  for (const k of Object.keys(H)) H[k] = []; const T = new Thumb(el, () => ({ k: 1, left: 0, top: 0 })); T.enabled = true; const got: string[] = []; let strokes = 0, x = 200, y = 600;
  const hz = rr(1.6, 2.8), amp = rr(18, 45), arc = rr(0, 16), step = 1 / (R() < 0.5 ? 60 : 120); fire('pointerdown', x, y);
  const play = (p: Path) => { const x0 = x, y0 = y, q0 = p(0)!; for (let t = 0; ; t += step) { const q = p(t); if (!q) break; clock += step * 1000; x = x0 + q[0] - q0[0] + rr(-0.8, 0.8); y = y0 + q[1] - q0[1] + rr(-0.8, 0.8); fire('pointermove', x, y); const i = T.read(step); got.push(...i.moves); strokes += i.strokes.length; } };
  play(wiggle(hz, amp, arc, rr(0.8, 1.4))); if (mid) { play(mid); } play(wiggle(hz, amp, arc, after)); fire('pointerup', x, y); clock += 2000; return { got, strokes };
}
const N = 1500, table = (name: string, f: () => Path | null, want: string | null) => {
  let hit = 0, wrong = 0; const c: Record<string, number> = {};
  for (let i = 0; i < N; i++) { const { got } = run(f()); if (want && got.includes(want)) hit++; const o = got.filter((g) => g !== want); if (o.length) wrong++; for (const g of o) c[g] = (c[g] ?? 0) + 1; }
  console.log(name.padEnd(12), want ? `reconnu ${(hit / N * 100).toFixed(1)}%` : '              ', ` parasites ${(wrong / N * 100).toFixed(1)}%`, JSON.stringify(c)); return { hit: hit / N, wrong: wrong / N };
};
table('frétiller', () => null, null); table('déplacer', drift, null); table('dash', () => flick(true), 'dash'); table('dash visé', () => flick(true, 1.2), 'dash'); table('coup', () => flick(false), 'slap'); table('vrille', loop, 'spin');
