/**
 * "Traces of first life" (#1765), in deep time's bar while First life is on: a key to the kinds of
 * evidence by their colours, as the globe's marks take them, with the dashed outline of a
 * disputed find and the hollow one of a withdrawn record, and the context drawn; the rows through
 * time, each find a button to open its card; then what each kind of evidence is, what the finds
 * show, what the context rows rest on, the disputes both ways, and what could not be read,
 * folded. Built as every story's figure is (`ui/storyFigure.ts`); the drawing is
 * `figureDrawing.ts`, the words `figureText.ts`.
 */

import { createStoryFigure, type StoryFigure } from '../../ui/storyFigure';
import { lifeDrawing } from './figureDrawing';
import {
  contextClaims,
  disputeNotes,
  evidenceClaims,
  evidenceKey,
  shownClaims,
} from './figureText';
import './firstLife.css';
import './figure.css';

/** The figure, made once into `slot`; `pick` opens a find's card. */
export function createLifeFigure(slot: HTMLElement, pick: (id: string) => void): StoryFigure {
  return createStoryFigure(slot, {
    name: 'first-life',
    title: 'Traces of first life',
    key: evidenceKey(),
    tree: lifeDrawing(pick),
    underTree: [],
    treeNote:
      'Each kind of evidence is a row; on the impacts’ row the three readings run top to bottom, a hybrid bombardment, a spike and a long decline; on the clocks’ rows a tick marks each clock’s best age. The axis is linear, so the gaps between finds are true; each find is drawn where it lies today, as no plate model reaches this far back.',
    after: [evidenceClaims(), shownClaims(), contextClaims(), disputeNotes()],
  });
}
