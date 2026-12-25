import { describe, expect, it } from 'vitest';

import { fullness, squareShape } from './outlineShape';
import { testSquare } from './testLand';

/** The area of a square's triangles, on a globe of radius 1. */
function area({ corners, faces }: ReturnType<typeof squareShape>): number {
  const at = (i: number): number[] => [...corners.slice(3 * i, 3 * i + 3)];
  let sum = 0;
  for (let i = 0; i < faces.length; i += 3) {
    const [a = [], b = [], c = []] = [...faces.slice(i, i + 3)].map(at);
    const u = b.map((x, k) => x - (a[k] ?? 0));
    const w = c.map((x, k) => x - (a[k] ?? 0));
    const cross = [0, 1, 2].map((k) => {
      const [p, q] = [(k + 1) % 3, (k + 2) % 3];
      return (u[p] ?? 0) * (w[q] ?? 0) - (u[q] ?? 0) * (w[p] ?? 0);
    });
    sum += Math.hypot(...cross) / 2;
  }
  return sum;
}

describe('a square’s mines, as they are drawn (#2078)', () => {
  const shape = squareShape(testSquare());

  it('puts every corner on the ground where it is, and knows its mine', () => {
    expect(shape.corners).toHaveLength(3 * 11);
    expect([...shape.mines]).toEqual([0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1]);
    const [x = 0, y = 0, z = 0] = shape.corners;
    expect(Math.hypot(x, y, z)).toBeCloseTo(1);
    expect((Math.asin(y) * 180) / Math.PI).toBeCloseTo(-23);
  });

  it('draws a closed line round each ring, holes too', () => {
    expect([...shape.lines.slice(0, 16)]).toEqual([0, 1, 1, 2, 2, 3, 3, 0, 4, 5, 5, 6, 6, 7, 7, 4]);
    expect([...shape.lines.slice(16)]).toEqual([8, 9, 9, 10, 10, 8]);
  });

  it('fills the ground between the edge and the hole, and none of the hole', () => {
    const degree = Math.PI / 180;
    const patch = (degrees: number): number => (degrees * degree) ** 2 * Math.cos(23 * degree);
    // A mine of half a degree with a hole of a quarter, and a triangle of a quarter each way.
    const expected = patch(0.5) - patch(0.25) + patch(0.25) / 2;
    expect(area(shape) / expected).toBeCloseTo(1, 1);
  });

  it('is as full as the land cleared by the year, and says apart when most has no known year', () => {
    const [first, second] = testSquare().mines;
    if (first === undefined || second === undefined) throw new Error('no mines');
    expect([0, 1, 3, 4].map((over) => fullness(first, over))).toEqual([0, 0.25, 0.25, 0.75]);
    // As full, and green, once half of what was cleared had been seen green again (#2268).
    expect([6, 7, 8].map((over) => fullness(first, over))).toEqual([0.75, 2.75, 2.75]);
    // Most of the second was never seen to change: blue, and only once every step is over.
    expect([4, 7, 8].map((over) => fullness(second, over))).toEqual([0.1, 0.1, -0.9]);
    expect(fullness([1, 0, [0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 9], []], 8)).toBe(0);
  });
});
