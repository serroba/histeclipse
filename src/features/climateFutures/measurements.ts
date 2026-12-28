/** Follow a pin from Climate futures into the record and back (#2461). */
import { SCENARIO_LABELS } from '../../data/warmingTypes';
import { layerTurned, type ViewState } from '../../state/viewState';
import { atYearAhead, FIRST_AHEAD } from '../../state/yearsAhead';
import { LAST_YEAR } from '../../time/present';
import { astronomicalYear, formatYear } from '../../time/year';
import { element } from '../../ui/dom';
import type { FeatureCore } from '../feature';
import { projecting, showingFutures, temperatureYears, temperatureAhead } from '.';
import { measuredRecord, type MeasuredRecord } from './record';
import type { Change } from './shown';

export interface Measurements {
  readonly period: MeasuredRecord['period'];
  see(year: number): void;
  drag(start: boolean): void;
}

/** One visit, local to this globe. A shared link never invents a previous projection. */
export function measurementVisit(
  context: Pick<FeatureCore, 'base' | 'fetchJson' | 'notify' | 'refresh' | 'change'>,
): Measurements & {
  readonly record: MeasuredRecord;
  seen(state: ViewState): string | null;
  readonly back: () => void;
} {
  const record = measuredRecord(context);
  type Projection = Pick<ViewState, 'time' | 'yearsWindow' | 'climate' | 'location'>;
  let previous: Projection | null = null;
  let origin: Projection | null | undefined;
  let visiting: ViewState['layers'] | null = null;
  let keepTemperature = false;
  return {
    record,
    period: record.period,
    drag(start) {
      origin = start ? previous : undefined;
    },
    /** Record the year before the drag, not every year the thumb crosses. */
    seen(state) {
      const { time, yearsWindow, climate, location, layers } = state;
      if (visiting === layers && temperatureYears(state) && !temperatureAhead(state)) {
        if (previous === null)
          return `See ${String(FIRST_AHEAD)} · ${SCENARIO_LABELS[climate.scenario]} path`;
        return `Back to ${String(previous.time.date.year)} · ${SCENARIO_LABELS[previous.climate.scenario]} path`;
      }
      visiting = null;
      if (projecting(state)) previous = { time, yearsWindow, climate, location };
      else {
        if (origin !== undefined) previous = origin;
        if (!showingFutures(state) || previous?.location !== location) previous = null;
      }
      return null;
    },
    see(year: number) {
      context.change((state) => {
        keepTemperature = state.layers.has('temperature');
        const at = year === state.time.date.year ? state : atYearAhead(state, year);
        const next = layerTurned(layerTurned(at, 'futures', false), 'temperature', true);
        visiting = next.layers;
        return next;
      }, 'step');
    },
    back() {
      const from = previous;
      context.change((state) => {
        const next = layerTurned(state, 'temperature', keepTemperature);
        return layerTurned(
          from === null
            ? atYearAhead(next)
            : { ...next, time: from.time, yearsWindow: from.yearsWindow, climate: from.climate },
          'futures',
          true,
        );
      }, 'step');
    },
  };
}

/** The year's slider and the plots under it can both carry a pin back across today. */
function watchDrag(visit: Measurements): () => void {
  const begin = (event: PointerEvent): void => {
    if (event.target instanceof Element && event.target.closest('.history-track')) visit.drag(true);
  };
  const end = (): void => {
    visit.drag(false);
  };
  document.addEventListener('pointerdown', begin, true);
  document.addEventListener('pointerup', end, true);
  document.addEventListener('pointercancel', end, true);
  return () => {
    document.removeEventListener('pointerdown', begin, true);
    document.removeEventListener('pointerup', end, true);
    document.removeEventListener('pointercancel', end, true);
  };
}

/** The years before the paths, the year beyond them, and the strip when the sheet is folded. */
export function outsideNotice(
  change: Change,
  visit: Measurements,
): {
  readonly root: HTMLElement;
  update(year: number | null): string | null;
  dispose(): void;
} {
  const said = element('p');
  const go = element('button', { type: 'button', class: 'climate-pick' });
  const see = element('button', { type: 'button', class: 'climate-pick' });
  let to = FIRST_AHEAD;
  let measured: number | null = null;
  go.addEventListener('click', () => {
    change({ year: to });
  });
  see.addEventListener('click', () => {
    if (measured === null) return;
    visit.see(measured);
    requestAnimationFrame(() => {
      root
        .closest('.globe-panels-list')
        ?.querySelector<HTMLElement>('.climate-ahead .climate-pick')
        ?.focus();
    });
  });
  const root = element('div', { class: 'climate-past', hidden: '' }, said, see, ' ', go);
  return {
    root,
    dispose: watchDrag(visit),
    update(year: number | null): string | null {
      root.hidden = year === null;
      see.hidden = true;
      measured = null;
      if (year === null) return null;
      const when = formatYear(astronomicalYear(year));
      to = year > LAST_YEAR ? LAST_YEAR : FIRST_AHEAD;
      go.textContent = `Go to ${String(to)}`;
      if (year > LAST_YEAR) {
        said.textContent = `The paths end in ${String(LAST_YEAR)}. No projection for ${String(year)}.`;
        return `${String(year)} · Projections end in ${String(LAST_YEAR)}`;
      }
      const period = visit.period(year);
      if (period === null || period === 'failed') {
        const status = period === null ? 'Loading measurements…' : 'Could not load measurements.';
        said.textContent = `${when} · ${status}`;
        return status;
      }
      const years = `${String(period.from)}–${String(period.frame.year)}`;
      measured = period.at;
      see.hidden = false;
      if (period.at !== year) {
        said.textContent = `No temperature map for ${when}. The nearest measurements cover ${years}.`;
        see.textContent = `Go to ${String(period.at)} for measurements`;
        return `${when} · Nearest record ${years}`;
      }
      said.textContent = `The temperature map compares the ${years} average with 1850–1900.`;
      see.textContent = 'Show measured temperatures';
      return `Temperature record · ${years}`;
    },
  };
}
