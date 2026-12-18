import type { Vector3 } from '../../astro/matrix';
import { MOON_RADIUS_KM, SUN_RADIUS_KM, topocentric } from '../../sky/bodies';
import { aberrate, apparentDirection, horizontal } from '../../sky/horizon';
import { EARTH_SHADOW_RADIUS_KM, unit } from '../../sky/skyFrame';
import { sunriseOn, sunsetOn, type TabletSky } from '../../tablets/tabletSky';
import { calendarDateOf, julianDay, julianDayNumber, type JulianDay } from '../../time/julianDay';
import { astronomicalYear } from '../../time/year';
import type { Ephemerides } from '../part';
import { skyMoment } from './babylonNight';
import { civilDateText } from './verdictText';

export const JERUSALEM = { latitude: 31.778, longitude: 35.235 };

// NASA Five Millennium Catalog of Lunar Eclipses 04813 and 04821.
// Greatest eclipse in dynamical time, Julian calendar. 1 BCE is year zero.
export const MAXIMA = [
  julianDay(
    calendarDateOf(astronomicalYear(-3), 3, 13 + (3 * 3600 + 37 * 60 + 6) / 86400, 'julian'),
  ),
  julianDay(
    calendarDateOf(astronomicalYear(0), 1, 10 + (2 * 3600 + 4 * 60 + 40) / 86400, 'julian'),
  ),
] as const;

export function eclipseNight(
  sky: TabletSky,
  tt: JulianDay,
): { peak: JulianDay; sunset: JulianDay; duration: number } {
  const peak = julianDayNumber(tt - sky.deltaT(tt) / 86400);
  const morning = Math.floor(peak + sky.place.longitude / 360 - 1721424.5);
  const sunset = sunsetOn(sky, morning - 1);
  const sunrise = sunriseOn(sky, morning);
  if (!sunset || !sunrise) throw new Error('Missing night boundaries');
  return { peak, sunset, duration: (sunrise - sunset) * 1440 };
}

/** Match the shadow cone drawn on the Moon by SkyMoon. Magnitude measures
 * immersed diameter, not area. Values above one mean total immersion. */
function shadow(moon: Vector3, sun: Vector3) {
  const [x, y, z] = unit(sun);
  const depth = -(moon[0] * x + moon[1] * y + moon[2] * z);
  const distance = Math.hypot(moon[0] + depth * x, moon[1] + depth * y, moon[2] + depth * z);
  const scale = depth / Math.hypot(...sun);
  const umbra = EARTH_SHADOW_RADIUS_KM - (SUN_RADIUS_KM - EARTH_SHADOW_RADIUS_KM) * scale;
  const penumbra = EARTH_SHADOW_RADIUS_KM + (SUN_RADIUS_KM + EARTH_SHADOW_RADIUS_KM) * scale;
  const magnitude = (umbra + MOON_RADIUS_KM - distance) / (2 * MOON_RADIUS_KM);
  const phase =
    magnitude >= 1
      ? 'Total eclipse'
      : magnitude > 0
        ? 'Partial eclipse'
        : distance < penumbra + MOON_RADIUS_KM
          ? 'Penumbral eclipse'
          : 'Outside the shadow';
  return { phase, magnitude };
}

export function localDate(ut: JulianDay, longitude: number): { date: string; time: string } {
  const minutes = Math.round((ut - 1721424.5 + longitude / 360) * 1440);
  const day = Math.floor(minutes / 1440);
  const clock = minutes - day * 1440;
  return {
    date: civilDateText(day),
    time:
      String(Math.floor(clock / 60)).padStart(2, '0') + ':' + String(clock % 60).padStart(2, '0'),
  };
}

export function eclipseFrame(
  sky: TabletSky,
  ephemerides: Pick<Ephemerides, 'planetsSeen'>,
  ut: JulianDay,
): ReturnType<typeof shadow> &
  ReturnType<typeof localDate> & {
    moment: ReturnType<typeof skyMoment>;
    moon: ReturnType<typeof horizontal>;
  } {
  const moment = skyMoment(sky, ephemerides, ut);
  const { moon, sun, horizon, observer, velocity } = moment;
  if (!moon) throw new Error('Moon unavailable');
  const direction = aberrate(topocentric(moon, observer), velocity);
  return {
    moment,
    moon: horizontal(apparentDirection(horizon, direction)),
    ...shadow(moon, sun),
    ...localDate(ut, sky.place.longitude),
  };
}
