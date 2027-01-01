import { lazyFeature } from '../lazyFeature';
import { energyHere, sideChapter } from '../energyPlace';
import { NEEDS } from './needs';

export const energyFeature = lazyFeature({
  id: 'energy',
  needs: NEEDS,
  watches: (state) => [
    state.layers,
    state.mode,
    state.ma,
    state.focus,
    state.energyView,
    state.energyChapter,
    state.energyBy,
    state.energyArea,
    state.energyPeer,
    state.energyBasis,
    state.energyDisplay,
    state.explore,
    state.projection,
    state.location,
  ],
  wanted: (state) => energyHere(state) || sideChapter(state) !== null,
  body: () => import('./body').then(({ mountEnergy }) => mountEnergy),
});
