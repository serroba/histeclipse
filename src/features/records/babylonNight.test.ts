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

it('scores the moving guide on longitude alone and clips it below the horizon', () => {
  const at = (year: number, eighth: boolean, minutes = 90) =>
    nightFrame(testSky, { planetsSeen: () => [] }, babylonNight(testSky, year, eighth), minutes);
  const earlier = at(588, false);
  const later = at(568, false);
  expect(earlier.fits).toBe(false);
  expect(later.fits).toBe(false);
  expect(earlier.error).toBeCloseTo(3.18, 1);
  expect(later.error).toBeCloseTo(13.15, 1);
  expect(at(588, true).fits).toBe(false);
  const amended = at(568, true);
  expect(amended.fits).toBe(true);
  expect(amended.error).toBeCloseTo(0.37, 1);
  expect(amended.guide).toHaveLength(19);
  expect(at(568, true, 590).guide).toHaveLength(0);
});

it('rejects unavailable years and nights without a sunset', () => {
  expect(() => babylonNight(testSky, 9999, false)).toThrow('No Babylonian months');
  expect(() =>
    babylonNight({ ...testSky, place: { latitude: 90, longitude: 0 } }, 588, false),
  ).toThrow('No observation');
});
