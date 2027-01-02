/**
 * What people take from the ground (#2072), on the feature contract (#380): the fronts (#220) of
 * two layers that draw with the same halo round the Earth and lights on the ground. Extraction
 * (#2076) is fossil carbon taken out and burned; Metals (`metals/`, #2075) is one metal at a time.
 * Each body loads the first time its layer is on, on the globe over the years.
 */

import { lazyFeature } from '../lazyFeature';
import { squaresSeen } from './metals/closeUp';
import { metalsHere } from './views';

export const extractionFeature = lazyFeature({
  id: 'extraction',
  // To step back where the halo would run under the panels (#2186), tell of a curve's sources
  // in the corner, and put the phone's row of curves over the years' track (#2184).
  needs: ['camera', 'cards', 'overPage'],
  // The path picked is no change of moment: the halo is shown again when another is (#2189).
  watches: (state) => [
    state.layers,
    state.mode,
    state.ma,
    state.climate.scenario,
    state.halo,
    state.fuel,
    // Whether the reader has zoomed: the camera steps back only from the usual distance (#2186).
    ...(state.layers.has('extraction') ? [state.camera.distance] : []),
  ],
  wanted: (state) => state.layers.has('extraction') && state.mode === 'globe' && state.ma === null,
  body: () => import('./body').then(({ mountExtraction }) => mountExtraction),
});

export const metalsFeature = lazyFeature({
  id: 'metals',
  needs: ['camera', 'cards', 'overPage'],
  watches: (state) => [
    state.layers,
    state.mode,
    state.ma,
    state.metal,
    state.metalLights,
    state.metalsAs,
    ...(state.layers.has('metals')
      ? // And, for the largest mines' outlines, which squares of them are in view (#2078).
        [state.camera.distance, state.metalLights === 'land' ? squaresSeen(state).join() : '']
      : []),
  ],
  wanted: metalsHere,
  body: () => import('./metals/body').then(({ mountMetals }) => mountMetals),
});
