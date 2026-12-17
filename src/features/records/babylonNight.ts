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
  directionOf,
  offsetBetween,
  sunriseOn,
  sunsetOn,
  type TabletSky,
  type Body,
} from '../../tablets/tabletSky';
import { julianDayNumber, type JulianDay } from '../../time/julianDay';
import type { Ephemerides } from '../part';
import { investigation } from './investigation';
import { bodyName, civilDateText } from './verdictText';

export interface Night {
  readonly date: string;
  readonly sunset: JulianDay;
  readonly duration: number;
  readonly star: Body;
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
    star: first.observation.reference,
  };
}

export interface NightFrame {
  readonly moment: SkyMoment;
  readonly moon: SkyMark;
  readonly star: SkyMark;
  readonly along: number;
}

/** Keep fractional minutes during playback, independent of the globe's minute-rounded clock. */
export function nightFrame(
  sky: TabletSky,
  ephemerides: Pick<Ephemerides, 'planetsSeen'>,
  night: Night,
  minutes: number,
): NightFrame {
  const jdUT = julianDayNumber(night.sunset + minutes / 1440);
  const jdTT = julianDayNumber(jdUT + sky.deltaT(jdUT) / 86400);
  const observer = observerPosition(sky.place, longTermEarthFixedToJ2000(jdUT, jdTT));
  const horizon = horizonMatrix(sky.place, jdUT, jdTT);
  const sun = sunPositionJ2000(jdTT);
  const velocity = earthVelocity((jd) => sunPositionJ2000(julianDayNumber(jd)), jdTT);
  const mark = (body: Body): SkyMark => ({
    name: bodyName(body),
    ...horizontal(apparentDirection(horizon, aberrate(directionOf(sky, body, jdUT), velocity))),
  });
  return {
    moment: {
      horizon,
      jdTT,
      observer,
      sun,
      moon: sky.moon.position(jdTT),
      planets: ephemerides.planetsSeen(jdTT, sun, observer),
      velocity,
    },
    moon: mark('moon'),
    star: mark(night.star),
    along: offsetBetween(sky, 'moon', night.star, jdUT).along,
  };
}
