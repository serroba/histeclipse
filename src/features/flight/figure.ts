/**
 * "Four wings" (#1763), in deep time's bar while Flight, four times is on: a key to the wings'
 * colours, as the globe's marks take them; the four origins of flight as rows through time, each
 * with a tick at its first age, the gliders, the dead end and the argued dashed, the moment shown
 * marked, each find a button to open its card; then what each wing is made of, what the finds
 * show, what each row holds, and, folded, the disputes both ways, the open question and what
 * could not be read. Built as every story's figure is (`ui/storyFigure.ts`); the tree is
 * `figureDrawing.ts`, the words `figureText.ts`.
 */

import { createStoryFigure, type StoryFigure } from '../../ui/storyFigure';
import { flightTreeDrawing } from './figureDrawing';
import { disputeNotes, rowClaims, shownClaims, wingClaims, wingKey } from './figureText';
import './flight.css';
import './figure.css';

/** The figure, made once into `slot`; `pick` opens a find's card. */
export function createFlightFigure(slot: HTMLElement, pick: (id: string) => void): StoryFigure {
  return createStoryFigure(slot, {
    name: 'flight',
    title: 'Four wings',
    key: wingKey(),
    tree: flightTreeDrawing(pick),
    underTree: [],
    treeNote:
      'Each origin of flight is a row, its tick where it is first in the rocks; the dashed rows are gliders, the dead end and the argued Rhyniognatha, none of which flew under its own power. Why only three vertebrate wings is an open question, in the notes, not an answer.',
    after: [wingClaims(), shownClaims(), rowClaims(), disputeNotes()],
  });
}
