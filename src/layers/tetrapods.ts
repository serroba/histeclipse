import { layer } from './layer';

/** Deep time: four-limbed animals, how fish came onto land, find by find (#1728). */
export const tetrapods = layer({
  id: 'tetrapods',
  label: 'Four-limbed animals',
  summary: 'How fish came onto land, find by find, from lobe fins to the first egg-layers.',
  about:
    'Fishes on the line toward the four-limbed animals, the first limbed animals and their footprints, the finds that filled Romer’s gap, and Hylonomus, an early egg-layer: each marked where the plates had it when it lived, and coloured by what its limbs were. Tap one for what its paper says, and what is argued.',
  spans: ['all'],
  scales: ['surface'],
  // Tiktaalik's streams, about 381 million years ago.
  arrive: { ma: 381, label: 'Tiktaalik' },
  reach: 'Fishes and four-limbed animals from 409 to 318 million years ago.',
  // A four-limbed animal from above: a body with a tail, and four legs.
  icon: ['M4 12c3-1.5 9-1.5 12 0c1.5.7 3 .7 4 0', 'M8 12l-2-4M8 12l-2 4M14 12l2-4M14 12l2 4'],
  story: true,
  why: 'tetrapods',
});
