/**
 * Sea level rise, the feature's body (#528): loaded the first time the layer is on. NOAA's map of
 * the trend is painted over the sea once, as it is one trend for the whole period.
 */

import { SeaLevelModernSchema } from '../../data/contracts/deepSeries';
import { HISTORY_PAINT_ORDER, type LayerFactory } from '../../globe/layerHost';
import { loadOnce } from '../../state/loadOnce';
import { getJson } from '../../util/fetchJson';
import { loadImage } from '../../util/loadImage';
import { colouredCanvas, packedOf, type Packed } from '../../util/packedImage';
import type { FeatureContext, FeatureInstance } from '../feature';
import { seaTrendHere, type SeaTrendNeeds } from './here';
import { seaTrendPanel } from './panel';
import { placeWords, seaColours, seaWords, type SeaTrends } from './seaTrendModel';

interface LoadedMap {
  readonly packed: Packed;
  readonly trends: SeaTrends;
  readonly coloured: HTMLCanvasElement;
  readonly words: string;
}

/** The map painted over the sea; null takes it away. */
const seaTrendLayer: LayerFactory<HTMLCanvasElement | null> = (host) => {
  const slot = host.historyPaint(HISTORY_PAINT_ORDER.seaTrend);
  let shown: HTMLCanvasElement | null = null;
  return {
    update(map) {
      host.container.dataset['seaTrend'] = map === null ? 'off' : 'on';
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

async function loadMap({ base, fetchJson }: FeatureContext<SeaTrendNeeds>): Promise<LoadedMap> {
  const folder = `${base}data/sealevel-modern/`;
  const { trends } = await getJson(fetchJson, `${folder}index.json`, SeaLevelModernSchema);
  const packed = packedOf(await loadImage(folder + trends.file));
  const coloured = colouredCanvas(packed, seaColours(packed, trends));
  return { packed, trends, coloured, words: seaWords(packed, trends) };
}

export function mountSeaTrend(context: FeatureContext<SeaTrendNeeds>): FeatureInstance {
  const panel = context.globe.addLayer(seaTrendPanel);
  const layer = context.globe.addLayer(seaTrendLayer);
  const load = loadOnce<LoadedMap>({
    fetch: () => loadMap(context),
    what: 'the map of sea level rise',
    context,
  });
  let on = false;
  let said: string | null = null;
  let place: string | null = null;
  return {
    show(state) {
      on = seaTrendHere(state);
      context.evenLight.setEvenLight(on, 'seaTrend');
      said = null;
      place = null;
      if (!on) {
        layer.update(null);
        panel.update(null);
        return;
      }
      load.want();
      const map = load.value();
      layer.update(map?.coloured ?? null);
      if (map === null) {
        said = load.status() === 'failed' ? 'Could not load the map.' : 'Loading the map…';
        panel.update({ text: said, map: null });
        return;
      }
      said = map.words;
      place = state.location && placeWords(map.packed, map.trends, state.location);
      panel.update({ text: said, map: { mean: map.trends.mean, place } });
    },
    said: () => said,
    here: () => (place === null ? null : { title: 'Sea level rise', text: place, why: 'seaTrend' }),
    load: () => load.report(on),
  };
}
