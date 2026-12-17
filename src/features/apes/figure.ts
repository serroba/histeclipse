/**
 * "How they walked" (#1786), in deep time's bar while the apes before Homo are on: a key to the
 * walks' colours, as the globe's marks take them; the bush through time, its argued rows dashed,
 * Danuvius apart, the moment shown marked, each find a button to open its card; then what each
 * walk means, what the finds show, what each branch holds, and, folded, the disputes both ways and
 * what could not be read. Built as every story's figure is (`ui/storyFigure.ts`); the bush is
 * `figureDrawing.ts`, the words `figureText.ts`.
 */

import { createStoryFigure, type StoryFigure } from '../../ui/storyFigure';
import { apeTreeDrawing } from './figureDrawing';
import { disputeNotes, rowClaims, shownClaims, walkClaims, walkKey } from './figureText';
import './apes.css';
import './figure.css';

/** The figure, made once into `slot`; `pick` opens a find's card. */
export function createApeFigure(slot: HTMLElement, pick: (id: string) => void): StoryFigure {
  return createStoryFigure(slot, {
    name: 'ape',
    title: 'How they walked',
    key: walkKey(),
    tree: apeTreeDrawing(pick),
    underTree: [],
    treeNote:
      'Each branch is a row; the dashed ones are argued: whether the earliest genera are hominins, which species a foot or a trail belongs to. Danuvius is an ape, drawn apart. A dot’s colour is how it walked; a dashed outline means that is argued, and its card quotes both readings. The Sterkfontein dots sit at their cosmogenic ages, the oldest reading; their cards give the younger one. Homo is the Humans layer’s.',
    after: [walkClaims(), shownClaims(), rowClaims(), disputeNotes()],
  });
}
