import { rocheLobe } from '../../../astro/blackHoleOrbits';

/**
 * Overflow, in the frame turning with the two bodies. Units are their separation, their
 * combined mass and the time to turn one radian. The hole is at (0,0), the star at (1,0).
 * x points to the star, y along its orbit. The balance point between them is the tip of
 * the star's Roche lobe. Both the surface and the departing gas use this same potential.
 */
export interface Transfer {
  readonly fraction: number;
  /** Speed just before contact, relative to the rotating frame, in units of orbital speed. */
  readonly impact: number;
  readonly rim: number;
  readonly tip: number;
  readonly surface: number;
  /** The star's pull at its surface, were it a ball as big: what its own is measured against. */
  readonly pull: number;
  /** How fast the disc's rim goes round, by Kepler's third law. The frame itself turns at 1. */
  readonly pace: number;
  /** Equally spaced along the stream, from the tip to the rim. */
  readonly path: Float32Array;
  /** When the gas gets to each point of the path, from leaving the tip. */
  readonly when: Float32Array;
}

export const SEGMENTS = 16;
/** Assumed speed at the neck in units of the relative orbital speed. */
export const LAUNCH = 0.01;

/** Half the width of the neck the gas leaves by. A star that feeds the hole brims over its limit
 * by a little, so its tip opens into a smooth neck, about twice as wide as the distance sound
 * goes in the gas as the pair turns one radian. */
export const NECK = 0.02;

function balance(mu: number): number {
  let low = 0;
  let high = 1;
  for (let i = 0; i < 48; i++) {
    const x = (low + high) / 2;
    const pull = x - mu - (1 - mu) / x ** 2 + mu / (1 - x) ** 2;
    if (pull < 0) low = x;
    else high = x;
  }
  return (low + high) / 2;
}

/** A ballistic stream. Start with a small inward speed, about that of sound in the gas, then
 * integrate gravity, centrifugal and Coriolis acceleration in the rotating frame. Stop at first
 * contact with the disc. */
function stream(
  mu: number,
  tip: number,
  rim: number,
): Pick<Transfer, 'path' | 'when' | 'impact'> | null {
  const dt = 0.0005;
  let x = tip,
    y = 0,
    vx = -LAUNCH,
    vy = 0,
    length = 0,
    since = 0;
  const track = [{ x, y, length, since }];
  for (let step = 0; step < 6000; step++) {
    const a = (1 - mu) / Math.hypot(x, y) ** 3;
    const b = mu / Math.hypot(x - 1, y) ** 3;
    const ax = x - mu - x * a - (x - 1) * b + 2 * vy;
    const ay = y * (1 - a - b) - 2 * vx;
    vx += dt * ax;
    vy += dt * ay;
    const r = Math.hypot(x, y);
    const next = Math.hypot(x + vx * dt, y + vy * dt);
    const time = next > rim ? dt : (dt * (r - rim)) / (r - next);
    x += time * vx;
    y += time * vy;
    length += time * Math.hypot(vx, vy);
    since += time;
    track.push({ x, y, length, since });
    if (next <= rim) break;
  }
  // A stream that misses the disc cannot be drawn as if it hit the rim.
  if (Math.abs(Math.hypot(x, y) - rim) > 1e-6) return null;
  const path = new Float32Array((SEGMENTS + 1) * 2);
  const when = new Float32Array(SEGMENTS + 1);
  let index = 0;
  for (let i = 0; i <= SEGMENTS; i++) {
    const distance = length * (i / SEGMENTS);
    while (index < track.length - 2 && (track[index + 1]?.length ?? 0) < distance) index++;
    const p = track[index],
      q = track[index + 1];
    if (!p || !q) throw new Error('Incomplete gas stream');
    const t = (distance - p.length) / (q.length - p.length);
    path.set([p.x + t * (q.x - p.x), p.y + t * (q.y - p.y)], 2 * i);
    when[i] = p.since + t * (q.since - p.since);
  }
  return { path, when, impact: Math.hypot(vx, vy) };
}

export function transfer(fraction: number, rim: number): Transfer | null {
  if (!(fraction > 0 && fraction < 1)) return null;
  const tip = balance(fraction);
  if (!(rim > 0 && rim < tip)) return null;
  const flow = stream(fraction, tip, rim);
  if (!flow) return null;
  // How fast the pull towards the axis grows with distance from it, at the tip.
  const squeeze = (1 - fraction) / tip ** 3 + fraction / (1 - tip) ** 3;
  return {
    fraction,
    rim,
    tip,
    surface:
      (1 - fraction) / tip +
      fraction / (1 - tip) +
      0.5 * (tip - fraction) ** 2 -
      0.5 * squeeze * NECK ** 2,
    pull: fraction / rocheLobe(fraction / (1 - fraction)) ** 2,
    pace: Math.sqrt((1 - fraction) / rim ** 3),
    ...flow,
  };
}
