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
  ['jades-gs-z14-1', 3, 32, 17.825, -27, 53, 9.34],
  ['ghz2', 0, 13, 59.76, -30, 19, 29.16],
] as const)('recovers the published sexagesimal position of %s', (id, h, m, s, deg, min, sec) => {
  const point = DISTANT_POSITIONS[id];
  expect(point?.ra).toBeCloseTo(15 * (h + m / 60 + s / 3600), 7);
  expect(point?.dec).toBeCloseTo(deg + Math.sign(deg) * (min / 60 + sec / 3600), 7);
  expect(point?.source).toMatch(/^https:\/\//);
});

it.each([
  ['mom-z14', 150.0933255, 2.2731627],
  ['pan-z14-1', 334.25035598, 0.3792145611],
  ['jades-gs-z13-0', 53.14988, -27.7765],
  ['jades-gs-z13-1-la', 53.06475, -27.89024],
  ['jades-gs-z12-0', 53.16634, -27.82156],
  ['uncover-z12', 3.51356, -30.3568],
  ['jades-gs-z11-0', 53.16476, -27.77463],
  ['maisies-galaxy', 214.943152, 52.942442],
  ['ceers2-588', 214.90664, 52.945504],
] as const)('keeps the published position of %s in degrees', (id, ra, dec) => {
  expect(DISTANT_POSITIONS[id]).toMatchObject({ ra, dec });
});
