import { expect, it } from 'vitest';
import { volume } from './cloud';
import { nebulae } from './catalogue';

it('retains the same sky projection with reproducible, distinct depths and omits black borders', () => {
  const data = new Uint8ClampedArray(16 * 16 * 4).fill(135);
  data.fill(0, 0, 4);
  data.fill(255, 4, 8);
  const image = { data, width: 16, height: 16, colorSpace: 'srgb' } as ImageData;
  const clouds = nebulae.map(({ id }) => {
    const { xyz, rgb } = volume(image, id);
    expect(xyz).toHaveLength(255 * 3);
    expect(rgb).toHaveLength(xyz.length);
    expect(rgb.every((c) => c >= 0 && c <= 1)).toBe(true);
    expect(xyz.every(Number.isFinite)).toBe(true);
    expect(volume(image, id).xyz).toEqual(xyz);
    return xyz;
  });
  for (const cloud of clouds.slice(1)) {
    expect(cloud).not.toEqual(clouds[0]);
    expect(cloud.filter((_, i) => i % 3 !== 2)).toEqual(clouds[0]?.filter((_, i) => i % 3 !== 2));
  }
});
