/**
 * "From fins to limbs" (#1728), its tree through time: the lobe-finned fishes to the amphibian
 * and amniote lines, nested, the argued rows dashed; the axis from 420 to 310 million years ago;
 * the moment's cursor; and the finds' dots, coloured by their limbs, each opening its card. Drawn
 * as every story's tree is (`ui/storyTreeDrawing.ts`).
 */

import { rowsInWords, treeDrawing, type TreeDrawing } from '../../ui/storyTreeDrawing';
import { TETRAPOD_FINDS } from './finds';
import { TREE } from './tree';

const NAMES: ReadonlyMap<string, string> = new Map(
  TETRAPOD_FINDS.map((find) => [find.id, find.name]),
);

/** The tree through time; `pick` opens a find's card. */
export function tetrapodTreeDrawing(pick: (id: string) => void): TreeDrawing {
  return treeDrawing({
    tree: TREE,
    finds: TETRAPOD_FINDS.map((find) => ({
      id: find.id,
      name: find.name,
      dotClass: `tetrapod-dot is-stage-${find.stage}`,
    })),
    pick,
    cursorTestId: 'tetrapod-cursor',
    width: 640,
    plotLeft: 262,
    header: 8,
    rootBracket: true,
    text: (dots) =>
      [
        'A coarse tree through time, 420 to 310 million years ago: the lobe-finned fishes, the lungfishes on one side and on the other the fishes on the four-limbed line (the rhizodonts and tristichopterids, the elpistostegalians), the Devonian limbed animals, the stem tetrapods of Carboniferous kind and the crown tetrapods, split into the amphibian and amniote lines, those last three rows argued as the stem tetrapods are; and, outside the tree, a find placed on no branch.',
        rowsInWords(TREE, dots, NAMES),
      ]
        .filter((part) => part !== '')
        .join(' '),
  });
}
