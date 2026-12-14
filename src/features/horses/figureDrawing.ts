/**
 * "The horse bush" (#1772), its bush through time: the early horse-like perissodactyls, the
 * palaeotheres, the horse family and its branches, the argued rows dashed, the two second brackets
 * dashed; the axis from 60 million years ago to today; the moment's cursor; the finds' dots,
 * coloured by their stage, each opening its card. Drawn as every story's tree is
 * (`ui/storyTreeDrawing.ts`).
 */

import { rowsInWords, treeDrawing, type TreeDrawing } from '../../ui/storyTreeDrawing';
import { HORSE_FINDS } from './finds';
import { TREE } from './tree';
import { findClass } from './view';

const NAMES: ReadonlyMap<string, string> = new Map(HORSE_FINDS.map((find) => [find.id, find.name]));

/** The bush through time; `pick` opens a find's card. */
export function horseTreeDrawing(pick: (id: string) => void): TreeDrawing {
  return treeDrawing({
    tree: TREE,
    finds: HORSE_FINDS.map((find) => ({
      id: find.id,
      name: find.name,
      dotClass: `horse-dot ${findClass(find)}`,
    })),
    pick,
    cursorTestId: 'horse-cursor',
    width: 640,
    plotLeft: 250,
    header: 8,
    rootBracket: true,
    text: (dots) =>
      [
        'The horse bush through time, 60 million years ago to today: at its base, dashed as argued, the early horse-like perissodactyls; under them the palaeotheres, Europe’s cousins, and the horse family; in it the Eocene equids (dashed, a grade, with a second dashed bracket to the base), Mesohippus and Miohippus, then the anchitheriines and Parahippus and kin; from these the high-crowned equines: the merychippines (dashed, a grade), the hipparionines and the equins, which hold Hippidion, the stilt-legged horse (dashed, with a second dashed bracket into Equus) and Equus, with Botai’s and Przewalski’s horses and today’s domestic horses under it.',
        rowsInWords(TREE, dots, NAMES),
      ]
        .filter((part) => part !== '')
        .join(' '),
  });
}
