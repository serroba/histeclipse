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
import { measurementVisit } from './measurements';
import { yearsGlobe } from './yearsGlobe';
import { countryRings, loadNamedPeriods } from '../../data/namedPeriods';
import { loadWarmingLevels, type WarmingMap } from '../../data/warmingLevels';
import type { WarmingLevel, WarmingVariable } from '../../data/warmingTypes';
import { loadOnce, reportAll } from '../../state/loadOnce';
import { layerTurned, type ViewState } from '../../state/viewState';
import type { FeatureContext, FeatureInstance } from '../feature';
import { loadSeaLevels } from './seaLevel';
import type { RowAsks } from './forecasts';
import { heatWorkGlobe } from './heatWorkGlobe';
import { futuresKey, keyShown } from './mapKey';
import { areaAsked } from './planArea';
import { planFollows, planPlay } from './planPlay';
import { riseView } from './planRise';
import { thamesGlobe } from './thamesGlobe';
import { climateLayer, projected } from './climateLayer';
import { curtainLayer, twoFutures } from './curtain';
import { climatePanel, type ClimateView, type PanelView } from './panel';
import { fieldHere } from './fieldHere';
import { loadWarmingMaps } from './warmingImages';
import { projecting, showingFutures, temperatureAhead, temperatureYears } from '.';
import './scene.css';

type Context = FeatureContext<'evenLight' | 'camera' | 'overPage'>;

function controls(context: Context, asks: RowAsks, visit: ReturnType<typeof measurementVisit>) {
  return context.globe.addLayer(
    climatePanel(
      ({ year, topic, ...patch }) => {
        context.change((state) => {
          const next = {
            ...state,
            climateTopic: topic ?? state.climateTopic,
            climate: { ...state.climate, ...patch },
          };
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
      asks,
      visit,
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
  if (active === null) return null;
  if (shores) return reportAll(true, [loads.shelf, loads.sea]);
  const fields = playingView
    ? [
        loads.temperature,
        loads.precipitation,
        loads.warming,
        loads.pathways,
        loads.amoc,
        loads.heat,
        loads.sea,
      ]
    : [loads[active]];
  return reportAll(true, [loads.index, loads.countries, ...fields]);
}

/** The rows that have a map of their own (#2060), which takes the field's place while it shows. */
function rowMaps(context: Context) {
  // London's plan, on the ground close up, and the area a tap asks about while it is followed.
  const thames = thamesGlobe(context);
  const asking = areaAsked();
  // The working hours heat takes, while their row is open.
  const heat = heatWorkGlobe(context);
  return {
    asks: { thames: thames.asks, heat, plan: planPlay(context, thames.asks.go) },
    /** Whether a row's map is on the globe, and whether it covers the land, as the hours' does. */
    show(
      state: ViewState,
      playingView: boolean,
      ...shown: [passed: WarmingLevel | null, countries: Parameters<typeof heat.show>[2]]
    ) {
      const asked = asking.seen(state, thames.file().plan);
      const areas = thames.show(state, playingView, asked);
      const covers = heat.show(playingView && !areas, ...shown);
      const area = asked?.area ?? null;
      return { on: areas || covers, covers, areas, warmer: heat.shown(), area };
    },
    files: () => ({ thames: thames.file(), heatWork: heat.file() }),
    here: heat.here,
  };
}

/** The year's evidence for the panel; in a year no path covers, that it is one. */
function panelView(
  state: ViewState,
  loads: ReturnType<typeof records>,
  shown: Pick<ClimateView, 'selection' | 'data' | 'thames' | 'heatWork' | 'curtain'> & {
    /** The field the year's path shows; none in a year no path covers. */
    readonly active: WarmingVariable | null;
    readonly planning: boolean;
  },
): PanelView | null {
  const { active, planning, ...view } = shown;
  if (active === null) return showingFutures(state) ? { outside: view.selection.year } : null;
  return {
    ...view,
    topic: state.climateTopic,
    failed: fieldFailed(loads, active, planning),
    index: loads.index.value(),
    warming: loads.warming.value(),
    pathways: loads.pathways.value(),
    emissionsFailed: loads.pathways.status() === 'failed',
    point: state.location ?? state.camera.target,
    picked: state.location !== null,
    fields: planningFields(loads),
    shelf: loads.shelf.value(),
    coastFailed: loads.shelf.status() === 'failed',
    ...loads.comparisons,
  };
}

export function mountFutures(context: Context): FeatureInstance {
  const layer = context.globe.addLayer(climateLayer);
  const curtain = context.globe.addLayer(curtainLayer);
  const rows = rowMaps(context);
  const visit = measurementVisit(context);
  const panel = controls(context, rows.asks, visit);
  const key = futuresKey(context, rows.asks.heat.pick);
  // The measured map to today and the key, while Temperature has the globe (#2181).
  const years = yearsGlobe(context, visit);
  const loads = records(context);
  const plan = planFollows(context);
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
      plan.seen(state);
      const selection = shownAt(state);
      active = projecting(state) ? selection.variable : null;
      const following = temperatureAhead(state);
      drawn = following ? 'temperature' : active;
      // London's plan followed on the estuary (#2395) is told with the year's evidence.
      const step = active === null ? null : state.planStep;
      playingView = step !== null || (active !== null && selection.page === 'timeline');
      shores = active !== null && selection.page === 'coasts';
      requestShown(loads, state, drawn, playingView);
      const data = drawn === null ? null : loads[drawn].value();
      const index = loads.index.value();
      const ahead = followed(index, state, following);
      const level = displayedLevel(index, selection);
      map = mapAt(data, following ? passedLevel(ahead) : level);
      const countries = loads.countries.value();
      const measured = years.show(state, { ahead, projected: map, countries });
      const row = rows.show(state, playingView, level, countries);
      // Two paths compared on the year's page: the other's map goes beyond a curtain (#2405).
      const showing = { year: playingView, step, row: row.on, distance: state.camera.distance };
      const split = twoFutures(showing, selection, { index, data, map });
      // Rewinding over the end of a path clears the colours, not the light on the pin.
      const timeline = showingFutures(state) && selection.page === 'timeline';
      light(
        [timeline, shores, measured, row.covers, map !== undefined, split.beyond].includes(true),
      );
      // Past today with Temperature alone, the key is the one beside the globe (#2181).
      const shown = active === null ? null : selection;
      key.show(...keyShown(row, map, shown, rows.asks.heat.wanted(), split));
      // Past today the hatching always shows: it is part of what names a projection.
      const agreement = following || selection.agreement;
      layer.update(row.on ? null : projected(map, split.other, { agreement, countries }));
      curtain.update(split.sides);
      panel.update(
        step !== null
          ? { step, rise: riseView(loads.sea, selection), area: row.area }
          : panelView(state, loads, {
              ...rows.files(),
              selection,
              data,
              active,
              planning: playingView,
              curtain: split.sides,
            }),
      );
    },
    load: () => climateLoads(loads, drawn, playingView, shores) ?? years.load(),
    here(state) {
      const worked = rows.here(state.location);
      if (worked !== null) return worked;
      return state.location === null || map === undefined
        ? years.here(state)
        : fieldHere(map, state.location);
    },
  };
}
