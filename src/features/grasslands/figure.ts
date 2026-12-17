/**
 * "Where the grass spread" (#1781), in deep time's bar while the grasslands are on: a key to the
 * kinds of evidence' colours, as the globe's marks take them, with the dashed outline of an argued
 * reading; a row for each region through time, each find a button to open its card, the moment
 * shown marked; then what each kind of evidence can tell and what it cannot, what the finds show,
 * and, folded, the disputes both ways and what could not be read. Built as every story's figure is
 * (`ui/storyFigure.ts`); the drawing is `figureDrawing.ts`, the words `figureText.ts`.
 */

import { createStoryFigure, type StoryFigure } from '../../ui/storyFigure';
import { grassDrawing } from './figureDrawing';
import { disputeNotes, evidenceClaims, evidenceKey, shownClaims } from './figureText';
import './grasslands.css';
import './figure.css';

/** The figure, made once into `slot`; `pick` opens a find's card. */
export function createGrassFigure(slot: HTMLElement, pick: (id: string) => void): StoryFigure {
  return createStoryFigure(slot, {
    name: 'grass',
    title: 'Where the grass spread',
    key: evidenceKey(),
    tree: grassDrawing(pick),
    underTree: [],
    treeNote:
      'Each region is a row, and each find sits on its region’s row at its age. The axis is linear, so the long wait between the first grasses and the first grasslands is true, and the last ten million years are crowded. A dot’s colour is its kind of evidence; a dashed outline means its reading is argued.',
    after: [evidenceClaims(), shownClaims(), disputeNotes()],
  });
}
