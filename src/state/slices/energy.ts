import { choice, choiceOrNull, named, type Params } from '../slice';

export type EnergyMeasure = 'person' | 'total' | 'power';
const chapters = [
  'rome',
  'industry',
  'sweden',
  'accounts',
  'denmark',
  'extraction',
  'nightLights',
  'electricity',
] as const;
export type EnergyChapter = (typeof chapters)[number];
export interface EnergyState {
  readonly energyChapter: EnergyChapter | null;
  readonly energyView:
    | 'countries'
    | 'accounts'
    | 'societies'
    | 'planet'
    | 'world'
    | 'electricity'
    | 'biomass'
    | 'food'
    | 'labour';
  readonly energyBy: EnergyMeasure;
  readonly energyDisplay: 'auto' | 'spikes' | 'pair' | 'columns' | 'clear' | 'coverage';
  readonly energyBasis: 'all' | 'fuels' | 'coal';
  readonly energyPeer: string | null;
  /** A choice from the list overrides the globe pin until the next tap. */
  readonly energyArea: string | null;
}
export const ENERGY_DEFAULTS: EnergyState = {
  energyChapter: null,
  energyView: 'countries',
  energyBy: 'person',
  energyArea: null,
  energyPeer: null,
  energyDisplay: 'auto',
  energyBasis: 'all',
};
export const ENERGY_PARAMS: Params<EnergyState> = {
  energyChapter: choiceOrNull('energyChapter', chapters),
  energyView: choice(
    'energyView',
    [
      'countries',
      'accounts',
      'societies',
      'planet',
      'world',
      'electricity',
      'biomass',
      'food',
      'labour',
    ],
    'countries',
  ),
  energyBy: choice('energyBy', ['person', 'total', 'power'], 'person'),
  energyDisplay: choice(
    'energyDisplay',
    ['auto', 'spikes', 'pair', 'columns', 'clear', 'coverage'],
    'auto',
  ),
  energyBasis: choice('energyBasis', ['all', 'fuels', 'coal'], 'all'),
  energyPeer: named(
    'energyPeer',
    (id) => (/^[A-Z]{3}$/.test(id) ? id : undefined),
    'a three-letter reporting area',
  ),
  energyArea: named(
    'energyArea',
    (id) => (/^(?:[A-Z]{3}|all)$/.test(id) ? id : undefined),
    'a three-letter reporting area',
  ),
};

export function isSociety(
  state: EnergyState,
): state is EnergyState & { energyView: 'planet' | 'accounts' | 'societies' } {
  return (
    state.energyView === 'accounts' ||
    state.energyView === 'planet' ||
    state.energyView === 'societies'
  );
}
export function accountOf({
  energyView: view,
}: EnergyState): Exclude<
  EnergyState['energyView'],
  'planet' | 'accounts' | 'societies' | 'countries'
> {
  return view === 'accounts' || view === 'countries' || view === 'societies' || view === 'planet'
    ? 'world'
    : view;
}

// A destination suggests a display only until the reader makes a choice.
// Even an explicit switch back to all spikes survives a link or another visit.
export function displayFor({
  energyDisplay,
  energyChapter,
  explore,
}: Pick<EnergyState, 'energyDisplay' | 'energyChapter'> & { explore: string | null }): Exclude<
  EnergyState['energyDisplay'],
  'auto'
> {
  if (energyDisplay !== 'auto') return energyDisplay;
  if (explore === 'compare-energy' || energyChapter === 'denmark') return 'pair';
  if (explore === 'energy-coverage') return 'coverage';
  return 'spikes';
}
