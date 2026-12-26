/**
 * The colours of the fish landed (#2081): one scale from dark red to near white, for the kilograms
 * a year from each square kilometre of sea. Areas differ in size by sixteen times, so their totals
 * would mostly say which is the widest.
 *
 * Pure.
 */

import { colourAlong, type Rgba } from '../../util/colourScale';

/** Kilograms drawn in the last colour, as is anything above it. */
export const TOP = 1000;

/**
 * Red, green, blue and opacity, of 1, along the scale. Nearly solid, as the polar seas are white
 * with ice: seen through a dark colour, the ice would pass for a large catch.
 */
const STOPS: readonly Rgba[] = [
  [52, 26, 40, 0.92],
  [112, 40, 56, 0.92],
  [186, 72, 72, 0.92],
  [238, 138, 112, 0.94],
  [255, 226, 206, 0.96],
];

/** The colour at `along` the scale, 0 to 1, as red, green, blue and opacity. */
export function scaleColour(along: number): Rgba {
  return colourAlong(STOPS, along);
}

/** The colour of an area: by the square root, so that the poorer ones keep steps of their own. */
export function landedColour(perKm: number): string {
  const [red, green, blue, opacity] = scaleColour(Math.sqrt(perKm / TOP));
  const whole = [red, green, blue].map((part) => String(Math.round(part))).join(' ');
  return `rgb(${whole} / ${opacity.toFixed(2)})`;
}
