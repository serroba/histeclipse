import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { loadCarbonBudget } from './carbonBudget';

const years = await loadCarbonBudget('/data/carbon-budget/global.json', (url) =>
  Promise.resolve(new Response(readFileSync(`public${url}`, 'utf8'))),
);
const of = (year: number) => years.find((each) => each.year === year);

describe('the global carbon budget (#535)', () => {
  it('Given the served file, Then a year each from 1850, the last one projected', () => {
    expect([years[0]?.year, years.at(-1)?.year]).toEqual([1850, 2026]);
    expect(years.filter(({ projected }) => projected).map(({ year }) => year)).toEqual([2026]);
  });

  it('Given a year, Then its carbon is told as CO₂, and what is left over is the source’s imbalance', () => {
    expect(of(2023)?.terms.fossil.gt).toBeCloseTo(10.41 * 3.664);
    expect(of(2023)?.emitted).toBeCloseTo((10.41 + 1.206) * 3.664);
    expect(of(2023)?.unplaced).toBeCloseTo(0.9113 * 3.664, 1);
    expect(of(2024)?.unplaced).toBeCloseTo(-1.826 * 3.664, 1);
  });

  it('Given an error, Then only from the year the source gives it, and never for cement', () => {
    expect(of(2023)?.terms.fossil.error).toBeCloseTo(10.41 * 0.05 * 3.664);
    expect(of(1958)?.terms.fossil.error).toBeNull();
    expect(of(1959)?.terms.ocean.error).toBeCloseTo(0.6 * 3.664);
    expect(of(1979)?.terms.atmosphere.error).toBeNull();
    expect(of(1980)?.terms.atmosphere.error).toBeCloseTo(0.2 * 3.664);
    expect(of(2023)?.terms.cement.error).toBeNull();
  });
});
