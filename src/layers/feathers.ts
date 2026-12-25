import { layer } from './layer';

/** Deep time: feathered animals, including Australian museum specimens (#1575). */
export const feathers = layer({
  id: 'feathers',
  label: 'Feathered animals',
  summary: 'Fossil feathers, from Jurassic animals to Miocene Australia.',
  about:
    'Fossils with feathers, or with evidence of them, from Jurassic animals to Miocene Australia. Marked where the plates had them when they lived; tap one for its evidence and museum or paper references.',
  spans: ['all'],
  scales: ['surface'],
  // The first finds, in the Jurassic.
  arrive: { ma: 160, label: 'the Jurassic finds' },
  reach: 'Feathered finds from 168 million years ago to Miocene Australia.',
  // A feather: its vane, its shaft, and two barbs split off.
  icon: [
    'M19.5 4.5c-5 .2-10.3 3.5-12 9.5l-1 4.5 4.5-1c6-1.7 9.3-7 9.5-12z',
    'M4 20L16 8',
    'M10.5 13.5h4M13 11h3.5',
  ],
  story: true,
  why: 'feathers',
});
