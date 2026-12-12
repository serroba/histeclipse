/**
 * The trees' figure, "The branches of the tree family" (#1602), as pure layout: a simplified tree
 * of the plant lineages that grew trees, top to bottom, nested as the finds' papers and the plant
 * family tree place them, each find on its branch's row at its age, on a time axis from 400
 * million years ago to today; Wuda, a forest of many branches, on a row outside the tree.
 *
 * Pure.
 */

import { storyTree, type StoryTreeRow } from '../../ui/storyTree';
import { BRANCHES, type Branch } from './branches';
import { TREE_FINDS } from './finds';

/** A row of the tree: a branch that grew trees, a larger branch holding them, or many branches. */
export type TreeRowId =
  Branch['id'] | 'many' | 'lycophytes' | 'euphyllophytes' | 'ferns' | 'lignophytes' | 'seed-plants';

/** Each branch's place in the tree: the larger branch that holds it. */
const PARENTS: Readonly<Partial<Record<Branch['id'], TreeRowId>>> = {
  lycopsids: 'lycophytes',
  cladoxylopsids: 'ferns',
  horsetails: 'ferns',
  'tree-ferns': 'ferns',
  progymnosperms: 'lignophytes',
  'seed-ferns': 'seed-plants',
  cordaites: 'seed-plants',
  glossopterids: 'seed-plants',
  conifers: 'seed-plants',
  ginkgos: 'seed-plants',
  flowering: 'seed-plants',
};

/** The branches `parent` holds, in the branches' order, named as they are; the cladoxylopsids argued. */
function branchesUnder(parent: TreeRowId): StoryTreeRow<TreeRowId>[] {
  return BRANCHES.filter((branch) => PARENTS[branch.id] === parent).map((branch) => ({
    id: branch.id,
    label: branch.name,
    parent,
    ...(branch.id === 'cladoxylopsids' ? { argued: true } : {}),
  }));
}

/**
 * The rows, top to bottom: the clubmosses' side, then the ferns' (the cladoxylopsids' place among
 * them argued) and the woody plants', the seed plants within; then Wuda's forest of many
 * branches, outside the tree.
 */
export const TREE_ROWS: readonly StoryTreeRow<TreeRowId>[] = [
  { id: 'lycophytes', label: 'Lycophytes' },
  ...branchesUnder('lycophytes'),
  { id: 'euphyllophytes', label: 'Euphyllophytes' },
  { id: 'ferns', label: 'Ferns and their kin', parent: 'euphyllophytes' },
  ...branchesUnder('ferns'),
  { id: 'lignophytes', label: 'Lignophytes', parent: 'euphyllophytes' },
  ...branchesUnder('lignophytes'),
  { id: 'seed-plants', label: 'Seed plants', parent: 'lignophytes' },
  ...branchesUnder('seed-plants'),
  { id: 'many', label: 'Many branches', outside: true },
];

/** Each find's row: its branch, as its paper places it. */
export const FIND_ROWS: readonly (readonly [string, TreeRowId])[] = TREE_FINDS.map(
  (find) => [find.id, find.branch] as const,
);

/** The tree, its finds placed, on an axis from 400 million years ago to today. */
export const TREE = storyTree(TREE_ROWS, FIND_ROWS, { oldestMa: 400, youngestMa: 0, tickMa: 50 });

/** A row's finds' span, Ma, oldest first: from its earliest find to its latest, not a range claimed. */
export interface RowSpan {
  readonly row: TreeRowId;
  readonly fromMa: number;
  readonly toMa: number;
}

/** Each row with finds, its finds' span, in the tree's order. */
export function rowSpans(ages: ReadonlyMap<string, number>): RowSpan[] {
  return TREE_ROWS.flatMap(({ id }) => {
    const on = FIND_ROWS.filter(([, row]) => row === id).flatMap(([find]) => {
      const ma = ages.get(find);
      return ma === undefined ? [] : [ma];
    });
    return on.length === 0 ? [] : [{ row: id, fromMa: Math.max(...on), toMa: Math.min(...on) }];
  });
}
