import * as v from 'valibot';
import { expect, it } from 'vitest';
import boundaries from '../../public/data/climate-regions/index.json';
import index from '../../public/data/rain-deficits/index.json';
import { RainDeficitsSchema } from './rainDeficits';

it('pairs the full Atlas with valid event distributions and preserves opposite changes', () => {
  const { regions, source } = v.parse(RainDeficitsSchema, index);
  expect(source).toBe(boundaries.source);
  expect(Object.keys(regions)).toEqual(boundaries.regions.map((r) => r.id));
  for (const rows of Object.values(regions)) {
    for (const [rate, duration, deficit] of rows) {
      for (const sample of [rate, duration, deficit]) {
        if (!sample) continue;
        const [mid, lo, hi] = sample;
        expect(lo <= mid && mid <= hi).toBe(true);
      }
      if (duration) expect(duration[1]).toBeGreaterThanOrEqual(2);
    }
  }
  expect(
    [index.regions.MED, index.regions.SAS].map((rows) => [rows[0]?.[0], rows[16]?.[0]]),
  ).toEqual([
    [
      [4.5, 3, 5.5],
      [14.5, 11.7, 16.9],
    ],
    [
      [4.5, 3.5, 5.5],
      [3.5, 0.5, 5.9],
    ],
  ]);
});
