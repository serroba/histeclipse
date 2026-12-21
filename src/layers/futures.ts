import { layer } from './layer';

/** IPCC AR6 projections indexed by warming level, independent of the historical clock. */
export const futures = layer({
  id: 'futures',
  label: 'Climate futures',
  summary: 'Compare local warming and rainfall at four levels of global warming.',
  about:
    'Compare projected temperature and rainfall at 1.5, 2, 3 and 4°C of global warming. Tap the globe to see where the climate models agree.',
  spans: ['years'],
  scales: ['surface'],
  reach: 'IPCC projections by warming level above 1850–1900, independent of the year shown.',
  icon: [
    'M14 3.5a9 9 0 1 0 1 16.5M3 12h10M12 3c-5 4-5 14 0 18',
    'M17 5a2 2 0 0 1 4 0v8a3.5 3.5 0 1 1-4 0zM19 9v7',
  ],
  why: 'futures',
});
