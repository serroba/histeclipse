import { expect, it } from 'vitest';
import catalogue from '../../../e2e/fixtures/universe/landmarks.json' with { type: 'json' };
import { DISTANT_POSITIONS } from './distantPositions';

it('provides a sky direction for every distant landmark in the pinned catalogue', () => {
  const ids = catalogue.records.map(({ id }) => id);
  expect(Object.keys(DISTANT_POSITIONS).sort()).toEqual(ids.sort());
});

it.each([
  ['3c-273', 12, 29, 6.6997419, 2, 3, 8.5981159],
  ['smm-j2135-0102', 21, 35, 11.6, -1, 2, 52],
  ['ulas-j1120-0641', 11, 20, 1.463, 6, 41, 23.79],
  ['gn-z11', 12, 36, 25.4501, 62, 14, 31.35],
  ['jades-gs-z14-0', 3, 32, 19.9049, -27, 51, 20.265],
] as const)('recovers the published sexagesimal position of %s', (id, h, m, s, deg, min, sec) => {
  const point = DISTANT_POSITIONS[id];
  expect(point?.ra).toBeCloseTo(15 * (h + m / 60 + s / 3600), 7);
  expect(point?.dec).toBeCloseTo(deg + Math.sign(deg) * (min / 60 + sec / 3600), 7);
  expect(point?.source).toMatch(/^https:\/\//);
});
