/**
 * Flowers, the feature's body (#1599): loaded the first time the layer is on in deep time, as its
 * front (`index.ts`) asks. Every story of finds' body (`../findStory.ts`) with the flowers'
 * parts: their places, marks and cards, and "How flowers arose", the figure in deep time's bar
 * above the slider (`figure.ts`).
 */

import { FLOWER_FIGURES } from './figures';
import type { FeatureContext, FeatureInstance } from '../feature';
import { mountFindStory } from '../findStory';
import { createFlowerFigure } from './figure';
import { flowerMarksLayer } from './marksLayer';
import { findCard, flowerCard, flowerMarks, flowersText } from './view';

import type { FlowersNeeds } from './needs';

export function mountFlowers(context: FeatureContext<FlowersNeeds>): FeatureInstance {
  return mountFindStory(context, {
    layer: 'flowers',
    file: 'flowers.json',
    what: 'the flowering plants’ finds’ places',
    loading: 'Loading the flowering plants’ finds…',
    failed: 'Could not load the flowering plants’ finds.',
    marksLayer: flowerMarksLayer,
    marks: flowerMarks,
    said: flowersText,
    idOf: (find) => find.id,
    figures: FLOWER_FIGURES,
    card: (mark) => flowerCard(mark.find, mark.site),
    cardOf: findCard,
    figure: (open) => createFlowerFigure(context.deepTime.chartSlot, open),
  });
}
