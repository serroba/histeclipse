/**
 * The rows of the grasslands' figure (#1781): a region each, none nested, as the story asks when
 * and where grasslands spread, region by region. Each find sits on its region's row at its age.
 *
 * Pure.
 */

import type { Region } from './finds';

export interface RegionRow {
  readonly id: Region;
  readonly name: string;
}

export const REGIONS: readonly RegionRow[] = [
  { id: 'north-america', name: 'North America' },
  { id: 'south-america', name: 'South America' },
  { id: 'africa', name: 'Africa' },
  { id: 'europe-west-asia', name: 'Greece and Anatolia' },
  { id: 'south-asia', name: 'India and Pakistan' },
  { id: 'east-asia', name: 'China and Central Asia' },
  { id: 'australia', name: 'Australia' },
];

/** A region's name, as the figure and the cards name it. */
export function regionName(region: Region): string {
  return REGIONS.find((each) => each.id === region)?.name ?? region;
}
