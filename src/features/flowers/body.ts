/**
 * Flowers, the feature's body (#1599, #2797): loaded the first time the layer is on in deep time,
 * as its front (`index.ts`) asks. Every story of finds' body (`../findStory.ts`) with the flowers'
 * parts: their places, marks and cards, "How flowers arose", and the Paleobiology Database’s
 * flowering-plant field beside the named finds.
 */

import { FLOWER_FIGURES } from './figures';
import type { FeatureContext, FeatureInstance } from '../feature';
import { mountFindStory } from '../findStory';
import { createFlowerFigure } from './figure';
import { mountFlowerField } from './fieldMount';
import { flowerMarksLayer } from './marksLayer';
import { findCard, flowerCard, flowerMarks, flowersText } from './view';

import type { FlowersNeeds } from './needs';

export function mountFlowers(context: FeatureContext<FlowersNeeds>): FeatureInstance {
  const field = mountFlowerField(context);
  const story = mountFindStory(context, {
    layer: 'flowers',
    file: 'flowers.json',
    what: 'the flowering plants’ finds’ places',
    loading: 'Loading the flowering plants’ finds…',
    failed: 'Could not load the flowering plants’ finds.',
    marksLayer: flowerMarksLayer,
    marks: flowerMarks,
    said: (marks) => field.said(flowersText(marks)) ?? flowersText(marks),
    idOf: (find) => find.id,
    figures: FLOWER_FIGURES,
    card: (mark) => flowerCard(mark.find, mark.site),
    cardOf: findCard,
    figure: (open) => createFlowerFigure(context.deepTime.chartSlot, open),
    beside: () => field.records(),
  });
  return {
    show(state, jdTT) {
      field.show(state);
      story.show?.(state, jdTT);
    },
    pick(id) {
      if (!field.pick(id)) story.pick?.(id);
    },
    unpick() {
      story.unpick?.();
    },
    said: () => story.said?.() ?? null,
    load: () => story.load?.() ?? field.load(),
    finds: (state) => story.finds?.(state) ?? [],
  };
}
