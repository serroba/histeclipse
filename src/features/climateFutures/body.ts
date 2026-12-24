import { fishSource } from './fishSource';
import { cropSource } from './cropSource';
import { loadElevationGrid } from '../../data/elevationImage';
import { loadShelf } from '../../data/shelf';
import { inlandSource } from './inlandSource';
import { gaugeSource } from './gauges';
import { fireSource } from './fireOutlook';
import { rainfallSource } from './rainfall';
import { deficitSource } from './deficits';
import { exposureSource } from './exposureSource';
import { regionalSource } from './regionalSource';
import { loadWarmingSeries } from '../../data/warmingSeries';
import { loadHottestDays } from './hottestDays';
import { loadAmocProjections } from '../../data/amocProjections';
import { loadPathways } from '../../data/emissions';
import type { ClimateSelection } from '../../state/slices/climate';
import type { WarmingLevels } from '../../data/warmingLevels';
import { latestLevel } from '../../data/warmingMilestones';
import { countryRings, loadNamedPeriods } from '../../data/namedPeriods';
import {
  formatWarming,
  loadWarmingLevels,
  sampleWarming,
  type WarmingMap,
} from '../../data/warmingLevels';
import type { WarmingVariable } from '../../data/warmingTypes';
import { loadOnce, reportAll } from '../../state/loadOnce';
import { showingFutures } from '../../state/warmingShown';
import { layerTurned } from '../../state/viewState';
import type { FeatureContext, FeatureInstance } from '../feature';
import { loadSeaLevels } from './seaLevel';
import { climateLayer } from './climateLayer';
import { AGREEMENT, climatePanel } from './panel';
import { loadWarmingMaps } from '../../data/warmingImages';
import './scene.css';

type Context = FeatureContext<'evenLight'>;

function controls(context: Context) {
  return context.globe.addLayer(
    climatePanel(
      (patch) => {
        context.change((state) => ({ ...state, climate: { ...state.climate, ...patch } }));
      },
      () => {
        context.change((state) => layerTurned(state, 'futures', false));
      },
      () => {
        context.change((state) => ({ ...state, location: null }));
      },
      () => {
        context.change((state) => ({ ...state, why: 'futures' }));
      },
    ),
  );
}

/** The two fields load independently. Whichever finishes first, only the selected one draws. */
function records(context: Context) {
  const { base, fetchJson } = context;
  const index = loadOnce({
    fetch: () => loadWarmingLevels(`${base}data/warming-levels/index.json`, fetchJson),
    what: 'the warming levels',
    context,
  });
  const countries = loadOnce({
    fetch: () => loadNamedPeriods(`${base}data/periods.json`, fetchJson).then(countryRings),
    what: 'the country outlines',
    context,
  });
  const field = (variable: WarmingVariable) =>
    loadOnce({
      fetch: async () => {
        const loaded = index.value();
        if (loaded === null) throw new Error('Missing warming levels');
        return loadWarmingMaps(base, loaded, variable);
      },
      what: variable === 'temperature' ? 'the warming maps' : 'the rainfall maps',
      context,
    });
  return {
    index,
    countries,
    comparisons: {
      exposure: exposureSource(base, fetchJson),
      rainfall: rainfallSource(base, fetchJson),
      fire: fireSource(base, fetchJson),
      deficits: deficitSource(base, fetchJson),
      regions: regionalSource(base, fetchJson),
      fisheries: fishSource(base, fetchJson),
      crops: cropSource(base, fetchJson),
      inland: inlandSource(base, fetchJson),
      gauges: gaugeSource(base, fetchJson),
    },
    temperature: field('temperature'),
    precipitation: field('precipitation'),
    amoc: loadOnce({
      fetch: () => loadAmocProjections(base, fetchJson),
      what: 'AMOC projections',
      context,
    }),
    heat: loadOnce({
      fetch: () => loadHottestDays(base, fetchJson),
      what: 'hottest-day maps',
      context,
    }),
    shelf: loadOnce({
      fetch: async () => {
        const meta = await loadShelf(base + 'data/shelf/index.json', fetchJson);
        const grid = await loadElevationGrid(base + 'data/shelf/' + meta.file, meta);
        if (grid.values.length !== grid.rows * grid.columns)
          throw new Error('Incomplete coastline terrain');
        return grid;
      },
      what: 'the coastline terrain',
      context,
    }),
    sea: loadOnce({
      fetch: () => loadSeaLevels(base, fetchJson),
      what: 'sea level projections',
      context,
    }),
    warming: loadOnce({
      fetch: () => loadWarmingSeries(base, fetchJson),
      what: 'global warming projections',
      context,
    }),
    pathways: loadOnce({
      fetch: () => loadPathways(`${base}data/ssp-pathways/index.json`, fetchJson),
      what: 'the emissions pathways',
      context,
    }),
  };
}

function displayedLevel(index: WarmingLevels | null, selection: ClimateSelection) {
  if (selection.page === 'coasts' || selection.page === 'amoc' || !index) return null;
  return selection.page === 'timeline'
    ? latestLevel(index, selection.scenario, selection.year)
    : selection.level;
}

function requestFields(
  loads: ReturnType<typeof records>,
  variable: WarmingVariable,
  planning: boolean,
) {
  loads.index.want();
  loads.countries.want();
  if (planning) {
    loads.warming.want();
    loads.pathways.want();
    loads.amoc.want();
    loads.heat.want();
    loads.sea.want();
  }
  if (!loads.index.value()) return;
  loads[variable].want();
  if (planning) loads[variable === 'temperature' ? 'precipitation' : 'temperature'].want();
}

function planningFields(loads: ReturnType<typeof records>) {
  return {
    amoc: loads.amoc.value(),
    amocFailed: loads.amoc.status() === 'failed',
    heat: loads.heat.value(),
    heatFailed: loads.heat.status() === 'failed',
    sea: loads.sea.value(),
    seaFailed: loads.sea.status() === 'failed',
    temperature: loads.temperature.value(),
    precipitation: loads.precipitation.value(),
  };
}

function fieldFailed(
  loads: ReturnType<typeof records>,
  variable: WarmingVariable,
  planning: boolean,
) {
  return (
    loads.index.status() === 'failed' ||
    loads[variable].status() === 'failed' ||
    (planning &&
      (loads.temperature.status() === 'failed' || loads.precipitation.status() === 'failed'))
  );
}

function climateLoads(
  loads: ReturnType<typeof records>,
  active: WarmingVariable | null,
  playingView: boolean,
  shores: boolean,
) {
  return active === null
    ? null
    : shores
      ? reportAll(true, [loads.shelf, loads.sea])
      : reportAll(true, [
          loads.index,
          loads.countries,
          ...(playingView
            ? [
                loads.temperature,
                loads.precipitation,
                loads.warming,
                loads.pathways,
                loads.amoc,
                loads.heat,
                loads.sea,
              ]
            : [loads[active]]),
        ]);
}

export function mountFutures(context: Context): FeatureInstance {
  const layer = context.globe.addLayer(climateLayer);
  const panel = controls(context);
  const loads = records(context);
  let active: WarmingVariable | null = null;
  let map: WarmingMap | undefined;
  let lit = false;
  let playingView = false;
  let shores = false;
  return {
    show(state) {
      const { climate: selection, location, camera } = state;
      active = showingFutures(state) ? selection.variable : null;
      playingView = active !== null && selection.page === 'timeline';
      shores = active !== null && selection.page === 'coasts';
      if (shores) {
        loads.shelf.want();
        loads.sea.want();
      } else if (active !== null) requestFields(loads, active, playingView);
      const data = active === null ? null : loads[active].value();
      const index = loads.index.value();
      const level = displayedLevel(index, selection);
      map = data?.find((entry) => entry.level === level);
      if (lit !== (shores || map !== undefined)) {
        lit = shores || map !== undefined;
        context.evenLight.setEvenLight(lit, 'futures');
      }
      layer.update(
        map === undefined
          ? null
          : {
              map,
              agreement: selection.agreement,
              countries: loads.countries.value(),
            },
      );
      panel.update(
        active === null
          ? null
          : {
              selection,
              index,
              warming: loads.warming.value(),
              pathways: loads.pathways.value(),
              emissionsFailed: loads.pathways.status() === 'failed',
              data,
              point: location ?? camera.target,
              picked: location !== null,
              fields: planningFields(loads),
              shelf: loads.shelf.value(),
              coastFailed: loads.shelf.status() === 'failed',
              ...loads.comparisons,
              failed: fieldFailed(loads, active, playingView),
            },
      );
    },
    load: () => climateLoads(loads, active, playingView, shores),
    here(state) {
      if (state.location === null || map === undefined) return null;
      const { latitude, longitude } = state.location;
      const sample = sampleWarming(map, latitude, longitude);
      return {
        title: 'Climate futures',
        text: `At ${String(map.level)}°C of global warming, the projected annual ${map.variable} change here is ${formatWarming(map.variable, sample.value)} relative to 1850–1900. ${AGREEMENT[sample.agreement]}`,
        why: 'futures',
      };
    },
  };
}
