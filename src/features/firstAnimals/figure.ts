/**
 * "The early animal tree" (#1757), in deep time's bar while First animals is on: a key to the body
 * plans' colours, as the globe's marks take them; the early animal tree through time, a row for
 * each branch, the argued rows dashed, the end-Ediacaran extinction's two drops marked, the moment
 * shown marked, each find a button to open its card; then what each body plan is, what the finds
 * show, what each branch holds, the disputes both ways, and what could not be read, folded. Built
 * as every story's figure is (`ui/storyFigure.ts`); the tree is `figureDrawing.ts`, the words
 * `figureText.ts`.
 */

import { createStoryFigure, type StoryFigure } from '../../ui/storyFigure';
import { animalTreeDrawing } from './figureDrawing';
import { disputeNotes, rowClaims, shownClaims, stageClaims, stageKey } from './figureText';
import './firstAnimals.css';
import './figure.css';

/** The figure, made once into `slot`; `pick` opens a find's card. */
export function createAnimalFigure(slot: HTMLElement, pick: (id: string) => void): StoryFigure {
  return createStoryFigure(slot, {
    name: 'first-animal',
    title: 'The early animal tree',
    key: stageKey(),
    tree: animalTreeDrawing(pick),
    underTree: [],
    treeNote:
      'Each branch is a row, the dashed ones argued; which came first, comb jellies or sponges, is argued, so both sit at the base. The clocks put most branches far older than this axis: their dates are in the branches’ notes. A card marks a body plan argued, inferred or only possible.',
    after: [stageClaims(), shownClaims(), rowClaims(), disputeNotes()],
  });
}
