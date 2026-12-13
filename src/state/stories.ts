/**
 * One story owns the page at a time (#1612). A story is a destination arrived at from Explore
 * (`explore`), an animal's story (`life`), or a story told through a layer (the feathers', the
 * flowers', the trees'). When one begins, the others end: the header no longer names a
 * destination the reader has left, and two stories never draw on the same bar.
 */

import type { Layer } from '../layers/layers';
import { layerTurned, type ViewState } from './viewState';

/** The view as `story` begins: the destination and the other stories ended. */
export function storyBegins(
  state: ViewState,
  story: 'life' | Layer,
  storyLayers: readonly Layer[],
): ViewState {
  let next: ViewState = {
    ...state,
    explore: null,
    life: story === 'life' ? state.life : null,
  };
  for (const layer of storyLayers) {
    if (layer !== story && next.layers.has(layer)) next = layerTurned(next, layer, false);
  }
  return next;
}
