/**
 * The four-limbed animals as a feature (#1728), its front (#220): what it watches and when it is
 * wanted, loaded with the site. Its body (`body.ts`), the finds' marks and cards and "From fins
 * to limbs", loads the first time the layer is on in deep time.
 */

import { lazyFeature } from '../lazyFeature';
import type { FinderStory } from '../feature';
import { NEEDS } from './needs';

export const tetrapodsFeature = lazyFeature({
  id: 'tetrapods',
  needs: NEEDS,
  picks: 'tetrapod',
  watches: (state) => [state.layers, state.mode, state.ma, state.deepScale],
  // On in deep time: it draws on the whole span only, but play eases near each find on any.
  wanted: (state) => state.layers.has('tetrapods') && state.ma !== null,
  body: () => import('./body').then(({ mountTetrapods }) => mountTetrapods),
});

/**
 * The story as the animals' finder offers it (#1728): the layer on, played on the whole span from
 * before the oldest fish on the four-limbed line, at the other stories' pace.
 */
export const TETRAPODS_STORY: FinderStory = {
  id: 'tetrapods',
  layer: 'tetrapods',
  title: 'Four-limbed animals',
  summary: 'How fish came onto land, find by find, from lobe fins to the first egg-layers',
  words: [
    'tetrapod',
    'tetrapods',
    'four-limbed',
    'four limbs',
    'fins to limbs',
    'fish to land',
    'tiktaalik',
    'first steps',
    'amphibian',
    'amphibians',
  ],
  fromMa: 415,
  maPerSecond: 2,
};
