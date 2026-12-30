import { lazyFeature } from '../lazyFeature';
import { energyHere, NEEDS } from './needs';

export const energyFeature = lazyFeature({
  id: 'energy',
  needs: NEEDS,
  watches: (state) => [
    state.layers,
    state.mode,
    state.ma,
    state.focus,
    state.energyView,
    state.energyBy,
    state.energyArea,
    state.location,
  ],
  wanted: energyHere,
  body: () => import('./body').then(({ mountEnergy }) => mountEnergy),
});
