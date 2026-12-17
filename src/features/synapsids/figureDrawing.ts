/**
 * "From jaw to ear" (#1759), its tree through time: the amniotes, the synapsids and their
 * pelycosaur-grade branches, the therapsids' groups, the cynodonts, the mammaliaforms and the two
 * lines of crown mammals, the argued rows dashed; the axis from 320 to 110 million years ago; the
 * moment's cursor; the finds' dots, coloured by their jaw stages, each opening its card. Drawn as
 * every story's tree is (`ui/storyTreeDrawing.ts`); what is the story's own is the end-Permian,
 * a note on the axis and not a find: a line at the marine extinction's date.
 */

import {
  rowsInWords,
  svg,
  treeDrawing,
  type TreeDrawing,
  type TreeGeometry,
} from '../../ui/storyTreeDrawing';
import { SYNAPSID_FINDS } from './finds';
import type { RowId } from './rows';
import { TREE } from './tree';
import { findClass } from './view';

/**
 * The end-Permian marine extinction, Ma: "251.902 ± 0.024 Ma" (Gastaldo et al. 2020); where it
 * lies on land in the Karoo is argued (`disputes.ts`, "karoo-boundary").
 */
const END_PERMIAN_MA = 251.902;

/** A dashed line on the axis at the end-Permian, and its note above it. */
function endPermian(geometry: TreeGeometry<RowId>): SVGGElement {
  const group = svg('g', { class: 'synapsid-extinction', 'data-note': 'end-permian' });
  const x = geometry.xOf(END_PERMIAN_MA).toFixed(1);
  group.append(
    svg('path', {
      d: `M${x} ${geometry.top.toFixed(1)}V${geometry.bottom.toFixed(1)}`,
      class: 'synapsid-extinction-line',
    }),
  );
  const label = svg('text', {
    x,
    y: (geometry.top - 2).toFixed(1),
    class: 'synapsid-extinction-label',
  });
  label.textContent = 'End-Permian';
  group.append(label);
  return group;
}

const NAMES: ReadonlyMap<string, string> = new Map(
  SYNAPSID_FINDS.map((find) => [find.id, find.name]),
);

/** The tree through time; `pick` opens a find's card. */
export function synapsidTreeDrawing(pick: (id: string) => void): TreeDrawing {
  return treeDrawing({
    tree: TREE,
    finds: SYNAPSID_FINDS.map((find) => ({
      id: find.id,
      name: find.name,
      dotClass: `synapsid-dot ${findClass(find)}`,
    })),
    pick,
    cursorTestId: 'synapsid-cursor',
    width: 640,
    plotLeft: 250,
    header: 14,
    rootBracket: true,
    overlay: endPermian,
    text: (dots) =>
      [
        'The synapsid tree through time, 320 to 110 million years ago: the amniotes split into reptiles and synapsids; the synapsids’ early branches, the caseasaurs, the varanopids (argued, perhaps reptiles), the ophiacodontids, the edaphosaurids and the sphenacodontids; from these the therapsids (their start argued), the biarmosuchians, dinocephalians, anomodonts, gorgonopsians, therocephalians and cynodonts; from the cynodonts the mammaliaforms, and from them the crown mammals (their age argued), the monotremes’ line and the therians’ (argued for Juramaia’s age). A dashed line marks the end-Permian extinction, about 252 million years ago.',
        rowsInWords(TREE, dots, NAMES),
      ]
        .filter((part) => part !== '')
        .join(' '),
  });
}
