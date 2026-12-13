import { describe, expect, it } from 'vitest';

import served from '../../public/data/nearby-stars.json' with { type: 'json' };
import type { Fetch } from '../util/fetchJson';
import { absoluteMagnitude, loadNearbyStars, starPoints } from './nearbyStars';

const serve =
  (body: unknown): Fetch =>
  () =>
    Promise.resolve(Response.json(body));

describe('nearby-stars.json', () => {
  it('gives the Hipparcos stars with good parallaxes, brightest first', async () => {
    const stars = await loadNearbyStars('/x', serve(served));
    expect(stars.stars.length).toBeGreaterThan(40_000);
    expect(stars.minParallaxOverError).toBe(5);
    const magnitudes = stars.stars.map((row) => row[3]);
    expect(magnitudes.slice(0, 50)).toEqual([...magnitudes.slice(0, 50)].sort((a, b) => a - b));
    // Sirius first: about 8.6 light-years away.
    const [, , parallax, vmag] = stars.stars[0] ?? [];
    expect(vmag).toBeCloseTo(-1.44, 1);
    expect(3261.56 / (parallax ?? 1)).toBeCloseTo(8.6, 1);
  });

  it('is refused with a star off the sky', async () => {
    await expect(
      loadNearbyStars('/x', serve({ ...served, stars: [[400, 0, 10, 5, 0.6]] })),
    ).rejects.toThrow();
  });
});

describe('the stars ready to draw', () => {
  it('places each by its direction and parallax, with its brightness at 10 parsecs', async () => {
    const file = await loadNearbyStars('/x', serve(served));
    const points = starPoints(
      {
        ...file,
        stars: [
          [0, 0, 100, 5, 0.65],
          [90, 0, 10, 3, null],
          [0, 90, 1000, 1, -0.3],
        ],
      },
      // A stand-in colour: bluer the smaller the index, white without one.
      (bv) => (bv === null ? [1, 1, 1] : [0.5 + bv / 2, 0.8, 1 - bv / 2]),
    );
    expect(points.count).toBe(3);
    const at = (k: number) => [...points.positions.slice(k * 3, k * 3 + 3)];
    // 100 mas: 10 parsecs, 32.6 light-years, along x.
    expect(at(0)[0]).toBeCloseTo(32.6156, 3);
    expect(at(1)[1]).toBeCloseTo(326.156, 2);
    expect(at(2)[2]).toBeCloseTo(3.26156, 4);
    expect(points.absolute[0]).toBeCloseTo(5, 5);
    // A star without a colour index is drawn white.
    expect([...points.colours.slice(3, 6)]).toEqual([1, 1, 1]);
    // A hot one bluer than red.
    expect(points.colours[8]).toBeGreaterThan(points.colours[6] ?? 1);
  });

  it('gives absolute magnitudes: as seen at 10 parsecs', () => {
    expect(absoluteMagnitude(5, 100)).toBe(5);
    expect(absoluteMagnitude(5, 10)).toBeCloseTo(0, 10);
  });
});
