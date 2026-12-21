/**
 * Extraction, the feature's body (#2072, #2076): loaded the first time the layer is on. Fossil
 * carbon taken from the ground and burned, shown two ways at once over the years: where, as
 * lights on the ground (`lightsLayer.ts`), and when, as a halo round the Earth (`haloLayer.ts`).
 */

import { loadOnce } from '../../state/loadOnce';
import type { ViewState } from '../../state/viewState';
import { getJson } from '../../util/fetchJson';
import type { FeatureContext, FeatureInstance } from '../feature';
import { haloLayer } from './haloLayer';
import { lightsLayer } from './lightsLayer';
import { ExtractionSchema, heldYear, saidWords, type Extraction } from './model';
import './extraction.css';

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
  const lights = context.globe.addLayer(lightsLayer);
  const halo = context.globe.addLayer(haloLayer);
  let on = false;
  let said: string | null = null;

  return {
    show(state: ViewState) {
      on = state.layers.has('extraction') && state.mode === 'globe' && state.ma === null;
      const extraction = on ? data.value() : null;
      if (extraction === null) {
        lights.update(null);
        halo.update(null);
        if (on) data.want();
        said = !on
          ? null
          : data.status() === 'failed'
            ? 'Could not load the record.'
            : 'Loading the record…';
        return;
      }
      const year = heldYear(extraction, state.time.date.year);
      lights.update({ extraction, year });
      halo.update({ extraction, year });
      said = saidWords(extraction, year);
    },
    said: () => said,
    load: () => data.report(on),
  };
}
