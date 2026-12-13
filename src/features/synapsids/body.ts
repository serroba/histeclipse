/**
 * The road to mammals, the feature's body (#1759): loaded the first time the layer is on in deep
 * time, as its front (`index.ts`) asks. Every story of finds' body (`../findStory.ts`) with the
 * road to mammals' parts: its finds' places, marks and cards, and "From jaw to ear", the figure
 * in deep time's bar above the slider (`figure.ts`). Its file, like the trees' and the
 * four-limbed animals', reaches past 300 million years.
 */

import { PalaeozoicFindsSchema } from '../../data/storyFinds';
import type { FeatureContext, FeatureInstance } from '../feature';
import { mountFindStory } from '../findStory';
import { createSynapsidFigure } from './figure';
import { SYNAPSID_FIGURES } from './figures';
import { synapsidMarksLayer } from './marksLayer';
import type { SynapsidsNeeds } from './needs';
import { findCard, synapsidCard, synapsidMarks, synapsidsText } from './view';

export function mountSynapsids(context: FeatureContext<SynapsidsNeeds>): FeatureInstance {
  return mountFindStory(context, {
    layer: 'synapsids',
    file: 'synapsids.json',
    schema: PalaeozoicFindsSchema,
    what: 'the places of the road to mammals’ finds',
    loading: 'Loading the road to mammals’ finds…',
    failed: 'Could not load the road to mammals’ finds.',
    marksLayer: synapsidMarksLayer,
    marks: synapsidMarks,
    said: synapsidsText,
    idOf: (find) => find.id,
    figures: SYNAPSID_FIGURES,
    card: (mark) => synapsidCard(mark.find, mark.site),
    cardOf: findCard,
    figure: (open) => createSynapsidFigure(context.deepTime.chartSlot, open),
  });
}
