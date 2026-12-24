/**
 * The Temperature layer's globe over the years (#2181), loaded when first wanted: the change since
 * 1850–1900 measured up to today, then projected along the path on the bar, with its key under
 * the temperature strip. Which map a year shows is `yearsWarming`'s; painting it, `warmingPaint`'s.
 */

import { loadMeasuredWarming, type MeasuredWarming } from '../../data/measuredWarming';
import { countryRings, loadNamedPeriods } from '../../data/namedPeriods';
import { nodeOffset } from '../../data/ensoComposites';
import { loadWarmingMaps, readGrid } from '../../data/warmingImages';
import {
  changeAt,
  formatWarming,
  loadWarmingLevels,
  type ChangeGrid,
  type WarmingMap,
} from '../../data/warmingLevels';
import { SCENARIO_LABELS } from '../../data/warmingTypes';
import { HISTORY_PAINT_ORDER, type LayerFactory } from '../../globe/layerHost';
import { measuredPainter, projectionPainter } from '../../globe/warmingPaint';
import { loadOnce, reportAll } from '../../state/loadOnce';
import type { ViewState } from '../../state/viewState';
import { showingYearsWarming } from '../../state/warmingShown';
import { isAhead } from '../../time/present';
import { errorMessage } from '../../util/errors';
import type { FeatureContext, FeatureInstance } from '../feature';
import { createWarmingKey } from './warmingKey';
import { warmingSaid, yearsWarming, type YearsWarming } from './yearsWarming';

type Context = FeatureContext<'evenLight' | 'globeKey'>;
type Countries = ReturnType<typeof countryRings> | null;

/** A map on the globe: what it is, and its numbers. */
type Painted =
  | { readonly shown: Extract<YearsWarming, { kind: 'measured' }>; readonly map: ChangeGrid }
  | { readonly shown: Extract<YearsWarming, { kind: 'projected' }>; readonly map: WarmingMap };

/** Which map it is, for the browser tests: `measured:2015`, `projected:2`. */
function nameOf({ shown }: Painted): string {
  return shown.kind === 'measured'
    ? `measured:${String(shown.frame.year)}`
    : `projected:${String(shown.level)}`;
}

/** The map on the globe: painted again only for another map, or once the outlines have loaded. */
const warmingLayer: LayerFactory<(Painted & { readonly countries: Countries }) | null> = (host) => {
  const slot = host.historyPaint(HISTORY_PAINT_ORDER.climateProjection);
  let map: ChangeGrid | null = null;
  let countries: Countries = null;
  return {
    update(next) {
      host.container.dataset['yearsWarming'] = next === null ? 'off' : nameOf(next);
      if ((next?.map ?? null) === map && (next?.countries ?? null) === countries) return;
      map = next?.map ?? null;
      countries = next?.countries ?? null;
      if (next === null) slot.show(null);
      else if (next.shown.kind === 'measured')
        slot.show(measuredPainter({ map: next.map, countries }));
      else
        slot.show(projectionPainter({ map: next.map as WarmingMap, agreement: true, countries }));
    },
  };
};

/** The measured maps' images, each read when first wanted, and the one after it with it. */
function measuredGrids(context: Context) {
  const folder = `${context.base}data/warming/`;
  const grids = new Map<string, ChangeGrid>();
  const asked = new Set<string>();
  let read: ReturnType<typeof readGrid> | null = null;
  const want = (index: MeasuredWarming, file: string): void => {
    if (asked.has(file)) return;
    asked.add(file);
    const { columns, rows, coldest: low, warmest: high } = index;
    read ??= readGrid(folder, columns, rows);
    read(file).then(
      (pixels) => {
        grids.set(file, { columns, rows, low, high, pixels });
        context.refresh();
      },
      (error: unknown) => {
        asked.delete(file);
        context.notify(`Could not load the measured warming: ${errorMessage(error)}`);
      },
    );
  };
  return (index: MeasuredWarming, year: number): ChangeGrid | null => {
    const at = index.frames.findIndex((frame) => frame.year === year);
    const file = index.frames[at]?.file;
    if (file === undefined) return null;
    want(index, file);
    // As the years play, the next is there in time.
    const next = index.frames[at + 1]?.file;
    if (next !== undefined) want(index, next);
    return grids.get(file) ?? null;
  };
}

function records(context: Context) {
  const { base, fetchJson } = context;
  const levels = loadOnce({
    fetch: () => loadWarmingLevels(`${base}data/warming-levels/index.json`, fetchJson),
    what: 'the warming levels',
    context,
  });
  return {
    levels,
    measured: loadOnce({
      fetch: () => loadMeasuredWarming(`${base}data/warming/index.json`, fetchJson),
      what: 'the measured warming',
      context,
    }),
    projected: loadOnce({
      fetch: async () => {
        const index = levels.value();
        if (index === null) throw new Error('Missing warming levels');
        return loadWarmingMaps(base, index, 'temperature');
      },
      what: 'the warming maps',
      context,
    }),
    countries: loadOnce({
      fetch: () => loadNamedPeriods(`${base}data/periods.json`, fetchJson).then(countryRings),
      what: 'the country outlines',
      context,
    }),
  };
}

export function mountYearsGlobe(context: Context): FeatureInstance {
  const layer = context.globe.addLayer(warmingLayer);
  const key = createWarmingKey(context.globeKey.slot);
  const loads = records(context);
  const measuredGrid = measuredGrids(context);
  let on = false;
  let ahead = false;
  let lit = false;
  let painted: Painted | null = null;

  /** Ask for what the year needs: the levels only past today, or as today nears. */
  function want(state: ViewState): void {
    loads.measured.want();
    loads.countries.want();
    if (!ahead && state.yearsWindow !== null && !isAhead(state.yearsWindow.last)) return;
    loads.levels.want();
    if (loads.levels.value() !== null) loads.projected.want();
  }

  /** The map for the moment, if its numbers have arrived. */
  function mapFor(state: ViewState): Painted | null {
    const measured = loads.measured.value();
    const shown = yearsWarming(
      { measured, levels: loads.levels.value() },
      state.time.date.year,
      state.climate.scenario,
    );
    if (shown === null) return null;
    if (shown.kind === 'measured') {
      const map = measured && measuredGrid(measured, shown.frame.year);
      return map && { shown, map };
    }
    const map = loads.projected.value()?.find(({ level }) => level === shown.level);
    return map === undefined ? null : { shown, map };
  }

  return {
    show(state) {
      on = showingYearsWarming(state);
      ahead = isAhead(state.time.date.year);
      if (on) want(state);
      // Until the next map arrives the last one stays, with its own words.
      painted = on ? (mapFor(state) ?? painted) : null;
      if (lit !== (painted !== null)) {
        lit = painted !== null;
        // By day and night alike, as a change over years has no hour.
        context.evenLight.setEvenLight(lit, 'temperature');
      }
      layer.update(painted && { ...painted, countries: loads.countries.value() });
      key.render(painted?.shown ?? null);
    },
    said: () => painted && warmingSaid(painted.shown),
    load: () =>
      reportAll(on, [
        loads.measured,
        loads.countries,
        ...(ahead ? [loads.levels, loads.projected] : []),
      ]),
    here(state) {
      if (state.location === null || painted === null) return null;
      const { latitude, longitude } = state.location;
      const { map, shown } = painted;
      const value = changeAt(map, nodeOffset(latitude, longitude, map.columns));
      const change =
        value === null ? null : formatWarming('temperature', value).replace('°C', ' °C');
      const when =
        shown.kind === 'measured'
          ? `Measured over ${String(shown.from)}–${String(shown.frame.year)}`
          : `Projected at ${String(shown.level)} °C of global warming, which the ${SCENARIO_LABELS[shown.path.scenario]} path has reached`;
      return {
        title: 'Temperature',
        text:
          change === null
            ? `${when}: no measurements here.`
            : `${when}: ${change} here, against 1850–1900.`,
        why: 'temperature',
      };
    },
  };
}
