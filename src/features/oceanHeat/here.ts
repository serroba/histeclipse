import type { ViewState } from '../../state/viewState';

/** Whether Ocean heat shows: its layer on, on Earth's globe, over the years. */
export function oceanHeatHere(state: ViewState): boolean {
  return (
    state.layers.has('oceanHeat') &&
    state.mode === 'globe' &&
    state.ma === null &&
    state.focus === 'earth'
  );
}
