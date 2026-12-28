import type { ViewState } from '../../state/viewState';

/** What the feature asks for: no night, a line over the years for its key, and whether they play. */
export const NEEDS = ['evenLight', 'overPage', 'timeline'] as const;
export type FishingNeeds = (typeof NEEDS)[number];

/** Whether Fishing shows: its layer on, on Earth's globe, over the years. */
export function fishingHere(state: ViewState): boolean {
  return (
    state.layers.has('fishing') &&
    state.mode === 'globe' &&
    state.ma === null &&
    state.focus === 'earth'
  );
}
