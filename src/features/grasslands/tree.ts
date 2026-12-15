/**
 * The grasslands' figure (#1781) as pure layout: a row for each region, none nested; each find on
 * its region's row, at its age, on a linear axis from 120 million years ago to today, so the long
 * wait between the first grasses and the first grasslands is true. Dots within 2 Ma on a row are
 * stacked in lanes: the Late Miocene's finds crowd a few pixels.
 *
 * Pure.
 */

import { storyTree, type StoryTreeRow } from '../../ui/storyTree';
import { GRASS_FINDS, type Region } from './finds';
import { REGIONS } from './regions';

/** The rows, top to bottom: the regions in `regions.ts`'s order. */
export const TREE_ROWS: readonly StoryTreeRow<Region>[] = REGIONS.map((region) => ({
  id: region.id,
  label: region.name,
}));

/** Each find's row: its region. */
export const FIND_ROWS: readonly (readonly [string, Region])[] = GRASS_FINDS.map(
  (find) => [find.id, find.region] as const,
);

/** The rows, their finds placed, on an axis from 120 million years ago to today. */
export const TREE = storyTree(TREE_ROWS, FIND_ROWS, {
  oldestMa: 120,
  youngestMa: 0,
  tickMa: 20,
  closeMa: 2,
});
