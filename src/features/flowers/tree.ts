/**
 * The flowers' figure, "How flowers arose" (#1599), as pure layout: a simplified tree of the
 * branches the finds sit on, top to bottom, each find on its row at its age, on a time axis from
 * 260 to 60 million years ago; and when flowering plants began, both ways: the molecular clocks'
 * range at the root of the living flowering plants, and the first accepted pollen.
 *
 * Pure.
 */

import { storyTree, type StoryTreeRow } from '../../ui/storyTree';
import { FLOWER_FINDS, type FlowerBranch } from './finds';

/** A row of the tree: a branch as the finds' papers place them, the living plants' crown, or the magnoliids. */
export type TreeRowId = FlowerBranch | 'living' | 'magnoliids';

/**
 * The rows, top to bottom: the argued Jurassic claims; the living flowering plants, with the
 * branches the finds' papers place them on (the magnoliids have no find here, but the branch is
 * there); then the finds placed on no one branch, and the insects pollinating other seed plants.
 */
export const TREE_ROWS: readonly StoryTreeRow<TreeRowId>[] = [
  { id: 'claimed', label: 'Claimed Jurassic flowers (argued)' },
  { id: 'living', label: 'Living flowering plants' },
  { id: 'ana', label: 'Water lilies, star anise (ANA)', parent: 'living' },
  { id: 'chloranthales', label: 'Chloranthales', parent: 'living' },
  { id: 'magnoliids', label: 'Magnoliids', parent: 'living' },
  { id: 'monocots', label: 'Monocots', parent: 'living' },
  { id: 'ceratophyllales', label: 'Ceratophyllales', parent: 'living' },
  { id: 'eudicots', label: 'Eudicots', parent: 'living' },
  { id: 'unplaced', label: 'Flowering plants, unplaced' },
  { id: 'many', label: 'Many branches' },
  { id: 'gymnosperms', label: 'Insects pollinating other seed plants' },
];

/** Each find's row: its branch, as its paper places it. */
export const FIND_ROWS: readonly (readonly [string, TreeRowId])[] = FLOWER_FINDS.map(
  (find) => [find.id, find.branch] as const,
);

/** The tree, its finds placed, on an axis from 260 to 60 million years ago. */
export const TREE = storyTree(TREE_ROWS, FIND_ROWS, { oldestMa: 260, youngestMa: 60, tickMa: 20 });

/** The rows the molecular clocks' range spans: the living flowering plants and their branches. */
export const CLOCK_ROWS: readonly TreeRowId[] = [
  'living',
  ...TREE_ROWS.filter((row) => row.parent === 'living').map((row) => row.id),
];

/** When living flowering plants began, by the molecular clocks (Barba-Montoya et al. 2018), Ma. */
export const CLOCK_RANGE = { fromMa: 256, toMa: 149 } as const;
export const CLOCK_LABEL = 'Molecular clocks: 256–149 Ma?';

/** The first pollen accepted as a flowering plant's, in the Early Cretaceous, about this, Ma. */
export const FIRST_POLLEN_MA = 135;
export const FIRST_POLLEN_LABEL = 'First accepted pollen, Early Cretaceous';
