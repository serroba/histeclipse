import { nightRange, SIGMAS, type NightRange } from '../../tablets/dateSensitivity';
import type { TabletSky } from '../../tablets/tabletSky';
import { calendarDateOf, julianDay } from '../../time/julianDay';
import { astronomicalYear } from '../../time/year';
import { element } from '../../ui/dom';
import { positionCubits, positionFits, type PositionObservation } from './check';
import { bodyName, civilDateText } from './verdictText';

function span(low: number, high: number): string {
  return low.toFixed(2) + ' to ' + high.toFixed(2);
}

function row(r: NightRange): HTMLElement {
  const longitude =
    r.max.along - r.min.along > 180 ? 'Crosses ±180°' : span(r.min.along, r.max.along);
  return element(
    'tr',
    {},
    element('th', { scope: 'row' }, String(r.sigma) + 'σ'),
    element('td', {}, r.deltaT.toFixed(0)),
    element('td', {}, longitude),
    element('td', {}, span(r.min.across, r.max.across)),
    element('td', {}, r.firstFit === null ? 'No' : 'Yes'),
  );
}

function result(date: number, ranges: NightRange[]): HTMLElement {
  const fits = ranges.filter((r) => r.firstFit !== null).length;
  const heading =
    civilDateText(date) +
    ' · ' +
    (ranges.length === 0
      ? 'unavailable'
      : String(fits) + ' of ' + String(ranges.length) + ' trials allow a fit');
  return element(
    'details',
    {},
    element('summary', {}, heading),
    element(
      'p',
      {},
      '1σ ≈ ' + (ranges[0]?.uncertainty.toFixed(0) ?? 'unknown') + ' seconds. ΔT at sunset.',
    ),
    element(
      'table',
      {},
      element(
        'thead',
        {},
        element(
          'tr',
          {},
          ...['Shift', 'ΔT (s)', 'East (°)', 'North (°)', 'Fit'].map((t) =>
            element('th', { scope: 'col' }, t),
          ),
        ),
      ),
      element('tbody', {}, ...ranges.map(row)),
    ),
  );
}

function customDate(add: (day: number) => void): HTMLElement {
  const input = element('input', {
    class: 'tablet-shift',
    type: 'text',
    placeholder: '588-05-10',
    'aria-label': 'Julian sunset date in BCE',
  });
  const error = element('span', { role: 'alert' });
  const form = element(
    'form',
    {},
    element('label', {}, 'Another sunset (BCE, year-month-day) ', input),
    element('button', { type: 'submit', class: 'tablet-preset' }, 'Compare'),
    error,
  );
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const match = /^(\d{1,4})-(\d{1,2})-(\d{1,2})$/u.exec(input.value.trim());
    const year = Number(match?.[1]);
    try {
      if (!match || year < 1 || year > 4000) throw new RangeError();
      const day = calendarDateOf(
        astronomicalYear(1 - year),
        Number(match[2]),
        Number(match[3]),
        'julian',
      );
      error.textContent = '';
      add(julianDay(day) - 1_721_424.5);
    } catch {
      error.textContent = 'Enter a valid Julian date from 4000 to 1 BCE, such as 588-05-10.';
    }
  });
  return form;
}

function introduction(observation: PositionObservation): HTMLDetailsElement {
  return element(
    'details',
    { class: 'tablet-notes tablet-sensitivity' },
    element('summary', {}, 'Compare dates and ΔT'),
    ...(observation.id === 'I-9-moon'
      ? [
          element(
            'p',
            {},
            'Line 3 places the Moon one cubit west of β Virginis. We use 2.2° per cubit. The fit column accepts any westward offset up to 4.4°, regardless of latitude.',
          ),
        ]
      : []),
    element(
      'p',
      {},
      bodyName(observation.body) +
        ' relative to ' +
        bodyName(observation.reference) +
        '. Move the month start one day either way, keeping the recorded day number. Dates mark sunset in Babylon.',
    ),
    element(
      'p',
      {},
      'ΔT links Earth’s rotation to ephemeris time. One σ is the model’s estimated uncertainty. Each date tests seven shifts from −3σ to +3σ. Open a date for the ranges. Negative values mean west or south.',
    ),
    element(
      'p',
      {},
      'A fit means at least one sample passes this record’s position rule, even below the horizon or outside the stated watch. This screens dates for further study. Counts are not probabilities.',
    ),
  );
}

/** A counterfactual changes this line alone. It never changes the calendar or the main tally. */
export function sensitivityPanel(
  sky: TabletSky,
  observation: PositionObservation,
  evening: number,
): HTMLElement {
  const status = element('p', { role: 'status' });
  const list = element('div');
  const panel = introduction(observation);
  const refine = element(
    'button',
    { class: 'tablet-preset', type: 'button' },
    'Recheck every minute',
  );
  panel.append(status, list, refine);
  let step = 10;
  const dates = new Set([evening - 1, evening, evening + 1]);
  const finished = new Set<number>();
  let running = false;
  async function run(): Promise<void> {
    if (running) return;
    running = true;
    refine.disabled = true;
    try {
      for (const date of dates) {
        if (finished.has(date)) continue;
        const ranges: NightRange[] = [];
        for (const sigma of SIGMAS) {
          if (!panel.open || !panel.isConnected) return;
          status.textContent = 'Checking ' + civilDateText(date) + '…';
          await new Promise((resolve) => setTimeout(resolve, 0));
          const r = nightRange(sky, observation, date, sigma, step, (offset) =>
            positionFits(observation, positionCubits(observation, offset)),
          );
          if (r) ranges.push(r);
        }
        list.append(result(date, ranges));
        finished.add(date);
      }
      status.textContent =
        (step === 1 ? 'Sampled every minute' : 'Sampled every 10 minutes') +
        ' from sunset, plus sunrise. The original score stays fixed.';
    } catch (error: unknown) {
      status.textContent = error instanceof Error ? error.message : String(error);
    } finally {
      running = false;
      refine.disabled = false;
    }
  }
  refine.addEventListener('click', () => {
    step = 1;
    list.replaceChildren();
    finished.clear();
    refine.hidden = true;
    void run();
  });
  panel.append(
    customDate((date) => {
      if (dates.has(date)) {
        status.textContent = 'Already listed · ' + civilDateText(date);
        return;
      }
      dates.add(date);
      void run();
    }),
  );
  panel.addEventListener('toggle', () => {
    if (panel.open) void run();
  });
  return panel;
}
