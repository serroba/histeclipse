/**
 * The feathered animals' figure, "How feathers evolved" (#1575), as pure layout: a simplified
 * tree of the branches the finds sit on, its rows top to bottom, each find on its row at its age,
 * on a time axis from 260 to 60 million years ago, and where feathers began, both ways argued:
 * one origin at the root, or separate ones on each of its three branches.
 *
 * Pure.
 */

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

export interface TreeRow {
  readonly id: TreeRowId;
  readonly label: string;
  /** The branch it is part of; none for the root's three. */
  readonly parent?: TreeRowId;
}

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
  ['tupandactylus', 'pterosaurs'],
  ['amber-wings', 'avialans'],
  ['shuvuuia', 'alvarezsaurs'],
  ['citipati', 'oviraptorosaurs'],
  ['nomingia', 'oviraptorosaurs'],
];

const ROW_OF: ReadonlyMap<string, TreeRowId> = new Map(FIND_ROWS);

/** A find's row, if it has one. */
export function rowOf(id: string): TreeRowId | undefined {
  return ROW_OF.get(id);
}

/** Where a row is, top to bottom, from 0. */
export function rowIndex(id: TreeRowId): number {
  return TREE_ROWS.findIndex((row) => row.id === id);
}

/** How deep a row is nested: 0 for the root's three. */
export function rowDepth(id: TreeRowId): number {
  const parent = TREE_ROWS.find((row) => row.id === id)?.parent;
  return parent === undefined ? 0 : rowDepth(parent) + 1;
}

/** The rows a branch holds directly. */
export function childrenOf(id: TreeRowId): TreeRowId[] {
  return TREE_ROWS.filter((row) => row.parent === id).map((row) => row.id);
}

/** The time axis, Ma: oldest at the left. */
const OLDEST_MA = 260;
const YOUNGEST_MA = 60;
const TICK_STEP_MA = 20;

/** The axis's ticks, Ma, oldest first. */
export function axisTicks(): number[] {
  const ticks: number[] = [];
  for (let ma = OLDEST_MA; ma >= YOUNGEST_MA; ma -= TICK_STEP_MA) ticks.push(ma);
  return ticks;
}

/** Where `ma` is along the axis, 0 at the oldest to 1 at the youngest. */
export function axisFraction(ma: number): number {
  return (OLDEST_MA - ma) / (OLDEST_MA - YOUNGEST_MA);
}

/** The moment's cursor, Ma: the moment shown, if the axis reaches it. */
export function cursorMa(ma: number | null): number | null {
  return ma !== null && ma <= OLDEST_MA && ma >= YOUNGEST_MA ? ma : null;
}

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

/** A find's dot: its row, its age, and its lane where dots of a row would overlap. */
export interface TreeDot {
  readonly id: string;
  readonly row: TreeRowId;
  readonly ma: number;
  /** 0 on the row's line; 1, 2… stacked off it, alternately above and below. */
  readonly lane: number;
}

/** Ages closer than this on a row, Ma, would overlap: the later dot takes the next lane. */
const CLOSE_MA = 4;

/**
 * The finds' dots, in `ages`' order within each row: each on its row at its age; where two on a
 * row are closer than a dot's width, the younger in the next lane. Finds with no row or no age
 * are left out.
 */
export function treeDots(ages: ReadonlyMap<string, number>): TreeDot[] {
  const dots: TreeDot[] = [];
  for (const [id, ma] of [...ages].sort((a, b) => b[1] - a[1])) {
    const row = rowOf(id);
    if (row === undefined) continue;
    const near = dots.filter((dot) => dot.row === row && Math.abs(dot.ma - ma) < CLOSE_MA);
    let lane = 0;
    while (near.some((dot) => dot.lane === lane)) lane += 1;
    dots.push({ id, row, ma, lane });
  }
  return dots;
}
