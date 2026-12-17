import { expect, it } from 'vitest';
import { testSky } from '../../tablets/testSky';
import { nightRange, SIGMAS } from '../../tablets/dateSensitivity';
import { investigation } from './investigation';
import { positionCubits, positionFits } from './check';
import { DEGREES_PER_CUBIT } from '../../tablets/tabletSky';
import { civilDateText } from './verdictText';

function position(id: string, anchors: boolean) {
  const v = investigation(anchors ? 588 : 568, 0, { anchors, eighth: false, filter: 'all' })
    .check(testSky)
    .find((v) => v.observation.id === id);
  if (v?.observation.kind !== 'position' || v.date === null) throw new Error(id);
  return { pair: v.observation, date: v.date };
}

it('tests both directions of a one-day Nisannu shift at seven ΔT values through sunrise', () => {
  const { pair, date } = position('I-9-moon', true);
  const limits = [];
  let samples = 0;
  for (const day of [-1, 0, 1]) {
    let west = Infinity,
      east = -Infinity,
      north = Infinity;
    for (const sigma of SIGMAS) {
      const r = nightRange(testSky, pair, date + day, sigma, 1, (o) =>
        positionFits(pair, positionCubits(pair, o)),
      );
      if (!r) throw new Error('No night');
      expect(r.uncertainty).toBe(463);
      expect(r.deltaT).toBeCloseTo(18260.48 + 463 * sigma, 0);
      expect(r.firstFit).toBeNull();
      expect(r.min.along > -DEGREES_PER_CUBIT || r.max.along < -DEGREES_PER_CUBIT).toBe(true);
      samples += r.count;
      west = Math.min(west, r.min.along);
      east = Math.max(east, r.max.along);
      north = Math.min(north, r.min.across);
    }
    limits.push([civilDateText(date + day), west.toFixed(2), east.toFixed(2), north.toFixed(2)]);
  }
  expect(limits).toEqual([
    ['9 May 588 BCE', '-11.69', '-6.13', '0.24'],
    ['10 May 588 BCE', '0.32', '5.63', '1.19'],
    ['11 May 588 BCE', '12.43', '17.54', '2.04'],
  ]);
  expect(samples).toBe(13223);
}, 60000);

it('checks a different pair, preserving the original sky and accepting an actual fit', () => {
  const { pair, date } = position('III-1-mars', false);
  const accepts = (o: Parameters<typeof positionCubits>[1]) =>
    positionFits(pair, positionCubits(pair, o));
  const base = nightRange(testSky, pair, date, 0, 10, accepts);
  const later = nightRange(testSky, pair, date, 3, 10, accepts);
  if (!base || !later) throw new Error('Missing night');
  expect(base.firstFit).not.toBeNull();
  expect(later.sunset).not.toEqual(base.sunset);
  expect(base.deltaT).toEqual(testSky.deltaT(base.sunset));
  expect(later.deltaT).toBeCloseTo(testSky.deltaT(later.sunset) + 3 * later.uncertainty, 6);
  expect(
    nightRange({ ...testSky, place: { latitude: 90, longitude: 0 } }, pair, date, 0, 10, accepts),
  ).toBeNull();
  expect(() => nightRange(testSky, pair, date, 0, 0, accepts)).toThrow(RangeError);
});
