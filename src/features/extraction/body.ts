/**
 * Extraction, the feature's body (#2072, #2076): loaded the first time the layer is on. Fossil
 * carbon taken from the ground and burned, shown two ways at once over the years: where, as
 * lights on the ground (`lightsLayer.ts`), and when, as a halo round the Earth (`haloLayer.ts`).
 * The halo runs on past the record along the five paths to 2100 (#2178), once they have loaded;
 * without them it is the record alone. Past today it follows the path picked on the years bar
 * to the year shown (#2189).
 */

import { loadPathways } from '../../data/emissions';
import { loadOnce, reportAll } from '../../state/loadOnce';
import { DEFAULT_CAMERA, type ViewState } from '../../state/viewState';
import { isAhead } from '../../time/present';
import { getJson } from '../../util/fetchJson';
import type { FeatureContext, FeatureInstance } from '../feature';
import { haloLayer } from './haloLayer';
import { lightsLayer } from './lightsLayer';
import { ExtractionSchema, heldYear, saidWords, type Extraction } from './model';
import {
  lightsHeld,
  pathFollowed,
  pathNowSaid,
  pathsAhead,
  pathsSaid,
  type PathAhead,
} from './paths';
import { standBack } from './standBack';
import './extraction.css';

/** No paths: not yet loaded, or failed. */
const NO_PATHS: readonly PathAhead[] = [];

export function mountExtraction(context: FeatureContext<'camera'>): FeatureInstance {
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
  const back = standBack((distance) => {
    context.camera.zoomTo(distance);
  });
  const stand = {
    from: DEFAULT_CAMERA.distance,
    tell: (times: number) => {
      back.wants(times);
    },
  };
  let on = false;
  let said: string | null = null;
  // Past today, beside the chip's name: the lights are the record's last year's (#2189).
  let brief: ReturnType<typeof lightsHeld> | null = null;

  return {
    show(state: ViewState) {
      on = state.layers.has('extraction') && state.mode === 'globe' && state.ma === null;
      if (on) back.at(state.camera.distance);
      else back.off(state.camera.distance);
      if (on) {
        data.want();
        ahead.want();
      }
      const extraction = on ? data.value() : null;
      brief = null;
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
      // Past today the year is no record's: the halo follows the path picked on the bar.
      const shown = state.time.date.year;
      const follows = isAhead(shown) ? { year: shown, picked: state.climate.scenario } : null;
      const followed = pathFollowed(paths, follows);
      brief = follows === null ? null : lightsHeld(extraction.last);
      lights.update({ extraction, year });
      halo.update(settled ? { extraction, year, paths, ahead: follows, stand } : null);
      said = [
        saidWords(extraction, year),
        followed === null ? '' : pathNowSaid(followed.path, followed.year),
        pathsSaid(paths),
      ]
        .filter(Boolean)
        .join(' ');
    },
    said: () => said,
    brief: () => brief,
    load: () => reportAll(on, [data, ahead]),
  };
}
