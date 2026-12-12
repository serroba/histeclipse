/**
 * "How flowers arose" (#1599), its tree through time: the branches the finds sit on, the axis
 * from 260 to 60 million years ago, when flowering plants began both ways, the moment's cursor,
 * and the finds' dots, each opening its card. Drawn as every story's tree is
 * (`ui/storyTreeDrawing.ts`); what is the flowers' own is the two beginnings, drawn over the axis
 * alike, in no kind's colour: the molecular clocks' range, dashed, at the root of the living
 * flowering plants, and the first accepted pollen, dotted.
 */

import {
  rowsInWords,
  svg,
  treeDrawing,
  type TreeDrawing,
  type TreeGeometry,
} from '../../ui/storyTreeDrawing';
import { FLOWER_FINDS } from './finds';
import {
  CLOCK_LABEL,
  CLOCK_RANGE,
  CLOCK_ROWS,
  FIRST_POLLEN_LABEL,
  FIRST_POLLEN_MA,
  TREE,
  type TreeRowId,
} from './tree';
import { findClass } from './view';

/**
 * When flowering plants began, both ways: the clocks' band, and the first pollen's line, each
 * named above the rows, the pollen's line the higher so that neither leader crosses a name.
 */
function beginnings(geometry: TreeGeometry<TreeRowId>): SVGGElement {
  const { xOf, yOf, row, top: header, bottom: rowsBottom } = geometry;
  const group = svg('g', { class: 'flower-beginnings-drawn' });
  const top = Math.min(...CLOCK_ROWS.map(yOf)) - row / 2 + 2;
  const bottom = Math.max(...CLOCK_ROWS.map(yOf)) + row / 2 - 2;
  const from = xOf(CLOCK_RANGE.fromMa);
  const pollen = xOf(FIRST_POLLEN_MA);
  group.append(
    svg('rect', {
      x: from.toFixed(1),
      y: top.toFixed(1),
      width: (xOf(CLOCK_RANGE.toMa) - from).toFixed(1),
      height: (bottom - top).toFixed(1),
      rx: '2',
      class: 'flower-beginning is-clocks',
      'data-beginning': 'clocks',
      'data-rows': CLOCK_ROWS.join(' '),
    }),
    svg('path', {
      d: `M${from.toFixed(1)} ${String(header - 6)}V${(top - 1).toFixed(1)}`,
      class: 'flower-beginning-leader is-clocks',
    }),
    svg(
      'text',
      { x: (from + 3).toFixed(1), y: String(header - 8), class: 'flower-beginning-label' },
      CLOCK_LABEL,
    ),
    svg('path', {
      d: `M${pollen.toFixed(1)} 12V${(rowsBottom - 1).toFixed(1)}`,
      class: 'flower-beginning-leader is-pollen',
      'data-beginning': 'pollen',
    }),
    svg(
      'text',
      {
        x: (pollen - 3).toFixed(1),
        y: '10',
        'text-anchor': 'end',
        class: 'flower-beginning-label',
      },
      FIRST_POLLEN_LABEL,
    ),
  );
  return group;
}

const NAMES: ReadonlyMap<string, string> = new Map(
  FLOWER_FINDS.map((find) => [find.id, find.name]),
);

/** The tree through time; `pick` opens a find's card. */
export function flowerTreeDrawing(pick: (id: string) => void): TreeDrawing {
  return treeDrawing({
    tree: TREE,
    finds: FLOWER_FINDS.map((find) => ({
      id: find.id,
      name: find.name,
      dotClass: `flower-dot ${findClass(find)}`,
    })),
    pick,
    cursorTestId: 'flower-cursor',
    width: 500,
    plotLeft: 200,
    header: 30,
    rootBracket: false,
    overlay: beginnings,
    text: (dots) =>
      [
        'A simplified tree through time, 260 to 60 million years ago: the claimed Jurassic flowers, argued; the living flowering plants, and within them the water lilies and star anise (the ANA grade), Chloranthales, magnoliids, monocots, Ceratophyllales and eudicots; flowering plants placed on no one branch; finds of many branches; and insects pollinating seed plants other than flowering ones.',
        rowsInWords(TREE, dots, NAMES),
        'When flowering plants began, both ways: by the molecular clocks, 256 to 149 million years ago; by the first accepted pollen, in the Early Cretaceous, about 135 million years ago.',
      ]
        .filter((part) => part !== '')
        .join(' '),
  });
}
