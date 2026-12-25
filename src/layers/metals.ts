import { PRESENT_YEAR } from '../time/present';
import { layer } from './layer';

/**
 * One metal at a time, since 1900: a halo of the world's and lights where it comes from, or all
 * of it as one cube at true size (#2075).
 */
export const metals = layer({
  id: 'metals',
  label: 'Metals',
  summary:
    'Copper, gold, steel and four more: how much the world digs or makes, and where, and the land its mines took.',
  about:
    'Pick a metal: a halo round the Earth shows how much of it the world dug or made each year since 1900, and lights show the countries it came from in 2024 and 2025, with their shares (US Geological Survey); white points are mines that report what they dig, from 2000 ([Jasansky et al. 2023](jasansky2023)). Switched, the lights show the land cleared for mines of every kind, every five years from 1985 to 2022 ([Xu et al. 2026](xu2026MinedLandPaper)). A step down from the globe, each metal is one cube at true size, on a made-up plain: all of it the world has dug or made by the year shown.',
  spans: ['years'],
  scales: ['surface'],
  reach:
    'From 1900 to 2025, steel from 1943; the countries in 2024 and 2025; mines from 2000; mined land from 1985 to 2022.',
  // The record ends in 2025: from then to today the halo and the lights stay as they were.
  covers: { years: [1900, PRESENT_YEAR] },
  // An ingot: two of its faces, and the top.
  icon: ['M3 18l3-8h12l3 8z', 'M6 10l2-3h8l2 3', 'M9 14h6'],
  boundary: 'land',
  why: 'metals',
});
