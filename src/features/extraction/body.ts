/**
 * Extraction, the feature's body (#2072, #2076): loaded the first time the layer is on. Fossil
 * carbon taken from the ground and burned, shown two ways at once over the years: where, as
 * lights on the ground (`lightsLayer.ts`), and when, as a halo round the Earth (`haloLayer.ts`).
 * The halo runs on past the record along the five paths to 2100 (#2178), once they have loaded;
 * without them it is the record alone.
 */

import { loadPathways } from '../../data/emissions';
import { loadOnce, reportAll } from '../../state/loadOnce';
import type { ViewState } from '../../state/viewState';
import { getJson } from '../../util/fetchJson';
import type { FeatureContext, FeatureInstance } from '../feature';
import { haloLayer } from './haloLayer';
import { lightsLayer } from './lightsLayer';
import { ExtractionSchema, heldYear, saidWords, type Extraction } from './model';
import { pathsAhead, pathsSaid, type PathAhead } from './paths';
import './extraction.css';

/** No paths: not yet loaded, or failed. */
const NO_PATHS: readonly PathAhead[] = [];

export function mountExtraction(context: FeatureContext): FeatureInstance {
  const data = loadOnce<Extraction>({
    fetch: () =>
      getJson(
        context.fetchJson,
        `${context.base}data/extraction/fossil-co2.json`,
        ExtractionSchema,
      ),
    what: 'the fossil carbon record',
    context,
  });
  const ahead = loadOnce<readonly PathAhead[]>({
    fetch: () =>
      loadPathways(`${context.base}data/ssp-pathways/index.json`, context.fetchJson).then(
        pathsAhead,
      ),
    what: 'the paths to 2100',
    context,
  });
  const lights = context.globe.addLayer(lightsLayer);
  const halo = context.globe.addLayer(haloLayer);
  let on = false;
  let said: string | null = null;

  return {
    show(state: ViewState) {
      on = state.layers.has('extraction') && state.mode === 'globe' && state.ma === null;
      if (on) {
        data.want();
        ahead.want();
      }
      const extraction = on ? data.value() : null;
      if (extraction === null) {
        lights.update(null);
        halo.update(null);
        said = !on
          ? null
          : data.status() === 'failed'
            ? 'Could not load the record.'
            : 'Loading the record…';
        return;
      }
      const year = heldYear(extraction, state.time.date.year);
      const paths = ahead.value() ?? NO_PATHS;
      // The halo waits for the paths, or for word that they failed: it is laid out once.
      const settled = ahead.status() === 'loaded' || ahead.status() === 'failed';
      lights.update({ extraction, year });
      halo.update(settled ? { extraction, year, paths } : null);
      said = [saidWords(extraction, year), pathsSaid(paths)].filter(Boolean).join(' ');
    },
    said: () => said,
    load: () => reportAll(on, [data, ahead]),
  };
}
