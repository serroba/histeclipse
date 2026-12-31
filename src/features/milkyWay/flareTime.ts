/** The arrival is observed. Earlier dates follow from an adopted travel distance.
 * Each interval gets reading time, so the playback rate changes at the stops. */
import { MAGNETAR_START } from '../../state/slices/sheets';
import { LY_PER_KPC } from '../../astro/milkyWay';
import { astronomicalYear, toHistoricalYear } from '../../time/year';

export const DISTANCE = Math.round((8.7 * LY_PER_KPC) / 100) * 100;
export const START = 2004 - DISTANCE;
export const LOCAL = 620;
export const DIRECT = 720;
export const MOON = 860;
export const ECHO = 1000;

// The first step lands on the bright pulse, just after its leading edge leaves the star.
export const FLASH = -100;
export const IGNITION = FLASH - 12;

export const STOPS = [
  {
    tick: MAGNETAR_START,
    year: START,
    title: 'A twisted magnetic field',
    story:
      'This magnetar lies near the Galactic centre. Its loops trace a neutron star’s intense magnetic field. A sudden change in that field may have powered the flare.',
  },
  {
    tick: FLASH,
    year: START,
    title: 'A fifth of a second',
    story:
      'As the loops unwind in this model, a pulse of gamma rays escapes. The star shrinks to a point so we can follow the wave across the Milky Way.',
  },
  {
    tick: 0,
    year: START,
    title: 'A star flashes in the ice age',
    story:
      'As the flash sets out, drawings of animals already cover the walls of Chauvet Cave in France.',
  },
  {
    tick: 90,
    year: -19050,
    title: 'Continents joined by land',
    story:
      'At the last glacial maximum, ice sheets hold so much water that people could walk between Siberia and Alaska on dry land.',
  },
  {
    tick: 180,
    year: -12050,
    title: 'The Yukon turns green',
    story:
      'In the Yukon, shrubs spread across grasslands where mammoths grazed. DNA preserved in frozen soil records the change.',
  },
  {
    tick: 270,
    year: -9050,
    title: 'The sea cuts a passage',
    story:
      'Around 11,000 years ago, rising seas flood the Bering land bridge. The Pacific and Arctic oceans meet again.',
  },
  {
    tick: 360,
    year: -2499,
    title: 'Stones rise on Salisbury Plain',
    story:
      'Around 2500 BCE, builders raise the great stones at Stonehenge. The wave still has thousands of light-years to go.',
  },
  {
    tick: 450,
    year: 100,
    title: 'Rome leaves a trace in ice',
    story:
      'Under the Roman Empire, mines and smelters release lead into the air. Winds carry some of it as far as Greenland, where it settles in snow.',
  },
  {
    tick: 540,
    year: 1969,
    title: 'Footprints on the Moon',
    story:
      'In July 1969, Apollo 11 astronauts walk on the surface that will scatter the flash back towards Earth. Next, the clock slows to seconds.',
  },
  {
    tick: LOCAL,
    year: 2004,
    title: 'A quarter-second away',
    story:
      'The wave is so wide that its edge looks straight here. Some rays will hit Earth. Others pass alongside it towards the Moon.',
  },
  {
    tick: DIRECT,
    year: 2004,
    title: 'Earth’s atmosphere responds',
    story:
      'The first 0.2-second pulse knocks electrons free in Earth’s upper atmosphere. Radio signals reveal the disturbance. Recovery takes about an hour.',
  },
  {
    tick: MOON,
    year: 2004,
    title: 'The Moon scatters the flash',
    story:
      'Gamma rays strike the lunar surface. A small fraction scatter back towards the INTEGRAL spacecraft near Earth.',
  },
  {
    tick: ECHO,
    year: 2004,
    title: 'A second signal',
    story:
      'The first pulse overwhelmed INTEGRAL’s detector. Now it records a faint echo, 2.8 seconds after the direct flash. The extra journey gave it away.',
  },
] as const;

export function earthYear(year: number): string {
  const date = toHistoricalYear(astronomicalYear(year));
  return date.year.toLocaleString('en', { useGrouping: date.year >= 10000 }) + ' ' + date.era;
}

export function secondsAt(tick: number): number {
  // Slow the last quarter-second before arrival to show the approaching front.
  return (tick - DIRECT) * (tick < DIRECT ? 0.24 / (DIRECT - LOCAL) : 0.01);
}

function clock(tick: number, year: number) {
  if (tick < 0)
    return { when: 'SGR 1806−20', readout: tick < IGNITION ? 'Before the flare' : '0.2 s pulse' };
  if (tick >= LOCAL) {
    const seconds = secondsAt(tick);
    return {
      when: (seconds > 0 ? '+' : '') + seconds.toFixed(tick < DIRECT ? 3 : 2) + ' s',
      readout: '27 December 2004',
    };
  }
  const remaining = 2004 - year;
  return {
    when: earthYear(year),
    readout:
      remaining.toLocaleString('en') +
      (remaining === 1 ? ' light-year to Earth' : ' light-years to Earth'),
  };
}

export function flareMoment(tick: number): FlareMoment {
  const index = STOPS.findLastIndex((stop) => stop.tick <= tick);
  const stop = STOPS[index] ?? STOPS[0];
  const next = STOPS[index + 1];
  const local = tick >= LOCAL;
  const year =
    !local && next
      ? Math.min(
          2003,
          Math.round(
            stop.year + ((next.year - stop.year) * (tick - stop.tick)) / (next.tick - stop.tick),
          ),
        )
      : 2004;
  return {
    tick,
    local,
    year,
    ...clock(tick, year),
    stop,
    travelled: (year - START) / DISTANCE,
    previous: tick > stop.tick ? stop.tick : (STOPS[index - 1]?.tick ?? MAGNETAR_START),
    next: next?.tick ?? ECHO,
  };
}

export interface FlareMoment {
  tick: number;
  local: boolean;
  year: number;
  when: string;
  readout: string;
  stop: (typeof STOPS)[number];
  travelled: number;
  previous: number;
  next: number;
}
