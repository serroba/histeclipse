import type { ProjectionControl } from '../globe/earthFold';
import type { Store } from '../state/store';
import type { ViewState } from '../state/viewState';
import { createEarthProjection } from './earthProjection';

/** Keep animation frames local. Only the chosen endpoint goes in a shared link. */
export function mountEarthProjection(
  store: Store<ViewState>,
  control: ProjectionControl,
): HTMLElement {
  const { root, render } = createEarthProjection((flat, immediate) => {
    const projection = flat === 1 ? 'map' : 'globe';
    if (immediate || store.get().projection === projection) control.change(flat, immediate);
    else store.set((state) => ({ ...state, projection }));
  });
  control.watch(render);
  let last: boolean | undefined;
  function show(state: ViewState) {
    const available =
      state.mode === 'globe' &&
      state.view === 'free' &&
      state.focus === 'earth' &&
      state.on === null &&
      (!state.investigation || state.investigation.view === 'earth') &&
      state.camera.distance <= 12;
    const changed = root.hidden === available;
    if (changed) root.hidden = !available;
    const mapped = available && state.projection === 'map';
    if (changed || last !== mapped)
      control.change(mapped ? 1 : 0, last === undefined || !available);
    last = mapped;
  }
  show(store.get());
  store.subscribe(show);
  return root;
}
