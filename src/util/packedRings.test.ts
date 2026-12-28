import { describe, expect, it, vi } from 'vitest';

import { arePackedRings, corners, traceRings, within } from './packedRings';

describe('outlines packed as steps (#2081)', () => {
  it('Given a first corner and steps, Then the corners come back in degrees', () => {
    expect(corners([1000, -2000, 50, 0, -25, 125])).toEqual([10, -20, 10.5, -20, 10.25, -18.75]);
  });

  it('Given rings that are not as they should be, Then they are refused', () => {
    const ring = [1000, 1000, 10, 0, 0, 10];
    expect(arePackedRings([ring])).toBe(true);
    for (const rings of [
      'rings',
      [],
      ['ring'],
      [[1000, 1000]],
      [[...ring, 1]],
      [[...ring.slice(1), 0.5]],
      [[...ring.slice(1), 40000]],
    ])
      expect(arePackedRings(rings)).toBe(false);
  });

  it('Given a hole, Then a place in it is outside', () => {
    const rings = [
      [0, 0, 0, 10, 10, 10, 10, 0],
      [4, 4, 4, 6, 6, 6, 6, 4],
    ];
    const at = (latitude: number, longitude: number) => within(rings, { latitude, longitude });
    expect([at(2, 2), at(5, 5), at(5, 11)]).toEqual([true, false, false]);
  });

  it('Given a map of the whole Earth, Then each ring is traced and closed on it', () => {
    const [moveTo, lineTo, closePath] = [vi.fn(), vi.fn(), vi.fn()];
    const canvas = { width: 360, height: 180 };
    const context = { canvas, beginPath: vi.fn(), moveTo, lineTo, closePath };
    traceRings(context as unknown as CanvasRenderingContext2D, [[90, -180, 0, 0, -90, 180]]);
    expect(moveTo.mock.calls).toEqual([[0, 0]]);
    expect(lineTo.mock.calls).toEqual([
      [180, 90],
      [360, 180],
    ]);
    expect(closePath).toHaveBeenCalledOnce();
  });
});
