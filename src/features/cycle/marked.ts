/**
 * What the bottom bar's cycle is made of (#447, #1465): whose it is and what it is called, its
 * moments found on the theories, and each moment's words. The Moon's month, at Earthrise, has
 * Earth's rising and setting where the view stands on the Moon.
 */

import { moonMonth, type MonthMark } from '../../astro/moonMonth';
import { planetCycle, sunCycle, type CycleMark } from '../../astro/planetCycle';
import type { AnyPlanet } from '../../astro/planets';
import { EYE_METRES, MOON_RADIUS_KM, MOON_SITES } from '../../globe/moonSites';
import { PLANET_NAMES } from '../../globe/planetLook';
import type { MoonStand } from '../../state/slices/display';
import type { Ephemerides } from '../part';

/** Each moment's words, and what it means. */
export const MARK_WORDS: Readonly<Record<CycleMark | MonthMark, readonly [string, string]>> = {
  new: ['New Moon', 'The Moon between Earth and the Sun: from the Moon, Earth is full'],
  first: ['First quarter', 'From the Moon, Earth is half lit, waning'],
  full: ['Full Moon', 'Earth between the Moon and the Sun: from the Moon, Earth is dark'],
  last: ['Last quarter', 'From the Moon, Earth is half lit, waxing'],
  rises: ['Earth rises', 'Its centre climbs over the level horizon, as the Moon nods'],
  sets: ['Earth sets', 'Its centre sinks below the level horizon, as the Moon nods'],
  behind: ['Behind the Sun', 'Conjunction: beyond the Sun, lost in its glare'],
  opposite: ['Opposite the Sun', 'Opposition: near its closest and brightest, up all night'],
  between: ['Between us and the Sun', 'Inferior conjunction: closest, its dark side towards us'],
  evening: ['Best in the evening', 'Greatest elongation east of the Sun: highest after sunset'],
  morning: ['Best in the morning', 'Greatest elongation west of the Sun: highest before sunrise'],
  perihelion: ['Earth nearest the Sun', 'Perihelion: the Sun looks its largest'],
  aphelion: ['Earth farthest from the Sun', 'Aphelion: the Sun looks its smallest'],
};

/** Whose cycle the bar shows. */
export type CycleBody = AnyPlanet | 'sun' | 'moon';

/** The track's title and its slider's name, for a body's cycle. */
export function cycleNames(body: CycleBody): { readonly title: string; readonly slider: string } {
  if (body === 'moon') {
    return { title: 'The Moon’s month, new Moon to new Moon', slider: 'Day in the Moon’s month' };
  }
  if (body === 'sun')
    return { title: 'Earth’s year around the Sun', slider: 'Day in Earth’s year' };
  const planet = PLANET_NAMES[body];
  return { title: `${planet}’s cycle, as seen from Earth`, slider: `Day in ${planet}’s cycle` };
}

/** A cycle's moments, TT: a planet's or the Sun's, or the Moon's month. */
export interface Marked {
  readonly start: number;
  readonly end: number;
  readonly events: readonly { readonly mark: CycleMark | MonthMark; readonly jdTT: number }[];
}

/**
 * The cycle round `jdTT`, or null while its theory loads (the planets' is asked for); the Moon's
 * month with Earth's rising and setting where the view stands on the Moon.
 */
export function markedCycle(
  ephemerides: Pick<Ephemerides, 'moon' | 'planets' | 'loadPlanets'>,
  body: CycleBody,
  jdTT: number,
  stand: MoonStand,
): Marked | null {
  if (body === 'moon') {
    const moon = ephemerides.moon();
    if (moon === null) return null;
    const site = stand === 'orbit' ? null : MOON_SITES[stand];
    const place =
      site === null
        ? null
        : { ...site, radiusKm: MOON_RADIUS_KM + (site.groundMetres + EYE_METRES) / 1000 };
    return moonMonth(moon, jdTT, place);
  }
  const theory = ephemerides.planets();
  if (theory === null) {
    void ephemerides.loadPlanets();
    return null;
  }
  return body === 'sun' ? sunCycle(theory, jdTT) : planetCycle(theory, body, jdTT);
}
