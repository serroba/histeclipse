/**
 * "Returns to the sea" (#1753), in deep time's bar while Back to the water is on: a key to the stages'
 * colours, as the globe's marks take them; the returns to the sea through time, a row each, a
 * mark where each went back, the argued rows dashed, the moment shown marked, each find a button
 * to open its card; then what each stage is, what the returns share, what each row holds, the
 * disputes both ways, and what could not be read, folded. Built as every story's figure is
 * (`ui/storyFigure.ts`); the tree is `figureDrawing.ts`, the words `figureText.ts`.
 */

import { createStoryFigure, type StoryFigure } from '../../ui/storyFigure';
import { seaTreeDrawing } from './figureDrawing';
import { disputeNotes, rowClaims, shownClaims, stageClaims, stageKey } from './figureText';
import './seaReturns.css';
import './figure.css';

/** The figure, made once into `slot`; `pick` opens a find's card. */
export function createSeaFigure(slot: HTMLElement, pick: (id: string) => void): StoryFigure {
  return createStoryFigure(slot, {
    name: 'sea-return',
    title: 'Returns to the sea',
    key: stageKey(),
    tree: seaTreeDrawing(pick),
    underTree: [],
    treeNote:
      'Each return to the sea is a row of its own, its tick where its oldest find here went back; the dashed rows are argued. A card marks a stage inferred from the tree or the bones, not from limbs.',
    after: [stageClaims(), shownClaims(), rowClaims(), disputeNotes()],
  });
}
