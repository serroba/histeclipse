/**
 * The snowball glaciations as a feature (#1547), its front (#220): what it watches and when it is
 * wanted, loaded with the site. Its body (`body.ts`), the places and their cards, loads the first
 * time the layer is on in deep time.
 */

import { lazyFeature } from '../lazyFeature';
import { NEEDS } from './needs';

export const snowballFeature = lazyFeature({
  id: 'snowball',
  needs: NEEDS,
  picks: 'snowball',
  watches: (state) => [state.layers, state.mode, state.ma, state.deepScale],
  // On in deep time: it draws on the spans reaching the Cryogenian, and play eases near each.
  wanted: (state) => state.layers.has('snowball') && state.ma !== null,
  body: () => import('./body').then(({ mountSnowball }) => mountSnowball),
});
