import type { WarmingLevel } from '../../data/warmingTypes';

interface RiseCm {
  readonly low: number;
  readonly median: number;
  readonly high: number;
}

// Fox-Kemper et al. (2021), IPCC AR6 WGI Table 9.10 and §9.6.3.4 (foxKemper2021).
// Global rise from 1995–2014 in cm, using the medium-confidence processes only.
const rise = {
  1.5: {
    2050: { low: 16, median: 18, high: 24 },
    2100: { low: 34, median: 44, high: 59 },
  },
  2: {
    2050: { low: 17, median: 20, high: 26 },
    2100: { low: 40, median: 51, high: 69 },
  },
  3: {
    2050: { low: 18, median: 21, high: 27 },
    2100: { low: 50, median: 61, high: 81 },
  },
  4: {
    2050: { low: 19, median: 22, high: 28 },
    2100: { low: 58, median: 70, high: 92 },
  },
} as const;

/**
 * Median and likely range at a fixed date. Paths are grouped by their 2081–2100
 * warming above 1850–1900, independent of when they first cross that level.
 */
export function warmingSeaLevel(degrees: WarmingLevel, year: 2050 | 2100): RiseCm {
  return rise[degrees][year];
}
