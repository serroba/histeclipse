/**
 * "How feathers evolved" (#1575), its tree through time: the branches the finds sit on, the axis
 * from 260 to 60 million years ago, where feathers began both ways, the moment's cursor, and the
 * finds' dots, each opening its card. Drawn as every story's tree is (`ui/storyTreeDrawing.ts`);
 * what is the feathers' own is the two readings of where they began, drawn over the axis.
 */

import {
  rowsInWords,
  svg,
  treeDrawing,
  type TreeDrawing,
  type TreeGeometry,
} from '../../ui/storyTreeDrawing';
import { FEATHER_FINDS } from './finds';
import {
  ONE_ORIGIN_LABEL,
  SEPARATE_ORIGINS_LABEL,
  TREE,
  originBands,
  type TreeRowId,
} from './tree';

/** Where feathers began, both ways, drawn alike: dashed for one origin, dotted for several. */
function origins(geometry: TreeGeometry<TreeRowId>): SVGGElement {
  const { xOf, yOf, row, top: header } = geometry;
  const group = svg('g', { class: 'feather-origins-drawn' });
  for (const band of originBands()) {
    const top = Math.min(...band.rows.map(yOf)) - row / 2 + 2;
    const bottom = Math.max(...band.rows.map(yOf)) + row / 2 - 2;
    group.append(
      svg('rect', {
        x: xOf(band.fromMa).toFixed(1),
        y: top.toFixed(1),
        width: (xOf(band.toMa) - xOf(band.fromMa)).toFixed(1),
        height: (bottom - top).toFixed(1),
        rx: '2',
        class: `feather-origin is-${band.kind}`,
        'data-origin': band.kind,
        'data-rows': band.rows.join(' '),
      }),
    );
  }
  // Each reading named once, above the rows, over its first band.
  for (const [kind, ma, y, label] of [
    ['one', 250, 10, ONE_ORIGIN_LABEL],
    ['several', 212, 22, SEPARATE_ORIGINS_LABEL],
  ] as const) {
    const x = xOf(ma);
    group.append(
      svg('path', {
        d: `M${x.toFixed(1)} ${String(y + 2)}V${String(header + 2)}`,
        class: `feather-origin-leader is-${kind}`,
      }),
      svg('text', { x: (x + 3).toFixed(1), y: String(y), class: 'feather-origin-label' }, label),
    );
  }
  return group;
}

const NAMES: ReadonlyMap<string, string> = new Map(
  FEATHER_FINDS.map((find) => [find.id, find.taxon]),
);

/** The tree through time; `pick` opens a find's card. */
export function featherTreeDrawing(pick: (id: string) => void): TreeDrawing {
  return treeDrawing({
    tree: TREE,
    finds: FEATHER_FINDS.map((find) => ({
      id: find.id,
      name: find.taxon,
      dotClass: `feather-dot is-stage-${find.stage}${find.stage === 'argued' ? ' is-argued' : ''}`,
    })),
    pick,
    cursorTestId: 'feather-cursor',
    width: 380,
    plotLeft: 122,
    header: 30,
    rootBracket: true,
    overlay: origins,
    text: (dots) =>
      [
        'A simplified tree through time, 260 to 60 million years ago: pterosaurs, ornithischians and theropods; within theropods, megalosauroids and coelurosaurs; within coelurosaurs, compsognathids, therizinosaurs, alvarezsaurs, oviraptorosaurs and paravians; within paravians, dromaeosaurs, troodontids, other paravians and avialans.',
        rowsInWords(TREE, dots, NAMES),
        'Where feathers began, both ways: one origin at the root, about 250 to 245 million years ago, before the three split; or separate origins on each of the three, 212 to 190 million years ago.',
      ]
        .filter((part) => part !== '')
        .join(' '),
  });
}
