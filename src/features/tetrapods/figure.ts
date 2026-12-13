/**
 * "From fins to limbs" (#1728), in deep time's bar while the four-limbed animals are on: a key to
 * the limbs' colours, as the globe's marks take them; the finds on a coarse tree through time, the
 * argued rows dashed, the moment shown marked, each find a button to open its card; then what each
 * limb stage is, what the tree's rows hold, what the finds show, the disputes both ways, and what
 * could not be read, folded. Built as every story's figure is (`ui/storyFigure.ts`); the tree is
 * `figureDrawing.ts`, the words `figureText.ts`.
 */

import { createStoryFigure, type StoryFigure } from '../../ui/storyFigure';
import { tetrapodTreeDrawing } from './figureDrawing';
import { disputeNotes, rowClaims, shownClaims, stageClaims, stageKey } from './figureText';
import './tetrapods.css';
import './figure.css';

/** The figure, made once into `slot`; `pick` opens a find's card. */
export function createTetrapodFigure(slot: HTMLElement, pick: (id: string) => void): StoryFigure {
  return createStoryFigure(slot, {
    name: 'tetrapod',
    title: 'From fins to limbs',
    key: stageKey(),
    tree: tetrapodTreeDrawing(pick),
    underTree: [],
    treeNote:
      'A coarse tree: each find on the row its own paper places it on; the dashed rows are argued, and the cards give the other places.',
    after: [stageClaims(), shownClaims(), rowClaims(), disputeNotes()],
  });
}
