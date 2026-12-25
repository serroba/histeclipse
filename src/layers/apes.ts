import { layer } from './layer';

/** Deep time: our ape ancestors before Homo, and how they walked (#1786). */
export const apes = layer({
  id: 'apes',
  label: 'Apes before Homo',
  summary:
    'The hominins before Homo, 7 to 2.5 million years ago, and how each walked: upright, climbing, or argued.',
  about:
    'Our ape ancestors before Homo, find by find, from Toumaï and its argued femur in Chad about 7 million years ago, through Orrorin, Ardi, the Laetoli footprints, Lucy, the Dikika child, the Burtele foot and the Sterkfontein skeletons, to the Taung child, with Australopithecus sediba after the end and Danuvius, an ape outside them. Each find is marked where the plates had it when it lived and coloured by how it walked, as its bones or tracks argue: upright on the ground, upright with climbing, or argued, its outline dashed and its card quoting both readings. The figure sets the finds on their branches through time. Tap a find for what its papers say, and who says otherwise. Homo is the Humans layer’s.',
  spans: ['all'],
  scales: ['surface'],
  // The Laetoli footprints, 3.66 million years ago.
  arrive: { ma: 3.66, label: 'the Laetoli footprints' },
  reach: 'Finds from about 12 to 2 million years ago.',
  // A footprint.
  icon: [
    'M9 21c-2 0-3-2-3-5s1-6 3-6 3 3 3 6-1 5-3 5z',
    'M14 7a1.2 1.2 0 1 0 0.1 0',
    'M17 8.5a1 1 0 1 0 0.1 0',
    'M11 6a1.4 1.4 0 1 0 0.1 0',
  ],
  story: true,
  why: 'apes',
});
