import { layer } from './layer';

export const sealevel = layer({
  id: 'sealevel',
  label: 'Sea level',
  summary: 'Sea level through time, as each reconstruction has it.',
  about: 'Sea level through time, as each reconstruction has it, on a chart.',
  spans: ['ice', 'all', 'eons'],
  scales: ['surface'],
  reach: 'Reconstructions in deep time.',
  // A tide gauge's scale beside the water, rising.
  icon: [
    'M5 3v18 M5 6h2.5M5 10.5h2.5M5 15h2.5 M10 14c1.2-1 2.3-1 3.5 0s2.3 1 3.5 0 2.3-1 3.5 0',
    'M10 18.5c1.2-1 2.3-1 3.5 0s2.3 1 3.5 0 2.3-1 3.5 0 M15.5 10V3.5 M13.5 5.5l2-2 2 2',
  ],
  why: 'sealevel',
});
