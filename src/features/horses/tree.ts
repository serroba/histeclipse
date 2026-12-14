/**
 * The horses' figure (#1772) as pure layout: the horse bush, the early horse-like perissodactyls at
 * its base, dashed; the Eocene equids dashed with a second bracket to the base, the merychippines
 * dashed, the stilt-legged horse dashed with a second bracket into Equus; each find on its row, at
 * its age, on a linear axis from 60 million years ago to today, so the side branches' ends are
 * true. Dots within 2 Ma on a row are stacked in lanes: the last finds, thousands of years old,
 * share a few pixels.
 *
 * Pure.
 */

import { storyTree, type StoryTreeRow } from '../../ui/storyTree';
import { HORSE_FINDS } from './finds';
import { ROWS, type RowId } from './rows';

/** The rows, top to bottom, as `rows.ts` gives them. */
export const TREE_ROWS: readonly StoryTreeRow<RowId>[] = ROWS.map((row) => ({
  id: row.id,
  label: row.name,
  ...(row.parent === undefined ? {} : { parent: row.parent }),
  ...(row.altParent === undefined ? {} : { altParent: row.altParent }),
  ...(row.argued === true ? { argued: true } : {}),
}));

/** Each find's row. */
export const FIND_ROWS: readonly (readonly [string, RowId])[] = HORSE_FINDS.map(
  (find) => [find.id, find.row] as const,
);

/** The bush, its finds placed, on an axis from 60 million years ago to today. */
export const TREE = storyTree(TREE_ROWS, FIND_ROWS, {
  oldestMa: 60,
  youngestMa: 0,
  tickMa: 10,
  closeMa: 2,
});
