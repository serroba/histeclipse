import type { ViewState } from '../../state/viewState';

/** Whether the carbon budget shows: its layer on, on Earth's globe, over the years. */
export function carbonBudgetHere(state: ViewState): boolean {
  return (
    state.layers.has('carbonBudget') &&
    state.mode === 'globe' &&
    state.ma === null &&
    state.focus === 'earth'
  );
}
