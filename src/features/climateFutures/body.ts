import { fishSource } from './fishSource';
import { cropSource } from './cropSource';
import { loadElevationGrid } from '../../data/elevationImage';
import { loadShelf } from '../../data/shelf';
import { inlandSource } from './inlandSource';
import { gaugeSource } from './gauges';
import { overshootSource } from './overshoot';
import { fireSource } from './fireOutlook';
import { rainfallSource } from './rainfall';
import { deficitSource } from './deficits';
import { exposureSource } from './exposureSource';
import { regionalSource } from './regionalSource';
import { loadWarmingSeries } from '../../data/warmingSeries';
import { loadHottestDays } from './hottestDays';
import { loadAmocProjections } from '../../data/amocProjections';
import { loadPathways } from '../../data/emissions';
import { atYearAhead } from '../../state/yearsAhead';
import type { ClimateShown } from './shown';
import type { WarmingLevels } from '../../data/warmingLevels';
import { latestLevel } from '../../data/warmingCrossings';
import { aheadAt, type Ahead } from './ahead';
import { yearsGlobe } from './yearsGlobe';
import { countryRings, loadNamedPeriods } from '../../data/namedPeriods';
import {
  formatWarming,
  loadWarmingLevels,
  sampleWarming,
  type WarmingMap,
} from '../../data/warmingLevels';
import type { WarmingLevel, WarmingVariable } from '../../data/warmingTypes';
import { loadOnce, reportAll } from '../../state/loadOnce';
import { layerTurned, type ViewState } from '../../state/viewState';
import type { FeatureContext, FeatureInstance } from '../feature';
import { loadSeaLevels } from './seaLevel';
import { thamesGlobe, type ThamesAsks } from './thamesGlobe';
import { climateLayer } from './climateLayer';
import { AGREEMENT, climatePanel } from './panel';
import { loadWarmingMaps } from './warmingImages';
import { projecting, showingFutures, temperatureAhead, temperatureYears } from '.';
import './scene.css';

type Context = FeatureContext<'evenLight' | 'camera'>;

function controls(context: Context, thames: ThamesAsks) {
  return context.globe.addLayer(
    climatePanel(
      ({ year, ...patch }) => {
        context.change((state) => {
          const next = { ...state, climate: { ...state.climate, ...patch } };
          // The bar is the only clock (#2182).
          return year === undefined ? next : atYearAhead(next, year);
        });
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
      thames,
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
      overshoot: overshootSource(base, fetchJson),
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

function displayedLevel(index: WarmingLevels | null, selection: ClimateShown) {
  if (selection.page === 'coasts' || selection.page === 'amoc' || !index) return null;
  return selection.page === 'timeline'
    ? latestLevel(index, selection.scenario, selection.year)
    : selection.level;
}

/** What the panel shows, at the bar's year. */
function shownAt(state: ViewState): ClimateShown {
  return { ...state.climate, year: state.time.date.year };
}

/** Past today with Temperature on (#2181): where the bar's path stands in the bar's year. */
function followed(index: WarmingLevels | null, state: ViewState, following: boolean): Ahead | null {
  if (!following || index === null) return null;
  return aheadAt(index, state.climate.scenario, state.time.date.year);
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

/** The level whose map past today shows: the highest the bar's path has passed. */
function passedLevel(ahead: Ahead | null): WarmingLevel | null {
  return ahead?.passed?.level ?? null;
}

function mapAt(data: readonly WarmingMap[] | null, level: WarmingLevel | null) {
  return data?.find((entry) => entry.level === level);
}

/** Ask for what the view draws from: the coasts' own, or a field's, and the outlines over it. */
function requestShown(
  loads: ReturnType<typeof records>,
  state: ViewState,
  drawn: WarmingVariable | null,
  planning: boolean,
) {
  if (projecting(state) && state.climate.page === 'coasts') {
    loads.shelf.want();
    loads.sea.want();
  } else if (drawn !== null) requestFields(loads, drawn, planning);
  // The measured map's coasts (#2181).
  else if (temperatureYears(state)) loads.countries.want();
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
  // London's plan, on the ground close up (#2060).
  const thames = thamesGlobe(context);
  const panel = controls(context, thames.asks);
  // The measured map to today and the key, while Temperature has the globe (#2181).
  const years = yearsGlobe(context);
  const loads = records(context);
  let active: WarmingVariable | null = null;
  // The field on the globe: the panel's own, or past today the bar's temperature.
  let drawn: WarmingVariable | null = null;
  let map: WarmingMap | undefined;
  let lit = false;
  const light = (on: boolean): void => {
    if (lit === on) return;
    lit = on;
    context.evenLight.setEvenLight(on, 'futures');
  };
  let playingView = false;
  let shores = false;
  return {
    show(state) {
      const { location, camera } = state;
      const selection = shownAt(state);
      active = projecting(state) ? selection.variable : null;
      const following = temperatureAhead(state);
      drawn = following ? 'temperature' : active;
      playingView = active !== null && selection.page === 'timeline';
      shores = active !== null && selection.page === 'coasts';
      requestShown(loads, state, drawn, playingView);
      const data = drawn === null ? null : loads[drawn].value();
      const index = loads.index.value();
      const ahead = followed(index, state, following);
      map = mapAt(data, following ? passedLevel(ahead) : displayedLevel(index, selection));
      const countries = loads.countries.value();
      const measured = years.show(state, { ahead, projected: map, countries });
      light(shores || measured || map !== undefined);
      // Its areas take the field's place: the river and the land show under them.
      const areas = thames.show(state, playingView);
      layer.update(
        map === undefined || areas
          ? null
          : {
              map,
              // Past today the hatching always shows: it is part of what names a projection.
              agreement: following || selection.agreement,
              countries,
            },
      );
      panel.update(
        active === null
          ? showingFutures(state)
            ? { outside: selection.year }
            : null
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
              thames: thames.file(),
              ...loads.comparisons,
              failed: fieldFailed(loads, active, playingView),
            },
      );
    },
    load: () => climateLoads(loads, drawn, playingView, shores) ?? years.load(),
    here(state) {
      if (state.location === null || map === undefined) return years.here(state);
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
