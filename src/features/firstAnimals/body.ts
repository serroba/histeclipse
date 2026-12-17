/**
 * First animals, the feature's body (#1757): loaded the first time the layer is on in deep time,
 * as its front (`index.ts`) asks. Every story of finds' body (`../findStory.ts`) with First
 * animals' parts: its finds' places, marks and cards, and "The early animal tree", the figure in
 * deep time's bar above the slider (`figure.ts`). Its finds reach back past the elevation maps, to
 * the Ediacaran, so its file has a contract of its own, and it draws on all of Earth's history as
 * well as on the plates' span.
 */

import { EdiacaranFindsSchema } from '../../data/storyFinds';
import type { FeatureContext, FeatureInstance } from '../feature';
import { mountFindStory } from '../findStory';
import { createAnimalFigure } from './figure';
import { ANIMAL_FIGURES } from './figures';
import { animalMarksLayer } from './marksLayer';
import type { FirstAnimalsNeeds } from './needs';
import { animalCard, animalMarks, findCard, FIRST_ANIMALS_SCALES, firstAnimalsText } from './view';

export function mountFirstAnimals(context: FeatureContext<FirstAnimalsNeeds>): FeatureInstance {
  return mountFindStory(context, {
    layer: 'firstAnimals',
    file: 'first-animals.json',
    schema: EdiacaranFindsSchema,
    scales: FIRST_ANIMALS_SCALES,
    what: 'the places of the first animals’ finds',
    loading: 'Loading the first animals’ finds…',
    failed: 'Could not load the first animals’ finds.',
    marksLayer: animalMarksLayer,
    marks: animalMarks,
    said: firstAnimalsText,
    idOf: (find) => find.id,
    figures: ANIMAL_FIGURES,
    card: (mark) => animalCard(mark.find, mark.site),
    cardOf: findCard,
    figure: (open) => createAnimalFigure(context.deepTime.chartSlot, open),
  });
}
