/**
 * Feathered animals, the feature's body (#1575): loaded the first time the layer is on in deep
 * time, as its front (`index.ts`) asks. Every story of finds' body (`../findStory.ts`) with the
 * feathers' parts: their places, marks and cards, and "How feathers evolved", the figure in deep
 * time's bar above the slider (`figure.ts`), whose last line opens the living birds' story.
 */

import { FEATHER_FIGURES } from './figures';
import type { FeatureContext, FeatureInstance } from '../feature';
import { mountFindStory } from '../findStory';
import { createFeatherFigure } from './figure';
import { featherMarksLayer } from './marksLayer';
import { BIRDS_STORY, featherCard, featherMarks, feathersText, findCard } from './view';

import type { FeathersNeeds } from './needs';

export function mountFeathers(context: FeatureContext<FeathersNeeds>): FeatureInstance {
  return mountFindStory(context, {
    layer: 'feathers',
    file: 'feathers.json',
    what: 'the feathered finds’ places',
    loading: 'Loading the feathered finds’ places…',
    failed: 'Could not load the feathered finds’ places.',
    marksLayer: featherMarksLayer,
    marks: featherMarks,
    said: feathersText,
    idOf: (find) => find.id,
    figures: FEATHER_FIGURES,
    card: (mark) => featherCard(mark.find, mark.site),
    cardOf: findCard,
    figure: (open) =>
      createFeatherFigure(context.deepTime.chartSlot, open, () => {
        context.anchors.open(BIRDS_STORY);
      }),
  });
}
