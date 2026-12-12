/**
 * "How feathers evolved" (#1575), in deep time's bar while the feathered animals are on: a key
 * to Prum's stages, drawn as the feathers look and coloured as the globe's marks; the finds on a
 * simplified tree through time, the moment shown marked, each a button to open its card; where
 * feathers began, one origin or several, drawn alike and said with their papers; the story's
 * notes, each folded; and a last line handing over to the living birds' story. Built as every
 * story's figure is (`ui/storyFigure.ts`); the tree is `figureDrawing.ts`, the words
 * `figureText.ts`.
 */

import { createStoryFigure, type StoryFigure } from '../../ui/storyFigure';
import { featherTreeDrawing } from './figureDrawing';
import { birdsHandOver, originClaims, originKey, stageKey, storyNotes } from './figureText';
import './feathers.css';
import './figure.css';

export type FeatherFigure = StoryFigure;

/** The figure, made once into `slot`; `pick` opens a find's card, `birds` the living birds' story. */
export function createFeatherFigure(
  slot: HTMLElement,
  pick: (id: string) => void,
  birds: () => void,
): FeatherFigure {
  return createStoryFigure(slot, {
    name: 'feather',
    title: 'How feathers evolved',
    key: stageKey(),
    tree: featherTreeDrawing(pick),
    underTree: [originKey()],
    treeNote: 'A simplified tree: branches as the finds’ papers place them.',
    after: [originClaims(), storyNotes(), birdsHandOver(birds)],
  });
}
