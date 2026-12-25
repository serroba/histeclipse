import { layer } from './layer';

/** Named periods for a place (PeriodO), each by its source, said in About here (#2245). */
export const periods = layer({
  id: 'periods',
  label: 'Named periods',
  summary: 'The named periods of history and archaeology for a place.',
  about:
    'The archaeological and historical periods named for a place, each by its source (PeriodO), listed in About here.',
  spans: ['years'],
  scales: ['surface'],
  here: true,
  reach: 'Periods of the last 11,700 years.',
  // A timeline cut into named spans.
  icon: ['M3 13h18 M3 9v8M21 9v8M9 10.5v5M15 10.5v5 M6 6h.01M12 6h.01M18 6h.01'],
  why: 'periods',
});
