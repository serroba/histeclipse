import { choice, named, type Params } from '../slice';

export type EnergyMeasure = 'person' | 'total' | 'power';
export interface EnergyState {
  readonly energyView: 'countries' | 'world' | 'electricity' | 'biomass' | 'food' | 'labour';
  readonly energyBy: EnergyMeasure;
  /** A choice from the list overrides the globe pin until the next tap. */
  readonly energyArea: string | null;
}
export const ENERGY_DEFAULTS: EnergyState = {
  energyView: 'countries',
  energyBy: 'person',
  energyArea: null,
};
export const ENERGY_PARAMS: Params<EnergyState> = {
  energyView: choice(
    'energyView',
    ['countries', 'world', 'electricity', 'biomass', 'food', 'labour'],
    'countries',
  ),
  energyBy: choice('energyBy', ['person', 'total', 'power'], 'person'),
  energyArea: named(
    'energyArea',
    (id) => (/^(?:[A-Z]{3}|all)$/.test(id) ? id : undefined),
    'a three-letter reporting area',
  ),
};
