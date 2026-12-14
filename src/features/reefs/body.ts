/**
 * The reef builders, the feature's body (#1770): loaded the first time the layer is on in deep
 * time, as its front (`index.ts`) asks. Every story of finds' body (`../findStory.ts`) with the
 * reef builders' parts: its finds' places, marks and cards, and "Who built the reefs", the figure
 * in deep time's bar above the slider (`figure.ts`). Its oldest find, about 520 million years
 * old, is older than the story finds' contract reaches, so its file is held to the Palaeozoic
 * finds', up to 541 million years.
 */

import { PalaeozoicFindsSchema } from '../../data/storyFinds';
import type { FeatureContext, FeatureInstance } from '../feature';
import { mountFindStory } from '../findStory';
import { createReefFigure } from './figure';
import { REEF_FIGURES } from './figures';
import { reefMarksLayer } from './marksLayer';
import type { ReefsNeeds } from './needs';
import { findCard, reefCard, reefMarks, reefsText } from './view';

export function mountReefs(context: FeatureContext<ReefsNeeds>): FeatureInstance {
  return mountFindStory(context, {
    layer: 'reefs',
    file: 'reefs.json',
    schema: PalaeozoicFindsSchema,
    what: 'the places of the reef builders’ finds',
    loading: 'Loading the reef builders’ finds…',
    failed: 'Could not load the reef builders’ finds.',
    marksLayer: reefMarksLayer,
    marks: reefMarks,
    said: reefsText,
    idOf: (find) => find.id,
    figures: REEF_FIGURES,
    card: (mark) => reefCard(mark.find, mark.site),
    cardOf: findCard,
    figure: (open) => createReefFigure(context.deepTime.chartSlot, open),
  });
}
