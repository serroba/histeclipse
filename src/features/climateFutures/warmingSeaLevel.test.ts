import { expect, it } from 'vitest';
import { WARMING_LEVELS } from '../../data/warmingTypes';
import { warmingSeaLevel } from './warmingSeaLevel';

it('compares the same four end-of-century warming groups at each assessment date in cm', () => {
  const medians = (year: 2050 | 2100) =>
    WARMING_LEVELS.map((degrees) => warmingSeaLevel(degrees, year).median);
  expect(medians(2050)).toEqual([18, 20, 21, 22]);
  expect(medians(2100)).toEqual([44, 51, 61, 70]);
});

it('keeps the likely range for each date with its own median', () => {
  expect(warmingSeaLevel(2, 2050)).toEqual({ low: 17, median: 20, high: 26 });
  expect(warmingSeaLevel(2, 2100)).toEqual({ low: 40, median: 51, high: 69 });
  for (const degrees of WARMING_LEVELS) {
    for (const year of [2050, 2100] as const) {
      const { low, median, high } = warmingSeaLevel(degrees, year);
      expect(low).toBeLessThan(median);
      expect(high).toBeGreaterThan(median);
    }
  }
});
