/**
 * The colours of the fish landed (#2081): one scale from dark red to near white, for the kilograms
 * a year from each square kilometre of sea. Areas differ in size by sixteen times, so their totals
 * would mostly say which is the widest.
 *
 * Pure.
 */

/** Kilograms drawn in the last colour, as is anything above it. */
export const TOP = 1000;

/**
 * Red, green, blue and opacity, of 1, along the scale. Nearly solid, as the polar seas are white
 * with ice: seen through a dark colour, the ice would pass for a large catch.
 */
const STOPS = [
  [52, 26, 40, 0.92],
  [112, 40, 56, 0.92],
  [186, 72, 72, 0.92],
  [238, 138, 112, 0.94],
  [255, 226, 206, 0.96],
] as const;

/** The colour at `along` the scale, 0 to 1, as red, green, blue and opacity. */
export function scaleColour(along: number): readonly number[] {
  const at = Math.min(1, Math.max(0, along)) * (STOPS.length - 1);
  const [low, high] = [STOPS[Math.floor(at)] ?? STOPS[0], STOPS[Math.ceil(at)] ?? STOPS[4]];
  return low.map((part, i) => part + (at - Math.floor(at)) * ((high[i] ?? part) - part));
}

/** The colour of an area: by the square root, so that the poorer ones keep steps of their own. */
export function landedColour(perKm: number): string {
  const [red = 0, green = 0, blue = 0, opacity = 1] = scaleColour(Math.sqrt(perKm / TOP));
  const whole = [red, green, blue].map((part) => String(Math.round(part))).join(' ');
  return `rgb(${whole} / ${opacity.toFixed(2)})`;
}
