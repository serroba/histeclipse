/**
 * What is told of a comet (#1329): what it is known for, what it is, the return it is on (when
 * nearest the Sun, and how near), its lap, and how well its place is known, with its sources.
 */

import { lapDays, type Apparition, type Comet } from '../../astro/comets';
import { SOURCES } from '../../sources/registry';
import { COMET_NOTES } from '../../text/cometFacts';
import { shortDate } from '../../time/calendars';
import { calendarDate, historicalCalendar, type JulianDay } from '../../time/julianDay';
import { astronomicalYear, formatYear } from '../../time/year';
import type { MarkerCardContent } from '../../ui/markerCard';

const DAYS_PER_YEAR = 365.25;

/** A moment as a card writes it: "9 Feb 1986", "25 May 240 BCE". */
function dated(jd: number): string {
  const day = jd as JulianDay;
  const { year } = calendarDate(day, historicalCalendar(day));
  return `${shortDate('western', day)} ${formatYear(astronomicalYear(year))}`;
}

/** What kind of comet it is, by its orbit at this return. */
function kind(comet: Comet, apparition: Apparition): string {
  if (comet.periodic) return `Periodic comet, ${comet.designation}`;
  if (apparition.eccentricity >= 1) {
    return `Comet ${comet.designation}, on a slightly open orbit: it may never come back`;
  }
  return `Long-period comet, ${comet.designation}`;
}

export function cometCard(comet: Comet, apparition: Apparition, jdTT: number): MarkerCardContent {
  const lap = lapDays(apparition);
  const note = COMET_NOTES[comet.key];
  const sources = (note?.sources ?? []).flatMap((id) =>
    id in SOURCES ? [SOURCES[id as keyof typeof SOURCES]] : [],
  );
  const returns = comet.apparitions.filter((a) => a.predicted !== true).length;
  const sbdb = `https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html#/?sstr=${encodeURIComponent(comet.designation)}`;
  const nearest = `${apparition.qAu.toFixed(apparition.qAu < 0.1 ? 4 : 2)} AU from the Sun`;
  return {
    title: comet.name,
    facts: [
      // What it is known for leads, where it is known for something.
      ...(note === undefined ? [] : [['What', note.text] as const]),
      [note === undefined ? 'What' : 'Kind', kind(comet, apparition)],
      [
        'This return',
        `${apparition.predicted === true ? 'To be nearest' : jdTT < apparition.perihelionJdTT ? 'Nearest' : 'Was nearest'} the Sun on ${dated(apparition.perihelionJdTT)}, ${nearest}`,
      ],
      ...(lap === null || lap > 1000 * DAYS_PER_YEAR
        ? []
        : [
            [
              'Orbit',
              `Once round every ${(lap / DAYS_PER_YEAR).toFixed(lap < 100 * DAYS_PER_YEAR ? 1 : 0)} years${comet.periodic ? ` · ${String(returns)} returns JPL has an orbit for` : ''}`,
            ] as const,
          ]),
      [
        'Where',
        apparition.predicted === true
          ? `Predicted: its newest orbit carried on with the planets’ pull; drawn within ${apparition.offDegrees.toFixed(1)}° of that, seen from the Sun`
          : `Within ${apparition.offDegrees.toFixed(1)}° of JPL’s place on this return, seen from the Sun`,
      ],
    ],
    links: [
      { label: 'JPL Small-Body Database', href: sbdb },
      ...sources.map((source) => ({ label: source.name, href: source.url })),
    ],
    note: 'Where it is: its orbit at this return, from JPL Horizons. Its tail is drawn pointing away from the Sun, its length only a rough guide.',
  };
}
