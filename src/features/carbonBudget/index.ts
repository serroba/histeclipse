/**
 * The carbon budget (#535) on the feature contract (#380): the front (#220) of the layer that
 * charts, beside the globe, the CO₂ people emit and where it goes, and colours the countries by
 * their part of it. Its body loads the first time the layer is on over the years.
 */

import { lazyFeature } from '../lazyFeature';
import { carbonBudgetHere, NEEDS } from './here';

export const carbonBudgetFeature = lazyFeature({
  id: 'carbonBudget',
  needs: NEEDS,
  watches: (state) => [
    state.layers,
    state.mode,
    state.ma,
    state.focus,
    state.carbonBy,
    state.location,
  ],
  wanted: carbonBudgetHere,
  body: () => import('./body').then(({ mountCarbonBudget }) => mountCarbonBudget),
});
