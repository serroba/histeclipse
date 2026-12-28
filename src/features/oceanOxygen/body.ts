/**
 * Ocean oxygen, the feature's body (#531): loaded the first time the layer is on. The map of the
 * trend is painted over the sea once, as it is one trend for the whole period.
 */

import { OceanOxygenSchema } from '../../data/contracts/trendMaps';
import { OXYGEN_SCALE, shadedTrendColours } from '../../data/trendColours';
import { HISTORY_PAINT_ORDER, type LayerFactory } from '../../globe/layerHost';
import { loadOnce } from '../../state/loadOnce';
import { getJson } from '../../util/fetchJson';
import { loadImage } from '../../util/loadImage';
import { colouredCanvas, packedOf, type Packed } from '../../util/packedImage';
import type { FeatureContext, FeatureInstance } from '../feature';
import { oceanOxygenHere, type OceanOxygenNeeds } from './here';
import {
  byDepth,
  grams,
  mapOf,
  oxygenWords,
  placeWords,
  type OxygenDepth,
  type OxygenMap,
} from './oxygenModel';
import { oceanOxygenPanel } from './panel';

interface LoadedMap {
  readonly packed: Packed;
  readonly map: OxygenMap;
  readonly depths: readonly OxygenDepth[];
  readonly coloured: HTMLCanvasElement;
  readonly words: string;
}

/** The map painted over the sea; null takes it away. */
const oceanOxygenLayer: LayerFactory<HTMLCanvasElement | null> = (host) => {
  const slot = host.historyPaint(HISTORY_PAINT_ORDER.oceanOxygen);
  let shown: HTMLCanvasElement | null = null;
  return {
    update(map) {
      host.container.dataset['oceanOxygen'] = map === null ? 'off' : 'on';
      if (map === shown) return;
      shown = map;
      slot.show(
        map &&
          ((canvas) => {
            canvas.getContext('2d')?.drawImage(map, 0, 0, canvas.width, canvas.height);
          }),
      );
    },
  };
};

async function loadMap({ base, fetchJson }: FeatureContext<OceanOxygenNeeds>): Promise<LoadedMap> {
  const folder = `${base}data/ocean-oxygen/`;
  const file = await getJson(fetchJson, `${folder}index.json`, OceanOxygenSchema);
  const map = mapOf(file);
  const packed = packedOf(await loadImage(folder + map.file));
  const colours = shadedTrendColours(packed.data, map.bound, OXYGEN_SCALE);
  return {
    packed,
    map,
    depths: byDepth(file),
    coloured: colouredCanvas(packed, colours),
    words: oxygenWords(packed, file),
  };
}

export function mountOceanOxygen(context: FeatureContext<OceanOxygenNeeds>): FeatureInstance {
  const panel = context.globe.addLayer(oceanOxygenPanel);
  const layer = context.globe.addLayer(oceanOxygenLayer);
  const load = loadOnce<LoadedMap>({
    fetch: () => loadMap(context),
    what: 'the map of the ocean’s oxygen',
    context,
  });
  let on = false;
  let said: string | null = null;
  let place: string | null = null;
  return {
    show(state) {
      on = oceanOxygenHere(state);
      context.evenLight.setEvenLight(on, 'oceanOxygen');
      said = null;
      place = null;
      if (!on) {
        layer.update(null);
        panel.update(null);
        return;
      }
      load.want();
      const loaded = load.value();
      layer.update(loaded?.coloured ?? null);
      if (loaded === null) {
        said = load.status() === 'failed' ? 'Could not load the map.' : 'Loading the map…';
        panel.update({ text: said, map: null });
        return;
      }
      said = loaded.words;
      place = state.location && placeWords(loaded.packed, loaded.map, state.location);
      panel.update({
        text: said,
        map: { most: grams(loaded.map.bound), depths: loaded.depths, place },
      });
    },
    said: () => said,
    here: () =>
      place === null ? null : { title: 'Ocean oxygen', text: place, why: 'oceanOxygen' },
    load: () => load.report(on),
  };
}
