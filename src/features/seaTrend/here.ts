import type { ViewState } from '../../state/viewState';

/** What the feature asks for: the globe without its night, so the map reads all round. */
export const NEEDS = ['evenLight'] as const;
export type SeaTrendNeeds = (typeof NEEDS)[number];

/** Whether Sea level rise shows: its layer on, on Earth's globe, over the years. */
export function seaTrendHere(state: ViewState): boolean {
  return (
    state.layers.has('seaTrend') &&
    state.mode === 'globe' &&
    state.ma === null &&
    state.focus === 'earth'
  );
}
