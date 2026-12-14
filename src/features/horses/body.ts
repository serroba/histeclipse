/**
 * Horses, not a straight line, the feature's body (#1772): loaded the first time the layer is on
 * in deep time, as its front (`index.ts`) asks. Every story of finds' body (`../findStory.ts`) with
 * the horses' parts: its finds' places, marks and cards, and "The horse bush", the figure in deep
 * time's bar above the slider (`figure.ts`). Its file is held to the story finds' contract, up to
 * 300 million years.
 */

import type { FeatureContext, FeatureInstance } from '../feature';
import { mountFindStory } from '../findStory';
import { createHorseFigure } from './figure';
import { HORSE_FIGURES } from './figures';
import { horseMarksLayer } from './marksLayer';
import type { HorsesNeeds } from './needs';
import { findCard, horseCard, horseMarks, horsesText } from './view';

export function mountHorses(context: FeatureContext<HorsesNeeds>): FeatureInstance {
  return mountFindStory(context, {
    layer: 'horses',
    file: 'horses.json',
    what: 'the places of the horses’ finds',
    loading: 'Loading the horses’ finds…',
    failed: 'Could not load the horses’ finds.',
    marksLayer: horseMarksLayer,
    marks: horseMarks,
    said: horsesText,
    idOf: (find) => find.id,
    figures: HORSE_FIGURES,
    card: (mark) => horseCard(mark.find, mark.site),
    cardOf: findCard,
    figure: (open) => createHorseFigure(context.deepTime.chartSlot, open),
  });
}
