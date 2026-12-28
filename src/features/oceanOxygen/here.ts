import type { ViewState } from '../../state/viewState';

/** What the feature asks for: the globe without its night, so the map reads all round. */
export const NEEDS = ['evenLight'] as const;
export type OceanOxygenNeeds = (typeof NEEDS)[number];

/** Whether Ocean oxygen shows: its layer on, on Earth's globe, over the years. */
export function oceanOxygenHere(state: ViewState): boolean {
  return (
    state.layers.has('oceanOxygen') &&
    state.mode === 'globe' &&
    state.ma === null &&
    state.focus === 'earth'
  );
}
