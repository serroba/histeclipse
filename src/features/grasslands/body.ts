/**
 * Grasses and grasslands, the feature's body (#1781): loaded the first time the layer is on in
 * deep time, as its front (`index.ts`) asks. Every story of finds' body (`../findStory.ts`) with
 * the grasslands' parts: its finds' places, marks and cards, and "Where the grass spread", the
 * figure in deep time's bar above the slider (`figure.ts`). Its file is held to the story finds'
 * contract, up to 300 million years.
 */

import type { FeatureContext, FeatureInstance } from '../feature';
import { mountFindStory } from '../findStory';
import { createGrassFigure } from './figure';
import { GRASS_FIGURES } from './figures';
import { grassMarksLayer } from './marksLayer';
import type { GrasslandsNeeds } from './needs';
import { findCard, grassCard, grassMarks, grasslandsText } from './view';

export function mountGrasslands(context: FeatureContext<GrasslandsNeeds>): FeatureInstance {
  return mountFindStory(context, {
    layer: 'grasslands',
    file: 'grasslands.json',
    what: 'the places of the grasslands’ finds',
    loading: 'Loading the grasslands’ finds…',
    failed: 'Could not load the grasslands’ finds.',
    marksLayer: grassMarksLayer,
    marks: grassMarks,
    said: grasslandsText,
    idOf: (find) => find.id,
    figures: GRASS_FIGURES,
    card: (mark) => grassCard(mark.find, mark.site),
    cardOf: findCard,
    figure: (open) => createGrassFigure(context.deepTime.chartSlot, open),
  });
}
