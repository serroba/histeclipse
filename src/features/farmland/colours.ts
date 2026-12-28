/**
 * The colours of farmland (#503): cropland in gold and grazing land in turquoise, brighter and
 * less clear where more of the land is used. Together, each square's colour is the mix of the two
 * by how much of it each takes, and its strength is what they take between them.
 *
 * Pure.
 */

import { LEVELS, levelOf } from '../../data/farmland';
import type { FarmlandView } from '../../data/farmlandViews';
import { colourAlong, type Rgba } from '../../util/colourScale';

type Use = Exclude<FarmlandView, 'both'>;

/** Red, green, blue and opacity, of 255, evenly along the square root of the share used. */
const RAMPS: Readonly<Record<Use, readonly Rgba[]>> = {
  cropland: [
    [120, 78, 22, 0],
    [176, 118, 30, 150],
    [226, 164, 44, 220],
    [255, 224, 120, 250],
  ],
  grazing: [
    [10, 84, 92, 0],
    [20, 124, 128, 150],
    [50, 176, 172, 220],
    [160, 240, 226, 250],
  ],
};

/** The colour where these steps, 0 to 63, of the land are cropped and grazed. */
function mixed(crops: number, grass: number): readonly number[] {
  const [cropped, grazed] = [(crops / LEVELS) ** 2, (grass / LEVELS) ** 2];
  const used = cropped + grazed;
  if (used === 0) return [0, 0, 0, 0];
  const along = Math.sqrt(Math.min(1, used));
  const [gold, teal] = [colourAlong(RAMPS.cropland, along), colourAlong(RAMPS.grazing, along)];
  return gold.map((part, at) => (part * cropped + (teal[at] ?? 0) * grazed) / used);
}

/** Colours a picture's bytes; the sea, and land with neither, is left clear. */
export function farmlandColours(
  view: FarmlandView,
): (packed: Uint8ClampedArray) => Uint8ClampedArray {
  const steps = LEVELS + 1;
  const table = new Uint8ClampedArray(steps * steps * 4);
  for (let crops = 0; crops < steps; crops += 1)
    for (let grass = 0; grass < steps; grass += 1)
      table.set(
        mixed(view === 'grazing' ? 0 : crops, view === 'cropland' ? 0 : grass),
        (crops * steps + grass) * 4,
      );
  return (packed) => {
    const made = new Uint8ClampedArray(packed.length);
    for (let at = 0; at < packed.length; at += 4) {
      const [crops, grass] = [levelOf(packed[at] ?? 0), levelOf(packed[at + 1] ?? 0)];
      if (crops === null || grass === null) continue;
      const from = (crops * steps + grass) * 4;
      made.set(table.subarray(from, from + 4), at);
    }
    return made;
  };
}

/** Each use's colours as CSS, from none of the land to all of it, for its bar. */
export const useStops: Readonly<Record<Use, readonly string[]>> = {
  cropland: cssOf(RAMPS.cropland),
  grazing: cssOf(RAMPS.grazing),
};

function cssOf(ramp: readonly Rgba[]): readonly string[] {
  return ramp.map(
    ([red, green, blue, opacity]) =>
      `rgb(${String(red)} ${String(green)} ${String(blue)} / ${(opacity / 255).toFixed(2)})`,
  );
}
