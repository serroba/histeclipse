/**
 * First life's figure (#1765) as pure layout: the context rows, the evidence rows and the clocks',
 * none nested; each find on its kind's row, at its age, on a linear axis from 4,500 to 2,400
 * million years ago, the Hadean to the Great Oxidation's onset. The axis is two billion years
 * across, so dots within 40 Ma on a row are stacked in lanes, not drawn over each other.
 *
 * Pure.
 */

import { storyTree, type StoryTreeRow } from '../../ui/storyTree';
import { LIFE_FINDS } from './finds';
import { ROWS, type RowId } from './rows';

/** The axis, Ma: oldest at the left. */
export const OLDEST_MA = 4500;
export const YOUNGEST_MA = 2400;

/** The rows, top to bottom, as `rows.ts` gives them. */
export const TREE_ROWS: readonly StoryTreeRow<RowId>[] = ROWS.map((row) => ({
  id: row.id,
  label: row.name,
}));

/** Each find's row: its kind of evidence. */
export const FIND_ROWS: readonly (readonly [string, RowId])[] = LIFE_FINDS.map(
  (find) => [find.id, find.evidence] as const,
);

/** The rows, their finds placed, on an axis from 4,500 to 2,400 million years ago. */
export const TREE = storyTree(TREE_ROWS, FIND_ROWS, {
  oldestMa: OLDEST_MA,
  youngestMa: YOUNGEST_MA,
  tickMa: 300,
  closeMa: 40,
});
