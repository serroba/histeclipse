/**
 * "How they walked" (#1786), its bush through time: Danuvius apart, an ape; the hominins, their
 * earliest genera dashed as argued; Australopithecus and its species, the argued ones dashed; the
 * axis from 13 million years ago to today; the moment's cursor; the finds' dots, coloured by how
 * each walked, each opening its card. Drawn as every story's tree is (`ui/storyTreeDrawing.ts`).
 */

import { rowsInWords, treeDrawing, type TreeDrawing } from '../../ui/storyTreeDrawing';
import { APE_FINDS } from './finds';
import { TREE } from './tree';
import { findClass } from './view';

const NAMES: ReadonlyMap<string, string> = new Map(APE_FINDS.map((find) => [find.id, find.name]));

/** The bush through time; `pick` opens a find's card. */
export function apeTreeDrawing(pick: (id: string) => void): TreeDrawing {
  return treeDrawing({
    tree: TREE,
    finds: APE_FINDS.map((find) => ({
      id: find.id,
      name: find.name,
      dotClass: `ape-dot ${findClass(find)}`,
    })),
    pick,
    cursorTestId: 'ape-cursor',
    width: 640,
    plotLeft: 250,
    header: 8,
    rootBracket: false,
    text: (dots) =>
      [
        'The hominins before Homo through time, 13 million years ago to today: apart, Danuvius, an ape; then the hominins, Sahelanthropus, Orrorin and Ardipithecus dashed as argued, and Australopithecus, holding Lucy’s species, the Burtele foot’s (dashed), Laetoli A’s unknown maker (dashed), A. africanus, Little Foot and StW 431 (dashed, A. prometheus or A. africanus) and A. sediba. A dot’s colour is how it walked; a dashed outline means that is argued.',
        rowsInWords(TREE, dots, NAMES),
      ]
        .filter((part) => part !== '')
        .join(' '),
  });
}
