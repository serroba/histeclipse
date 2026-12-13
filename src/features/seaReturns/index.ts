/**
 * Back to the water as a feature (#1753), its front (#220): what it watches and when it is
 * wanted, loaded with the site. Its body (`body.ts`), the finds' marks and cards and "Returns to
 * the sea", loads the first time the layer is on in deep time.
 */

import { lazyFeature } from '../lazyFeature';
import type { FinderStory } from '../feature';
import { NEEDS } from './needs';

export const seaReturnsFeature = lazyFeature({
  id: 'seaReturns',
  needs: NEEDS,
  picks: 'seareturn',
  watches: (state) => [state.layers, state.mode, state.ma, state.deepScale],
  // On in deep time: it draws on the whole span only, but play eases near each find on any.
  wanted: (state) => state.layers.has('seaReturns') && state.ma !== null,
  body: () => import('./body').then(({ mountSeaReturns }) => mountSeaReturns),
});

/**
 * The story as the animals' finder offers it (#1753): the layer on, played on the whole span from
 * just before the first ichthyosaurs, at the other stories' pace.
 */
export const SEA_RETURNS_STORY: FinderStory = {
  id: 'seaReturns',
  layer: 'seaReturns',
  title: 'Back to the water',
  summary: 'Four-limbed animals that returned to the sea, from ichthyosaurs to whales',
  words: [
    'back to the water',
    'back to the sea',
    'return to the sea',
    'returned to the sea',
    'sea reptile',
    'marine reptile',
    'ichthyosaur',
    'plesiosaur',
    'mosasaur',
    'whale',
    'pakicetus',
    'ambulocetus',
    'basilosaurus',
    'sea cow',
  ],
  fromMa: 255,
  maPerSecond: 2,
};
