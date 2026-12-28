import { layer } from './layer';

/** Where the sea has lost oxygen since 2004, and where it has gained it (#531). */
export const oceanOxygen = layer({
  id: 'oceanOxygen',
  label: 'Ocean oxygen',
  summary: 'Where the sea has lost oxygen since 2004.',
  about:
    'How much oxygen the top 2 km of the sea has lost or gained at each place since 2004. Fish and most other sea animals breathe it, and warmer water holds less. Worked out from floats and ships (GOBAI-O₂, NOAA).',
  spans: ['years'],
  scales: ['surface'],
  reach: 'One trend, 2004–2024, from 64.5° south to 79.5° north, down to 2,000 m.',
  // Bubbles rising under the water's surface.
  icon: [
    'M3 5c1.5-1.3 3-1.3 4.5 0s3 1.3 4.5 0 3-1.3 4.5 0 3 1.3 4.5 0',
    'M9 12.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
    'M15.5 16.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
    'M9.5 21a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z',
  ],
  why: 'oceanOxygen',
});
