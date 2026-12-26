/**
 * The colours of the sea's acidity (#504): for each map, paler and warmer is more acid. That is
 * more change, a lower pH, and less aragonite saturation, so the last two scales run downwards.
 *
 * Pure.
 */

import type { AcidityMap } from '../../data/acidityMaps';
import { CHANNEL, valueOf, type AcidityScales } from '../../data/oceanAcidity';
import { colourAlong, type Rgba } from '../../util/colourScale';

/** What the first and the last colour stand for; what lies beyond takes the colour of that end. */
export const ENDS: Readonly<Record<AcidityMap, readonly [number, number]>> = {
  change: [-10, 30],
  ph: [8.2, 7.9],
  aragonite: [5, 1],
};

/**
 * Red, green, blue and opacity, of 255, along each scale. Nearly solid, as the polar seas are
 * white with ice, which seen through a dark colour would pass for a pale one.
 */
const STOPS: readonly Rgba[] = [
  [38, 120, 142, 235],
  [30, 44, 92, 235],
  [122, 44, 120, 238],
  [226, 92, 78, 242],
  [255, 226, 150, 248],
];

/** The colour at `along` a scale, 0 to 1. */
export function scaleColour(along: number): readonly number[] {
  return colourAlong(STOPS, along).map(Math.round);
}

/** Colours a picture's bytes by one of its maps; land and what is unknown are left clear. */
export function acidityColours(
  map: AcidityMap,
  scales: AcidityScales,
): (packed: Uint8ClampedArray) => Uint8ClampedArray {
  const [from, to] = ENDS[map];
  const table = Array.from({ length: 256 }, (_, byte) =>
    byte === 0 ? [0, 0, 0, 0] : scaleColour((valueOf(byte, scales[map]) - from) / (to - from)),
  );
  return (packed) => {
    const made = new Uint8ClampedArray(packed.length);
    for (let at = 0; at < packed.length; at += 4)
      made.set(table[packed[at + CHANNEL[map]] ?? 0] ?? [], at);
    return made;
  };
}
