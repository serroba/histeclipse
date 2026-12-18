import { expect, it } from 'vitest';
import { testSky } from '../../tablets/testSky';
import { julianDayNumber } from '../../time/julianDay';
import { JERUSALEM, MAXIMA, eclipseFrame, eclipseNight } from './herod';

const sky = { ...testSky, place: JERUSALEM };
function at(index: 0 | 1, minutes: number) {
  const { peak } = eclipseNight(sky, MAXIMA[index]);
  return eclipseFrame(sky, { planetsSeen: () => [] }, julianDayNumber(peak + minutes / 1440));
}
it('compares the partial and total eclipses above Jerusalem at NASA maximum', () => {
  const a = at(0, 0);
  const b = at(1, 0);
  expect(a.date).toBe('13 Mar 4 BCE');
  expect(b.date).toBe('10 Jan 1 BCE');
  expect(a.phase).toBe('Partial eclipse');
  expect(b.phase).toBe('Total eclipse');
  expect(a.magnitude).toBeCloseTo(0.3577, 1);
  expect(b.magnitude).toBeCloseTo(1.7825, 1);
  expect(a.moon.altitude).toBeGreaterThan(0);
  expect(b.moon.altitude).toBeGreaterThan(0);
  expect(at(1, -180).date).toBe('9 Jan 1 BCE');
});
it('brackets both umbral contacts and totality against catalogue half-durations within five minutes', () => {
  for (const sign of [-1, 1]) {
    expect(at(0, sign * 64).phase).toBe('Partial eclipse');
    expect(at(0, sign * 74).phase).toBe('Penumbral eclipse');
    expect(at(1, sign * 44.4).phase).toBe('Total eclipse');
    expect(at(1, sign * 54.4).phase).toBe('Partial eclipse');
    expect(at(1, sign * 102).phase).toBe('Partial eclipse');
    expect(at(1, sign * 112).phase).toBe('Penumbral eclipse');
  }
});

it('requires an actual sunset and sunrise and puts both Jerusalem peaks inside that interval', () => {
  for (const peak of MAXIMA) {
    const night = eclipseNight(sky, peak);
    expect(night.peak).toBeGreaterThan(night.sunset);
    expect(night.peak).toBeLessThan(night.sunset + night.duration / 1440);
    expect(() => eclipseNight({ ...sky, place: { latitude: 90, longitude: 0 } }, peak)).toThrow(
      'Missing night boundaries',
    );
  }
});
