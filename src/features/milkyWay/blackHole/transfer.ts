/**
 * A0620−00, in the frame turning with the two bodies. Units are their separation, their
 * combined mass and the time to turn one radian. The hole is at (0,0), the star at (1,0).
 * x points to the star, y along its orbit. The balance point between them is the tip of
 * the star's Roche lobe. Both the surface and the departing gas use this same potential.
 */
export interface Transfer {
  readonly fraction: number;
  readonly tip: number;
  readonly surface: number;
  /** Equally spaced along the stream, from the tip to the rim. */
  readonly path: Float32Array;
}

export const SEGMENTS = 16;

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

/** A ballistic stream. Start with a small inward speed, then integrate gravity, centrifugal
 * and Coriolis acceleration in the rotating frame. Stop at first contact with the disc. */
function stream(mu: number, tip: number, rim: number): Float32Array {
  const dt = 0.0005;
  let x = tip,
    y = 0,
    vx = -0.01,
    vy = 0,
    length = 0;
  const track = [{ x, y, length }];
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
    track.push({ x, y, length });
    if (next <= rim) break;
  }
  const path = new Float32Array((SEGMENTS + 1) * 2);
  let index = 0;
  for (let i = 0; i <= SEGMENTS; i++) {
    const distance = length * (i / SEGMENTS);
    while (index < track.length - 2 && (track[index + 1]?.length ?? 0) < distance) index++;
    const p = track[index],
      q = track[index + 1];
    if (!p || !q) throw new Error('Incomplete gas stream');
    const t = (distance - p.length) / (q.length - p.length);
    path.set([p.x + t * (q.x - p.x), p.y + t * (q.y - p.y)], 2 * i);
  }
  return path;
}

export function transfer(fraction: number, rim: number): Transfer {
  const tip = balance(fraction);
  return {
    fraction,
    tip,
    surface: (1 - fraction) / tip + fraction / (1 - tip) + 0.5 * (tip - fraction) ** 2,
    path: stream(fraction, tip, rim),
  };
}
