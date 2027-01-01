export const FLARE_DATE = '2004-12-27T21:30:00Z';
export const LOCAL = 620;
export const DIRECT = 720;
export const MOON = 860;
export const ECHO = 1000;

export function secondsAt(tick: number): number {
  // Slow the last quarter-second before arrival to show the approaching front.
  if (tick < DIRECT) return ((tick - DIRECT) * 0.24) / (DIRECT - LOCAL);
  // Give the first contact at each body time to be seen, even on a small screen.
  const returning = tick >= MOON;
  const t = (tick - (returning ? MOON : DIRECT)) / (MOON - DIRECT);
  return (returning ? 1.4 : 0) + 1.4 * t * t * t * (10 + t * (6 * t - 15));
}

// Camera distance in Earth radii. Open up between the two close-ups so
// both bodies come into view during the outward and returning legs.
export function arrivalDistance(tick: number): number {
  const leg = secondsAt(Math.max(tick, LOCAL)) / secondsAt(MOON);
  if (leg < 0) return 7 + -leg * 155;
  const t = 1 - Math.abs(1 - leg);
  return (1 - t) * 7 + 1.9 * t + 510 * t * (1 - t);
}
