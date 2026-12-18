import { longTermEarthFixedToJ2000 } from '../../astro/longTermPrecession';
import { sunPositionJ2000 } from '../../astro/precession';
import { observerPosition } from '../../sky/bodies';
import {
  aberrate,
  apparentDirection,
  earthVelocity,
  horizontal,
  horizonMatrix,
} from '../../sky/horizon';
import type { SkyMark, SkyMoment } from '../../sky/skyScene';
import {
  DEGREES_PER_CUBIT,
  longitudeGuide,
  directionOf,
  offsetBetween,
  sunriseOn,
  sunsetOn,
  type TabletSky,
  type Body,
} from '../../tablets/tabletSky';
import { julianDayNumber, type JulianDay } from '../../time/julianDay';
import type { Ephemerides } from '../part';
import { positionFits, positionCubits, type PositionObservation } from './check';
import { investigation } from './investigation';
import { bodyName, civilDateText } from './verdictText';

export interface Night {
  readonly date: string;
  readonly sunset: JulianDay;
  readonly duration: number;
  readonly observation: PositionObservation;
}

export function babylonNight(sky: TabletSky, year: number, eighth: boolean): Night {
  const first = investigation(year, 0, { anchors: year === 588, eighth, filter: 'moon' })
    .check(sky)
    .find((v) => v.observation.id === 'I-9-moon');
  if (first?.observation.kind !== 'position' || first.date === null)
    throw new Error('No observation for line 3.');
  const sunset = sunsetOn(sky, first.date);
  const sunrise = sunriseOn(sky, first.date + 1);
  if (sunset === null || sunrise === null) throw new Error('Night boundaries unavailable.');
  return {
    date: civilDateText(first.date),
    sunset,
    duration: (sunrise - sunset) * 1440,
    observation: first.observation,
  };
}

export interface NightFrame {
  readonly moment: SkyMoment;
  readonly moon: SkyMark;
  readonly star: SkyMark;
  readonly along: number;
  readonly guide: readonly Pick<SkyMark, 'azimuth' | 'altitude'>[];
  readonly error: number;
  readonly fits: boolean;
}

/** Keep fractional minutes during playback, independent of the globe's minute-rounded clock. */
export function nightFrame(
  sky: TabletSky,
  ephemerides: Pick<Ephemerides, 'planetsSeen'>,
  night: Night,
  minutes: number,
): NightFrame {
  const jdUT = julianDayNumber(night.sunset + minutes / 1440);
  const moment = skyMoment(sky, ephemerides, jdUT);
  const { jdTT, horizon, velocity } = moment;
  const mark = (body: Body): SkyMark => ({
    name: bodyName(body),
    ...horizontal(apparentDirection(horizon, aberrate(directionOf(sky, body, jdUT), velocity))),
  });
  const line = night.observation;
  const offset = offsetBetween(sky, line.body, line.reference, jdUT);
  const target = -(line.cubits ?? 1) * DEGREES_PER_CUBIT;
  const guide = longitudeGuide(directionOf(sky, line.reference, jdUT), jdTT, target)
    .map((direction) => horizontal(apparentDirection(horizon, aberrate(direction, velocity))))
    .filter((point) => point.altitude >= 0);
  return {
    moment,
    moon: mark('moon'),
    star: mark(line.reference),
    along: offset.along,
    guide,
    error: Math.abs(offset.along - target),
    fits: positionFits(line, positionCubits(line, offset)),
  };
}

export function skyMoment(
  sky: TabletSky,
  ephemerides: Pick<Ephemerides, 'planetsSeen'>,
  jdUT: JulianDay,
): SkyMoment {
  const jdTT = julianDayNumber(jdUT + sky.deltaT(jdUT) / 86400);
  const observer = observerPosition(sky.place, longTermEarthFixedToJ2000(jdUT, jdTT));
  const horizon = horizonMatrix(sky.place, jdUT, jdTT);
  const sun = sunPositionJ2000(jdTT);
  const velocity = earthVelocity((jd) => sunPositionJ2000(julianDayNumber(jd)), jdTT);
  return {
    horizon,
    jdTT,
    observer,
    sun,
    moon: sky.moon.position(jdTT),
    planets: ephemerides.planetsSeen(jdTT, sun, observer),
    velocity,
  };
}
