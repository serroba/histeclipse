/**
 * Back to the water's figure (#1753) as pure layout: the land animals, and off them each return to
 * the sea as a row of its own, in the order the story's finds have them go back; each find on the
 * row of its return, at its age, on a time axis from 260 million years ago to today; the argued
 * rows dashed.
 *
 * Pure.
 */

import { storyTree, type StoryTreeRow } from '../../ui/storyTree';
import { SEA_FINDS } from './finds';
import { ROWS, type RowId } from './rows';

/** The rows, top to bottom, as `rows.ts` gives them. */
export const TREE_ROWS: readonly StoryTreeRow<RowId>[] = ROWS.map((row) => ({
  id: row.id,
  label: row.name,
  ...(row.parent === undefined ? {} : { parent: row.parent }),
  ...(row.argued === true ? { argued: true } : {}),
}));

/** Each find's row: the return it belongs to. */
export const FIND_ROWS: readonly (readonly [string, RowId])[] = SEA_FINDS.map(
  (find) => [find.id, find.row] as const,
);

/** The tree, its finds placed, on an axis from 260 million years ago to today. */
export const TREE = storyTree(TREE_ROWS, FIND_ROWS, {
  oldestMa: 260,
  youngestMa: 0,
  tickMa: 20,
});
