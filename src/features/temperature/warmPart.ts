/**
 * The warm periods' maps as part of the Temperature layer (#533): the list asked for once, the
 * first time the layer is on in deep time, and the map picked, given to the globe at its moment.
 */

import { loadWarmPast, type WarmPast } from '../../data/warmPast';
import { warmShown } from '../../deepTime/warmPast';
import type { TemperatureSurface } from '../../globe/surfaces';
import { loadOnce, type LoadOnce } from '../../state/loadOnce';
import type { ViewState } from '../../state/viewState';
import type { TemperatureView } from '../../ui/temperatureLegend';
import type { FeatureCore } from '../feature';

export interface WarmPart {
  readonly load: LoadOnce<WarmPast>;
  /** What the legend offers and shows at `ma`; null while the layer is off or the list loads. */
  view(state: ViewState, ma: number): TemperatureView['warm'];
  /** The map to colour the globe by, if one is shown. */
  surface(view: TemperatureView['warm']): TemperatureSurface | null;
}

export function createWarmPart(
  context: Pick<FeatureCore, 'base' | 'fetchJson' | 'notify' | 'refresh'>,
): WarmPart {
  const url = (file: string): string => `${context.base}data/warmpast/${file}`;
  const load = loadOnce<WarmPast>({
    fetch: () => loadWarmPast(url('index.json'), context.fetchJson),
    what: 'the maps of past warm periods',
    context,
  });
  return {
    load,
    view(state, ma) {
      if (!state.layers.has('temperature')) return null;
      load.want();
      const index = load.value();
      return index === null ? null : { index, shown: warmShown(index, state.warmPast, ma) };
    },
    surface(view) {
      const shown = view?.shown ?? null;
      if (view === null || shown === null) return null;
      const { index } = view;
      const file = url(shown.map.file);
      return {
        younger: file,
        older: file,
        mix: 0,
        columns: index.columns,
        rows: index.rows,
        coldest: index.coldest,
        warmest: index.warmest,
        change: 'given',
      };
    },
  };
}
