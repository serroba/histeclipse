/**
 * "Who built the reefs" (#1770), in deep time's bar while the reef builders are on: a key to the
 * builder groups' colours, as the globe's marks take them, with the dashed outline of an argued
 * reef, a crisis's band and an extinction with no reef crisis; the rows through time, each find a
 * button to open its card; then what each builder group is, what the finds show, the crises with
 * their extinctions, and, folded, the disputes both ways and what could not be read. Built as
 * every story's figure is (`ui/storyFigure.ts`); the drawing is `figureDrawing.ts`, the words
 * `figureText.ts`.
 */

import { createStoryFigure, type StoryFigure } from '../../ui/storyFigure';
import { reefDrawing } from './figureDrawing';
import { builderClaims, builderKey, crisisClaims, disputeNotes, shownClaims } from './figureText';
import './reefs.css';
import './figure.css';

/** The figure, made once into `slot`; `pick` opens a find's card. */
export function createReefFigure(slot: HTMLElement, pick: (id: string) => void): StoryFigure {
  return createStoryFigure(slot, {
    name: 'reef',
    title: 'Who built the reefs',
    key: builderKey(),
    tree: reefDrawing(pick),
    underTree: [],
    treeNote:
      'Each builder group is a row, and each reef sits on its main builders’ row; a mixed reef’s card names the others. The axis is linear, so the gaps between reefs are true. The bands are five reef crises, the dotted lines two mass extinctions that brought none; a dot’s dashed outline means who built it, or whether it was a reef, is argued.',
    after: [builderClaims(), shownClaims(), crisisClaims(), disputeNotes()],
  });
}
