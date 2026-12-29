/**
 * The curves' switch as the time bars mount it (#2245): one for the years' bar and one for deep
 * time's, each reading the view and changing only its layers.
 */

import { spanShown } from '../state/activeLayers';
import { awayFromEarth, layerTurned, type ViewState } from '../state/viewState';
import { layerWhy } from '../state/whysOnScreen';
import { createCurvesMenu } from '../ui/curvesMenu';
import type { PartContext } from './part';

/** The switch, and how to show it for a view. */
export function mountCurves(
  { store, why }: Pick<PartContext, 'store' | 'why'>,
  yearsTrack?: HTMLElement,
): {
  readonly root: HTMLElement;
  readonly show: (state: ViewState) => void;
} {
  const menu = createCurvesMenu(
    (layer, on) => {
      store.set((state) => layerTurned(state, layer, on));
    },
    (layer, label) => why(() => layerWhy(layer, store.get().borders), label),
    yearsTrack,
  );
  return {
    root: menu.root,
    show(state) {
      const here = state.mode === 'globe' && !awayFromEarth(state);
      menu.render(here ? spanShown(state) : null, state.layers);
    },
  };
}
