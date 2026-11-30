import data from 'astronomia/data/elpMppDe';
import { Moon } from 'astronomia/elp';
import { describe, expect, it, vi } from 'vitest';

import { createMoonEphemeris } from '../../astro/moon';
import type { PlanetEphemeris } from '../../astro/planets';
import type { Ephemerides } from '../part';
import { cycleNames, MARK_WORDS, markedCycle } from './marked';

const moon = createMoonEphemeris(data, Moon);
/** 15 January 2025, TT. */
const MID_JANUARY = 2_460_690.5;

function theories(
  loaded: { moon?: boolean; planets?: PlanetEphemeris | null } = {},
): Pick<Ephemerides, 'moon' | 'planets' | 'loadPlanets'> {
  return {
    moon: () => (loaded.moon === false ? null : moon),
    planets: () => loaded.planets ?? null,
    loadPlanets: vi.fn(() => new Promise<PlanetEphemeris>(() => undefined)),
  };
}

describe('what the bar’s cycle is made of', () => {
  it('names each cycle: the Moon’s month, Earth’s year, a planet’s as seen from Earth', () => {
    expect(cycleNames('moon')).toEqual({
      title: 'The Moon’s month, new Moon to new Moon',
      slider: 'Day in the Moon’s month',
    });
    expect(cycleNames('sun').title).toBe('Earth’s year around the Sun');
    expect(cycleNames('mars').slider).toBe('Day in Mars’s cycle');
  });

  it('says what each of the Moon’s moments means seen from the Moon (#1465)', () => {
    expect(MARK_WORDS.new[1]).toContain('Earth is full');
    expect(MARK_WORDS.full[1]).toContain('Earth is dark');
    expect(MARK_WORDS.rises[0]).toBe('Earth rises');
    expect(MARK_WORDS.sets[0]).toBe('Earth sets');
  });

  it('finds the Moon’s month from orbit with its quarters only, and standing with Earth’s rise and set', () => {
    const orbit = markedCycle(theories(), 'moon', MID_JANUARY, 'orbit');
    expect(orbit?.events.map(({ mark }) => mark)).toEqual(['new', 'first', 'full', 'last', 'new']);
    const standing = markedCycle(theories(), 'moon', MID_JANUARY, 'smythii');
    expect(standing?.events.map(({ mark }) => mark)).toEqual([
      'new',
      'rises',
      'first',
      'full',
      'last',
      'sets',
      'new',
    ]);
  });

  it('waits for a theory not yet loaded, asking for the planets’', () => {
    expect(markedCycle(theories({ moon: false }), 'moon', MID_JANUARY, 'orbit')).toBeNull();
    const waiting = theories();
    expect(markedCycle(waiting, 'mars', MID_JANUARY, 'orbit')).toBeNull();
    expect(waiting.loadPlanets).toHaveBeenCalledOnce();
  });

  it('finds the Sun’s year and a planet’s cycle on the planets’ theory', () => {
    // Earth on a circle a year round, Mars on one 1.88 years round, both from the Sun.
    const circle = (years: number, au: number, jd: number): [number, number, number] => {
      const angle = (2 * Math.PI * (jd - MID_JANUARY)) / (365.25 * years);
      return [au * Math.cos(angle), au * Math.sin(angle), 0];
    };
    const planets = {
      heliocentric: (body: string, jd: number) =>
        body === 'earth' ? circle(1, 1 + 0.0167 * Math.cos(jd / 58.1), jd) : circle(1.88, 1.52, jd),
    } as unknown as PlanetEphemeris;
    const year = markedCycle(theories({ planets }), 'sun', MID_JANUARY, 'orbit');
    expect(year?.events.at(0)?.mark).toBe('perihelion');
    const mars = markedCycle(theories({ planets }), 'mars', MID_JANUARY, 'orbit');
    expect(mars?.events.map(({ mark }) => mark)).toContain('opposite');
  });
});
