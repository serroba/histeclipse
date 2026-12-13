/**
 * The dinosaurs' figure (#1767) as pure layout: the dinosaur tree, the bird line's archosaurs at
 * its root, the classic Saurischia–Ornithischia split solid, Ornithoscelida a dashed second parent
 * of the theropods and the ornithischians, the silesaurids, the argued early dinosaurs and the
 * herrerasaurids dashed, the impact's finds outside; each find on its row, at its age, on a time
 * axis from 260 to 60 million years ago, so the first kin's footprints and the impact fit on it.
 *
 * Pure.
 */

import { storyTree, type StoryTreeRow } from '../../ui/storyTree';
import { DINOSAUR_FINDS } from './finds';
import { ROWS, type RowId } from './rows';

/** The rows, top to bottom, as `rows.ts` gives them. */
export const TREE_ROWS: readonly StoryTreeRow<RowId>[] = ROWS.map((row) => ({
  id: row.id,
  label: row.name,
  ...(row.parent === undefined ? {} : { parent: row.parent }),
  ...(row.altParent === undefined ? {} : { altParent: row.altParent }),
  ...(row.argued === true ? { argued: true } : {}),
  ...(row.alternative === true ? { alternative: true } : {}),
  ...(row.outside === true ? { outside: true } : {}),
}));

/** Each find's row. */
export const FIND_ROWS: readonly (readonly [string, RowId])[] = DINOSAUR_FINDS.map(
  (find) => [find.id, find.row] as const,
);

/** The tree, its finds placed, on an axis from 260 to 60 million years ago. */
export const TREE = storyTree(TREE_ROWS, FIND_ROWS, {
  oldestMa: 260,
  youngestMa: 60,
  tickMa: 20,
});
