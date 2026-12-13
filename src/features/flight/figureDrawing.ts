/**
 * "Four wings" (#1763), Flight, four times' tree through time: the arthropods and the four-limbed
 * animals, under them the four origins of flight, the gliders, the dead end, the lagerpetids and
 * Rhyniognatha, the dashed ones the gliders, the dead end and the argued; the axis from 420
 * million years ago to today; the moment's cursor; the finds' dots, coloured by what their wings
 * are made of, each opening its card. Drawn as every story's tree is (`ui/storyTreeDrawing.ts`);
 * what is the story's own is a tick on each row at its first age in the rocks, in no wing's
 * colour.
 */

import {
  rowsInWords,
  svg,
  treeDrawing,
  type TreeDrawing,
  type TreeGeometry,
} from '../../ui/storyTreeDrawing';
import { FLIGHT_FINDS } from './finds';
import { ROWS, type RowId } from './rows';
import { TREE } from './tree';
import { findClass } from './view';

/** A tick on each dated row at its first age in the rocks. */
function firstAges(geometry: TreeGeometry<RowId>): SVGGElement {
  const group = svg('g', { class: 'flight-first-ages' });
  for (const row of ROWS) {
    if (row.firstMa === undefined) continue;
    const x = geometry.xOf(row.firstMa);
    const y = geometry.yOf(row.id);
    group.append(
      svg('path', {
        d: `M${x.toFixed(1)} ${(y - geometry.row / 2 + 2).toFixed(1)}V${(y + geometry.row / 2 - 2).toFixed(1)}`,
        class: 'flight-first-tick',
        'data-first': row.id,
      }),
    );
  }
  return group;
}

const NAMES: ReadonlyMap<string, string> = new Map(
  FLIGHT_FINDS.map((find) => [find.id, find.name]),
);

/** Each row's first age, in words. */
function firstAgesInWords(): string {
  const dated = ROWS.flatMap((row) =>
    row.firstMa === undefined ? [] : [`${row.name}, ${String(row.firstMa)}`],
  );
  return `First in the rocks, in millions of years ago: ${dated.join('; ')}.`;
}

/** The tree through time; `pick` opens a find's card. */
export function flightTreeDrawing(pick: (id: string) => void): TreeDrawing {
  return treeDrawing({
    tree: TREE,
    finds: FLIGHT_FINDS.map((find) => ({
      id: find.id,
      name: find.name,
      dotClass: `flight-dot ${findClass(find)}`,
    })),
    pick,
    cursorTestId: 'flight-cursor',
    width: 640,
    plotLeft: 250,
    header: 8,
    rootBracket: true,
    overlay: firstAges,
    text: (dots) =>
      [
        'Flight through time, 420 million years ago to today: under the animals, the arthropods, with the winged insects and Rhyniognatha (argued, not a flier, dashed), and the four-limbed animals, with the pterosaurs beside their nearest kin the lagerpetids, the birds and the bats, the four that flew, and the gliders and the dead end, dashed: the weigeltisaurids, the kuehneosaurs, Sharovipteryx, Yi and Ambopteryx, and the gliding haramiyidans.',
        firstAgesInWords(),
        rowsInWords(TREE, dots, NAMES),
      ]
        .filter((part) => part !== '')
        .join(' '),
  });
}
