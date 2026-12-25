import { PRESENT_YEAR } from '../time/present';
import { layer } from './layer';

/**
 * The nine planetary boundaries (#434), as a wheel beside the globe: where each stood in the
 * latest assessment of the year shown, Richardson et al. (2023) or the Planetary Health Check
 * 2026. Assessments, not a record through time: before the first, it draws nothing. Opened from
 * the Boundaries sheet, the header's (#2245).
 */
export const boundaries = layer({
  id: 'boundaries',
  label: 'Planetary boundaries',
  summary: 'The nine planetary boundaries, and how far each is crossed.',
  about:
    'The nine Earth-system processes that keep the planet in a Holocene-like state, each with a boundary to human pressure, as a wheel beside the globe: where each control variable stood in the latest assessment of the year shown, inside its safe space, in the zone of increasing risk, or in the high-risk zone. From 2026 the Planetary Health Check 2026, with [Richardson et al. (2023)](richardson2023) beside it to compare; from 2023 to 2025, [Richardson et al.](richardson2023) alone.',
  spans: ['years'],
  scales: ['surface'],
  header: true,
  reach: `Two assessments, not a record through time: Richardson et al. (2023), shown from 2023, and the Planetary Health Check 2026, from 2026 to ${String(PRESENT_YEAR)}.`,
  covers: { years: [2023, PRESENT_YEAR] },
  // The planetary boundaries' diagram: a safe ring round Earth, and wedges out from it.
  icon: [
    'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18z M12 8.5a3.5 3.5 0 1 0 0 7a3.5 3.5 0 1 0 0-7z',
    'M12 3v5.5M12 15.5V21 M4.2 7.5l4.8 2.75M15 13.75l4.8 2.75',
    'M4.2 16.5L9 13.75M15 10.25l4.8-2.75',
  ],
  why: 'boundaries',
});
