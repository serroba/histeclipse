/**
 * The metals the Metals layer shows (#2075), of the thirty materials in `extraction/minerals.json`,
 * the most tonnes a year first: their ids, as a link's `metal` and the files name them, and their
 * names. Loaded with the site, so nothing else.
 *
 * Pure.
 */

export const METALS = [
  'steel',
  'aluminium',
  'copper',
  'nickel',
  'cobalt',
  'silver',
  'gold',
] as const;

export type MetalId = (typeof METALS)[number];

export const METAL_NAMES: Readonly<Record<MetalId, string>> = {
  steel: 'Steel',
  aluminium: 'Aluminium',
  copper: 'Copper',
  nickel: 'Nickel',
  cobalt: 'Cobalt',
  silver: 'Silver',
  gold: 'Gold',
};
