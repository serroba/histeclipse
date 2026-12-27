/**
 * The colours of the haze (#507). Clean air is left clear, so that the Earth shows through, and
 * haze covers it as it thickens, from pale dust to dark red. A change is blue where the air has
 * cleared and pink where it is hazier, and dark where it is not clear which.
 *
 * Pure.
 */

import { CLEAR, valueOf, type Scale } from '../../data/degreeMaps';
import type { HazeView } from '../../data/hazeViews';
import { colourAlong, type Rgba } from '../../util/colourScale';

/** What the first and the last colour stand for; what lies beyond takes the colour of that end. */
export const ENDS: Readonly<Record<HazeView, readonly [number, number]>> = {
  average: [0, 0.8],
  years: [0, 0.8],
  change: [-0.1, 0.1],
};

/** Red, green, blue and opacity, of 255, along each scale. */
const HAZE: readonly Rgba[] = [
  [250, 232, 196, 0],
  [250, 222, 164, 66],
  [240, 164, 78, 176],
  [192, 84, 44, 222],
  [104, 30, 40, 240],
];
const CHANGE: readonly Rgba[] = [
  [64, 190, 240, 240],
  [96, 168, 208, 190],
  [128, 128, 140, 120],
  [184, 96, 180, 190],
  [226, 78, 190, 240],
];
const STOPS = { average: HAZE, years: HAZE, change: CHANGE };
/** Where the years do not agree on a change: a dark that dims the Earth. */
const NOT_CLEAR = [34, 38, 46, 150];

/** The colour at `along` a view's scale, 0 to 1. */
const colourOf = (view: HazeView, along: number): readonly number[] =>
  colourAlong(STOPS[view], along).map(Math.round);

/** Colours a picture's bytes; what is unknown is left clear. */
export function hazeColours(
  view: HazeView,
  scale: Scale,
): (packed: Uint8ClampedArray) => Uint8ClampedArray {
  const [from, to] = ENDS[view];
  const table = Array.from({ length: 256 }, (_, byte) =>
    byte === 0 ? [0, 0, 0, 0] : colourOf(view, (valueOf(byte, scale) - from) / (to - from)),
  );
  return (packed) => {
    const made = new Uint8ClampedArray(packed.length);
    for (let at = 0; at < packed.length; at += 4) {
      const byte = packed[at] ?? 0;
      const told = view !== 'change' || byte === 0 || packed[at + 1] === CLEAR;
      made.set(told ? (table[byte] ?? []) : NOT_CLEAR, at);
    }
    return made;
  };
}

/** A view's scale as evenly spaced CSS colours, for its bar. */
export function scaleStops(view: HazeView): readonly string[] {
  return STOPS[view].map(
    ([red, green, blue, opacity]) =>
      `rgb(${[red, green, blue].join(' ')} / ${(opacity / 255).toFixed(2)})`,
  );
}
