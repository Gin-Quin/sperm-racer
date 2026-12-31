// The last jump. Speeds are in metres per second, distances in metres.
// The ramp sets the initial velocity. Every stroke gives thrust and a little
// lift. Gravity always wins, even at maximum cadence.
export const METRE = 14.4;
const GRAVITY = 19, DRAG = 0.13;
export interface Glide {
  t: number; x: number; h: number; vx: number; vy: number; down: boolean;
  last: number; phase: number; next: number; cadence: number;
}

export function takeOff(speed: number, arrows: number, cadence = 0): Glide {
  const power = 1 - Math.exp(-Math.max(0, speed - 780) / 1350);
  return {
    t: 0, x: 0, h: 0, vx: 104 + 54 * power + 1.1 * arrows, vy: 60 + 14 * power + 0.6 * arrows,
    down: false, last: -1, phase: 0, cadence, next: 0,
  };
}

/** Time to impact without another stroke. Also drives the camera on descent. */
export const remaining = (g: Glide) => (g.vy + Math.sqrt(g.vy ** 2 + 2 * GRAVITY * g.h)) / GRAVITY;

export function flap(g: Glide) {
  if (g.down) return;
  // Below 75 ms strokes overlap. Cap thrust per second without dropping beats.
  const push = Math.min(1, (g.t - g.last) / 0.075);
  g.last = g.t;
  const lift = Math.max(0, 1 - g.t / 12);
  g.vx += 2.6 * push;
  g.vy += 0.65 * lift * push;
}

export function fly(g: Glide, dt: number) {
  if (g.down) return;
  if (g.cadence && g.t >= g.next) { flap(g); g.next += 1 / g.cadence; }
  // Integrate only to contact, even for rivals finishing off screen.
  const left = remaining(g), step = Math.min(left, dt);
  g.t += step;
  g.phase += step * (17 + 23 * Math.exp(-5 * (g.t - g.last)));
  const drag = Math.exp(-DRAG * step);
  g.x += 64 * step + (g.vx - 64) * (1 - drag) / DRAG;
  g.vx = 64 + (g.vx - 64) * drag;
  g.h += step * (g.vy - GRAVITY * step / 2);
  g.vy -= GRAVITY * step;
  if (left <= dt) { g.h = 0; g.down = true; }
}
