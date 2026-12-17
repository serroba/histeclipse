/**
 * The four-limbed animals' figure, "From fins to limbs" (#1728), as pure layout: a coarse tree,
 * top to bottom, from the lobe-finned fishes to the amphibian and amniote lines, each find on the
 * row its own paper places it on, at its age, on a time axis from 420 to 310 million years ago;
 * the argued rows dashed, and a find placed on no branch outside the tree.
 *
 * Pure.
 */

import { storyTree, type StoryTreeRow } from '../../ui/storyTree';
import { TETRAPOD_FINDS } from './finds';
import { ROWS, type RowId } from './rows';

/** The rows, top to bottom, as `rows.ts` gives them. */
export const TREE_ROWS: readonly StoryTreeRow<RowId>[] = ROWS.map((row) => ({
  id: row.id,
  label: row.name,
  ...(row.parent === undefined ? {} : { parent: row.parent }),
  ...(row.argued === true ? { argued: true } : {}),
  ...(row.outside === true ? { outside: true } : {}),
}));

/** Each find's row, as its paper places it. */
export const FIND_ROWS: readonly (readonly [string, RowId])[] = TETRAPOD_FINDS.map(
  (find) => [find.id, find.row] as const,
);

/** The tree, its finds placed, on an axis from 420 to 310 million years ago. */
export const TREE = storyTree(TREE_ROWS, FIND_ROWS, {
  oldestMa: 420,
  youngestMa: 310,
  tickMa: 10,
});
