/**
 * The warm periods' maps as part of the Temperature layer (#533): the list asked for once, the
 * first time the layer is on in deep time, and the map picked, given to the globe at its moment.
 */

import { loadWarmPast, type WarmPast } from '../../data/warmPast';
import { warmShown } from '../../deepTime/warmPast';
import { loadElevationGrid } from '../../data/elevationImage';
import { loadShelf } from '../../data/shelf';
import { seaRange } from '../../deepTime/seaRange';
import { seaReach, type SeaReach } from '../../deepTime/seaReach';
import type { SeaRangeSurface, TemperatureSurface } from '../../globe/surfaces';
import { loadOnce, type LoadOnce } from '../../state/loadOnce';
import type { ViewState } from '../../state/viewState';
import type { TemperatureView } from '../../ui/temperatureLegend';
import type { FeatureCore } from '../feature';

/** Metres: above the highest sea any period's source gives. */
const HIGHEST = 20;

export interface WarmPart {
  readonly load: LoadOnce<WarmPast>;
  /** How high the sea must stand to reach each low place (#2328), once a reader asks to see it. */
  readonly reach: LoadOnce<SeaReach>;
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
  const reach = loadOnce<SeaReach>({
    fetch: async () => {
      const shelf = `${context.base}data/shelf/`;
      const index = await loadShelf(`${shelf}index.json`, context.fetchJson);
      const grid = await loadElevationGrid(`${shelf}${index.file}`, index);
      return seaReach(grid, HIGHEST);
    },
    what: 'the heights of today’s coasts',
    context,
  });
  /** The land a higher sea could reach then, if asked for and worked out. */
  function sea(view: TemperatureView['warm']): SeaRangeSurface | null {
    const period = view?.shown?.period;
    const range = period === undefined ? null : seaRange(period);
    const map = reach.value();
    if (view?.sea !== 'range' || range === null || map === null) return null;
    return { reach: map, low: range.low, high: range.high };
  }
  return {
    load,
    reach,
    view(state, ma) {
      if (!state.layers.has('temperature')) return null;
      load.want();
      const index = load.value();
      if (index === null) return null;
      const shown = warmShown(index, state.warmPast, ma);
      if (shown !== null && state.warmSea === 'range') reach.want();
      return { index, shown, sea: state.warmSea, seaDrawn: reach.value() !== null };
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
        sea: sea(view),
      };
    },
  };
}
