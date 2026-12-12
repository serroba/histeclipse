/**
 * "How flowers arose" (#1599), in deep time's bar while the flowers are on: a key to the kinds of
 * evidence, drawn and coloured as the globe's marks, and the hatched dot of a claim argued; the
 * finds on a simplified tree through time, the moment shown marked, each a button to open its
 * card; when flowering plants began, by the molecular clocks or by the first accepted pollen,
 * drawn alike and said with their papers; and the story's notes, each folded. Built as every
 * story's figure is (`ui/storyFigure.ts`); the tree is `figureDrawing.ts`, the words
 * `figureText.ts`.
 */

import { createStoryFigure, type StoryFigure } from '../../ui/storyFigure';
import { flowerTreeDrawing } from './figureDrawing';
import { beginningClaims, beginningsKey, kindKey, storyNotes } from './figureText';
import './flowers.css';
import './figure.css';

/** The figure, made once into `slot`; `pick` opens a find's card. */
export function createFlowerFigure(slot: HTMLElement, pick: (id: string) => void): StoryFigure {
  return createStoryFigure(slot, {
    name: 'flower',
    title: 'How flowers arose',
    key: kindKey(),
    tree: flowerTreeDrawing(pick),
    underTree: [beginningsKey()],
    treeNote:
      'A simplified tree: branches as the finds’ papers place them; how magnoliids, monocots and eudicots relate is still unresolved.',
    after: [beginningClaims(), storyNotes()],
  });
}
