// @vitest-environment happy-dom
import { expect, it } from 'vitest';

import file from '../../../public/data/thames-areas.json';
import type { ThamesAreas } from '../../data/thamesAreas';
import { thamesPicture } from './thamesPicture';
import { RISKS } from './thamesRisk';

const plan = file as unknown as ThamesAreas;

it('draws the plan’s 23 areas, each in the colour of its aim, within the picture', () => {
  const picture = thamesPicture(plan);
  expect(picture.getAttribute('aria-hidden')).toBe('true');
  const [, , width, height] = (picture.getAttribute('viewBox') ?? '').split(' ').map(Number);
  // The estuary runs east to west: several times wider than it is tall.
  expect(width).toBe(240);
  expect(Number(height)).toBeGreaterThan(30);
  expect(Number(height)).toBeLessThan(80);
  const areas = [...picture.querySelectorAll('path')];
  expect(areas).toHaveLength(23);
  for (const [at, area] of areas.entries()) {
    const aim = plan.areas[at]?.tide;
    expect(area.dataset['risk']).toBe(aim);
    expect(area.getAttribute('fill')).toBe(aim && RISKS[aim].colour);
    // A hole in an area is left open.
    expect(area.getAttribute('fill-rule')).toBe('evenodd');
    const corners = [...(area.getAttribute('d') ?? '').matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)];
    expect(corners.length).toBeGreaterThanOrEqual(3);
    for (const [, x, y] of corners) {
      expect(Number(x)).toBeGreaterThanOrEqual(0);
      expect(Number(x)).toBeLessThanOrEqual(240);
      expect(Number(y)).toBeGreaterThanOrEqual(0);
      expect(Number(y)).toBeLessThanOrEqual(Number(height));
    }
  }
});

it('leaves out the corners too close together to tell apart at its size', () => {
  const drawn = [...thamesPicture(plan).querySelectorAll('path')]
    .map((area) => (area.getAttribute('d') ?? '').match(/[ML]/g)?.length ?? 0)
    .reduce((sum, count) => sum + count, 0);
  const given = plan.areas
    .flatMap(({ pieces }) => pieces.flat())
    .reduce((sum, ring) => sum + ring.length / 2, 0);
  expect(drawn).toBeLessThan(given);
  expect(drawn).toBeGreaterThan(200);
});
