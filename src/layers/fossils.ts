import { layer } from './layer';

/** Deep time: fossils of four groups of animals and three of plants, where they lay then. */
export const fossils = layer({
  id: 'fossils',
  label: 'Fossils',
  summary: 'Where fossils of four animal groups lay in their time.',
  about:
    'Fossils of four groups of animals and three of plants from the Paleobiology Database, where they lay then.',
  spans: ['all'],
  scales: ['surface'],
  reach: 'Counted by 5 million years over the last 540 million.',
  // A fish's skeleton, as it lies in the rock.
  icon: [
    'M3 12c1-2.5 3-3.5 5-3.5v7c-2 0-4-1-5-3.5z M8 12h9 M10.5 8.5v7M13 9v6M15.5 9.5v5',
    'M17 12l4-3.5v7z',
  ],
  why: 'fossils',
});
