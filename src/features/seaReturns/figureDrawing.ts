/**
 * "Returns to the sea" (#1753), its tree through time: the land animals, and off them each return
 * to the sea as a row, the argued rows dashed; the axis from 260 million years ago to today; the
 * moment's cursor; the finds' dots, coloured by how far back to the sea each went, each opening
 * its card. Drawn as every story's tree is (`ui/storyTreeDrawing.ts`); what is the story's own is
 * a tick on each row where its oldest find here went back, in no stage's colour.
 */

import {
  rowsInWords,
  svg,
  treeDrawing,
  type TreeDrawing,
  type TreeGeometry,
} from '../../ui/storyTreeDrawing';
import { SEA_FINDS } from './finds';
import { ROWS, type RowId } from './rows';
import { TREE } from './tree';
import { findClass } from './view';

/** A tick on each row where it went back: its oldest find in the story. */
function returns(geometry: TreeGeometry<RowId>): SVGGElement {
  const group = svg('g', { class: 'sea-returns-drawn' });
  for (const row of ROWS) {
    if (row.returnedMa === undefined) continue;
    const x = geometry.xOf(row.returnedMa);
    const y = geometry.yOf(row.id);
    group.append(
      svg('path', {
        d: `M${x.toFixed(1)} ${(y - geometry.row / 2 + 2).toFixed(1)}V${(y + geometry.row / 2 - 2).toFixed(1)}`,
        class: 'sea-return-tick',
        'data-returned': row.id,
      }),
    );
  }
  return group;
}

const NAMES: ReadonlyMap<string, string> = new Map(SEA_FINDS.map((find) => [find.id, find.name]));

/** When each row went back, in words. */
function returnsInWords(): string {
  const back = ROWS.flatMap((row) =>
    row.returnedMa === undefined ? [] : [`${row.name}, ${String(row.returnedMa)}`],
  );
  return `When each went back, its oldest find here, in millions of years ago: ${back.join('; ')}.`;
}

/** The tree through time; `pick` opens a find's card. */
export function seaTreeDrawing(pick: (id: string) => void): TreeDrawing {
  return treeDrawing({
    tree: TREE,
    finds: SEA_FINDS.map((find) => ({
      id: find.id,
      name: find.name,
      dotClass: `sea-return-dot ${findClass(find)}`,
    })),
    pick,
    cursorTestId: 'sea-return-cursor',
    width: 640,
    plotLeft: 250,
    header: 8,
    rootBracket: true,
    overlay: returns,
    text: (dots) =>
      [
        'The returns to the sea through time, 260 million years ago to today: off the four-limbed animals on land, each return a row of its own, the mosasaurs and the desmostylians argued.',
        returnsInWords(),
        rowsInWords(TREE, dots, NAMES),
      ]
        .filter((part) => part !== '')
        .join(' '),
  });
}
