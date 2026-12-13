/**
 * Flight, four times, the feature's body (#1763): loaded the first time the layer is on in deep
 * time, as its front (`index.ts`) asks. Every story of finds' body (`../findStory.ts`) with
 * Flight, four times' parts: its finds' places, marks and cards, and "Four wings", the figure in
 * deep time's bar above the slider (`figure.ts`). Its file, like the road to mammals', reaches
 * past 300 million years.
 */

import { PalaeozoicFindsSchema } from '../../data/storyFinds';
import type { FeatureContext, FeatureInstance } from '../feature';
import { mountFindStory } from '../findStory';
import { createFlightFigure } from './figure';
import { FLIGHT_FIGURES } from './figures';
import { flightMarksLayer } from './marksLayer';
import type { FlightNeeds } from './needs';
import { findCard, flightCard, flightMarks, flightText } from './view';

export function mountFlight(context: FeatureContext<FlightNeeds>): FeatureInstance {
  return mountFindStory(context, {
    layer: 'flight',
    file: 'flight.json',
    schema: PalaeozoicFindsSchema,
    what: 'the places of Flight, four times’ finds',
    loading: 'Loading Flight, four times’ finds…',
    failed: 'Could not load Flight, four times’ finds.',
    marksLayer: flightMarksLayer,
    marks: flightMarks,
    said: flightText,
    idOf: (find) => find.id,
    figures: FLIGHT_FIGURES,
    card: (mark) => flightCard(mark.find, mark.site),
    cardOf: findCard,
    figure: (open) => createFlightFigure(context.deepTime.chartSlot, open),
  });
}
