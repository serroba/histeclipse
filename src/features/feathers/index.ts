/**
 * Feathered animals as a feature (#1575), its front (#220): what it watches and when it is
 * wanted, loaded with the site. Its body (`body.ts`), the finds' marks and cards, loads the first
 * time the layer is on in deep time.
 */

import { lazyFeature } from '../lazyFeature';
import { NEEDS } from './needs';

export const feathersFeature = lazyFeature({
  id: 'feathers',
  needs: NEEDS,
  picks: 'feather',
  watches: (state) => [state.layers, state.mode, state.ma, state.deepScale],
  // On in deep time: it draws on the whole span only, but play eases near each find on any.
  wanted: (state) => state.layers.has('feathers') && state.ma !== null,
  body: () => import('./body').then(({ mountFeathers }) => mountFeathers),
});
