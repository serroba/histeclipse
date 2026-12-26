/**
 * How far the sea could have reached in a past warm period (#2328): the range its source gives,
 * the two colours the globe tells its ends by, and what is said of them. A range, never one coast:
 * and today's land under a higher sea, not a map of the coast as it was.
 */

import { SEA_CITED, type WarmPeriod } from './warmPast';

export const WARM_SEAS = ['off', 'range'] as const;
export type WarmSea = (typeof WARM_SEAS)[number];

/** Dark where even the range's low end covers the land, light where only its high end does. */
export const SEA_RANGE_COLOURS = { low: '#0b2a6b', high: '#5cc8d7' } as const;

export interface SeaRange {
  /** Metres above today's sea level. */
  readonly low: number;
  readonly high: number;
  /** The source's citation. */
  readonly cited: string;
}

/** The range of a period, by the source that gives one; null where none does. */
export function seaRange({ seaLevel }: WarmPeriod): SeaRange | null {
  for (const { source, low, high } of seaLevel) {
    if (low !== undefined && high !== undefined) {
      return { low, high, cited: SEA_CITED[source] ?? source };
    }
  }
  return null;
}

/** What each period's range is of, and who sees it otherwise. */
const CAVEATS: Readonly<Record<string, string>> = {
  lig127k:
    'This is the highest the sea stood in the whole period, not its level at this moment. The curve the coasts here follow otherwise ([Bintanja & van de Wal 2008](bintanja)) is still about 15 m below today’s sea 127,000 years ago, and peaks about 3 m above it 3,000 years later.',
  mpwp: 'Not everyone gives a range: [Dutton et al. 2015](dutton2015) say no precise peak can be given yet, because slow movements of the mantle have since raised and lowered coasts by tens of metres.',
};

/** What the colours leave out, with citations. */
export function seaRangeText(period: WarmPeriod, { cited }: SeaRange): string {
  return [
    `Range: ${cited}.`,
    CAVEATS[period.id] ?? '',
    'The coast outlined is today’s, and the land is as it lies today, coloured where the ocean has a way in: how the ground has risen or sunk since is left out. Heights are to the metre, one every 11 km or so, so read it for whole regions, not for a town. An analogue, not a forecast or a flood map.',
  ]
    .filter(Boolean)
    .join(' ');
}
