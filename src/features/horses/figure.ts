/**
 * "The horse bush" (#1772), in deep time's bar while the horses are on: a key to the stages'
 * colours, toes and tooth crowns, as the globe's marks take them; the bush through time, its base
 * and its grades dashed, the stilt-legged horse's second bracket into Equus, the moment shown
 * marked, each find a button to open its card; then what each stage is, what the finds show, what
 * each branch holds, and, folded, the disputes both ways, a ladder or a bush first, and what could
 * not be read. Built as every story's figure is (`ui/storyFigure.ts`); the bush is
 * `figureDrawing.ts`, the words `figureText.ts`.
 */

import { createStoryFigure, type StoryFigure } from '../../ui/storyFigure';
import { horseTreeDrawing } from './figureDrawing';
import { disputeNotes, rowClaims, shownClaims, stageClaims, stageKey } from './figureText';
import './horses.css';
import './figure.css';

/** The figure, made once into `slot`; `pick` opens a find's card. */
export function createHorseFigure(slot: HTMLElement, pick: (id: string) => void): StoryFigure {
  return createStoryFigure(slot, {
    name: 'horse',
    title: 'The horse bush',
    key: stageKey(),
    tree: horseTreeDrawing(pick),
    underTree: [],
    treeNote:
      'Each branch is a row; the rows that end before today are the side branches the old ladder left out. The base and the grades are dashed, as argued; a second dashed bracket joins the Eocene equids to the base, as one paper places them, and the stilt-legged horse to Equus, as another does. A dot’s colour is its toes and teeth; a dashed outline means its place, its stage or its claim is argued.',
    after: [stageClaims(), shownClaims(), rowClaims(), disputeNotes()],
  });
}
