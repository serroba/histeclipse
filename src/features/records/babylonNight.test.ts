import { it, expect } from 'vitest';
import { testSky } from '../../tablets/testSky';
import { babylonNight, nightFrame } from './babylonNight';

it('plays the night from Babylon with continuous sky positions and the same offsets as the diary', () => {
  const night = babylonNight(testSky, 588, false);
  const at = (minutes: number) => nightFrame(testSky, { planetsSeen: () => [] }, night, minutes);
  expect(night.date).toBe('10 May 588 BCE');
  expect(night.duration).toBeCloseTo(628.23, 1);
  const start = at(90);
  expect(start.along).toBeCloseTo(0.985, 2);
  expect(start.moon.altitude).toBeCloseTo(66.38, 1);
  expect(start.star.name).toBe('β Virginis');
  expect(at(90.25).moon.azimuth).not.toBe(start.moon.azimuth);
  expect(at(300).moon.altitude).toBeLessThan(start.moon.altitude);
  expect(at(night.duration).moon.altitude).toBeLessThan(0);
  const earlier = babylonNight(testSky, 568, true);
  expect(earlier.date).toBe('29 Apr 568 BCE');
  expect(nightFrame(testSky, { planetsSeen: () => [] }, earlier, 90).along).toBeCloseTo(-1.83, 1);
});
