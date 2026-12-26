/**
 * The colours of the fertiliser on fields (#2081): one scale from dark green to near white, on
 * land dimmed so that the fields stand out. Each nutrient has its own top, as crops need several
 * times more nitrogen than phosphorus; the two maps' colours are not to be compared.
 *
 * Pure.
 */

import { byteOf } from '../../data/fertiliser';
import type { Nutrient } from '../../data/nutrients';

/** Kilograms a year on a hectare of fields drawn in the last colour, as is anything above it. */
export const TOP: Readonly<Record<Nutrient, number>> = { nitrogen: 400, phosphorus: 60 };

/** Red, green, blue and opacity, of 255, along the scale. */
const STOPS = [
  [36, 58, 34, 205],
  [66, 96, 40, 230],
  [126, 146, 46, 240],
  [208, 198, 74, 248],
  [255, 241, 196, 255],
] as const;
/** Land with none: dimmed to about half as bright, its shape still showing. */
const NONE = [16, 20, 28, 205] as const;

/** The colour at `along` the scale, 0 to 1: as the square root of the rate, as pictures keep it. */
export function scaleColour(along: number): readonly number[] {
  const at = Math.min(1, Math.max(0, along)) * (STOPS.length - 1);
  const [low, high] = [STOPS[Math.floor(at)] ?? STOPS[0], STOPS[Math.ceil(at)] ?? STOPS[4]];
  return low.map((part, i) =>
    Math.round(part + (at - Math.floor(at)) * ((high[i] ?? part) - part)),
  );
}

/** The byte drawn in the last colour, for `packedMaps`' bound. */
export function topByte(nutrient: Nutrient, most: number): number {
  return byteOf(TOP[nutrient], most);
}

/** A picture's bytes as colours, `top` and above in the last; the sea is left clear. */
export function fertiliserColours(packed: Uint8ClampedArray, top: number): Uint8ClampedArray {
  const table = Array.from({ length: 256 }, (_, byte) =>
    byte === 0 ? [0, 0, 0, 0] : byte === 1 ? NONE : scaleColour((byte - 1) / (top - 1)),
  );
  const made = new Uint8ClampedArray(packed.length);
  for (let at = 0; at < packed.length; at += 4) made.set(table[packed[at] ?? 0] ?? NONE, at);
  return made;
}
