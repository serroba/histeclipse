/**
 * The colours of forest loss (#503). Forest that stands is a dark green, and goes through yellow
 * to red as more of it is lost; where there was little forest the Earth shows through. Each cause
 * has a colour of its own, fainter where it leads by less.
 *
 * Pure.
 */

import { CAUSES, causeOf, leadOf, shareOf, type Cause } from '../../data/forestLoss';
import type { ForestView } from '../../data/forestLossViews';
import { colourAlong, type Rgba } from '../../util/colourScale';

/** The share lost that takes the last colour, as does all beyond it: in all, and in one year. */
export const MOST = { lost: 0.5, years: 0.04 } as const;
type Share = keyof typeof MOST;

/** Red, green, blue and opacity, of 255, evenly along a scale. */
const LOSS: readonly Rgba[] = [
  [22, 84, 58, 175],
  [150, 160, 60, 205],
  [240, 190, 70, 225],
  [226, 104, 44, 240],
  [150, 24, 44, 250],
];

export const CAUSE_COLOURS: Readonly<Record<Cause, readonly [number, number, number]>> = {
  farming: [240, 196, 66],
  mining: [214, 120, 232],
  shifting: [160, 104, 52],
  logging: [84, 190, 120],
  wildfire: [232, 80, 48],
  building: [226, 226, 236],
  other: [84, 160, 236],
};

/** The colour of a share lost. */
const lossColour = (view: Share, share: number): readonly number[] =>
  colourAlong(LOSS, share / MOST[view]).map(Math.round);

const NONE = [0, 0, 0, 0];
/** How opaque a cause is where it barely leads, and what is added where it is the only one. */
const FAINT = 110;
const FIRM = 130;

/** Colours a picture's bytes; what is unknown is left clear. */
export function forestColours(view: ForestView): (packed: Uint8ClampedArray) => Uint8ClampedArray {
  const table = Array.from({ length: 256 }, (_, byte) => {
    if (view === 'cause') {
      const cause = causeOf(byte);
      return cause === null ? NONE : CAUSE_COLOURS[cause];
    }
    const share = shareOf(byte);
    return share === null ? NONE : lossColour(view, share);
  });
  return (packed) => {
    const made = new Uint8ClampedArray(packed.length);
    for (let at = 0; at < packed.length; at += 4) {
      const colour = table[packed[at] ?? 0] ?? NONE;
      made.set(colour, at);
      if (colour.length === 3) made[at + 3] = FAINT + FIRM * leadOf(packed[at + 1] ?? 0);
    }
    return made;
  };
}

const css = (colour: readonly number[]): string => `rgb(${colour.slice(0, 3).join(' ')})`;

/** The scale of loss as evenly spaced CSS colours, for its bar. */
export const lossStops: readonly string[] = LOSS.map(css);

/** Each cause's colour, for its swatch. */
export const causeSwatches: readonly (readonly [Cause, string])[] = CAUSES.map((cause) => [
  cause,
  css(CAUSE_COLOURS[cause]),
]);
