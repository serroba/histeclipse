import { layer } from './layer';

/** Deep time: flowering plants, from the first pollen to the first grasses (#1599). */
export const flowers = layer({
  id: 'flowers',
  label: 'Flowers',
  summary: 'Flowering plants, from the first pollen to the first grasses.',
  about:
    'Finds of flowering plants, from the first pollen to the first grasses, marked where the plates had them when they lived; the Jurassic claims are shown as argued. From the Cretaceous, numbered cells show where flowering-plant fossils have been found and recorded. Tap a find for what its paper says, or a cell for its count.',
  spans: ['all'],
  scales: ['surface'],
  // The first flowers widely accepted, in the Early Cretaceous.
  arrive: { ma: 125, label: 'the first flowers' },
  reach: 'Finds and claims from 174 to 66 million years ago.',
  // A flower: four petals round its centre, on a stem.
  icon: [
    'M12 3a2.5 2.5 0 0 1 0 5a2.5 2.5 0 0 1 0-5z',
    'M12 10a2.5 2.5 0 0 1 0 5a2.5 2.5 0 0 1 0-5z',
    'M6 9a2.5 2.5 0 0 1 5 0a2.5 2.5 0 0 1-5 0z',
    'M13 9a2.5 2.5 0 0 1 5 0a2.5 2.5 0 0 1-5 0z',
    'M12 15v6M12 18.5c-1.5-1.5-3.5-2-5-1.5M12 19.5c1.5-1.5 3.5-2 5-1.5',
  ],
  story: true,
  why: 'flowers',
});
