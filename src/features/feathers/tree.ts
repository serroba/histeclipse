/**
 * The feathered animals' figure, "How feathers evolved" (#1575), as pure layout: a simplified
 * tree of the branches the finds sit on, its rows top to bottom, each find on its row at its age,
 * on a time axis from 260 to 0 million years ago, and where feathers began, both ways argued:
 * one origin at the root, or separate ones on each of its three branches.
 *
 * Pure.
 */

import { storyTree, type StoryTreeRow, type TreeDot as StoryTreeDot } from '../../ui/storyTree';

/** A row of the tree: a branch, nested under its parent. */
export type TreeRowId =
  | 'pterosaurs'
  | 'ornithischians'
  | 'theropods'
  | 'megalosauroids'
  | 'coelurosaurs'
  | 'compsognathids'
  | 'therizinosaurs'
  | 'alvarezsaurs'
  | 'oviraptorosaurs'
  | 'paravians'
  | 'dromaeosaurs'
  | 'troodontids'
  | 'otherParavians'
  | 'avialans';

export type TreeRow = StoryTreeRow<TreeRowId>;

/** The rows, top to bottom: each branch, then what it holds. */
export const TREE_ROWS: readonly TreeRow[] = [
  { id: 'pterosaurs', label: 'Pterosaurs' },
  { id: 'ornithischians', label: 'Ornithischians' },
  { id: 'theropods', label: 'Theropods' },
  { id: 'megalosauroids', label: 'Megalosauroids', parent: 'theropods' },
  { id: 'coelurosaurs', label: 'Coelurosaurs', parent: 'theropods' },
  { id: 'compsognathids', label: 'Compsognathids', parent: 'coelurosaurs' },
  { id: 'therizinosaurs', label: 'Therizinosaurs', parent: 'coelurosaurs' },
  { id: 'alvarezsaurs', label: 'Alvarezsaurs', parent: 'coelurosaurs' },
  { id: 'oviraptorosaurs', label: 'Oviraptorosaurs', parent: 'coelurosaurs' },
  { id: 'paravians', label: 'Paravians', parent: 'coelurosaurs' },
  { id: 'dromaeosaurs', label: 'Dromaeosaurs', parent: 'paravians' },
  { id: 'troodontids', label: 'Troodontids', parent: 'paravians' },
  { id: 'otherParavians', label: 'Other paravians', parent: 'paravians' },
  { id: 'avialans', label: 'Avialans', parent: 'paravians' },
];

/**
 * Each find's row, by its group and its branch as its paper places it: Eosinopteryx a troodontid
 * and Aurornis an avialan, as their papers have them; the other paravians their papers leave
 * among the paravians.
 */
export const FIND_ROWS: readonly (readonly [string, TreeRowId])[] = [
  ['kulindadromeus', 'ornithischians'],
  ['anurognathid-mutoudeng', 'pterosaurs'],
  ['anurognathid-daohugou', 'pterosaurs'],
  ['caihong', 'otherParavians'],
  ['anchiornis', 'otherParavians'],
  ['eosinopteryx', 'troodontids'],
  ['aurornis', 'avialans'],
  ['xiaotingia', 'otherParavians'],
  ['epidexipteryx', 'avialans'],
  ['sciurumimus', 'megalosauroids'],
  ['archaeopteryx-feather', 'avialans'],
  ['archaeopteryx-berlin', 'avialans'],
  ['eoconfuciusornis', 'avialans'],
  ['sinosauropteryx', 'compsognathids'],
  ['changyuraptor', 'dromaeosaurs'],
  ['confuciusornis', 'avialans'],
  ['beipiaosaurus', 'therizinosaurs'],
  ['zhenyuanlong', 'dromaeosaurs'],
  ['jianianhualong', 'troodontids'],
  ['psittacosaurus', 'ornithischians'],
  ['microraptor', 'dromaeosaurs'],
  ['jeholornis', 'avialans'],
  ['koonwarra', 'avialans'],
  ['tupandactylus', 'pterosaurs'],
  ['amber-wings', 'avialans'],
  ['shuvuuia', 'alvarezsaurs'],
  ['citipati', 'oviraptorosaurs'],
  ['nomingia', 'oviraptorosaurs'],
  ['mcgraths-flat', 'avialans'],
];

/** The tree, its finds placed, on an axis from 260 to 0 million years ago. */
export const TREE = storyTree(TREE_ROWS, FIND_ROWS, { oldestMa: 260, youngestMa: 0, tickMa: 20 });

export const { rowOf, rowDepth, childrenOf, axisTicks, axisFraction, cursorMa } = TREE;

/** Where feathers began, as argued: drawn alike, neither preferred. */
export interface OriginBand {
  readonly kind: 'one' | 'several';
  readonly fromMa: number;
  readonly toMa: number;
  /** The rows it spans: the root's three together, or one of them. */
  readonly rows: readonly TreeRowId[];
  readonly label: string;
}

const ROOT_ROWS: readonly TreeRowId[] = TREE_ROWS.filter((row) => row.parent === undefined).map(
  (row) => row.id,
);

export const ONE_ORIGIN_LABEL = 'One origin, ~250–245 Ma?';
export const SEPARATE_ORIGINS_LABEL = 'Separate origins, 212–190 Ma?';

/**
 * The two readings, on the axis: one origin at the root, before the pterosaurs, ornithischians and
 * theropods split; or separate origins, one on each of the three.
 */
export function originBands(): OriginBand[] {
  return [
    { kind: 'one', fromMa: 250, toMa: 245, rows: ROOT_ROWS, label: ONE_ORIGIN_LABEL },
    ...ROOT_ROWS.map((row): OriginBand => ({
      kind: 'several',
      fromMa: 212,
      toMa: 190,
      rows: [row],
      label: SEPARATE_ORIGINS_LABEL,
    })),
  ];
}

/** A find's dot on the tree. */
export type TreeDot = StoryTreeDot<TreeRowId>;

/**
 * The finds' dots: each on its row at its age; where two on a row are closer than a dot's width,
 * the younger in the next lane. Finds with no row or no age are left out.
 */
export function treeDots(ages: ReadonlyMap<string, number>): TreeDot[] {
  return TREE.treeDots(ages);
}
