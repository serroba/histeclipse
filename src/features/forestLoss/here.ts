import type { ViewState } from '../../state/viewState';

/**
 * What the feature asks for: the globe without its night, so the map reads all round; a line over
 * the years' track for its key; and whether the years are playing.
 */
export const NEEDS = ['evenLight', 'overPage', 'timeline'] as const;
export type ForestLossNeeds = (typeof NEEDS)[number];

/** Whether Forest loss shows: its layer on, on Earth's globe, over the years. */
export function forestLossHere(state: ViewState): boolean {
  return (
    state.layers.has('forestLoss') &&
    state.mode === 'globe' &&
    state.ma === null &&
    state.focus === 'earth'
  );
}
