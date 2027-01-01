/**
 * How fast the cluster's stars move on screen. Their real motions are far too slow to see at any
 * one scale, so years pass by the thousand, more of them the wider the view, and the view says
 * how many. Each star goes straight on from where it was measured, as nobody has yet measured a
 * path that bends; only for as long as that is fair, then the same years again.
 *
 * Pure.
 */

/** Seconds the same years take to pass. */
export const LAP_SECONDS = 14;
/** The part of a lap at either end over which the stars fade, so the jump back is not seen. */
const SEAM = 0.08;
/** Years a second for each light-year the view is wide. */
const PER_LIGHT_YEAR = 40;
const SLOWEST = 15;
const FASTEST = 1000;

/** Years that pass each second in a view this wide. */
export function yearsPerSecond(lightYears: number): number {
  return Math.min(FASTEST, Math.max(SLOWEST, PER_LIGHT_YEAR * lightYears));
}

/** Years from when they were measured, before or after, at `phase` of a lap (0 to 1). */
export function yearsAt(phase: number, lightYears: number): number {
  return (phase - 0.5) * LAP_SECONDS * yearsPerSecond(lightYears);
}

/** How much of the moving stars shows at `phase`: all but at either end of a lap. */
export function seam(phase: number): number {
  const t = Math.min(1, Math.max(0, Math.min(phase, 1 - phase) / SEAM));
  return t * t * (3 - 2 * t);
}

/** In words, rounded: "1 second here is about 250 years". */
export function paceInWords(lightYears: number): string {
  const years = Number(yearsPerSecond(lightYears).toPrecision(1));
  return `1 second here is about ${years.toLocaleString('en-US')} years`;
}
