/**
 * Volcanic eruptions near the year shown, in historical time (Smithsonian GVP), on the feature
 * contract (#380), its front (#220): what it watches and when it is wanted, loaded with the site.
 * Its body (`body.ts`), the eruptions' markers and cards, loads the first time the layer is on, on
 * the globe in historical time.
 */

import type { ViewState } from '../../state/viewState';
import { movesOverEarth } from '../../ui/told/onEarth';
import { lazyFeature } from '../lazyFeature';
import { NEEDS } from './needs';

const shown = (state: ViewState): boolean =>
  state.layers.has('volcanoes') && state.mode === 'globe' && state.ma === null;

export const volcanoesFeature = lazyFeature({
  id: 'volcanoes',
  needs: NEEDS,
  picks: 'volcano',
  // On or off with its layer, and only on the globe, in historical time; and the one dating
  // method whose eruptions alone show (#1485). While on, where the view is: a volcano come near to
  // is told of.
  watches: (state) => [
    state.layers,
    state.mode,
    state.ma,
    state.dated,
    shown(state) ? movesOverEarth(state) : null,
  ],
  wanted: shown,
  body: () => import('./body').then(({ mountVolcanoes }) => mountVolcanoes),
});
