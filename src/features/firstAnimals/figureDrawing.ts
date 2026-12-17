/**
 * "The early animal tree" (#1757), its tree through time: comb jellies and sponges side by side at
 * the base, both dashed, the stem eumetazoans dashed, the cnidarians and the bilaterians' three
 * branches, and a row outside the tree; the axis from 620 to 500 million years ago; the moment's
 * cursor; the finds' dots, coloured by their body plans, each opening its card. Drawn as every
 * story's tree is (`ui/storyTreeDrawing.ts`); what is the story's own is the end-Ediacaran
 * extinction, a note on the axis and not a find: a line at each of its two pulses.
 */

import {
  rowsInWords,
  svg,
  treeDrawing,
  type TreeDrawing,
  type TreeGeometry,
} from '../../ui/storyTreeDrawing';
import { ANIMAL_FINDS } from './finds';
import type { RowId } from './rows';
import { TREE } from './tree';
import { findClass } from './view';

/**
 * The end-Ediacaran extinction's two drops, Ma: the White Sea to the Nama, "ca. 550", and the
 * Ediacaran–Cambrian boundary, at the site's clock (`disputes.ts`, "extinction").
 */
export const EXTINCTION_PULSES: readonly number[] = [550, 538.8];

/** A dashed line on the axis at each pulse of the extinction, and its note above them. */
function extinction(geometry: TreeGeometry<RowId>): SVGGElement {
  const group = svg('g', { class: 'first-animal-extinction', 'data-note': 'extinction' });
  for (const ma of EXTINCTION_PULSES) {
    const x = geometry.xOf(ma).toFixed(1);
    group.append(
      svg('path', {
        d: `M${x} ${geometry.top.toFixed(1)}V${geometry.bottom.toFixed(1)}`,
        class: 'first-animal-extinction-line',
        'data-pulse': String(ma),
      }),
    );
  }
  const label = svg('text', {
    x: geometry.xOf(EXTINCTION_PULSES[0] ?? 550).toFixed(1),
    y: (geometry.top - 2).toFixed(1),
    class: 'first-animal-extinction-label',
  });
  label.textContent = 'End-Ediacaran extinction';
  group.append(label);
  return group;
}

const NAMES: ReadonlyMap<string, string> = new Map(
  ANIMAL_FINDS.map((find) => [find.id, find.name]),
);

/** The tree through time; `pick` opens a find's card. */
export function animalTreeDrawing(pick: (id: string) => void): TreeDrawing {
  return treeDrawing({
    tree: TREE,
    finds: ANIMAL_FINDS.map((find) => ({
      id: find.id,
      name: find.name,
      dotClass: `first-animal-dot ${findClass(find)}`,
    })),
    pick,
    cursorTestId: 'first-animal-cursor',
    width: 640,
    plotLeft: 250,
    header: 14,
    rootBracket: true,
    overlay: extinction,
    text: (dots) =>
      [
        'The early animal tree through time, 620 to 500 million years ago: comb jellies and sponges side by side at its base, which came first argued; the stem eumetazoans, argued; the cnidarians; the bilaterians, and of them the moulting animals, the molluscs and annelids, and the chordates and echinoderms; and a row outside the tree for finds placed on no branch. Two dashed lines mark the end-Ediacaran extinction’s drops, about 550 million years ago and at the base of the Cambrian.',
        rowsInWords(TREE, dots, NAMES),
      ]
        .filter((part) => part !== '')
        .join(' '),
  });
}
