/** Compare an observed pair on arbitrary candidate nights. No calendar or tablet IDs here.
 * Dates are local fixed days of sunset. Keep Earth rotation, parallax, solar crossings
 * and ephemeris time consistent by changing ΔT on an isolated sky for each trial. */
import { julianDayNumber, type JulianDay } from '../../time/julianDay';
import {
  type Body,
  offsetBetween,
  type Offset,
  sunriseOn,
  sunsetOn,
  type TabletSky,
} from '../../tablets/tabletSky';

export interface PositionPair {
  readonly body: Body;
  readonly reference: Body;
}

export interface NightRange {
  readonly date: number;
  readonly sigma: number;
  readonly deltaT: number;
  readonly uncertainty: number;
  readonly sunset: JulianDay;
  readonly sunrise: JulianDay;
  readonly min: Offset;
  readonly max: Offset;
  readonly count: number;
  readonly firstFit: JulianDay | null;
}

export const SIGMAS = [-3, -2, -1, 0, 1, 2, 3] as const;

function trialSky(sky: TabletSky, sigma: number): TabletSky {
  return { ...sky, deltaT: (jd) => sky.deltaT(jd) + sigma * sky.uncertaintySeconds(jd) };
}

/** Include twilight and even below-horizon positions. This deliberately gives the
 * hypothesis the entire night. Range overlap alone cannot confirm an observation. */
export function nightRange(
  sky: TabletSky,
  pair: PositionPair,
  date: number,
  sigma: number,
  stepMinutes: number,
  accepts: (offset: Offset) => boolean,
): NightRange | null {
  if (!Number.isInteger(stepMinutes) || stepMinutes < 1)
    throw new RangeError('Expected a positive whole minute step');
  const trial = trialSky(sky, sigma);
  const sunset = sunsetOn(trial, date);
  const sunrise = sunriseOn(trial, date + 1);
  if (sunset === null || sunrise === null || sunrise <= sunset) return null;
  const min = { along: Infinity, across: Infinity };
  const max = { along: -Infinity, across: -Infinity };
  const count = Math.ceil(((sunrise - sunset) * 1440) / stepMinutes) + 1;
  let firstFit: JulianDay | null = null;
  for (let i = 0; i < count; i++) {
    const jd = i === count - 1 ? sunrise : julianDayNumber(sunset + (i * stepMinutes) / 1440);
    const { along, across } = offsetBetween(trial, pair.body, pair.reference, jd);
    if (firstFit === null && accepts({ along, across })) firstFit = jd;
    min.along = Math.min(min.along, along);
    max.along = Math.max(max.along, along);
    min.across = Math.min(min.across, across);
    max.across = Math.max(max.across, across);
  }
  return {
    date,
    sigma,
    firstFit,
    sunset,
    sunrise,
    min,
    max,
    count,
    deltaT: trial.deltaT(sunset),
    uncertainty: sky.uncertaintySeconds(sunset),
  };
}
