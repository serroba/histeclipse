/**
 * "Where the grass spread" (#1781), its rows through time: a row for each region, on an axis from
 * 120 million years ago to today; the moment's cursor; the finds' dots, coloured by their kind of
 * evidence, each opening its card. Drawn as every story's tree is (`ui/storyTreeDrawing.ts`).
 */

import { rowsInWords, treeDrawing, type TreeDrawing } from '../../ui/storyTreeDrawing';
import { GRASS_FINDS } from './finds';
import { TREE } from './tree';
import { findClass } from './view';

const NAMES: ReadonlyMap<string, string> = new Map(GRASS_FINDS.map((find) => [find.id, find.name]));

/** The rows through time; `pick` opens a find's card. */
export function grassDrawing(pick: (id: string) => void): TreeDrawing {
  return treeDrawing({
    tree: TREE,
    finds: GRASS_FINDS.map((find) => ({
      id: find.id,
      name: find.name,
      dotClass: `grass-dot ${findClass(find)}`,
    })),
    pick,
    cursorTestId: 'grass-cursor',
    width: 640,
    plotLeft: 150,
    header: 8,
    rootBracket: false,
    text: (dots) =>
      [
        'Where the grass spread, 120 million years ago to today, a row for each region: North America, South America, Africa, Greece and Anatolia, India and Pakistan, China and Central Asia, and Australia. A dot’s colour is its kind of evidence; a dashed outline marks a find whose reading is argued.',
        rowsInWords(TREE, dots, NAMES),
      ]
        .filter((part) => part !== '')
        .join(' '),
  });
}
