/**
 * Extraction, the feature's body (#2072, #2076): loaded the first time the layer is on. Fossil
 * carbon taken from the ground and burned, shown two ways at once over the years: where, as
 * lights on the ground (`lightsLayer.ts`), and when, as a halo round the Earth (`haloLayer.ts`).
 * The halo runs on past the record along the five paths to 2100 (#2178), once they have loaded;
 * without them it is the record alone. Past today it follows the path picked on the years bar
 * to the year shown (#2189). It may carry another of the Great Acceleration's curves in fossil
 * CO₂'s place (#2184), what the gases and aerosols do to the climate (#2062), or the weight of
 * what people take each year, or of everything they have made against all living things (#2080),
 * picked from a list beside the globe or over the years' track (`curvePicker.ts`). The lights are the CO₂ of what each country
 * burns, or, switched, the coal, oil and gas it digs up (#2077, `digging.ts`), or the places it
 * comes from (`places/`): the wells drilled for oil and gas, today's fields and mines as they
 * opened, or the fires at oil and gas fields. While the halo carries what people have made, they
 * are where it stands (`building.ts`).
 */

import { HALO_CURVES, HALO_NAMES, type HaloCurveId } from '../../data/haloCurves';
import type { Brief } from '../../state/activeLayers';
import { reportAll } from '../../state/loadOnce';
import { FUEL_SIDES, type FuelSide } from '../../state/slices/extraction';
import { DEFAULT_CAMERA, type ViewState } from '../../state/viewState';
import { isAhead, LAST_YEAR } from '../../time/present';
import type { FeatureContext, FeatureInstance } from '../feature';
import { building } from './building';
import { carriedCurves, extractionLoads } from './carried';
import { curveDate } from './curveList';
import { curvePicker, type CurvePickerView, type PickedFrom } from './curvePicker';
import { digging } from './digging';
import { ground, together, type LightsSide } from './ground';
import { haloLayer } from './haloLayer';
import { lightsLayer } from './lightsLayer';
import { fields } from './places/fields';
import { places } from './places/places';
import { wells } from './places/wells';
import { FORCING_KEY } from './forcingCurve';
import { MADE_KEY, MADE_KEY_PHONE } from './madeCurve';
import { madeSources } from './madeSources';
import { forcingSources, fuelSources, greatSources } from './sourcesCard';
import { standBack } from './standBack';
import { TAKEN_KEY } from './takenCurve';
import { takenSources } from './takenLoads';
import './extraction.css';

type Needs = 'camera' | 'cards' | 'overPage';

/** What the halo may carry, as the list and the row offer it. */
export const ROUND_THE_EARTH: PickedFrom<HaloCurveId> = {
  title: 'Round the Earth',
  testId: 'halo',
  choices: HALO_CURVES.map((id) => ({ id, name: HALO_NAMES[id] })),
};

/** What the switch over the lights offers (#2077), and what a phone's button says of each. */
const SIDES: Readonly<Record<FuelSide, { readonly name: string; readonly chip: string }>> = {
  burned: { name: 'Burned', chip: 'Lights: fuel burned' },
  dug: { name: 'Dug up', chip: 'Lights: fuel dug up' },
  wells: { name: 'Wells', chip: 'Lights: oil and gas wells' },
  fields: { name: 'Fields and mines', chip: 'Lights: fields and mines' },
  places: { name: 'Gas fires', chip: 'Lights: gas fires' },
};

/** The card of the curve carried; fossil CO₂'s until another's file has loaded. */
function sourcesOf(
  id: HaloCurveId,
  { curves, forcing, mass, stocks, taken }: ReturnType<typeof extractionLoads>,
  side: FuelSide,
) {
  if (id === 'co2') return fuelSources(side);
  if (id === 'made') {
    const weighed = mass.value();
    return weighed === null ? fuelSources(side) : madeSources(weighed, stocks.value());
  }
  if (id === 'taken') {
    const weighed = taken.value();
    return weighed === null ? fuelSources(side) : takenSources(weighed);
  }
  if (id === 'forcing') {
    const parts = forcing.value();
    return parts === null ? fuelSources(side) : forcingSources(parts, side);
  }
  const great = curves.value()?.get(id);
  return great === undefined ? fuelSources(side) : greatSources(id, great, side);
}

/** What the colours mean: the halo's bands' where they need saying, then the lights'. */
function keysOf(carried: HaloCurveId, lights: CurvePickerView['key'] = []) {
  if (carried === 'made') return { key: MADE_KEY, bands: MADE_KEY_PHONE };
  if (carried !== 'forcing' && carried !== 'taken') return { key: lights };
  const bands = carried === 'taken' ? TAKEN_KEY : FORCING_KEY;
  return { key: [...bands, ...lights], bands };
}

/** The list and the phone's row: they pick through the link, and show sources on a card. */
function pickerFor(
  context: FeatureContext<Needs>,
  loads: ReturnType<typeof extractionLoads>,
  carried: () => HaloCurveId,
  side: () => FuelSide,
) {
  return curvePicker(
    ROUND_THE_EARTH,
    {
      pick(id) {
        context.change((state) => ({ ...state, halo: id }));
      },
      sources() {
        const id = carried();
        context.cards.show(sourcesOf(id, loads, side()));
      },
      lights: {
        title: 'Lights: fuel',
        sides: FUEL_SIDES.map((id) => ({ id, ...SIDES[id] })),
        pick(id) {
          context.change((state) => ({ ...state, fuel: id }));
        },
      },
    },
    (row) => {
      context.overPage.add(row, 'years');
    },
  );
}

export function mountExtraction(context: FeatureContext<Needs>): FeatureInstance {
  const loads = extractionLoads(context);
  const { data, ahead, curves, forcing, mass, taken } = loads;
  const always = [data, ahead, curves, forcing, taken, mass];
  const { curveOf, pickerView, words } = carriedCurves(loads);
  let carried: HaloCurveId = 'co2';
  let side: FuelSide = 'burned';
  // What people have made has lights of its own, and no switch for the fuel's (#2080).
  const lightsNow = (): LightsSide => (carried === 'made' ? 'built' : side);
  const lights = context.globe.addLayer(lightsLayer);
  const halo = context.globe.addLayer(haloLayer);
  const picker = context.globe.addLayer(
    pickerFor(
      context,
      loads,
      () => carried,
      () => side,
    ),
  );
  // After the halo: the countries' names keep clear of its own.
  const lit = ground(lights, {
    dug: digging(context),
    wells: wells(context),
    fields: fields(context),
    places: places(context),
    built: building(context, loads.stocks),
  });
  const back = standBack((distance) => context.camera.zoomTo(distance));
  const stand = {
    from: DEFAULT_CAMERA.distance,
    tell: (times: number) => {
      back.wants(times);
    },
  };
  let on = false;
  let said: string | null = null;
  // Beside the chip's name, where the lights are not the year shown's (#2189).
  let brief: Brief | null = null;

  function clear(): void {
    lit.clear();
    halo.update(null);
    picker.update(null);
  }

  return {
    show(state: ViewState) {
      on = state.layers.has('extraction') && state.mode === 'globe' && state.ma === null;
      carried = state.halo;
      side = state.fuel;
      brief = null;
      if (!on) {
        back.off(state.camera.distance);
        clear();
        said = null;
        return;
      }
      back.at(state.camera.distance);
      for (const each of always) each.want();
      lit.want(lightsNow());
      const extraction = data.value();
      if (extraction === null) {
        clear();
        said = data.status() === 'failed' ? 'Could not load the record.' : 'Loading the record…';
        return;
      }
      // Past the paths' end the halo stays at their last year, and names it (#2061).
      const shown = Math.min(LAST_YEAR, state.time.date.year);
      // Past today the year is no record's: the halo follows the path picked on the bar.
      const follows = isAhead(shown) ? { year: shown, picked: state.climate.scenario } : null;
      const told = lit.light(lightsNow(), extraction, shown, follows !== null);
      brief = told.brief;
      const curve = curveOf(carried, extraction, follows);
      halo.update(curve === null ? null : { curve, year: shown, ahead: follows, stand });
      const view = pickerView(carried, extraction, curve, shown, follows);
      const note = together(view.note, told.note);
      const switched = carried === 'made' ? {} : { side };
      const evidence = `${curveDate(carried, curve, shown, follows)} · ${told.evidence}`;
      picker.update({ ...view, note, evidence, ...switched, ...keysOf(carried, told.key) });
      said = together(words(carried, extraction, curve, shown, follows), told.said);
    },
    said: () => said,
    brief: () => brief,
    load: () => reportAll(on, [...always, ...lit.loads(lightsNow())]),
  };
}
