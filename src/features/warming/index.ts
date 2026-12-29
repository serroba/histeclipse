/**
 * Temperature records (#526) on the feature contract (#380): in the years, every record of
 * global surface temperature since 1850 side by side under the slider, the year shown marked
 * and each record's value then, none picked over the others; under it El Niño and La Niña by
 * each of NOAA's indices (#890), since global temperature jumps with El Niño and dips with La
 * Niña. Both loaded with the layer; the records show while the indices load, or if they fail.
 */

import { ensoYearText, loadEnso, type Enso } from '../../data/enso';
import {
  loadTemperatureRecords,
  recordsLine,
  recordsText,
  type TemperatureRecords,
} from '../../data/temperatureRecords';
import { loadWarmingSeries } from '../../data/warmingSeries';
import type { YearsWindow } from '../../state/yearsWindow';
import { warmingProjection, type WarmingProjection } from './projections';
import { errorMessage } from '../../util/errors';
import { feature } from '../feature';
import { loadOnce } from '../../state/loadOnce';
import { recordsChart } from './chartModel';
import { createRecordsStrip, type RecordsStrip } from './recordsStrip';

function temperatureReading(records: TemperatureRecords, year: number): string {
  const spread = records.spread.find(([at]) => at === year);
  if (!spread) return '1850–' + String(records.lastYear);
  const [, low, high] = spread;
  return (low === high ? low.toFixed(2) : low.toFixed(2) + ' to ' + high.toFixed(2)) + ' °C';
}

function renderRecords(
  strip: RecordsStrip,
  records: TemperatureRecords,
  span: YearsWindow,
  year: number,
  enso: Enso | null,
  projection: WarmingProjection | null,
): string {
  const forecast = year > records.lastYear ? projection : null;
  const ensoSaid = enso === null || forecast ? null : ensoYearText(enso, year);
  const said =
    forecast?.caption ??
    (ensoSaid === null ? recordsText(records, year) : `${recordsText(records, year)} ${ensoSaid}`);
  strip.render({
    reading: forecast?.reading ?? temperatureReading(records, year),
    chart: recordsChart(records, span, year, enso, projection?.paths),
    names: records.series.map(({ id, name }) => ({ id, name })),
    text: forecast?.caption ?? recordsLine(records, year),
    enso: ensoSaid,
  });
  return said;
}

export const warmingFeature = feature({
  id: 'warming',
  needs: ['yearsTrack'],
  watches: (state) => [
    state.layers,
    state.mode,
    state.ma,
    state.focus,
    state.yearsWindow,
    state.climate.scenario,
    state.climate.compare,
  ],
  mount(context) {
    const strip = createRecordsStrip();
    context.yearsTrack.add(strip.root, strip.plot);
    const load = loadOnce<TemperatureRecords>({
      fetch: () =>
        loadTemperatureRecords(
          `${context.base}data/temperature-records/index.json`,
          context.fetchJson,
        ),
      what: 'the temperature records',
      context,
    });
    const projections = loadOnce({
      fetch: () => loadWarmingSeries(context.base, context.fetchJson),
      what: 'warming projections',
      context,
      retryInNotice: true,
    });
    let enso: Enso | null = null;
    let ensoLoading = false;
    let on = false;
    let said: string | null = null;
    // What was last shown, so the moments of one year cost nothing.
    let shownFor = '';

    function loadIndices(): void {
      if (ensoLoading) return;
      ensoLoading = true;
      loadEnso(`${context.base}data/enso/index.json`, context.fetchJson).then(
        (loaded) => {
          enso = loaded;
          shownFor = '';
          context.refresh();
        },
        (error: unknown) => {
          context.notify(`Could not load the El Niño indices: ${errorMessage(error)}`);
        },
      );
    }

    return {
      show(state) {
        on =
          state.layers.has('warming') &&
          state.mode === 'globe' &&
          state.ma === null &&
          state.focus === 'earth';
        const year = state.time.date.year;
        const records = load.value();
        const span = context.yearsTrack.shown(state);
        const { scenario: picked, compare } = state.climate;
        const paths = [projections.status(), picked, compare].join(':');
        const key = [on, load.status(), enso !== null, year, span.first, span.last, paths].join(
          ':',
        );
        if (key === shownFor) return;
        shownFor = key;
        if (!on) {
          said = null;
          strip.render(null);
          return;
        }
        loadIndices();
        if (records === null) {
          load.want();
          said =
            load.status() === 'failed'
              ? 'Could not load the temperature records.'
              : 'Loading the temperature records…';
          return;
        }
        const projection = warmingProjection(projections, records, span, year, { picked, compare });
        said = renderRecords(strip, records, span, year, enso, projection);
      },
      said: () => said,
      load: () => load.report(on),
    };
  },
});
