import type { TabletSky } from '../../tablets/tabletSky';
import { calendarDateOf, julianDay, julianDayNumber } from '../../time/julianDay';
import { astronomicalYear } from '../../time/year';
import { eclipseFrame, JERUSALEM } from './herod';

// Espenak & Meeus, NASA Five Millennium Catalog 04803–04823, inclusive.
// https://eclipse.gsfc.nasa.gov/LEcat5/LE-0099-0000.html
// Julian BCE year, month, day, greatest eclipse TT, NASA ΔT (s),
// full penumbral, umbral and total durations (minutes). Zero means absent.
const rows = [
  [8, 5, 24, '08:37:10', 10601, 332.8, 207.1, 61.3],
  [8, 11, 18, '06:00:55', 10596, 317.6, 148.9, 0],
  [7, 4, 14, '15:02:35', 10592, 130.5, 0, 0],
  [7, 5, 13, '22:11:34', 10591, 225.9, 0, 0],
  [7, 10, 8, '12:16:05', 10587, 53.6, 0, 0],
  [7, 11, 7, '07:11:56', 10586, 145.2, 0, 0],
  [6, 4, 4, '07:54:39', 10582, 286.8, 154.3, 0],
  [6, 9, 27, '14:04:02', 10577, 304.7, 125.2, 0],
  [5, 3, 23, '21:17:09', 10572, 343.2, 222.2, 102.2],
  [5, 9, 15, '23:07:42', 10567, 333.5, 216.9, 99.2],
  [4, 3, 13, '03:37:06', 10562, 316.8, 138.1, 0],
  [4, 9, 5, '14:03:00', 10558, 291.9, 167.5, 0],
  [3, 1, 31, '10:39:52', 10554, 158.1, 0, 0],
  [3, 3, 2, '04:02:22', 10553, 94.4, 0, 0],
  [3, 7, 27, '21:41:06', 10549, 192.5, 0, 0],
  [3, 8, 26, '06:29:14', 10548, 165.7, 0, 0],
  [2, 1, 20, '14:48:33', 10544, 315.4, 164.2, 0],
  [2, 7, 17, '08:09:12', 10539, 332, 190.3, 0],
  [1, 1, 10, '02:04:40', 10534, 327.2, 213.8, 98.8],
  [1, 7, 5, '11:33:06', 10529, 369.9, 230.1, 93.9],
  [1, 12, 29, '17:27:44', 10524, 283.9, 151.2, 0],
] as const;

export const survey = rows.map(([year, month, day, time, delta, pen, dark, total], i) => {
  const seconds = time.split(':').reduce((n, v) => 60 * n + Number(v), 0);
  const tt = julianDay(
    calendarDateOf(astronomicalYear(1 - year), month, day + seconds / 86400, 'julian'),
  );
  return { id: 4803 + i, tt, delta, pen, dark, total };
});
export const sites = {
  Jerusalem: JERUSALEM,
  Jericho: { latitude: 31.87, longitude: 35.44 },
  Caesarea: { latitude: 32.5, longitude: 34.89 },
};
export const rotations = ['Model', 'Lower ΔT', 'Higher ΔT', 'NASA ΔT'] as const;
type Event = (typeof survey)[number];

export function circumstances(
  model: TabletSky,
  event: Event,
  place: TabletSky['place'],
  rotation: string,
): {
  peak: ReturnType<typeof eclipseFrame>;
  seconds: number;
  window: string;
  start: number;
  end: number;
  kind: string;
  at: (offset: number) => ReturnType<typeof eclipseFrame>;
} {
  const { tt, delta, pen, dark, total } = event;
  const error = model.uncertaintySeconds(tt);
  const shift = rotation === 'Lower ΔT' ? -error : rotation === 'Higher ΔT' ? error : 0;
  const seconds = rotation === 'NASA ΔT' ? delta : model.deltaT(tt) + shift;
  // Hold TT fixed when changing Earth rotation. Only UT and the local observer move.
  const sky = { ...model, place, deltaT: () => seconds };
  const at = (offset: number) =>
    eclipseFrame(
      sky,
      { planetsSeen: () => [] },
      julianDayNumber(tt + offset / 1440 - seconds / 86400),
    );
  const peak = at(0);
  const half = (dark || pen) / 2;
  const start = at(-half).moon.altitude;
  const end = at(half).moon.altitude;
  const high = peak.moon.altitude;
  const window =
    Math.min(start, high, end) > 0
      ? 'Throughout'
      : Math.max(start, high, end) <= 0
        ? 'Below'
        : start <= 0
          ? 'Rises during'
          : 'Sets during';
  return {
    peak,
    seconds,
    window,
    start,
    end,
    kind: total ? 'Total' : dark ? 'Partial' : 'Penumbral',
    at,
  };
}

// Locate each phase boundary independently of the catalogue durations.
export function contacts(
  model: TabletSky,
  event: Event,
): { offset: number; difference: number; time: string }[] {
  const { at } = circumstances(model, event, JERUSALEM, 'Model');
  const limits = [event.pen, event.dark, event.total];
  return limits
    .flatMap((duration, level) => {
      if (!duration) return [];
      return [-1, 1].map((sign) => {
        let inside = 0,
          outside = 220;
        for (let i = 0; i < 14; i++) {
          const mid = (inside + outside) / 2;
          const frame = at(sign * mid);
          const eclipsed =
            level === 0 ? frame.phase !== 'Outside the shadow' : frame.magnitude >= level - 1;
          if (eclipsed) inside = mid;
          else outside = mid;
        }
        const offset = (sign * (inside + outside)) / 2;
        return { offset, difference: offset - (sign * duration) / 2, time: at(offset).time };
      });
    })
    .sort((a, b) => a.offset - b.offset);
}
