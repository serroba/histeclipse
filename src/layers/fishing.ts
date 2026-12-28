import { PRESENT_YEAR } from '../time/present';
import { layer } from './layer';

/** The wild fish landed from each of FAO's sea areas, each year since 1950 (#2081). */
export const fishing = layer({
  id: 'fishing',
  label: 'Fishing',
  summary: 'How much wild fish comes out of each part of the sea, each year since 1950.',
  about:
    'How many kilograms of fish, shellfish and other wild animals were landed from each square kilometre of sea, in each of the 19 areas FAO counts by ([FAO 2026](fishstat)). The world’s catch grew from 17 million tonnes in 1950 to 86 million in 1996, and has not been as large since. In 1950 most came from the North Atlantic and the Northwest Pacific; by 2024 two thirds came from other waters. A strip under the years’ slider draws the world’s whole wild catch beside what is farmed, which drew level with it in 2021.',
  spans: ['years'],
  scales: ['surface'],
  reach: 'Each year from 1950 to 2024.',
  // The record ends in 2024: from then to today it stays as it was.
  covers: { years: [1950, PRESENT_YEAR] },
  // A fish.
  icon: [
    'M3 12c3.5-5 9.5-6 14-1.2L21.5 7v10L17 13.2C12.5 18 6.5 17 3 12z',
    'M8 11.2h.01',
    'M12 9.5c1 1.6 1 3.4 0 5',
  ],
  boundary: 'biosphere',
  why: 'fishing',
});
