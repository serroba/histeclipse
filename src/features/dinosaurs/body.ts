/**
 * The dinosaurs, the feature's body (#1767): loaded the first time the layer is on in deep time,
 * as its front (`index.ts`) asks. Every story of finds' body (`../findStory.ts`) with the
 * dinosaurs' parts: its finds' places, marks and cards, and "The dinosaur tree", the figure in
 * deep time's bar above the slider (`figure.ts`). Its file is held to the story finds' contract,
 * up to 300 million years.
 */

import type { FeatureContext, FeatureInstance } from '../feature';
import { mountFindStory } from '../findStory';
import { createDinosaurFigure } from './figure';
import { DINOSAUR_FIGURES } from './figures';
import { dinosaurMarksLayer } from './marksLayer';
import type { DinosaursNeeds } from './needs';
import { dinosaurCard, dinosaurMarks, dinosaursText, findCard } from './view';

export function mountDinosaurs(context: FeatureContext<DinosaursNeeds>): FeatureInstance {
  return mountFindStory(context, {
    layer: 'dinosaurs',
    file: 'dinosaurs.json',
    what: 'the places of the dinosaurs’ finds',
    loading: 'Loading the dinosaurs’ finds…',
    failed: 'Could not load the dinosaurs’ finds.',
    marksLayer: dinosaurMarksLayer,
    marks: dinosaurMarks,
    said: dinosaursText,
    idOf: (find) => find.id,
    figures: DINOSAUR_FIGURES,
    card: (mark) => dinosaurCard(mark.find, mark.site),
    cardOf: findCard,
    figure: (open) => createDinosaurFigure(context.deepTime.chartSlot, open),
  });
}
