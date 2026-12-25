import type { ViewState } from '../../state/viewState';

/** What the feature asks for: the globe without its night, so the map reads all round. */
export const NEEDS = ['evenLight'] as const;
export type RainNeeds = (typeof NEEDS)[number];

/** Whether Rain, drought and heat shows: its layer on, on Earth's globe, over the years. */
export function rainHere(state: ViewState): boolean {
  return (
    state.layers.has('rain') &&
    state.mode === 'globe' &&
    state.ma === null &&
    state.focus === 'earth'
  );
}
