import { layer } from './layer';

/** The ocean's temperature at the surface, 100 m and 700 m each month since 1940 (#590). */
export const oceanTemp = layer({
  id: 'oceanTemp',
  label: 'Ocean temperature',
  summary: 'The ocean’s temperature each month, from the surface down.',
  about:
    'The ocean’s temperature each month since 1940 at the surface, 100 m or 700 m, and each year from 2,000 to 5,000 m, against the 1991–2020 mean (IAP v4.2): warming going down, and El Niño’s warm water sliding east under the Pacific.',
  spans: ['years'],
  scales: ['surface'],
  reach:
    'From January 1940 to September 2026, a map a month at each depth to 700 m; a map a year from 2,000 to 5,000 m.',
  covers: { years: [1940, 2026] },
  // A thermometer beside the waves: the sea's own temperature.
  icon: [
    'M6 4a2 2 0 0 1 4 0v9.5a4 4 0 1 1-4 0z M8 9v7 M13 10c1.3-1 2.7-1 4 0s2.7 1 4 0',
    'M13 15c1.3-1 2.7-1 4 0s2.7 1 4 0',
  ],
  why: 'oceanTemp',
});
