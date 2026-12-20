import { expect, it } from 'vitest';

import { NEIGHBOURS } from './neighbours';

const byId = new Map(NEIGHBOURS.map((galaxy) => [galaxy.id, galaxy]));

it('keeps each landmark addressable, including Andromeda’s close companions', () => {
  expect(byId.size).toBe(NEIGHBOURS.length);
  for (const id of ['m31', 'm32', 'm110', 'm33', 'lmc', 'smc']) {
    expect(byId.get(id)?.group).toBe('Local Group');
  }
});

it.each(NEIGHBOURS)('can place $name with a positive distance, size and uncertainty', (galaxy) => {
  expect(galaxy.ra).toBeGreaterThanOrEqual(0);
  expect(galaxy.ra).toBeLessThan(360);
  expect(Math.abs(galaxy.dec)).toBeLessThanOrEqual(90);
  expect(galaxy.uncertaintyMly).toBeGreaterThan(0);
  expect(galaxy.distanceMly).toBeGreaterThan(galaxy.uncertaintyMly);
  expect(galaxy.diameterKly).toBeGreaterThan(0);
  expect(galaxy.diameterKly).toBeLessThan(galaxy.distanceMly * 1000);
  expect(galaxy.axisRatio).toBeGreaterThan(0);
  expect(galaxy.axisRatio).toBeLessThanOrEqual(1);
  if (galaxy.positionAngle !== null) {
    expect(galaxy.positionAngle).toBeGreaterThanOrEqual(0);
    expect(galaxy.positionAngle).toBeLessThan(180);
  }
  for (const url of [galaxy.source, galaxy.distanceSource]) {
    expect(new URL(url).protocol).toBe('https:');
  }
});

it('recovers Andromeda’s projected optical size and orientation from the RC3 logarithms', () => {
  const m31 = byId.get('m31');
  expect(m31?.distanceMly).toBeCloseTo(2.532, 3);
  expect(m31?.diameterKly).toBeCloseTo(140.36, 2);
  expect(m31?.axisRatio).toBeCloseTo(0.324, 3);
  expect(m31?.positionAngle).toBe(35);
  expect(byId.get('m87')?.positionAngle).toBeNull();
});

it('preserves sub-million-light-year errors and flags the Coma cluster proxy', () => {
  expect(byId.get('lmc')?.uncertaintyMly).toBeCloseTo(0.001786, 6);
  expect(byId.get('ngc4889')?.distanceMly).toBeCloseTo(321.26, 2);
  expect(byId.get('ngc4889')?.method).toMatch(/cluster depth/);
});
