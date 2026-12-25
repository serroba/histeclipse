import { layer } from './layer';

/** Where the sea has risen, and how fast, since satellites began to measure it (#528). */
export const seaTrend = layer({
  id: 'seaTrend',
  label: 'Sea level rise',
  summary: 'Where the sea has risen fastest since 1993.',
  about:
    'How fast the sea has risen at each place since 1993, in millimetres a year, measured by satellites (NOAA). It has not risen evenly: some places have gained twice the world’s average, and a few have fallen.',
  spans: ['years'],
  scales: ['surface'],
  reach: 'One trend, from the end of 1992 to early 2025, between about 70° north and south.',
  // A satellite over the sea, its beam down to the water.
  icon: [
    'M10 3h4v4h-4z M4 4h4v2H4z M16 4h4v2h-4z',
    'M12 8.5v1.5 M12 11.5v1.5',
    'M3 16.5c1.5-1.3 3-1.3 4.5 0s3 1.3 4.5 0 3-1.3 4.5 0 3 1.3 4.5 0',
    'M3 21c1.5-1.3 3-1.3 4.5 0s3 1.3 4.5 0 3-1.3 4.5 0 3 1.3 4.5 0',
  ],
  why: 'seaTrend',
});
