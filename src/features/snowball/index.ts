/**
 * The snowball glaciations as a feature (#1547), its front (#220): what it watches and when it is
 * wanted, loaded with the site. Its body (`body.ts`), the places and their stories, loads the
 * first time the layer is on in deep time.
 */

import type { ViewState } from '../../state/viewState';
import { movesOverEarth } from '../../ui/told/onEarth';
import { lazyFeature } from '../lazyFeature';
import { NEEDS } from './needs';

/** On in deep time: it draws on the spans reaching the Cryogenian, and play eases near each. */
const wanted = (state: ViewState): boolean => state.layers.has('snowball') && state.ma !== null;

export const snowballFeature = lazyFeature({
  id: 'snowball',
  needs: NEEDS,
  picks: 'snowball',
  // While on, where the view is: a place come near to is told of.
  watches: (state) => [
    state.layers,
    state.mode,
    state.ma,
    state.deepScale,
    wanted(state) ? movesOverEarth(state) : null,
  ],
  wanted,
  body: () => import('./body').then(({ mountSnowball }) => mountSnowball),
});
