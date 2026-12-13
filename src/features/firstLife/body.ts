/**
 * First life, the feature's body (#1765): loaded the first time the layer is on in deep time, as
 * its front (`index.ts`) asks. Every story of finds' body (`../findStory.ts`) with First life's
 * parts: its finds' places, marks and cards, and "Traces of first life", the figure in deep time's
 * bar above the slider (`figure.ts`). Its finds reach back past every plate model, to 4.1 billion
 * years ago, so its file has a contract of its own, and it draws on all of Earth's history.
 */

import { FirstLifeFindsSchema } from '../../data/storyFinds';
import type { FeatureContext, FeatureInstance } from '../feature';
import { mountFindStory } from '../findStory';
import { createLifeFigure } from './figure';
import { LIFE_FIGURES } from './figures';
import { lifeMarksLayer } from './marksLayer';
import type { FirstLifeNeeds } from './needs';
import { findCard, FIRST_LIFE_SCALES, firstLifeText, lifeCard, lifeMarks } from './view';

export function mountFirstLife(context: FeatureContext<FirstLifeNeeds>): FeatureInstance {
  return mountFindStory(context, {
    layer: 'firstLife',
    file: 'first-life.json',
    schema: FirstLifeFindsSchema,
    scales: FIRST_LIFE_SCALES,
    what: 'the places of the traces of first life',
    loading: 'Loading the traces of first life…',
    failed: 'Could not load the traces of first life.',
    marksLayer: lifeMarksLayer,
    marks: lifeMarks,
    said: firstLifeText,
    idOf: (find) => find.id,
    figures: LIFE_FIGURES,
    card: (mark) => lifeCard(mark.find, mark.site),
    cardOf: findCard,
    figure: (open) => createLifeFigure(context.deepTime.chartSlot, open),
  });
}
