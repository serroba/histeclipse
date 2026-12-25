import { layer } from './layer';

/** What radiocarbon cannot reach, and what dates older things instead. */
export const CARBON_LIMIT =
  'After about 50,000 years too little carbon-14 is left to measure, so older things are dated by other clocks, such as potassium–argon and uranium–lead.';

/** Where cosmic rays make carbon-14, by latitude, for a field and a Sun (Kovaltsov et al. 2012). */
export const carbonMade = layer({
  id: 'carbonMade',
  label: 'Carbon-14 made in the sky',
  summary: 'Where cosmic rays make carbon-14, high in the air.',
  about:
    'Where cosmic rays make carbon-14, high in the air: most over the poles, where Earth’s magnetic field shields least. Try another field or Sun, and follow it into living things.',
  spans: ['years', 'ice'],
  scales: ['surface'],
  explains: 'radiocarbon',
  reach: `${CARBON_LIMIT} Drawn on the Holocene and Ice ages spans, for the last 50,000 years.`,
  // A cosmic ray striking from above, and the atom it breaks.
  icon: [
    'M3 3l8 8 M11 6.5V11H6.5 M16 13a3 3 0 1 0 0 6a3 3 0 1 0 0-6z M20.5 11.5l1-1 M21 16h1.5',
    'M19.5 20.5l1 1',
  ],
  why: 'carbonMade',
});
