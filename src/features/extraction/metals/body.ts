/**
 * Metals, the feature's body (#2075): loaded the first time the layer is on. One metal at a time,
 * picked from a list beside the globe or over the years' track: when it was dug or made, as a halo
 * round the Earth from 1900 (`../haloLayer.ts`), and where, as lights on the ground
 * (`../producerLights.ts`), with the mines that report it. Switched, the lights are the land mines
 * of every kind took (`land.ts`, #2078). The halo, the list and the lights are the ones Extraction
 * draws fossil CO₂ with; only one of the two layers is on at a time. A step down from the globe,
 * each metal is one cube of all of it, at true size (`cubes/`).
 */

import { METAL_NAMES, METALS, type MetalId } from '../../../data/metals';
import { MineralsByCountrySchema, MineralsSchema } from '../../../data/minerals';
import type { Brief } from '../../../state/activeLayers';
import { loadOnce, reportAll } from '../../../state/loadOnce';
import { METAL_LIGHTS, type MetalLights } from '../../../state/slices/extraction';
import { DEFAULT_CAMERA, type ViewState } from '../../../state/viewState';
import { isAhead } from '../../../time/present';
import { astronomicalYear } from '../../../time/year';
import { moveToYear } from '../../../time/yearInput';
import { getJson } from '../../../util/fetchJson';
import type { FeatureContext, FeatureInstance } from '../../feature';
import { sparkLines, type SparkLine } from '../curveList';
import { curvePicker, type PickedFrom } from '../curvePicker';
import { together } from '../ground';
import { haloLayer, type HaloInput } from '../haloLayer';
import { kept } from '../kept';
import { ExtractionSchema } from '../model';
import { producerLights, type ProducerLightsInput } from '../producerLights';
import { sourcesTold } from '../sourcesTold';
import { standBack } from '../standBack';
import { metalsHere } from '../views';
import { squaresSeen } from './closeUp';
import { cubeNote, cubeRows, cubesSaid, MADE_UP } from './cubes/cubeModel';
import { cubesLayer, STEP_DOWN } from './cubes/cubesLayer';
import { minedLand } from './land';
import type { landKey } from './landCleared';
import {
  countriesYear,
  lightsAsIn,
  metalCurve,
  metalGlints,
  metalGlows,
  metalNote,
  metalRows,
  metalSaid,
  mineReports,
  minesNote,
  minesSaid,
  productionDate,
  topMines,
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

/** What the switch over the lights offers (#2078), and what a phone's button says of each. */
const SIDES: Readonly<Record<MetalLights, { readonly name: string; readonly chip: string }>> = {
  countries: { name: 'Countries', chip: 'Lights: countries' },
  land: { name: 'Mined land', chip: 'Lights: mined land' },
};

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
): ProducerLightsInput | null {
  const byCountry = countries.value();
  if (byCountry === null) return null;
  return {
    glows: metalGlows(byCountry, metal, year),
    glints: metalGlints(mines.value() ?? [], metal, year),
    producers: producersOf(byCountry, metal, countriesYear(byCountry, year)),
  };
}

/** The list beside the globe, or the row over the years' track: a metal's pick, and its sources. */
function metalPicker(
  context: FeatureContext<Needs>,
  pick: (id: MetalId) => void,
  sources: () => void,
  down: () => void,
) {
  const lights = {
    title: 'Lights',
    sides: METAL_LIGHTS.map((id) => ({ id, ...SIDES[id] })),
    pick(id: MetalLights) {
      context.change((state) => ({ ...state, metalLights: id }));
    },
  };
  return context.globe.addLayer(
    curvePicker(
      METALS_LIST,
      { pick, sources, door: { label: STEP_DOWN, open: down }, lights },
      (row) => {
        context.overPage.add(row, 'years');
      },
    ),
  );
}

/** What is said of what is drawn: in words, and on the layer's chip. */
interface Told {
  readonly said: string | null;
  readonly brief: Brief | null;
}

/** Said where both layers are on, as only a link written by hand has them. */
const NOT_BOTH = {
  short: 'Extraction is on',
  full: 'Extraction’s halo is round the Earth. Turn Extraction off to see the metals’.',
} as const;

/** What the drawings, the card and the words are of. */
interface Shown {
  readonly metal: MetalId;
  readonly side: MetalLights;
  /** The squares of the largest mines' outlines the camera is close over (#2078). */
  readonly squares: readonly string[];
}

/** What the picker's note and key say of the lights, besides what is said aloud. */
interface GroundTold extends Told {
  readonly sample: string;
  readonly note: string;
  readonly key: ReturnType<typeof landKey>;
}

/** The lights on the ground, of the countries or of the land mines took (#2078), and their words. */
function groundLights(context: FeatureContext<Needs>, loads: ReturnType<typeof metalLoads>) {
  const lights = context.globe.addLayer(producerLights);
  const land = minedLand(context);
  // The same list until the metal or the lights' year changes, so the names are made once.
  const producersOf = kept(topProducers);
  const reports = kept(mineReports);
  function dated(sample: string, metal: MetalId): string {
    const mines = loads.mines.value();
    if (mines === null)
      return loads.mines.status() === 'failed' ? `${sample} · Mines unavailable` : sample;
    return `${sample} · ${reports(mines, metal)}`;
  }
  const named = (metal: MetalId, year: number): Mines =>
    topMines(loads.mines.value() ?? [], metal, year);

  function ofCountries({ metal }: Shown, minerals: Minerals, year: number): GroundTold {
    const byCountry = loads.countries.value();
    land.clear();
    const mines = named(metal, year);
    const shown = lit(loads, producersOf, metal, year);
    lights.update(shown === null ? null : { ...shown, mines });
    return {
      sample:
        byCountry === null
          ? loads.countries.status() === 'failed'
            ? 'Countries unavailable'
            : 'Loading countries…'
          : dated(`Countries ${String(countriesYear(byCountry, year))}`, metal),
      note: together(metalNote(metal, minerals, byCountry, year), minesNote(mines)),
      key: [],
      said: together(metalSaid(metal, minerals, byCountry, year), minesSaid(mines)),
      brief: byCountry === null ? null : lightsAsIn(byCountry, year),
    };
  }

  function ofLand({ metal, squares }: Shown, minerals: Minerals, year: number): GroundTold {
    const producers = land.light(year, squares);
    const mines = named(metal, year);
    lights.update({
      glows: [],
      glints: metalGlints(loads.mines.value() ?? [], metal, year),
      producers,
      mines,
    });
    const told = land.told(year, squares.length > 0);
    return {
      ...told,
      sample: dated(told.sample, metal),
      note: together(metalNote(metal, minerals, null, year), told.note, minesNote(mines)),
      said: together(metalSaid(metal, minerals, null, year), told.said, minesSaid(mines)),
    };
  }

  return {
    land,
    show: { countries: ofCountries, land: ofLand } satisfies Record<MetalLights, unknown>,
    clear(): void {
      lights.update(null);
      land.clear();
    },
  };
}

// Keep the reader's window if it shows the destination. Back returns to the gap.
function returnToRecord(context: FeatureContext<Needs>, year: number) {
  return {
    label: `Go to ${String(year)}`,
    go() {
      context.change((state) => {
        const window = state.yearsWindow;
        return {
          ...state,
          time: moveToYear(state.time, astronomicalYear(year)),
          yearsWindow:
            window !== null && (year < window.first || year > window.last) ? null : window,
        };
      }, 'step');
    },
  };
}

/** The layer's drawings: on the globe, a halo and lights; a step down from it, the cubes. */
function drawings(context: FeatureContext<Needs>, loads: ReturnType<typeof metalLoads>) {
  const { world, countries } = loads;
  let shown: Shown = { metal: 'copper', side: 'countries', squares: [] };
  let laid: ReturnType<typeof laidOut> | null = null;
  const pick = (id: MetalId): void => {
    context.change((state) => ({ ...state, metal: id }));
  };
  const go = (down: boolean): void => {
    context.change((state) => ({ ...state, metalsAs: down ? 'cubes' : 'globe' }));
  };
  // The halo first: the countries' names keep clear of its own.
  const halo = context.globe.addLayer(haloLayer);
  const ground = groundLights(context, loads);
  const sources = sourcesTold('metals', context.cards.tell, () => {
    const minerals = world.value();
    return minerals === null
      ? null
      : metalSources(shown.metal, minerals, countries.value(), shown.side);
  });
  const picker = metalPicker(context, pick, sources.show, () => {
    go(true);
  });
  const cubes = context.globe.addLayer(
    cubesLayer({
      pick,
      go,
      notify: (message) => {
        context.notify(message);
      },
      busy: sources.open,
    }),
  );
  function clear(): void {
    for (const layer of [halo, picker, cubes]) layer.update(null);
    ground.clear();
    sources.keep(null);
  }

  return {
    clear,
    land: ground.land,
    onGlobe(minerals: Minerals, year: number, stand: NonNullable<HaloInput['stand']>): Told {
      laid ??= laidOut(minerals);
      const { metal, side } = shown;
      const curve = laid.curves.get(metal);
      halo.update(curve === undefined ? null : { curve, year, ahead: null, stand });
      const told = ground.show[side](shown, minerals, year);
      const { label, goTo } = productionDate(metal, minerals, year);
      picker.update({
        evidence: `${label} · ${told.sample}`,
        ...(goTo === null ? {} : { returnTo: returnToRecord(context, goTo) }),
        picked: metal,
        rows: metalRows(minerals, year),
        note: told.note,
        key: told.key,
        sparks: laid.sparks,
        side,
        door: true,
      });
      cubes.update({ minerals, metal, year, open: false });
      return told;
    },
    asCubes(minerals: Minerals, year: number): Told {
      const { metal } = shown;
      laid ??= laidOut(minerals);
      halo.update(null);
      ground.clear();
      picker.update({
        picked: metal,
        rows: cubeRows(minerals, year),
        note: cubeNote(minerals, year),
        sparks: laid.sparks,
      });
      cubes.update({ minerals, metal, year: Math.min(year, minerals.last), open: true });
      return { said: cubesSaid(minerals, metal, year), brief: MADE_UP };
    },
    of(next: Shown): void {
      shown = next;
      sources.keep(`${next.metal} ${next.side}`);
    },
  };
}

export function mountMetals(context: FeatureContext<Needs>): FeatureInstance {
  const loads = metalLoads(context);
  const { world, countries, mines } = loads;
  const drawn = drawings(context, loads);
  const back = standBack((distance) => context.camera.zoomTo(distance));
  const stand = {
    from: DEFAULT_CAMERA.distance,
    tell(times: number) {
      back.wants(times);
    },
  };
  let on = false;
  let onLand = false;
  let told: Told = { said: null, brief: null };

  return {
    show(state: ViewState) {
      const here = metalsHere(state);
      on = here && !state.layers.has('extraction');
      const { year } = state.time.date;
      // In a gap, keep a loaded map but don't request new detail until the reader returns.
      onLand =
        on &&
        state.metalLights === 'land' &&
        state.metalsAs === 'globe' &&
        year >= 1900 &&
        !isAhead(year);
      drawn.of({
        metal: state.metal,
        side: state.metalLights,
        squares: onLand ? squaresSeen(state) : [],
      });
      if (!on) {
        back.off(state.camera.distance);
        drawn.clear();
        told = here ? { said: NOT_BOTH.full, brief: NOT_BOTH } : { said: null, brief: null };
        return;
      }
      back.at(state.camera.distance);
      world.want();
      countries.want();
      mines.want();
      if (onLand) drawn.land.want();
      const minerals = world.value();
      if (minerals === null) {
        drawn.clear();
        const failed = world.status() === 'failed';
        told = { said: failed ? 'Could not load the record.' : 'Loading the record…', brief: null };
        return;
      }
      told =
        state.metalsAs === 'cubes'
          ? drawn.asCubes(minerals, year)
          : drawn.onGlobe(minerals, year, stand);
    },
    said: () => told.said,
    brief: () => told.brief,
    load: () => reportAll(on, [world, countries, mines, ...(onLand ? drawn.land.loads() : [])]),
  };
}
