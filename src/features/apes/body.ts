/**
 * Our ape ancestors before Homo, the feature's body (#1786): loaded the first time the layer is
 * on in deep time, as its front (`index.ts`) asks. Every story of finds' body (`../findStory.ts`)
 * with the apes' parts: its finds' places, marks and cards, and "How they walked", the figure in
 * deep time's bar above the slider (`figure.ts`). Its file is held to the story finds' contract,
 * up to 300 million years.
 */

import type { FeatureContext, FeatureInstance } from '../feature';
import { mountFindStory } from '../findStory';
import { createApeFigure } from './figure';
import { APE_FIGURES } from './figures';
import { apeMarksLayer } from './marksLayer';
import type { ApesNeeds } from './needs';
import { apeCard, apeMarks, apesText, findCard } from './view';

export function mountApes(context: FeatureContext<ApesNeeds>): FeatureInstance {
  return mountFindStory(context, {
    layer: 'apes',
    file: 'apes.json',
    what: 'the places of the apes before Homo’s finds',
    loading: 'Loading the apes before Homo’s finds…',
    failed: 'Could not load the apes before Homo’s finds.',
    marksLayer: apeMarksLayer,
    marks: apeMarks,
    said: apesText,
    idOf: (find) => find.id,
    figures: APE_FIGURES,
    card: (mark) => apeCard(mark.find, mark.site),
    cardOf: findCard,
    figure: (open) => createApeFigure(context.deepTime.chartSlot, open),
  });
}
