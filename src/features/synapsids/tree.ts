/**
 * The road to mammals' figure (#1759) as pure layout: the synapsid tree, the amniotes at its root,
 * the varanopids, the therapsids, the crown mammals and the therians dashed; each find on its
 * branch, at its age, on a time axis from 320 to 110 million years ago, so the first synapsids and
 * the Early Cretaceous mammals, and Juramaia's two ages in the notes, fit on it.
 *
 * Pure.
 */

import { storyTree, type StoryTreeRow } from '../../ui/storyTree';
import { SYNAPSID_FINDS } from './finds';
import { ROWS, type RowId } from './rows';

/** The rows, top to bottom, as `rows.ts` gives them. */
export const TREE_ROWS: readonly StoryTreeRow<RowId>[] = ROWS.map((row) => ({
  id: row.id,
  label: row.name,
  ...(row.parent === undefined ? {} : { parent: row.parent }),
  ...(row.argued === true ? { argued: true } : {}),
}));

/** Each find's row: its branch. */
export const FIND_ROWS: readonly (readonly [string, RowId])[] = SYNAPSID_FINDS.map(
  (find) => [find.id, find.row] as const,
);

/** The tree, its finds placed, on an axis from 320 to 110 million years ago. */
export const TREE = storyTree(TREE_ROWS, FIND_ROWS, {
  oldestMa: 320,
  youngestMa: 110,
  tickMa: 30,
});
