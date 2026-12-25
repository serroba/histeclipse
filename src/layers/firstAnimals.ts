import { layer } from './layer';

/** Deep time: First animals, from the Ediacaran to the Cambrian explosion (#1757). */
export const firstAnimals = layer({
  id: 'firstAnimals',
  label: 'First animals',
  summary:
    'The first animals, find by find, from the Ediacaran’s fronds to the Cambrian explosion.',
  about:
    'The first animals, from the Weng’an embryo-like fossils and the fronds of Newfoundland and Charnwood, through Dickinsonia, Kimberella and the first shells, burrows and reefs, to the Cambrian’s eyes and limbs at Chengjiang, Sirius Passet, Emu Bay and the Burgess Shale. Each find is marked where the plates had it when it lived, coloured by its body plan and placed on the early animal tree. Tap one for what its paper says, and what is argued.',
  // Its oldest finds are older than the 540 Myr span reaches.
  spans: ['eons', 'all'],
  scales: ['surface'],
  // Dickinsonia and its cholesterol, about 558 million years ago.
  arrive: { ma: 558, label: 'Dickinsonia' },
  reach: 'Finds from 609 to 502 million years ago.',
  // A frond on its holdfast.
  icon: [
    'M12 21V5',
    'M12 21a2 2 0 1 0 0-.1',
    'M12 8l-4-2M12 11l-4-2M12 14l-4-2M12 8l4-2M12 11l4-2M12 14l4-2',
  ],
  story: true,
  why: 'firstAnimals',
});
