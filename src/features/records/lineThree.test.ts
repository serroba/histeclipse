import { expect, it } from 'vitest';
import { testSky as sky } from '../../tablets/testSky';
import { altitudeOf, offsetBetween, sunriseOn, sunsetOn } from '../../tablets/tabletSky';
import { julianDayNumber } from '../../time/julianDay';
import { investigation } from './investigation';
import { longitudeMinute } from './lineThree';
import { civilDateText } from './verdictText';

function night(eighth = false) {
  const first = investigation(588, 0, { anchors: true, eighth, filter: 'moon' }).check(sky)[0];
  if (first?.observation.kind !== 'position' || first.date === null)
    throw new Error('Missing line 3');
  const sunset = sunsetOn(sky, first.date);
  const sunrise = sunriseOn(sky, first.date + 1);
  if (sunset === null || sunrise === null) throw new Error('Missing night boundaries');
  const star = first.observation.reference;
  const at = (minutes: number) => julianDayNumber(sunset + minutes / 1440);
  const minutes = (sunrise - sunset) * 1440;
  return { date: civilDateText(first.date), star, at, minutes, sunset, sunrise };
}

it('keeps the Moon east and north of β Virginis throughout Nisannu 9, including twilight', () => {
  const { star, at, minutes, sunset, sunrise, date } = night();
  expect(date).toBe('10 May 588 BCE');
  expect(minutes).toBeCloseTo(628.23, 1);
  const offsets = Array.from({ length: Math.floor(minutes) + 1 }, (_, minute) =>
    offsetBetween(sky, 'moon', star, at(minute)),
  );
  offsets.push(offsetBetween(sky, 'moon', star, sunrise));
  expect(Math.min(...offsets.map((o) => o.along))).toBeCloseTo(0.512, 2);
  expect(Math.min(...offsets.map((o) => o.across))).toBeCloseTo(1.205, 2);
  expect(offsets.every((o, i) => o.along > (offsets[i - 1]?.along ?? 0))).toBe(true);
  expect(offsetBetween(sky, 'moon', star, sunset).across).toBeCloseTo(1.444, 2);
  expect(offsetBetween(sky, 'moon', star, at(90)).along).toBeCloseTo(0.985, 2);
  expect(altitudeOf(sky, star, sunset)).toBeGreaterThan(70);
  expect(altitudeOf(sky, 'moon', sunset)).toBeGreaterThan(70);
}, 30000);

it('reaches note 21 longitude only in daylight, with a latitude mismatch and the star below the horizon', () => {
  const { star, at, minutes, sunset } = night();
  const minute = longitudeMinute(sky, star, sunset, Math.floor(minutes));
  expect(minute).toBe(-404);
  if (minute === null) throw new Error('No crossing');
  const t = at(minute);
  const offset = offsetBetween(sky, 'moon', star, t);
  expect(offset.along).toBeCloseTo(-(2 + 4 / 60), 2);
  expect(offset.across).toBeCloseTo(1.15, 2);
  expect(altitudeOf(sky, star, t)).toBeCloseTo(-2.56, 1);
  expect(altitudeOf(sky, 'sun', t)).toBeCloseTo(73.14, 1);
  const earlier = night(true);
  expect(longitudeMinute(sky, star, earlier.sunset, Math.floor(earlier.minutes))).toBeNull();
});
