/**
 * Flight, four times' figure (#1763) as pure layout: the animals, the arthropods and the
 * four-limbed animals; under them the four origins of flight, the gliders, the dead end, the
 * lagerpetids beside the pterosaurs and the argued Rhyniognatha; each find on its row at its age,
 * on a time axis from 420 million years ago to today, so Rhyniognatha's Devonian jaws and the
 * Eocene bats fit on it. The gliders, the dead end and Rhyniognatha are dashed.
 *
 * Pure.
 */

import { storyTree, type StoryTreeRow } from '../../ui/storyTree';
import { FLIGHT_FINDS } from './finds';
import { dashed, ROWS, type RowId } from './rows';

/** The rows, top to bottom, as `rows.ts` gives them. */
export const TREE_ROWS: readonly StoryTreeRow<RowId>[] = ROWS.map((row) => ({
  id: row.id,
  label: row.name,
  ...(row.parent === undefined ? {} : { parent: row.parent }),
  ...(dashed(row) ? { argued: true } : {}),
}));

/** Each find's row. */
export const FIND_ROWS: readonly (readonly [string, RowId])[] = FLIGHT_FINDS.map(
  (find) => [find.id, find.row] as const,
);

/** The tree, its finds placed, on an axis from 420 million years ago to today. */
export const TREE = storyTree(TREE_ROWS, FIND_ROWS, {
  oldestMa: 420,
  youngestMa: 0,
  tickMa: 60,
});
