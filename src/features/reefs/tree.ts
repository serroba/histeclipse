/**
 * The reef builders' figure (#1770) as pure layout: a row for each builder group, none nested;
 * each find on its group's row, at its age, on a linear axis from 540 million years ago to today,
 * so the gaps between reefs are true. Dots within 8 Ma on a row are stacked in lanes, not drawn
 * over each other: the last ice ages' reefs and today's bleaching share a few pixels.
 *
 * Pure.
 */

import { storyTree, type StoryTreeRow } from '../../ui/storyTree';
import { BUILDERS } from './builders';
import { REEF_FINDS, type Builder } from './finds';

/** The axis, Ma: oldest at the left. */
export const OLDEST_MA = 540;
export const YOUNGEST_MA = 0;

/** The rows, top to bottom: the builder groups in the key's order. */
export const TREE_ROWS: readonly StoryTreeRow<Builder>[] = BUILDERS.map((group) => ({
  id: group.id,
  label: group.name,
}));

/** Each find's row: its builder group. */
export const FIND_ROWS: readonly (readonly [string, Builder])[] = REEF_FINDS.map(
  (find) => [find.id, find.builders] as const,
);

/** The rows, their finds placed, on an axis from 540 million years ago to today. */
export const TREE = storyTree(TREE_ROWS, FIND_ROWS, {
  oldestMa: OLDEST_MA,
  youngestMa: YOUNGEST_MA,
  tickMa: 60,
  closeMa: 8,
});
