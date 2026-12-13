/**
 * "The dinosaur tree" (#1767), its tree through time: the bird line's archosaurs, the
 * dinosauromorphs, the silesaurids, the dinosaurs, the classic split solid and the Ornithoscelida
 * proposal a dashed second parent, the argued rows dashed, the end outside; the axis from 260 to 60
 * million years ago; the moment's cursor; the finds' dots, coloured by their lineage, each opening
 * its card. Drawn as every story's tree is (`ui/storyTreeDrawing.ts`); what is the story's own is
 * the Carnian Pluvial Episode, a band on the axis, and the end-Cretaceous impact, a line, both
 * notes and not finds.
 */

import {
  rowsInWords,
  svg,
  treeDrawing,
  type TreeDrawing,
  type TreeGeometry,
} from '../../ui/storyTreeDrawing';
import { DINOSAUR_FINDS } from './finds';
import type { RowId } from './rows';
import { TREE } from './tree';
import { findClass } from './view';

/** The Carnian Pluvial Episode, Ma: "dated to 234–232 Ma" (Bernardi et al. 2018, p. 1). */
export const PLUVIAL_MA = { from: 234, to: 232 } as const;

/** The Cretaceous–Paleogene boundary, Ma, on the ICS chart. */
export const K_PG_MA = 66.0;

const fixed = (value: number): string => value.toFixed(1);

/** The wet spell as a faint band, and the impact as a dashed line, each labelled above. */
function moments(geometry: TreeGeometry<RowId>): SVGGElement {
  const group = svg('g', { class: 'dinosaur-moments' });
  const left = geometry.xOf(PLUVIAL_MA.from);
  const right = geometry.xOf(PLUVIAL_MA.to);
  const pluvial = svg('g', { 'data-note': 'pluvial' });
  pluvial.append(
    svg('rect', {
      x: fixed(left),
      y: fixed(geometry.top),
      width: fixed(Math.max(right - left, 2)),
      height: fixed(geometry.bottom - geometry.top),
      class: 'dinosaur-pluvial',
    }),
    svg(
      'text',
      { x: fixed(right + 2), y: fixed(geometry.top - 2), class: 'dinosaur-moment-label' },
      'Carnian rains',
    ),
  );
  const x = fixed(geometry.xOf(K_PG_MA));
  const impact = svg('g', { 'data-note': 'k-pg' });
  impact.append(
    svg('path', {
      d: `M${x} ${fixed(geometry.top)}V${fixed(geometry.bottom)}`,
      class: 'dinosaur-impact-line',
    }),
    svg('text', { x, y: fixed(geometry.top - 2), class: 'dinosaur-moment-label is-end' }, 'Impact'),
  );
  group.append(pluvial, impact);
  return group;
}

const NAMES: ReadonlyMap<string, string> = new Map(
  DINOSAUR_FINDS.map((find) => [find.id, find.name]),
);

/** The tree through time; `pick` opens a find's card. */
export function dinosaurTreeDrawing(pick: (id: string) => void): TreeDrawing {
  return treeDrawing({
    tree: TREE,
    finds: DINOSAUR_FINDS.map((find) => ({
      id: find.id,
      name: find.name,
      dotClass: `dinosaur-dot ${findClass(find)}`,
    })),
    pick,
    cursorTestId: 'dinosaur-cursor',
    width: 640,
    plotLeft: 260,
    header: 14,
    rootBracket: false,
    overlay: moments,
    text: (dots) =>
      [
        'The dinosaur tree through time, 260 to 60 million years ago: the bird line’s archosaurs; under them the dinosauromorphs, with the silesaurids (dashed: kin, or the first ornithischians) and the dinosaurs; among the dinosaurs, the early dinosaurs placed as argued (dashed), the saurischians, holding the herrerasaurids (dashed), the sauropodomorphs and the theropods, with the birds, and the ornithischians: the classic split, solid. Ornithoscelida, proposed in 2017, is a dashed second parent joining the theropods and the ornithischians. The impact’s finds at Tanis stand outside the tree. A band marks the Carnian Pluvial Episode, 234 to 232 million years ago, and a dashed line the impact, 66 million years ago.',
        rowsInWords(TREE, dots, NAMES),
      ]
        .filter((part) => part !== '')
        .join(' '),
  });
}
