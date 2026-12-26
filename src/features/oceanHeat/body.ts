/**
 * Ocean heat, the feature's body (#589): one of IAP's three trend maps painted over the sea, with
 * its own legend and the map to pick beside the globe. A trend over its period, so the map does
 * not change with the year shown. Under it, the charts of the heat year by year (#527), at the
 * depth of the map picked, which do. The maps and the charts load apart, so one shows without
 * the other.
 */

import { loadOceanHeat, mapText, type OceanHeat } from '../../data/oceanHeat';
import { loadOceanHeatRecord, type OceanHeatRecord } from '../../data/oceanHeatRecord';
import { loadOnce, reportAll } from '../../state/loadOnce';
import { errorMessage } from '../../util/errors';
import { loadImage } from '../../util/loadImage';
import type { FeatureContext, FeatureInstance } from '../feature';
import { heatView } from './chartModel';
import { oceanHeatHere } from './here';
import { oceanHeatLayer, type PackedMap } from './oceanHeatLayer';
import { oceanHeatPanel } from './oceanHeatPanel';

/** The map shown first: the whole column, over the whole record. */
const FIRST_MAP = '0-2000m-1960-2025';

/** The maps' index and the charts' record, each loaded once and apart. */
function loadsOf(context: FeatureContext) {
  const indexLoad = loadOnce<OceanHeat>({
    fetch: () => loadOceanHeat(`${context.base}data/ocean-heat-map/index.json`, context.fetchJson),
    what: 'the ocean heat maps',
    context,
  });
  const recordLoad = loadOnce<OceanHeatRecord>({
    fetch: () => loadOceanHeatRecord(context.base, context.fetchJson),
    what: 'the ocean’s heat by year',
    context,
  });
  return { indexLoad, recordLoad };
}

export function mountOceanHeat(context: FeatureContext): FeatureInstance {
  const painted = context.globe.addLayer(oceanHeatLayer);
  const { indexLoad, recordLoad } = loadsOf(context);
  let chosen = FIRST_MAP;
  const packed = new Map<string, PackedMap>();
  const asked = new Set<string>();
  let on = false;
  let year = 0;
  let said: string | null = null;
  // What was last shown, so the moments of one year cost nothing.
  let shownFor = '';
  const panel = context.globe.addLayer(
    oceanHeatPanel((id) => {
      chosen = id;
      draw();
    }),
  );

  function loadMap(data: OceanHeat, id: string): void {
    const map = data.maps.find((each) => each.id === id);
    if (map === undefined || asked.has(id)) return;
    asked.add(id);
    loadImage(`${context.base}data/ocean-heat-map/${map.file}`).then(
      (image) => {
        packed.set(id, { image, bound: map.bound });
        draw();
      },
      (error: unknown) => {
        asked.delete(id);
        context.notify(`Could not load the ocean heat map: ${errorMessage(error)}`);
      },
    );
  }

  function draw(): void {
    const index = indexLoad.value();
    if (!on || index === null) {
      painted.update(null);
      panel.update(null);
      return;
    }
    const map = index.maps.find((each) => each.id === chosen) ?? index.maps[0];
    if (map === undefined) return;
    chosen = map.id;
    const text = mapText(map);
    const record = recordLoad.value();
    const heat = record === null ? null : heatView(record, map.layer, year);
    said = heat === null ? text : `${text} ${heat.text}`;
    panel.update({ maps: index.maps, shown: chosen, text, heat });
    const image = packed.get(chosen);
    painted.update(image ?? null);
    if (image === undefined) loadMap(index, chosen);
  }

  return {
    show(state) {
      on = oceanHeatHere(state);
      year = state.time.date.year;
      if (on) {
        indexLoad.want();
        recordLoad.want();
      }
      const status = indexLoad.status();
      const key = [on, status, recordLoad.status(), on ? year : ''].join(':');
      if (key === shownFor) return;
      shownFor = key;
      said = null;
      if (on && indexLoad.value() === null)
        said =
          status === 'failed'
            ? 'Could not load the ocean heat maps.'
            : 'Loading the ocean heat maps…';
      draw();
    },
    said: () => said,
    load: () => reportAll(on, [indexLoad, recordLoad]),
  };
}
