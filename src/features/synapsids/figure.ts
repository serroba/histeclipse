/**
 * "From jaw to ear" (#1759), in deep time's bar while the road to mammals is on: a key to the jaw
 * stages' colours, as the globe's marks take them; the synapsid tree through time, a row for each
 * branch, the argued rows dashed, the end-Permian marked, the moment shown marked, each find a
 * button to open its card; then what each stage of the jaw and ear is, what the finds show, what
 * each branch holds, the disputes both ways, and what could not be read, folded. Built as every
 * story's figure is (`ui/storyFigure.ts`); the tree is `figureDrawing.ts`, the words
 * `figureText.ts`.
 */

import { createStoryFigure, type StoryFigure } from '../../ui/storyFigure';
import { synapsidTreeDrawing } from './figureDrawing';
import { disputeNotes, rowClaims, shownClaims, stageClaims, stageKey } from './figureText';
import './synapsids.css';
import './figure.css';

/** The figure, made once into `slot`; `pick` opens a find's card. */
export function createSynapsidFigure(slot: HTMLElement, pick: (id: string) => void): StoryFigure {
  return createStoryFigure(slot, {
    name: 'synapsid',
    title: 'From jaw to ear',
    key: stageKey(),
    tree: synapsidTreeDrawing(pick),
    underTree: [],
    treeNote:
      'Each branch is a row, the dashed ones argued: whether varanopids are synapsids, which was the first therapsid, how old the crown mammals are, and Juramaia’s age on the therians’ row, in the notes, not a find. A card marks its jaw stage stated, inferred or unknown.',
    after: [stageClaims(), shownClaims(), rowClaims(), disputeNotes()],
  });
}
