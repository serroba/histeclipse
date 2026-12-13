import { describe, expect, it } from 'vitest';

import served from '../../public/data/figure-depths.json' with { type: 'json' };
import type { Fetch } from '../util/fetchJson';
import { depthTable, loadFigureDepths, placeStar } from './figureDepths';

const serve =
  (body: unknown): Fetch =>
  () =>
    Promise.resolve(Response.json(body));

describe('figure-depths.json', () => {
  it('gives the figures’ stars their distances, findable by either number', async () => {
    const file = await loadFigureDepths('/x', serve(served));
    expect(file.stars.length).toBeGreaterThan(1500);
    const depths = depthTable(file);
    // Sirius, HIP 32349 and HR 2491: 8.6 light-years, sure.
    const sirius = depths.byHip(32349);
    expect(sirius?.lightYears).toBeCloseTo(8.6, 1);
    expect(sirius?.certainty).toBe('sure');
    expect(depths.byHr(2491)?.hip).toBe(32349);
    // Rigel (HR 1713): far, and less sure.
    expect(depths.byHr(1713)?.lightYears).toBeGreaterThan(700);
    expect(depths.byHip(1)).toBeNull();
    expect(depths.byHr(1)).toBeNull();
  });

  it('is refused with a parallax of zero', async () => {
    await expect(
      loadFigureDepths('/x', serve({ ...served, stars: [[1, null, 0, 0, 5, 0, 1]] })),
    ).rejects.toThrow();
  });
});

describe('a figure’s star placed in space', () => {
  it('puts a well-measured star at one over its parallax, along its direction', () => {
    // 100 mas, a hundredth its error: 32.6 light-years, along x.
    const star = placeStar([1, null, 0, 0, 3, 100, 1]);
    expect(star?.certainty).toBe('sure');
    expect(star?.lightYears).toBeCloseTo(32.6156, 3);
    expect(star?.position[0]).toBeCloseTo(32.6156, 3);
    expect(star?.position[1]).toBeCloseTo(0, 6);
    expect(star?.range[0]).toBeLessThan(32.6156);
    expect(star?.range[1]).toBeGreaterThan(32.6156);
  });

  it('calls a parallax three times its error rough, and keeps its range', () => {
    const star = placeStar([1, null, 90, 0, 3, 3, 1]);
    expect(star?.certainty).toBe('rough');
    expect(star?.lightYears).toBeCloseTo(1087.19, 1);
    expect(star?.position[1]).toBeCloseTo(1087.19, 1);
    expect(star?.range[0]).toBeCloseTo(815.39, 1);
    expect(star?.range[1]).toBeCloseTo(1630.78, 1);
  });

  it('gives only the least distance a parallax hardly above its error allows', () => {
    // 1 mas ± 2: at least 1000/(1 + 4) parsecs; no far end.
    const star = placeStar([1, null, 0, 90, 3, 1, 2]);
    expect(star?.certainty).toBe('least');
    expect(star?.lightYears).toBeCloseTo(652.31, 1);
    expect(star?.position[2]).toBeCloseTo(652.31, 1);
    expect(star?.range[1]).toBeNull();
    // Without an error given, as unsure as can be.
    expect(placeStar([1, null, 0, 0, 3, 10, null])?.certainty).toBe('least');
  });

  it('places nothing without a parallax', () => {
    expect(placeStar([1, null, 0, 0, 3, null, null])).toBeNull();
  });
});
