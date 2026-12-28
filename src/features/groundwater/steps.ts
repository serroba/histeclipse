/**
 * The five steps groundwater is coloured by (#2081), the same for a trend and for a year's change:
 * risen a lot, risen, much the same, dropped, dropped a lot. The trend's are the makers' own.
 *
 * Pure.
 */

import type { GroundwaterView } from '../../data/groundwaterViews';

/** Metres each way where the second and the last step start: a year's trend, or since 2000. */
export const STEPS: Readonly<Record<GroundwaterView, readonly [number, number]>> = {
  trend: [0.1, 0.5],
  years: [1, 5],
};

/** The record's first and last years, and the one the others are measured against, as in the file. */
export const RECORD = { first: 1950, last: 2022, against: 2000 } as const;

/** From risen a lot to dropped a lot; the middle is grey, neither. */
export const COLOURS = ['#2f6fe0', '#7cc0f0', '#9a9a9a', '#f2a65a', '#c8451b'] as const;

/** A trend from fewer wells than this is drawn paler. */
export const FEW_WELLS = 5;

/** Which of the five steps `metres` deeper falls in: 0 has risen the most, 4 dropped the most. */
export function stepOf(metres: number, view: GroundwaterView): 0 | 1 | 2 | 3 | 4 {
  const [some, much] = STEPS[view];
  if (metres > much) return 4;
  if (metres > some) return 3;
  if (metres >= -some) return 2;
  return metres >= -much ? 1 : 0;
}
