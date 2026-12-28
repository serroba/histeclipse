/**
 * The colours of the land's water (#506), rain's own: brown is less, blue-green more, and a trend
 * that is not clear is sunk into the dark.
 *
 * Pure.
 */

import { CLEAR, valueOf } from '../../data/degreeMaps';
import type { LandWaterScale } from '../../data/landWater';
import type { LandWaterView } from '../../data/landWaterViews';
import { shadedTrendColours, WATER_SCALE } from '../../data/trendColours';

/** Centimetres each way where the colours stop: a year in the trend, or against the average. */
export const BOUNDS: Readonly<Record<LandWaterView, number>> = { trend: 2, years: 20 };

/** A value as `trendColours.ts` packs one: its byte, whether it is clear, and that it is known. */
function repacked(value: number, clear: boolean, bound: number): readonly number[] {
  const along = Math.min(1, Math.max(0, (value / bound + 1) / 2));
  return [Math.round(along * 255), 0, clear ? 255 : 0, 255];
}

/** Colours a picture's bytes; sea and what is unknown are left clear. */
export function waterColours(
  view: LandWaterView,
  scale: LandWaterScale,
): (packed: Uint8ClampedArray) => Uint8ClampedArray {
  return (packed) => {
    const made = new Uint8ClampedArray(packed.length);
    for (let at = 0; at < packed.length; at += 4) {
      const byte = packed[at] ?? 0;
      if (byte === 0) continue;
      const clear = view === 'years' || packed[at + 1] === CLEAR;
      made.set(repacked(valueOf(byte, scale), clear, BOUNDS[view]), at);
    }
    return shadedTrendColours(made, BOUNDS[view], WATER_SCALE);
  };
}

/** The clear colour at each `along` the scale, from −1, the least, to 1, the most. */
export function scaleColours(along: readonly number[]): readonly string[] {
  const bytes = shadedTrendColours(
    new Uint8ClampedArray(along.flatMap((each) => [...repacked(each, true, 1)])),
    1,
    WATER_SCALE,
  );
  return along.map((_, at) => `rgb(${bytes.slice(at * 4, at * 4 + 3).join(' ')})`);
}
