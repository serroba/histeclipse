/**
 * A deep-time story's tree through time, as pure layout (#1575, #1599, #1602): the rows of a simplified
 * tree top to bottom, each nested under its parent; a time axis, oldest at the left; and each
 * find on its row at its age, stacked in lanes where two would overlap. The feathered animals'
 * and the flowering plants' figures each give theirs. A row may have a second, argued parent, an
 * alternative tree's (#1767), and a row may exist only as such a parent.
 *
 * Pure.
 */

/** A row of the tree: a branch, nested under its parent. */
export interface StoryTreeRow<Id extends string> {
  readonly id: Id;
  readonly label: string;
  /** The branch it is part of; none for the root's own. */
  readonly parent?: Id;
  /** Whether its place under its parent is argued: its bracket is dashed. */
  readonly argued?: boolean;
  /** Whether it stands outside the tree, as finds of many branches: no root bracket joins it. */
  readonly outside?: boolean;
  /**
   * The branch an argued alternative tree puts it under (#1767): a second bracket, dashed, joins
   * it there too, the solid one its `parent`'s.
   */
  readonly altParent?: Id;
  /**
   * Whether it exists only as an alternative tree's branch, holding rows by their `altParent`
   * alone, none by `parent`: its name is drawn as such.
   */
  readonly alternative?: boolean;
}

/** The time axis, Ma: oldest at the left, a tick every `tickMa`. */
export interface StoryAxis {
  readonly oldestMa: number;
  readonly youngestMa: number;
  readonly tickMa: number;
  /**
   * Ages closer than this on a row, Ma, would overlap: `CLOSE_MA` unless a story's axis is long,
   * as First life's, two billion years across (#1765).
   */
  readonly closeMa?: number;
}

/** A find's dot: its row, its age, and its lane where dots of a row would overlap. */
export interface TreeDot<Id extends string> {
  readonly id: string;
  readonly row: Id;
  readonly ma: number;
  /** 0 on the row's line; 1, 2… stacked off it, alternately above and below. */
  readonly lane: number;
}

export interface StoryTree<Id extends string> {
  readonly rows: readonly StoryTreeRow<Id>[];
  /** A find's row, if it has one. */
  readonly rowOf: (id: string) => Id | undefined;
  /** Where a row is, top to bottom, from 0. */
  readonly rowIndex: (id: Id) => number;
  /** How deep a row is nested: 0 for the root's own. */
  readonly rowDepth: (id: Id) => number;
  /** The rows a branch holds directly. */
  readonly childrenOf: (id: Id) => Id[];
  /** The rows an alternative tree puts under a branch: those whose `altParent` it is. */
  readonly altChildrenOf: (id: Id) => Id[];
  /** The axis's ticks, Ma, oldest first. */
  readonly axisTicks: () => number[];
  /** Where `ma` is along the axis, 0 at the oldest to 1 at the youngest. */
  readonly axisFraction: (ma: number) => number;
  /** The moment's cursor, Ma: the moment shown, if the axis reaches it. */
  readonly cursorMa: (ma: number | null) => number | null;
  /**
   * The finds' dots, in `ages`' order within each row: each on its row at its age; where two on
   * a row are closer than `closeMa`, the younger in the next lane. Finds with no row or no age
   * are left out.
   */
  readonly treeDots: (ages: ReadonlyMap<string, number>) => TreeDot<Id>[];
}

/** Ages closer than this on a row, Ma, would overlap: the later dot takes the next lane. */
const CLOSE_MA = 4;

/** A tree of `rows`, each find on the row `findRows` gives it, along `axis`. */
export function storyTree<Id extends string>(
  rows: readonly StoryTreeRow<Id>[],
  findRows: readonly (readonly [string, Id])[],
  axis: StoryAxis,
): StoryTree<Id> {
  const rowOfFind: ReadonlyMap<string, Id> = new Map(findRows);
  const rowOf = (id: string): Id | undefined => rowOfFind.get(id);
  const rowDepth = (id: Id): number => {
    const parent = rows.find((row) => row.id === id)?.parent;
    return parent === undefined ? 0 : rowDepth(parent) + 1;
  };
  return {
    rows,
    rowOf,
    rowIndex: (id) => rows.findIndex((row) => row.id === id),
    rowDepth,
    childrenOf: (id) => rows.filter((row) => row.parent === id).map((row) => row.id),
    altChildrenOf: (id) => rows.filter((row) => row.altParent === id).map((row) => row.id),
    axisTicks: () => {
      const ticks: number[] = [];
      for (let ma = axis.oldestMa; ma >= axis.youngestMa; ma -= axis.tickMa) ticks.push(ma);
      return ticks;
    },
    axisFraction: (ma) => (axis.oldestMa - ma) / (axis.oldestMa - axis.youngestMa),
    cursorMa: (ma) => (ma !== null && ma <= axis.oldestMa && ma >= axis.youngestMa ? ma : null),
    treeDots: (ages) => {
      const dots: TreeDot<Id>[] = [];
      for (const [id, ma] of [...ages].sort((a, b) => b[1] - a[1])) {
        const row = rowOf(id);
        if (row === undefined) continue;
        const near = dots.filter(
          (dot) => dot.row === row && Math.abs(dot.ma - ma) < (axis.closeMa ?? CLOSE_MA),
        );
        let lane = 0;
        while (near.some((dot) => dot.lane === lane)) lane += 1;
        dots.push({ id, row, ma, lane });
      }
      return dots;
    },
  };
}
