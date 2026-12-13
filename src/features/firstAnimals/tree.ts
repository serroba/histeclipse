/**
 * First animals' figure (#1757) as pure layout: the early animal tree, comb jellies and sponges
 * side by side at its base, dashed; each find on its branch, at its age, on a time axis from 620
 * to 500 million years ago, so the Weng'an embryo-like fossils, about 609 Ma, are on it.
 *
 * Pure.
 */

import { storyTree, type StoryTreeRow } from '../../ui/storyTree';
import { ANIMAL_FINDS } from './finds';
import { ROWS, type RowId } from './rows';

/** The rows, top to bottom, as `rows.ts` gives them. */
export const TREE_ROWS: readonly StoryTreeRow<RowId>[] = ROWS.map((row) => ({
  id: row.id,
  label: row.name,
  ...(row.parent === undefined ? {} : { parent: row.parent }),
  ...(row.argued === true ? { argued: true } : {}),
  ...(row.outside === true ? { outside: true } : {}),
}));

/** Each find's row: its branch. */
export const FIND_ROWS: readonly (readonly [string, RowId])[] = ANIMAL_FINDS.map(
  (find) => [find.id, find.row] as const,
);

/** The tree, its finds placed, on an axis from 620 to 500 million years ago. */
export const TREE = storyTree(TREE_ROWS, FIND_ROWS, {
  oldestMa: 620,
  youngestMa: 500,
  tickMa: 20,
});
