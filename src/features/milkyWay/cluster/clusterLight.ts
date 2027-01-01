/**
 * How the cluster's stars are drawn: their colour from what Hubble measured through two filters,
 * and how strongly, so that they neither run into one white blot from far nor go dark among them.
 *
 * Pure.
 */

import type { ClusterStars } from '../../../data/clusterStars';
import { deepHeat } from '../starLight';

/**
 * A black body's colour between Hubble's two filters, 0.43 and 0.63 µm, is near enough
 * C / T − C / 10,000, set to nothing at 10,000 K as the magnitudes are: turned round, the
 * temperature. Our own rough conversion, for drawing only. Dust reddens them a little.
 */
const PER_KELVIN = 11_400;
const WHITE_AT = 10_000;

export function temperatureFromFilters(colour: number): number {
  const kelvin = PER_KELVIN / Math.max(0.1, colour + PER_KELVIN / WHITE_AT);
  return Math.min(30_000, Math.max(2500, kelvin));
}

/** Red, green and blue per star, a byte each; white where its colour was not measured. */
export function clusterColours({ count, colour }: ClusterStars): Uint8Array {
  const bytes = new Uint8Array(count * 3).fill(255);
  // The file has at most 256 colours: each is worked out once, not for every star.
  const known = new Map<number, readonly number[]>();
  for (let star = 0; star < count; star += 1) {
    const measured = colour[star] ?? Number.NaN;
    if (Number.isNaN(measured)) continue;
    let rgb = known.get(measured);
    if (rgb === undefined) {
      rgb = deepHeat(temperatureFromFilters(measured)).map((value) => Math.round(value * 255));
      known.set(measured, rgb);
    }
    bytes.set(rgb, star * 3);
  }
  return bytes;
}

/** How many of them may lie over each CSS px² with all of their light still drawn. */
const DEEPEST = 0.35;

/** How much of their light is drawn where the ball of them is `radius` CSS px on screen. */
export function exposure(count: number, radius: number): number {
  return Math.min(1, (DEEPEST * Math.PI * radius ** 2) / count);
}

/** Magnitudes brighter than life at the centre, where only faint stars are near. */
const DEEPEST_EXPOSURE = 4;

/** How much longer an exposure the view is drawn with, in magnitudes, the closer in the more. */
export function deeperFor(lightYears: number): number {
  const t = Math.min(1, Math.max(0, Math.log10(40 / lightYears) / Math.log10(40 / 0.7)));
  return DEEPEST_EXPOSURE * t * t * (3 - 2 * t);
}

/** How much of the fast stars shows in a view this wide: none until they draw apart. */
export function fastShown(lightYears: number): number {
  const t = Math.min(1, Math.max(0, Math.log10(4 / lightYears) / Math.log10(4 / 1.6)));
  return t * t * (3 - 2 * t);
}
