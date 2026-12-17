/**
 * Flight, four times as a feature (#1763), its front (#220): what it watches and when it is
 * wanted, loaded with the site. Its body (`body.ts`), the finds' marks and cards and "Four
 * wings", loads the first time the layer is on in deep time.
 */

import { lazyFeature } from '../lazyFeature';
import type { FinderStory } from '../feature';
import { NEEDS } from './needs';

export const flightFeature = lazyFeature({
  id: 'flight',
  needs: NEEDS,
  picks: 'flight',
  watches: (state) => [state.layers, state.mode, state.ma, state.deepScale],
  // On in deep time: it draws on the whole span only, but play eases near each find on any.
  wanted: (state) => state.layers.has('flight') && state.ma !== null,
  body: () => import('./body').then(({ mountFlight }) => mountFlight),
});

/**
 * The story as the animals' finder offers it (#1763): the layer on, played on the whole span from
 * just before the first winged insects, at the other stories' pace. Rhyniognatha's argued jaws,
 * older, are on the figure and in deep time, not in the play.
 */
export const FLIGHT_STORY: FinderStory = {
  id: 'flight',
  layer: 'flight',
  title: 'Flight, four times',
  summary: 'Insects, pterosaurs, birds and bats took to the air, each with a wing of its own',
  words: [
    'flight',
    'flying',
    'four times',
    'insect wings',
    'pterosaur',
    'pterodactyl',
    'meganeura',
    'griffinfly',
    'giant dragonfly',
    'quetzalcoatlus',
    'first bats',
    'fossil bats',
    'echolocation',
    'icaronycteris',
    'onychonycteris',
    'yi qi',
    'gliding',
    'origin of flight',
  ],
  fromMa: 330,
  maPerSecond: 2,
};
