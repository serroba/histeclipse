import { layer } from './layer';

/** Deep time: the dinosaurs, from their first kin to the impact (#1767). */
export const dinosaurs = layer({
  id: 'dinosaurs',
  label: 'The dinosaurs',
  summary:
    'From their first kin to the impact, find by find, on the dinosaur tree, and what is argued.',
  about:
    'The dinosaurs, from the footprints of their first kin about 250 million years ago, through Ischigualasto and the Carnian rains, the long-necked sauropodomorphs, the bird-hipped ornithischians and the meat-eating theropods, to the impact’s day at Tanis, 66 million years ago. Each find is marked where the plates had it when it lived and coloured by its lineage, its outline dashed where its place or claim is argued; the figure draws the dinosaur tree, the classic split solid and the Ornithoscelida proposal dashed. The birds are the Feathered animals’ and Flight’s. Tap a find for what its paper says, and what is argued.',
  spans: ['all'],
  scales: ['surface'],
  // Ischigualasto, about 230 million years ago, the dawn of the dinosaurs.
  arrive: { ma: 230.25, label: 'Ischigualasto' },
  reach: 'Finds from 250 to 66 million years ago.',
  // A three-toed footprint.
  icon: ['M12 21v-7', 'M12 14 7 5', 'M12 14l5-9', 'M12 14V3', 'M9 21h6'],
  story: true,
  why: 'dinosaurs',
});
