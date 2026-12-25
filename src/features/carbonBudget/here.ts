import type { ViewState } from '../../state/viewState';

/** What the feature asks for: today's borders, the globe without its night, and whether the years play. */
export const NEEDS = ['stateBorders', 'evenLight', 'timeline'] as const;
export type CarbonBudgetNeeds = (typeof NEEDS)[number];

/** Whether the carbon budget shows: its layer on, on Earth's globe, over the years. */
export function carbonBudgetHere(state: ViewState): boolean {
  return (
    state.layers.has('carbonBudget') &&
    state.mode === 'globe' &&
    state.ma === null &&
    state.focus === 'earth'
  );
}
