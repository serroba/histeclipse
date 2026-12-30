import type { ViewState } from '../../state/viewState';

export const NEEDS = ['stateBorders', 'evenLight', 'yearsTrack', 'camera'] as const;
export type EnergyNeeds = (typeof NEEDS)[number];

export function energyHere(state: ViewState): boolean {
  return (
    state.layers.has('energy') &&
    state.mode === 'globe' &&
    state.ma === null &&
    state.focus === 'earth'
  );
}
