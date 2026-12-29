/**
 * Temperature on the globe over the years (#2181), beside the projections the body draws: the
 * measured map to today, the latest one held until the path's first level, and the key that
 * says which of the two is shown. One of them is on the globe at a time.
 */

import type { WarmingMap } from '../../data/warmingLevels';
import { formatWarming, warmingValueAt } from '../../data/warmingLevels';
import { nodeOffset } from '../../data/ensoComposites';
import type { countryRings } from '../../data/namedPeriods';
import type { HereFact } from '../../sources/registry';
import type { LayerLoad } from '../../state/activeLayers';
import type { ViewState } from '../../state/viewState';
import { valueAt } from '../../util/arrays';
import type { Ring } from '../../util/polygons';
import type { FeatureContext } from '../feature';
import { temperatureAhead, temperatureYears, warmingGlobe } from '.';
import type { Ahead } from './ahead';
import { aheadKey } from './aheadKey';
import { coastsOf, measuredLayer } from './measuredLayer';
import type { measurementVisit } from './measurements';
import type { MeasuredMap } from './record';

interface Drawn {
  /** Where the path stands past today; null in the record's years, or before it is known. */
  readonly ahead: Ahead | null;
  readonly failed: boolean;
  /** The projection on the globe, once loaded. */
  readonly projected: WarmingMap | undefined;
  readonly countries: ReturnType<typeof countryRings> | null;
}

export interface YearsGlobe {
  /** Draw for the view; whether a measured map is on the globe. */
  show(state: ViewState, drawn: Drawn): boolean;
  load(): LayerLoad | null;
  /** The measured change at the place picked, while a measured map shows. */
  here(state: ViewState): HereFact | null;
}

function temperatureKey(context: Pick<FeatureContext, 'change' | 'globe'>, back: () => void) {
  return context.globe.addLayer(
    aheadKey(
      (why) => {
        context.change((state) => ({ ...state, why }));
      },
      back,
      () => {
        context.change((state) => ({
          ...state,
          warmingMap: state.warmingMap === 'natural' ? 'temperature' : 'natural',
        }));
      },
    ),
  );
}

export function yearsGlobe(
  context: Pick<FeatureContext, 'change' | 'globe'>,
  visit: ReturnType<typeof measurementVisit>,
): YearsGlobe {
  const layer = context.globe.addLayer(measuredLayer);
  const key = temperatureKey(context, visit.back);
  const { record } = visit;
  let measured: MeasuredMap | null = null;
  let reading = false;
  let outlines: Drawn['countries'] = null;
  let coasts: readonly Ring[] = [];

  /** The measured map to show: the year's, or past today the latest until a level is passed. */
  function mapFor(state: ViewState, { ahead, projected, failed }: Drawn): MeasuredMap | null {
    if (!temperatureYears(state) || projected !== undefined) return null;
    if (!temperatureAhead(state) || ahead?.passed === null) {
      reading = true;
      return record.at(state.time.date.year);
    }
    // The projection is on its way: what was shown stays until it is here.
    return failed ? null : record.last();
  }

  function updateKey(state: ViewState, drawn: Drawn, back: string | null): void {
    if (warmingGlobe(state)) {
      key.update({
        measured,
        ahead: drawn.projected || drawn.ahead?.passed === null ? drawn.ahead : null,
        year: state.time.date.year,
        curve: state.warmingMap,
        failed: drawn.failed || record.load()?.state === 'failed',
      });
      return;
    }
    key.update(
      temperatureYears(state) && (measured !== null || drawn.ahead !== null || back !== null)
        ? {
            measured,
            ahead: drawn.ahead,
            year: state.time.date.year,
            ...(back === null ? {} : { back, failed: record.load()?.state === 'failed' }),
          }
        : null,
    );
  }

  return {
    show(state, drawn) {
      const back = visit.seen(state);
      reading = false;
      measured = mapFor(state, drawn);
      if (drawn.countries !== null && drawn.countries !== outlines) {
        outlines = drawn.countries;
        coasts = coastsOf(outlines);
      }
      layer.update(measured === null ? null : { map: measured, coasts });
      updateKey(state, drawn, back);
      return measured !== null;
    },
    load: () => (reading ? record.load() : null),
    here(state) {
      if (measured === null || state.location === null) return null;
      const at = nodeOffset(state.location.latitude, state.location.longitude, measured.columns);
      if (valueAt(measured.pixels, at + 3) < 128) return null;
      const change = formatWarming('temperature', warmingValueAt(measured, at));
      return {
        title: 'Temperature',
        text: `Measured over ${String(measured.from)}–${String(measured.to)}, the temperature here was ${change} against 1850–1900.`,
        why: 'temperature',
      };
    },
  };
}
