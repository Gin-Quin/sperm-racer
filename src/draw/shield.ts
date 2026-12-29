// The shield of a racer: a thick bubble around it, which shatters when it takes a hit.
import type { Racer } from '../race';
import { INK, sprite, type C2 } from './ink';
import { shieldIcon } from './things';

/** Radius of the bubble, clear of the body, and how long it takes to blow up and to shatter. */
const R = 38, GROW = 0.32, BREAK = 0.6, SHARDS = 9;
/** When each bubble came, and when it burst. Read off the racer itself: the shields of friends, known only by their state, break the same way. */
interface Life { on: boolean; at: number; seen: number }
const lives = new WeakMap<Racer, Life>();

/** Draws the bubble, or what is left of it, around (0,0). */
export function shield(c: C2, r: Racer, t: number, boil: number) {
  let l = lives.get(r); if (!l) lives.set(r, (l = { on: r.shield, at: -9, seen: t }));
  if (l.on !== r.shield) { l.on = r.shield; l.at = t - l.seen < 0.3 ? t : -9; } // nothing to show for what happened out of sight
  l.seen = t; const age = t - l.at;
  if (l.on) bubble(c, t, age, boil); else if (age < BREAK) shatter(c, age / BREAK, boil);
}

function bubble(c: C2, t: number, age: number, boil: number) {
  const q = Math.min(1, age / GROW), pop = q < 1 ? 1 + 2.7 * (q - 1) ** 3 + 1.7 * (q - 1) ** 2 : 1, s = pop * (1 + Math.sin(t * 5) * 0.025), w = Math.sin(t * 7) * 0.02;
  c.save(); c.scale(s * (1 + w), s * (1 - w));
  sprite(c, 'bubbled', 96, 96, boil, (p, x) => {
    const g = x.createRadialGradient(0, 0, R * 0.45, 0, 0, R); g.addColorStop(0, 'rgba(120,225,255,.12)'); g.addColorStop(1, 'rgba(70,200,250,.7)');
    x.fillStyle = g; x.beginPath(); x.arc(0, 0, R, 0, 7); x.fill();
    p.blob(0, 0, R, R, { s: INK, lw: 9, w: 0.012, n: 14 }); p.blob(0, 0, R, R, { s: '#5fe0ff', lw: 5, w: 0.012, n: 14 });
  }, 1.3);
  // Two glints run around it.
  c.lineCap = 'round'; c.strokeStyle = '#fff'; for (const [o, len, lw] of [[0, 0.75, 4.5], [Math.PI, 0.35, 3.5]]) { const a = t * 2.2 + o; c.lineWidth = lw; c.beginPath(); c.arc(0, 0, R - 0.5, a, a + len); c.stroke(); }
  c.restore();
  c.save(); c.translate(R * 0.74 * pop, R * 0.74 * pop); c.scale(pop * 0.62, pop * 0.62); sprite(c, 'shieldbadge', 44, 48, boil, (p) => shieldIcon(p, 1), 1.2); c.restore();
}

/** A white flash, a ring that runs away, pieces of the bubble spinning off, and the badge split in two. */
function shatter(c: C2, q: number, boil: number) {
  const out = 1 - (1 - q) ** 3, fade = Math.min(1, (1 - q) * 2.2);
  c.save(); c.lineCap = c.lineJoin = 'round';
  if (q < 0.3) { c.globalAlpha = 1 - q / 0.3; c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, R * (1 + q * 1.2), 0, 7); c.fill(); }
  c.globalAlpha = (1 - q) * 0.9; c.strokeStyle = '#bdf3ff'; c.lineWidth = 9 * (1 - q) + 1; c.beginPath(); c.arc(0, 0, R * (1 + out * 1.25), 0, 7); c.stroke();
  c.globalAlpha = fade;
  for (let i = 0; i < SHARDS; i++) {
    const a = (i / SHARDS) * Math.PI * 2 + (i % 3) * 0.13, d = R * (0.85 + out * (0.95 + (i % 3) * 0.3)), z = (1 - q * 0.5) * (i % 2 ? 0.85 : 1.1);
    c.save(); c.translate(Math.cos(a) * d, Math.sin(a) * d + q * q * 16); c.rotate(a + out * (i % 2 ? 3.4 : -2.8)); c.scale(z, z);
    c.beginPath(); c.moveTo(-5, -11); c.quadraticCurveTo(8, 0, -5, 11); c.lineTo(-9, 1); c.closePath(); c.strokeStyle = INK; c.lineWidth = 5; c.stroke(); c.fillStyle = i % 3 ? '#5fe0ff' : '#e9fbff'; c.fill(); c.restore();
  }
  for (const s of [-1, 1]) {
    c.save(); c.translate(s * (3 + out * 24), -R * 1.25 * out + q * q * 26); c.rotate(s * out * 0.55); c.scale(1.2, 1.2);
    c.beginPath(); c.moveTo(0, -26); c.lineTo(s * 3, -8); c.lineTo(-s * 3, 0); c.lineTo(s * 3, 8); c.lineTo(0, 26); c.lineTo(s * 26, 26); c.lineTo(s * 26, -26); c.closePath(); c.clip();
    sprite(c, 'shieldbadge', 44, 48, boil, (p) => shieldIcon(p, 1), 1.2); c.restore();
  }
  c.restore();
}
