/**
 * Rain, drought and heat, the feature's body (#530): loaded the first time the layer is on. Each
 * map loads the first time it is picked, its record and its image together.
 */

import { RAIN_MAPS, type RainMapId } from '../../data/rainMaps';
import { loadOnce, type LoadOnce } from '../../state/loadOnce';
import { RAIN_DEFAULTS } from '../../state/slices/rain';
import { loadImage } from '../../util/loadImage';
import { packedOf, type Packed } from '../../util/packedImage';
import type { FeatureContext, FeatureInstance } from '../feature';
import { rainHere, type RainNeeds } from './here';
import { rainPanel } from './panel';
import { rainLayer } from './rainLayer';
import { mapWords, placeWords, rainChart, WORDING } from './rainModel';
import { loadRainRecord, type RainRecord } from './records';

interface LoadedMap {
  readonly record: RainRecord;
  readonly packed: Packed;
}

export function mountRain(context: FeatureContext<RainNeeds>): FeatureInstance {
  const panel = context.globe.addLayer(
    rainPanel((rainMap) => {
      context.change((state) => ({ ...state, rainMap }));
    }),
  );
  const layer = context.globe.addLayer(rainLayer);
  const load = (id: RainMapId): LoadOnce<LoadedMap> =>
    loadOnce({
      fetch: async () => {
        const record = await loadRainRecord(id, context.base, context.fetchJson);
        return { record, packed: packedOf(await loadImage(context.base + record.image)) };
      },
      what: 'the map',
      context,
    });
  const loads = new Map(RAIN_MAPS.map((id) => [id, load(id)]));
  const loadOf = (id: RainMapId): LoadOnce<LoadedMap> => loads.get(id) ?? load(id);

  let on = false;
  let picked = RAIN_DEFAULTS.rainMap;
  let said: string | null = null;
  let place: string | null = null;
  // What was last shown, so the moments of one year cost nothing.
  let shownFor = '';
  return {
    show(state) {
      on = rainHere(state);
      picked = state.rainMap;
      const { year } = state.time.date;
      const { location } = state;
      const at =
        location === null ? '' : `${String(location.latitude)},${String(location.longitude)}`;
      const key = [on, picked, loadOf(picked).status(), year, at].join(':');
      if (key === shownFor) return;
      shownFor = key;
      context.evenLight.setEvenLight(on, 'rain');
      place = null;
      if (!on) {
        said = null;
        layer.update(null);
        panel.update(null);
        return;
      }
      loadOf(picked).want();
      const map = loadOf(picked).value();
      if (map === null) {
        said =
          loadOf(picked).status() === 'failed' ? 'Could not load the map.' : 'Loading the map…';
        layer.update(null);
        panel.update({ picked, text: said, map: null });
        return;
      }
      const { record, packed } = map;
      const { scale } = WORDING[picked];
      said = mapWords(record);
      place = location === null ? null : placeWords(record, packed, location);
      layer.update({ id: picked, packed, bound: record.bound, scale });
      panel.update({
        picked,
        text: said,
        map: { bound: record.bound, chart: rainChart(record, year), place },
      });
    },
    said: () => said,
    here: () =>
      place === null ? null : { title: WORDING[picked].label, text: place, why: 'rain' },
    load: () => loadOf(picked).report(on),
  };
}
