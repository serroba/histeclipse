/**
 * Night lights (#2081), on the feature contract (#380): the front (#220) of the lights people
 * leave on at night, whose body loads the first time the layer is on.
 */

import { lazyFeature } from '../lazyFeature';

export const nightLightsFeature = lazyFeature({
  id: 'nightLights',
  needs: ['timeline'],
  watches: (state) => [state.layers, state.mode, state.ma, state.focus],
  wanted: (state) => state.layers.has('nightLights') && state.mode === 'globe' && state.ma === null,
  body: () => import('./body').then(({ mountNightLights }) => mountNightLights),
});
