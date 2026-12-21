/** Eclipses as the interface talks about them: when, which one, how deep. */

import { greatestEclipseUT, type CatalogRecord } from '../data/catalog.ts';
import type { LunarEclipse } from '../data/lunarCatalog';
import type { SolarEclipse } from '../data/solarCatalog';
import type { GeoPoint } from '../core/geo';
import type { Moment } from '../time/moment';
import type { Selection } from '../data/eclipseKind';
import {
  calendarDate,
  historicalCalendar,
  julianDay,
  julianDayNumber,
  type CalendarDate,
  type JulianDay,
} from '../time/julianDay.ts';
import { maximumEclipseAt } from './solar.ts';

const MINUTES_PER_DAY = 1440;

/** Greatest eclipse in UT, to the nearest minute, in the calendar in use at the time. */
export function eclipseMoment(eclipse: CatalogRecord): Moment {
  return momentAt(greatestEclipseUT(eclipse));
}

/**
 * The moment to show an eclipse at for someone standing at `place`: when a solar eclipse is
 * deepest there, so every view of it agrees with the card. Greatest eclipse otherwise: for
 * lunar eclipses, with no place, or where the Moon's shadow misses.
 */
export function eclipseMomentAt(
  eclipse: LunarEclipse | SolarEclipse,
  place: GeoPoint | null,
): Moment {
  if (place === null || !isSolar(eclipse)) return eclipseMoment(eclipse);
  const deepest = maximumEclipseAt(eclipse.elements, eclipse.deltaT, place);
  if (deepest === null) return eclipseMoment(eclipse);
  return momentAt(julianDayNumber(deepest.jdTT - eclipse.deltaT / 86_400));
}

/** A UT Julian Day as a moment, to the nearest minute, in the calendar in use at the time. */
export function momentAt(jdUT: JulianDay): Moment {
  // Round first, then split into day and minute, so 23:59:40 becomes 00:00 the next day.
  const minutes = Math.round((jdUT + 0.5) * MINUTES_PER_DAY);
  const midnight = julianDayNumber(Math.floor(minutes / MINUTES_PER_DAY) - 0.5);
  const date = calendarDate(midnight, historicalCalendar(midnight));
  return { date, minuteOfDay: minutes % MINUTES_PER_DAY };
}

export function eclipseSelection(eclipse: LunarEclipse | SolarEclipse): Selection {
  return { kind: isSolar(eclipse) ? 'solar' : 'lunar', date: eclipseMoment(eclipse).date };
}

export function isSolar(eclipse: LunarEclipse | SolarEclipse): eclipse is SolarEclipse {
  return 'elements' in eclipse;
}

function sameDay(a: CalendarDate, b: CalendarDate): boolean {
  // Compare as Julian Days, so the calendar each date is written in doesn't matter.
  return Math.floor(julianDay(a) + 0.5) === Math.floor(julianDay(b) + 0.5);
}

/** The eclipse a link's `sel` parameter points at, if it is among `eclipses`. */
export function findSelected<Eclipse extends LunarEclipse | SolarEclipse>(
  eclipses: readonly Eclipse[],
  selection: Selection | null,
): Eclipse | undefined {
  if (selection === null) return undefined;
  return eclipses.find(
    (eclipse) =>
      eclipseSelection(eclipse).kind === selection.kind &&
      sameDay(eclipseMoment(eclipse).date, selection.date),
  );
}

const SOLAR_KIND_NAMES = {
  total: 'Total solar eclipse',
  annular: 'Annular solar eclipse',
  hybrid: 'Hybrid solar eclipse',
  partial: 'Partial solar eclipse',
} as const;

/** What each kind means, for a reader who has never seen one (#1571). */
const SOLAR_KIND_MEANINGS = {
  total:
    'The Moon covers the whole Sun. Along a narrow path, day turns to dusk for a few minutes; either side of it, people see the Sun only partly covered.',
  annular:
    'The Moon is a little too far from Earth to cover the whole Sun, so along its path a bright ring of Sun is left round it (annulus is Latin for ring).',
  hybrid:
    'Total along part of its path, and annular (a ring of Sun round the Moon) along the rest: the Moon’s shadow only just reaches the ground.',
  partial:
    'The Moon covers only part of the Sun: its dark central shadow misses the Earth, so nowhere sees the Sun fully covered.',
} as const;

/** A described eclipse: its kind, how deep, and what each of those means in everyday words. */
export interface EclipseWords {
  readonly title: string;
  readonly depth: string;
  readonly meaning: string;
  readonly depthMeaning: string;
}

/** "Total solar eclipse", plus the magnitude at greatest eclipse. */
export function describeSolarEclipse(eclipse: SolarEclipse): EclipseWords {
  return {
    title: SOLAR_KIND_NAMES[eclipse.kind],
    depth: `magnitude ${eclipse.magnitude.toFixed(3)} at greatest eclipse`,
    meaning: SOLAR_KIND_MEANINGS[eclipse.kind],
    depthMeaning:
      'Magnitude: how much of the Sun’s width the Moon covers at the eclipse’s height; 1 or more means all of it.',
  };
}

const KIND_NAMES = {
  total: 'Total lunar eclipse',
  partial: 'Partial lunar eclipse',
  penumbral: 'Penumbral lunar eclipse',
} as const;

const LUNAR_KIND_MEANINGS = {
  total:
    'The Earth’s shadow covers the whole Moon. It does not go black but turns a dull copper red, lit by sunlight bent through the Earth’s air.',
  partial: 'Part of the Moon goes into the Earth’s dark shadow, so a bite seems taken out of it.',
  penumbral:
    'The Moon passes only through the Earth’s faint outer shadow: it dims so little that many people never notice.',
} as const;

/** "Total lunar eclipse", plus how deep: umbral magnitude, or penumbral for faint ones. */
export function describeLunarEclipse(eclipse: LunarEclipse): EclipseWords {
  const penumbral = eclipse.kind === 'penumbral';
  return {
    title: KIND_NAMES[eclipse.kind],
    depth: penumbral
      ? `penumbral magnitude ${eclipse.penumbralMagnitude.toFixed(2)}`
      : `umbral magnitude ${eclipse.umbralMagnitude.toFixed(2)}`,
    meaning: LUNAR_KIND_MEANINGS[eclipse.kind],
    depthMeaning: penumbral
      ? 'Penumbral magnitude: how much of the Moon’s width is in the Earth’s faint outer shadow.'
      : 'Umbral magnitude: how much of the Moon’s width is in the Earth’s dark shadow; 1 or more means all of it.',
  };
}

/** How far a moment is from greatest eclipse, in words (#954): "83 min before greatest". */
export function fromGreatest(minutes: number): string {
  const amount = `${String(Math.abs(minutes))} min`;
  if (minutes === 0) return 'at greatest eclipse';
  return minutes < 0 ? `${amount} before greatest` : `${amount} after greatest`;
}
