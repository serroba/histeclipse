import type { ViewState } from '../../state/viewState';

/** Whether Ice and snow shows: its layer on, on Earth's globe, over the years. */
export function frozenHere(state: ViewState): boolean {
  return (
    state.layers.has('frozen') &&
    state.mode === 'globe' &&
    state.ma === null &&
    state.focus === 'earth'
  );
}
