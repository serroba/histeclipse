import type { GlobeLayer } from '../../globe/layerHost';
import { climateChanged } from '../../state/slices/climate';
import { layerTurned } from '../../state/viewState';
import { atYearAhead } from '../../state/yearsAhead';
import type { FeatureCore } from '../feature';
import type { RowAsks } from './forecasts';
import type { FuturesKey } from './mapKey';
import type { Measurements } from './measurements';
import { climatePanel, type PanelView } from './panel';

/** The panel shares the time bar and reports its local coastline switches to the key. */
export function controls(
  context: FeatureCore,
  asks: RowAsks,
  visit: Measurements,
  key: FuturesKey,
): GlobeLayer<PanelView | null> {
  return context.globe.addLayer(
    climatePanel(
      ({ year, topic, ...patch }) => {
        context.change((state) => {
          const next = {
            ...state,
            climateTopic: topic ?? state.climateTopic,
            climate: climateChanged(state.climate, patch),
          };
          // The bar is the only clock (#2182).
          return year === undefined ? next : atYearAhead(next, year);
        });
      },
      () => {
        context.change((state) => layerTurned(state, 'futures', false));
      },
      () => {
        context.change((state) => ({ ...state, location: null }));
      },
      () => {
        context.change((state) => ({ ...state, why: 'futures' }));
      },
      asks,
      visit,
      key.coast,
    ),
  );
}
