/**
 * Back to the water, the feature's body (#1753): loaded the first time the layer is on in deep
 * time, as its front (`index.ts`) asks. Every story of finds' body (`../findStory.ts`) with Back
 * to the water's parts: its finds' places, marks and cards, and "Returns to the sea", the figure
 * in deep time's bar above the slider (`figure.ts`). Its finds are of the last 300 million years,
 * as the feathered animals' and the flowers' are, so its file keeps their contract.
 */

import { StoryFindsSchema } from '../../data/storyFinds';
import type { FeatureContext, FeatureInstance } from '../feature';
import { mountFindStory } from '../findStory';
import { createSeaFigure } from './figure';
import { SEA_FIGURES } from './figures';
import { seaMarksLayer } from './marksLayer';
import type { SeaReturnsNeeds } from './needs';
import { findCard, seaCard, seaMarks, seaReturnsText } from './view';

export function mountSeaReturns(context: FeatureContext<SeaReturnsNeeds>): FeatureInstance {
  return mountFindStory(context, {
    layer: 'seaReturns',
    file: 'sea-returns.json',
    schema: StoryFindsSchema,
    what: 'the places of the finds of the animals that went back to the sea',
    loading: 'Loading the finds of the animals that went back to the sea…',
    failed: 'Could not load the finds of the animals that went back to the sea.',
    marksLayer: seaMarksLayer,
    marks: seaMarks,
    said: seaReturnsText,
    idOf: (find) => find.id,
    figures: SEA_FIGURES,
    card: (mark) => seaCard(mark.find, mark.site),
    cardOf: findCard,
    figure: (open) => createSeaFigure(context.deepTime.chartSlot, open),
  });
}
