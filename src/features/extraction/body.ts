/**
 * Extraction, the feature's body (#2072, #2076): loaded the first time the layer is on. Fossil
 * carbon taken from the ground and burned, shown two ways at once over the years: where, as
 * lights on the ground (`lightsLayer.ts`), and when, as a halo round the Earth (`haloLayer.ts`).
 * The halo runs on past the record along the five paths to 2100 (#2178), once they have loaded;
 * without them it is the record alone. Past today it follows the path picked on the years bar
 * to the year shown (#2189). It may carry another of the Great Acceleration's curves in fossil
 * CO₂'s place (#2184), picked from a list beside the globe or over the years' track
 * (`curvePicker.ts`); the lights stay fossil CO₂'s.
 */

import { HALO_CURVES, HALO_NAMES, type HaloCurveId } from '../../data/haloCurves';
import { reportAll } from '../../state/loadOnce';
import { DEFAULT_CAMERA, type ViewState } from '../../state/viewState';
import { isAhead } from '../../time/present';
import type { FeatureContext, FeatureInstance } from '../feature';
import { carriedCurves, extractionLoads } from './carried';
import { curvePicker, type PickedFrom } from './curvePicker';
import { haloLayer } from './haloLayer';
import { lightsLayer } from './lightsLayer';
import { heldYear } from './model';
import { lightsHeld } from './paths';
import { fuelSources, greatSources } from './sourcesCard';
import { standBack } from './standBack';
import './extraction.css';

type Needs = 'camera' | 'cards' | 'overPage';

/** What the halo may carry, as the list and the row offer it. */
export const ROUND_THE_EARTH: PickedFrom<HaloCurveId> = {
  title: 'Round the Earth',
  testId: 'halo',
  choices: HALO_CURVES.map((id) => ({ id, name: HALO_NAMES[id] })),
};

/** The list and the phone's row: they pick through the link, and show sources on a card. */
function pickerFor(
  context: FeatureContext<Needs>,
  curves: ReturnType<typeof extractionLoads>['curves'],
  carried: () => HaloCurveId,
) {
  return curvePicker(
    ROUND_THE_EARTH,
    {
      pick(id) {
        context.change((state) => ({ ...state, halo: id }));
      },
      sources() {
        const id = carried();
        const great = id === 'co2' ? undefined : curves.value()?.get(id);
        context.cards.show(
          id === 'co2' || great === undefined ? fuelSources() : greatSources(id, great),
        );
      },
    },
    (row) => {
      context.overPage.add(row, 'years');
    },
  );
}

export function mountExtraction(context: FeatureContext<Needs>): FeatureInstance {
  const loads = extractionLoads(context);
  const { data, ahead, curves } = loads;
  const { curveOf, pickerView, words } = carriedCurves(loads);
  let carried: HaloCurveId = 'co2';
  const lights = context.globe.addLayer(lightsLayer);
  const halo = context.globe.addLayer(haloLayer);
  const picker = context.globe.addLayer(pickerFor(context, curves, () => carried));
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

  function clear(): void {
    lights.update(null);
    halo.update(null);
    picker.update(null);
  }

  return {
    show(state: ViewState) {
      on = state.layers.has('extraction') && state.mode === 'globe' && state.ma === null;
      carried = state.halo;
      brief = null;
      if (!on) {
        back.off(state.camera.distance);
        clear();
        said = null;
        return;
      }
      back.at(state.camera.distance);
      data.want();
      ahead.want();
      curves.want();
      const extraction = data.value();
      if (extraction === null) {
        clear();
        said = data.status() === 'failed' ? 'Could not load the record.' : 'Loading the record…';
        return;
      }
      const shown = state.time.date.year;
      // Past today the year is no record's: the halo follows the path picked on the bar.
      const follows = isAhead(shown) ? { year: shown, picked: state.climate.scenario } : null;
      brief = follows === null ? null : lightsHeld(extraction.last);
      lights.update({ extraction, year: heldYear(extraction, shown) });
      const curve = curveOf(carried, extraction, follows);
      halo.update(curve === null ? null : { curve, year: shown, ahead: follows, stand });
      picker.update(pickerView(carried, extraction, curve, shown, follows));
      said = words(carried, extraction, curve, shown, follows);
    },
    said: () => said,
    brief: () => brief,
    load: () => reportAll(on, [data, ahead, curves]),
  };
}
