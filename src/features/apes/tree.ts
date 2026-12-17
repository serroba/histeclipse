/**
 * The apes' figure (#1786) as pure layout: the hominins before Homo as a bush, Danuvius outside
 * it, the argued rows dashed; each find on its row, at its age, on a linear axis from 13 million
 * years ago to today, so the gap between Danuvius and Toumaï, and the crowd about 3.5 million
 * years ago, are true. Dots within 0.3 Ma on a row are stacked in lanes.
 *
 * Pure.
 */

import { storyTree, type StoryTreeRow } from '../../ui/storyTree';
import { APE_FINDS } from './finds';
import { ROWS, type RowId } from './rows';

/** The rows, top to bottom, as `rows.ts` gives them. */
export const TREE_ROWS: readonly StoryTreeRow<RowId>[] = ROWS.map((row) => ({
  id: row.id,
  label: row.name,
  ...(row.parent === undefined ? {} : { parent: row.parent }),
  ...(row.argued === true ? { argued: true } : {}),
  ...(row.outside === true ? { outside: true } : {}),
}));

/** Each find's row. */
export const FIND_ROWS: readonly (readonly [string, RowId])[] = APE_FINDS.map(
  (find) => [find.id, find.row] as const,
);

/** The bush, its finds placed, on an axis from 13 million years ago to today. */
export const TREE = storyTree(TREE_ROWS, FIND_ROWS, {
  oldestMa: 13,
  youngestMa: 0,
  tickMa: 1,
  closeMa: 0.3,
});
