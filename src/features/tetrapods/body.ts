/**
 * The four-limbed animals, the feature's body (#1728): loaded the first time the layer is on in
 * deep time, as its front (`index.ts`) asks. Every story of finds' body (`../findStory.ts`) with
 * the four-limbed animals' parts: their places, marks and cards, and "From fins to limbs", the
 * figure in deep time's bar above the slider (`figure.ts`). Their file, like the trees', reaches
 * past 300 million years.
 */

import { PalaeozoicFindsSchema } from '../../data/storyFinds';
import type { FeatureContext, FeatureInstance } from '../feature';
import { mountFindStory } from '../findStory';
import { createTetrapodFigure } from './figure';
import { TETRAPOD_FIGURES } from './figures';
import { tetrapodMarksLayer } from './marksLayer';
import type { TetrapodsNeeds } from './needs';
import { findCard, tetrapodCard, tetrapodMarks, tetrapodsText } from './view';

export function mountTetrapods(context: FeatureContext<TetrapodsNeeds>): FeatureInstance {
  return mountFindStory(context, {
    layer: 'tetrapods',
    file: 'tetrapods.json',
    schema: PalaeozoicFindsSchema,
    what: 'the four-limbed animals’ finds’ places',
    loading: 'Loading the four-limbed animals’ finds…',
    failed: 'Could not load the four-limbed animals’ finds.',
    marksLayer: tetrapodMarksLayer,
    marks: tetrapodMarks,
    said: tetrapodsText,
    idOf: (find) => find.id,
    figures: TETRAPOD_FIGURES,
    card: (mark) => tetrapodCard(mark.find, mark.site),
    cardOf: findCard,
    figure: (open) => createTetrapodFigure(context.deepTime.chartSlot, open),
  });
}
