import { layer } from './layer';

/** Deep time: the road to mammals, the synapsids as the jaw joint became the middle ear (#1759). */
export const synapsids = layer({
  id: 'synapsids',
  label: 'The road to mammals',
  summary:
    'The synapsids, find by find, from the first of them to the early mammals, as jaw bones became ear bones.',
  about:
    'The synapsids, the mammals’ line: the first of them in the coal forests’ tree stumps, Dimetrodon and the caseids, the therapsids of the Permian and Lystrosaurus across the end-Permian, the cynodonts, Morganucodon with two jaw joints, and the first mammals with a free middle ear. Each find is marked where the plates had it when it lived, coloured by its jaw joint and middle ear, and placed on the synapsid tree. Tap one for what its paper says, and what is argued.',
  spans: ['all'],
  scales: ['surface'],
  // Morganucodon and Kuehneotherium, two jaw joints at once, about 200 million years ago.
  arrive: { ma: 200, label: 'Morganucodon' },
  reach: 'Finds from 311 to 117 million years ago.',
  // A lower jaw, and the ear's small bones beside its hinge.
  icon: ['M4 15c3 2 9 2 13-1l3-4', 'M20 10l-2-3', 'M7 9a2 2 0 1 0 0.1 0', 'M11 7l2 2'],
  story: true,
  why: 'synapsids',
});
