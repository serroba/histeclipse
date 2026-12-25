/**
 * Metals, the feature's body (#2075): loaded the first time the layer is on. One metal at a time,
 * picked from a list beside the globe or over the years' track: when it was dug or made, as a halo
 * round the Earth from 1900 (`../haloLayer.ts`), and where, as lights on the ground
 * (`metalLights.ts`), with the mines that report it. The halo, the list and the lights are the
 * ones Extraction draws fossil CO₂ with; only one of the two layers is on at a time.
 */

import { METAL_NAMES, METALS, type MetalId } from '../../../data/metals';
import { MineralsByCountrySchema, MineralsSchema } from '../../../data/minerals';
import type { Brief } from '../../../state/activeLayers';
import { loadOnce, reportAll } from '../../../state/loadOnce';
import { DEFAULT_CAMERA, type ViewState } from '../../../state/viewState';
import { getJson } from '../../../util/fetchJson';
import type { FeatureContext, FeatureInstance } from '../../feature';
import { sparkLines, type SparkLine } from '../curveList';
import { curvePicker, type PickedFrom } from '../curvePicker';
import { haloLayer } from '../haloLayer';
import { kept } from '../kept';
import { ExtractionSchema } from '../model';
import { standBack } from '../standBack';
import { metalsHere } from '../views';
import { metalLights, type MetalLightsInput } from './metalLights';
import {
  countriesYear,
  lightsAsIn,
  metalCurve,
  metalGlints,
  metalGlows,
  metalNote,
  metalRows,
  metalSaid,
  topProducers,
  type Mines,
  type Minerals,
  type MineralsByCountry,
} from './model';
import { metalSources } from './sources';
import '../extraction.css';

type Needs = 'camera' | 'cards' | 'overPage';

const METALS_LIST: PickedFrom<MetalId> = {
  title: 'Metals',
  testId: 'metals',
  choices: METALS.map((id) => ({ id, name: METAL_NAMES[id] })),
};

function metalLoads(context: FeatureContext<Needs>) {
  const file = (name: string) => `${context.base}data/extraction/${name}.json`;
  const world = loadOnce<Minerals>({
    fetch: () => getJson(context.fetchJson, file('minerals'), MineralsSchema),
    what: 'the metals’ record',
    context,
  });
  const countries = loadOnce<MineralsByCountry>({
    fetch: () => getJson(context.fetchJson, file('minerals-by-country'), MineralsByCountrySchema),
    what: 'the metals by country',
    context,
  });
  const mines = loadOnce<Mines>({
    fetch: () =>
      getJson(context.fetchJson, file('fossil-co2'), ExtractionSchema).then((all) => all.mines),
    what: 'the mines',
    context,
  });
  return { world, countries, mines };
}

/** Every metal's halo and small drawing, laid out once. */
function laidOut(minerals: Minerals) {
  const curves = new Map(METALS.map((id) => [id, metalCurve(id, minerals)] as const));
  const sparks = new Map<MetalId, readonly SparkLine[]>(
    [...curves].map(([id, curve]) => [id, sparkLines(curve)]),
  );
  return { curves, sparks };
}

/** What the lights show in a year, once the countries have loaded; the mines join when theirs have. */
function lit(
  { countries, mines }: ReturnType<typeof metalLoads>,
  producersOf: typeof topProducers,
  metal: MetalId,
  year: number,
): MetalLightsInput | null {
  const byCountry = countries.value();
  if (byCountry === null) return null;
  return {
    glows: metalGlows(byCountry, metal, year),
    glints: metalGlints(mines.value() ?? [], metal, year),
    producers: producersOf(byCountry, metal, countriesYear(byCountry, year)),
  };
}

/** The list beside the globe, or the row over the years' track: a metal's pick, and its sources. */
function metalPicker(context: FeatureContext<Needs>, sources: () => void) {
  return context.globe.addLayer(
    curvePicker(
      METALS_LIST,
      {
        pick(id) {
          context.change((state) => ({ ...state, metal: id }));
        },
        sources,
      },
      (row) => {
        context.overPage.add(row, 'years');
      },
    ),
  );
}

/** Said where both layers are on, as only a link written by hand has them. */
const NOT_BOTH = {
  short: 'Extraction is on',
  full: 'Extraction’s halo is round the Earth. Turn Extraction off to see the metals’.',
} as const;

export function mountMetals(context: FeatureContext<Needs>): FeatureInstance {
  const loads = metalLoads(context);
  const { world, countries, mines } = loads;
  let metal: MetalId = 'copper';
  let drawings: ReturnType<typeof laidOut> | null = null;
  // The halo first: the countries' names keep clear of its own.
  const halo = context.globe.addLayer(haloLayer);
  const lights = context.globe.addLayer(metalLights);
  const picker = metalPicker(context, () => {
    const minerals = world.value();
    if (minerals !== null) context.cards.show(metalSources(metal, minerals, countries.value()));
  });
  const back = standBack((distance) => {
    context.camera.zoomTo(distance);
  });
  const stand = {
    from: DEFAULT_CAMERA.distance,
    tell(times: number) {
      back.wants(times);
    },
  };
  // The same list until the metal or the lights' year changes, so the names are made once.
  const producersOf = kept(topProducers);
  let on = false;
  let said: string | null = null;
  let brief: Brief | null = null;

  function clear(): void {
    lights.update(null);
    halo.update(null);
    picker.update(null);
  }

  return {
    show(state: ViewState) {
      const here = metalsHere(state);
      on = here && !state.layers.has('extraction');
      metal = state.metal;
      brief = here && !on ? NOT_BOTH : null;
      if (!on) {
        back.off(state.camera.distance);
        clear();
        said = brief?.full ?? null;
        return;
      }
      back.at(state.camera.distance);
      world.want();
      countries.want();
      mines.want();
      const minerals = world.value();
      if (minerals === null) {
        clear();
        said = world.status() === 'failed' ? 'Could not load the record.' : 'Loading the record…';
        return;
      }
      drawings ??= laidOut(minerals);
      const { year } = state.time.date;
      const curve = drawings.curves.get(metal);
      halo.update(curve === undefined ? null : { curve, year, ahead: null, stand });
      lights.update(lit(loads, producersOf, metal, year));
      const byCountry = countries.value();
      brief = byCountry === null ? null : lightsAsIn(byCountry, year);
      picker.update({
        picked: metal,
        rows: metalRows(minerals, year),
        note: metalNote(metal, minerals, byCountry, year),
        sparks: drawings.sparks,
      });
      said = metalSaid(metal, minerals, byCountry, year);
    },
    said: () => said,
    brief: () => brief,
    load: () => reportAll(on, [world, countries, mines]),
  };
}
