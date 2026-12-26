/**
 * The colours of built-up land (#2349): one scale from dark red to near white, over the whole
 * globe dimmed, so that a town of a few hundredths of its square still shows.
 *
 * Pure.
 */

import { FULL } from '../../data/builtUp';
import { colourAlong, type Rgba } from '../../util/colourScale';

/** Laid over the whole globe first: land and sea keep their shapes, a good deal darker. */
export const GROUND = 'rgba(8, 12, 22, 0.62)';

/** Red, green, blue and opacity, of 255, along the scale. */
const STOPS: readonly Rgba[] = [
  [140, 40, 52, 10],
  [196, 56, 54, 175],
  [240, 116, 70, 245],
  [252, 184, 120, 255],
  [255, 244, 224, 255],
];

/** The colour at `along` the scale, 0 to 1: as the square root of the share, as pictures keep it. */
export function scaleColour(along: number): readonly number[] {
  return colourAlong(STOPS, along).map(Math.round);
}

/** Each byte's colour, a whole pixel at a time; ground with nothing built is left clear. */
function palette(): Uint32Array {
  const made = new Uint8ClampedArray(256 * 4);
  for (let byte = 1; byte < 256; byte += 1) made.set(scaleColour(byte / FULL), byte * 4);
  return new Uint32Array(made.buffer);
}

let kept: Uint32Array | null = null;

/** A picture's bytes as colours. */
export function builtColours(packed: Uint8ClampedArray): Uint8ClampedArray {
  kept ??= palette();
  // Five million pixels a map: whole ones are written, to keep a phone's frame short.
  const made = new Uint32Array(packed.length / 4);
  for (let at = 0; at < made.length; at += 1) made[at] = kept[packed[at * 4] ?? 0] ?? 0;
  return new Uint8ClampedArray(made.buffer);
}
