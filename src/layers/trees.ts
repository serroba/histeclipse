import { layer } from './layer';

/** Deep time: trees, from the first forests to living trees of old branches (#1602). */
export const trees = layer({
  id: 'trees',
  label: 'Trees',
  summary: 'Forests and trees, from the first forests to living trees of old branches.',
  about:
    'The tree form arose many times, in branches of the plant family that are not each other’s nearest kin. Fossil forests, trunks and woods, from the first forests to living trees of old branches, each marked where the plates had it when it grew and coloured by its branch. Tap one for what its paper says.',
  spans: ['all'],
  scales: ['surface'],
  // The coal forests' scale trees, tree ferns and cordaites, buried at Wuda 298 million years ago.
  arrive: { ma: 300, label: 'the coal forests' },
  reach: 'Forests and trees from 390 million years ago to today.',
  // A tree: a round crown on a trunk, two boughs, the ground.
  icon: [
    'M12 3a6 6 0 0 1 6 6a5 5 0 0 1-3.5 4.8h-5A5 5 0 0 1 6 9a6 6 0 0 1 6-6z',
    'M12 21v-9M12 15l-2.5-2.5M12 13.5l2.5-2.5',
    'M8 21h8',
  ],
  story: true,
  why: 'trees',
});
