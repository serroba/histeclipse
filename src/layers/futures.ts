import { layer } from './layer';

/** IPCC AR6 projections at the bar's year, along the path picked (#2182). */
export const futures = layer({
  id: 'futures',
  label: 'Climate futures',
  summary: 'What each emissions path means for a place, year by year to 2100.',
  about:
    'What the years after today could bring to a place on each emissions path: heat, rain, food, coasts and wildlife, at the year on the bar. Compare two paths, or four levels of global warming, and see where the climate models agree.',
  spans: ['years'],
  scales: ['surface'],
  reach:
    'IPCC projections for the years after today, to 2100; before that, the measured warming since 1851.',
  icon: [
    'M14 3.5a9 9 0 1 0 1 16.5M3 12h10M12 3c-5 4-5 14 0 18',
    'M17 5a2 2 0 0 1 4 0v8a3.5 3.5 0 1 1-4 0zM19 9v7',
  ],
  why: 'futures',
});
