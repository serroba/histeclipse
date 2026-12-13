/**
 * Trees, the feature's body (#1602): loaded the first time the layer is on in deep time, as its
 * front (`index.ts`) asks. Every story of finds' body (`../findStory.ts`) with the trees' parts:
 * their places, marks and cards, and "The branches of the tree family", the figure in deep time's
 * bar above the slider (`figure.ts`). Their file reaches further back than the other stories'.
 */

import { TREE_FIGURES } from './figures';
import { PalaeozoicFindsSchema } from '../../data/storyFinds';
import type { FeatureContext, FeatureInstance } from '../feature';
import { mountFindStory } from '../findStory';
import { createTreeFigure } from './figure';
import { treeMarksLayer } from './marksLayer';
import { findCard, treeCard, treeMarks, treesText } from './view';

import type { TreesNeeds } from './needs';

export function mountTrees(context: FeatureContext<TreesNeeds>): FeatureInstance {
  return mountFindStory(context, {
    layer: 'trees',
    file: 'trees.json',
    schema: PalaeozoicFindsSchema,
    what: 'the trees’ finds’ places',
    loading: 'Loading the trees’ finds…',
    failed: 'Could not load the trees’ finds.',
    marksLayer: treeMarksLayer,
    marks: treeMarks,
    said: treesText,
    idOf: (find) => find.id,
    figures: TREE_FIGURES,
    card: (mark) => treeCard(mark.find, mark.site),
    cardOf: findCard,
    figure: (open) => createTreeFigure(context.deepTime.chartSlot, open),
  });
}
