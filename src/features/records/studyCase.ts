import type { SkyGuide } from '../../sky/skyNames';
import type { SkyMark, SkyMoment } from '../../sky/skyScene';
import type { GeoPoint, Investigation, SkyLook } from '../../state/viewState';
import { BABYLON, type TabletSky } from '../../tablets/tabletSky';
import { julianDayNumber, type JulianDay } from '../../time/julianDay';
import type { Ephemerides } from '../part';
import { babylonNight, nightFrame, type Night, type NightFrame } from './babylonNight';
import { eclipseFrame, eclipseNight, JERUSALEM, localDate, MAXIMA } from './herod';
import { candidates } from './passover';

export interface StudyFrame {
  city: string;
  year: number;
  date: string;
  time: string;
  question: string;
  moon: { azimuth: number; altitude: number };
  reference?: SkyMark;
  marks: readonly SkyMark[];
  overlay?: boolean;
  guide: SkyGuide;
  phase: string;
  detail: string;
  moment: SkyMoment;
  ut: JulianDay;
  place: GeoPoint;
  preview: SkyLook;
}

export type Change = (patch: Partial<Investigation>) => void;
export interface StudyCase {
  title: string;
  controls: 'eclipse' | 'diary';
  dayEnd?(input: Investigation): number;
  duration(input: Investigation): number;
  frames(input: Investigation): StudyFrame[];
  // A civil-day timeline may extend past the observing night.
  dayTime?(input: Investigation): JulianDay;
}

function jerusalem(model: TabletSky, ephemerides: Ephemerides): StudyCase {
  const sky = { ...model, place: JERUSALEM };
  const nights = MAXIMA.map((tt) => eclipseNight(sky, tt));
  const years = candidates.map((c) => c.year);
  return {
    title: 'Herod’s eclipses',
    controls: 'eclipse',
    dayEnd: (input) =>
      Math.max(input.day, ...candidates.map((item, i) => item.interval + (input.shifts?.[i] ?? 0))),
    duration: (input) => (input.sunset ? Math.min(...nights.map((n) => n.duration)) : 360),
    frames: (input) =>
      nights.map((night, i) => {
        const ut = julianDayNumber(
          input.sunset
            ? night.sunset + input.minute / 1440
            : night.peak + (input.minute - 180) / 1440,
        );
        const { moon, moment, date, time, phase, magnitude } = eclipseFrame(sky, ephemerides, ut);
        return {
          city: 'Jerusalem',
          place: JERUSALEM,
          year: years[i] ?? 4,
          ut,
          date,
          time,
          moon,
          moment,
          question:
            'Josephus records a lunar eclipse before Herod died. Compare the two nights from Jerusalem.',
          phase: moon.altitude < 0 ? 'Moon below horizon' : phase,
          detail: eclipseDetail(magnitude, moon.altitude),
          marks: [],
          guide: [],
          preview: { azimuth: moon.azimuth, altitude: Math.max(0, moon.altitude), fov: 0.85 },
        };
      }),
    dayTime(input) {
      const date = candidates.find((c) => c.year === input.candidate) ?? candidates[0];
      // Noon is only for lighting the globe. The narrative dates have no hour.
      return julianDayNumber(date.start + 1721424.5 + input.day + 0.5 - JERUSALEM.longitude / 360);
    },
  };
}
function eclipseDetail(magnitude: number, altitude: number) {
  if (altitude < 0) return 'Not visible';
  if (magnitude >= 1) return 'Entire Moon in Earth’s dark shadow';
  if (magnitude > 0) return String(Math.round(magnitude * 100)) + '% of diameter in dark shadow';
  return 'Outside Earth’s dark shadow';
}

function verdict(frame: NightFrame, others: NightFrame[]) {
  const above = (f: NightFrame) => f.moon.altitude >= 0 && f.star.altitude >= 0;
  if (!above(frame))
    return {
      phase: frame.moon.altitude < 0 ? 'Moon below horizon' : 'Star below horizon',
      detail: 'Cannot compare',
    };
  const closer = others.every(above) && others.some((f) => f.error > frame.error);
  return {
    phase: frame.fits
      ? 'Fits the distance'
      : frame.along >= 0
        ? 'Wrong side of the star'
        : 'Too far west',
    detail: frame.error.toFixed(2) + '° from target' + (closer ? ' · Closer' : ''),
  };
}

function babylon(model: TabletSky, ephemerides: Ephemerides): StudyCase {
  const years = [568, 588];
  const cache = new Map<number, Night[]>();
  function nights(reading: number) {
    let pair = cache.get(reading);
    if (!pair) {
      pair = years.map((year) => babylonNight(model, year, reading === 8));
      cache.set(reading, pair);
    }
    return pair;
  }
  return {
    title: 'Babylonian diary',
    controls: 'diary',
    duration: (input) => Math.min(...nights(input.reading).map((n) => n.duration)),
    frames(input) {
      const pair = nights(input.reading);
      const observations = pair.map((n) => nightFrame(model, ephemerides, n, input.minute));
      return observations.map((frame, i) => {
        const { moon, star, guide, moment } = frame;
        const ut = julianDayNumber((pair[i]?.sunset ?? 0) + input.minute / 1440);
        const overlay = input.overlay !== false;
        return {
          city: 'Babylon',
          place: BABYLON,
          year: years[i] ?? 568,
          ut,
          ...localDate(ut, BABYLON.longitude),
          question:
            'Which year fits the diary? VAT 4956 puts the Moon one cubit (2.2°) west of β Virginis. Try night 9 or the proposed night 8.',
          moon,
          moment,
          reference: star,
          ...(overlay
            ? verdict(frame, observations)
            : { phase: 'Tablet overlay off', detail: 'Free observation' }),
          marks: overlay ? [moon, star].filter((m) => m.altitude >= 0) : [],
          overlay,
          guide: overlay ? guide : [],
          preview: { azimuth: moon.azimuth, altitude: Math.max(3, moon.altitude), fov: 36 },
        };
      });
    },
  };
}

/** Calendar and observation logic live here. Navigation only needs the frames and a clock. */
export const studyCases: Record<
  Investigation['id'],
  (model: TabletSky, ephemerides: Ephemerides) => StudyCase
> = {
  herod: jerusalem,
  jerusalem: babylon,
};
