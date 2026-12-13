/**
 * "The branches of the tree family" (#1602), in deep time's bar while the trees are on: a key to
 * the branches' colours, as the globe's marks take them; the finds on a simplified tree through
 * time, nested as the plant family tree places them, the moment shown marked, each find a button
 * to open its card, each branch's finds spanned by a faint bar; then how each branch had trees,
 * what the branches show and what is argued, each with its papers, and what could not be checked,
 * folded. Built as every story's figure is (`ui/storyFigure.ts`); the tree is `figureDrawing.ts`,
 * the words `figureText.ts`.
 */

import { createStoryFigure, type StoryFigure } from '../../ui/storyFigure';
import { treeFamilyDrawing } from './figureDrawing';
import { aboutBranches, branchClaims, branchKey, unreadNote } from './figureText';
import './trees.css';
import './figure.css';

/** The figure, made once into `slot`; `pick` opens a find's card. */
export function createTreeFigure(slot: HTMLElement, pick: (id: string) => void): StoryFigure {
  return createStoryFigure(slot, {
    name: 'tree',
    title: 'The branches of the tree family',
    key: branchKey(),
    tree: treeFamilyDrawing(pick),
    underTree: [],
    treeNote:
      'A simplified tree: branches as the finds’ papers and the plant family tree place them; the cladoxylopsids’ place is argued.',
    after: [branchClaims(), aboutBranches(), unreadNote()],
  });
}
