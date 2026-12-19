import { layer } from './layer';

/** El Niño and La Niña since 1950, NOAA's two indices side by side (#886). */
export const enso = layer({
  id: 'enso',
  label: 'El Niño and La Niña',
  summary: 'El Niño and La Niña: the tropical Pacific warming and cooling.',
  about:
    'The tropical Pacific each month since 1950, as NOAA’s two indices measure it (RONI, official since 2026, and ONI before it), and before then by ours from two reconstructions of the sea, side by side beside the globe, and where they disagree; on the globe from 1981, the month’s sea surface temperature against normal (OISST), or what El Niño and La Niña usually do to rain (GPCP) and temperature (Berkeley Earth), by either index.',
  spans: ['years'],
  scales: ['surface'],
  reach:
    'From January 1950 to September 2026 by NOAA’s indices, a value a month; from 1854 to 1949 by ours, from ERSST and HadISST.',
  covers: { years: [1854, 2026] },
  // Warm water sloshing one way and back across the Pacific.
  icon: [
    'M5 5h13 M15 2.5L18 5l-3 2.5 M19 10.5H6 M9 8L6 10.5 9 13',
    'M3 18c1.5-1.3 3-1.3 4.5 0s3 1.3 4.5 0 3-1.3 4.5 0 3 1.3 4.5 0',
  ],
  why: 'enso',
});
