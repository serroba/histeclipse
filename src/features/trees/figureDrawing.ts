/**
 * "The branches of the tree family" (#1602), its tree through time: the branches that grew trees,
 * nested, the cladoxylopsids' place dashed as argued; the axis from 400 million years ago to
 * today; the moment's cursor; and the finds' dots, each opening its card. Drawn as every story's
 * tree is (`ui/storyTreeDrawing.ts`); what is the trees' own is a faint bar along each branch's
 * row in its colour, from its earliest find to its latest: where the finds are, not a range the
 * papers claim for its trees.
 */

import {
  rowsInWords,
  svg,
  treeDrawing,
  type TreeDrawing,
  type TreeGeometry,
} from '../../ui/storyTreeDrawing';
import { TREE_FINDS } from './finds';
import { rowSpans, TREE, type RowSpan, type TreeRowId } from './tree';

const NAMES: ReadonlyMap<string, string> = new Map(TREE_FINDS.map((find) => [find.id, find.name]));

/** How tall a row's bar is, the drawing's units. */
const BAR = 6;

/** A row's bar, faint in its branch's colour, from its earliest find to its latest. */
function spanBar(
  geometry: TreeGeometry<TreeRowId>,
  { row, fromMa, toMa }: RowSpan,
): SVGRectElement {
  const from = geometry.xOf(fromMa);
  return svg('rect', {
    x: from.toFixed(1),
    y: (geometry.yOf(row) - BAR / 2).toFixed(1),
    width: (geometry.xOf(toMa) - from).toFixed(1),
    height: String(BAR),
    rx: String(BAR / 2),
    class: `tree-span is-branch-${row}`,
    'data-span': row,
  });
}

/** The tree through time; `pick` opens a find's card. */
export function treeFamilyDrawing(pick: (id: string) => void): TreeDrawing {
  const bars = svg('g', { class: 'tree-spans' });
  // Drawn once the ages are in, where the tree's geometry, given as it is made, puts them.
  let span: (ages: ReadonlyMap<string, number>) => void = () => undefined;
  const drawing = treeDrawing({
    tree: TREE,
    finds: TREE_FINDS.map((find) => ({
      id: find.id,
      name: find.name,
      dotClass: `tree-dot is-branch-${find.branch}`,
    })),
    pick,
    cursorTestId: 'tree-cursor',
    width: 640,
    plotLeft: 262,
    header: 8,
    rootBracket: true,
    overlay: (geometry) => {
      span = (ages) => {
        bars.replaceChildren(...rowSpans(ages).map((each) => spanBar(geometry, each)));
      };
      return bars;
    },
    text: (dots) =>
      [
        'A simplified tree through time, 400 million years ago to today: on one side the lycophytes, the scale trees; on the other the euphyllophytes: the ferns and their kin (the cladoxylopsids, whose place is argued, the horsetail trees and the tree ferns), and the lignophytes (Archaeopteris and its kin, and the seed plants: seed ferns, cordaites, glossopterids, conifers, ginkgos and flowering trees); and, outside the tree, a forest of many branches.',
        rowsInWords(TREE, dots, NAMES),
      ]
        .filter((part) => part !== '')
        .join(' '),
  });

  return {
    root: drawing.root,
    cursor: (ma) => {
      drawing.cursor(ma);
    },
    dots(ages) {
      drawing.dots(ages);
      span(ages);
    },
  };
}
