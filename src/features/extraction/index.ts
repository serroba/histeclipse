/**
 * Extraction (#2072, #2076): fossil carbon taken from the ground and burned, on the feature
 * contract (#380), its front (#220). Its body, lights on the ground and a halo round the Earth,
 * loads the first time the layer is on, on the globe over the years.
 */

import { lazyFeature } from '../lazyFeature';

export const extractionFeature = lazyFeature({
  id: 'extraction',
  // To step back where the halo would run under the panels (#2186), show a curve's sources on a
  // card, and put the phone's row of curves over the years' track (#2184).
  needs: ['camera', 'cards', 'overPage'],
  // The path picked is no change of moment: the halo is shown again when another is (#2189).
  watches: (state) => [
    state.layers,
    state.mode,
    state.ma,
    state.climate.scenario,
    state.halo,
    // Whether the reader has zoomed: the camera steps back only from the usual distance (#2186).
    ...(state.layers.has('extraction') ? [state.camera.distance] : []),
  ],
  wanted: (state) => state.layers.has('extraction') && state.mode === 'globe' && state.ma === null,
  body: () => import('./body').then(({ mountExtraction }) => mountExtraction),
});
