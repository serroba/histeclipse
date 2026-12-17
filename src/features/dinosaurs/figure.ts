/**
 * "The dinosaur tree" (#1767), in deep time's bar while the dinosaurs are on: a key to the
 * lineages' colours, as the globe's marks take them; the tree through time, the classic split
 * solid and Ornithoscelida dashed, the argued rows dashed, the Carnian rains and the impact
 * marked, the moment shown marked, each find a button to open its card; then what each lineage
 * is, what the finds show, what each branch holds, and, folded, the disputes both ways and what
 * could not be read. Built as every story's figure is (`ui/storyFigure.ts`); the tree is
 * `figureDrawing.ts`, the words `figureText.ts`.
 */

import { createStoryFigure, type StoryFigure } from '../../ui/storyFigure';
import { dinosaurTreeDrawing } from './figureDrawing';
import { disputeNotes, lineageClaims, lineageKey, rowClaims, shownClaims } from './figureText';
import './dinosaurs.css';
import './figure.css';

/** The figure, made once into `slot`; `pick` opens a find's card. */
export function createDinosaurFigure(slot: HTMLElement, pick: (id: string) => void): StoryFigure {
  return createStoryFigure(slot, {
    name: 'dinosaur',
    title: 'The dinosaur tree',
    key: lineageKey(),
    tree: dinosaurTreeDrawing(pick),
    underTree: [],
    treeNote:
      'Each branch is a row. The classic split is drawn solid; Ornithoscelida, the 2017 proposal that groups the theropods with the ornithischians, is the dashed bracket from its own row, and the two are argued in the notes. The silesaurids, the early dinosaurs placed as argued and the herrerasaurids are dashed; a dot’s dashed outline means its place, or its claim, is argued.',
    after: [lineageClaims(), shownClaims(), rowClaims(), disputeNotes()],
  });
}
