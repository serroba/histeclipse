import type { WarmingSeries } from '../../data/warmingSeries';
import { warmingChart } from './warmingChart';
/** Global surface temperature change vs 1850–1900. IPCC AR6 WGI Table SPM.1.
 * Each triple gives the best estimate and the bounds of the very likely range.
 * The three columns are separate 20-year means, including a gap after 2060.
 */
import type { ScenarioId } from '../../data/warmingTypes';
import type { ClimateShown } from './shown';
import { element } from '../../ui/dom';
import './assessed.css';
import { pathName } from './pathName';

type Estimate = readonly [best: number, low: number, high: number];
const PERIODS = [2021, 2041, 2081] as const;
const WARMING: Record<ScenarioId, readonly [Estimate, Estimate, Estimate]> = {
  'SSP1-1.9': [
    [1.5, 1.2, 1.7],
    [1.6, 1.2, 2.0],
    [1.4, 1.0, 1.8],
  ],
  'SSP1-2.6': [
    [1.5, 1.2, 1.8],
    [1.7, 1.3, 2.2],
    [1.8, 1.3, 2.4],
  ],
  'SSP2-4.5': [
    [1.5, 1.2, 1.8],
    [2.0, 1.6, 2.5],
    [2.7, 2.1, 3.5],
  ],
  'SSP3-7.0': [
    [1.5, 1.2, 1.8],
    [2.1, 1.7, 2.6],
    [3.6, 2.8, 4.6],
  ],
  'SSP5-8.5': [
    [1.6, 1.3, 1.9],
    [2.4, 1.9, 3.0],
    [4.4, 3.3, 5.7],
  ],
};

type Period = 0 | 1 | 2;

function label(index: Period): string {
  const start = PERIODS[index];
  return String(start) + '–' + String(start + 19);
}

function value() {
  const best = element('strong');
  const range = element('small');
  const root = element('span', { class: 'assessed-value' }, best, range);
  return {
    root,
    update(
      id: ScenarioId | null,
      index: Period | undefined,
      data?: WarmingSeries | null,
      year = 2100,
    ) {
      const point = id ? data?.get(id)?.[year - 2015] : undefined;
      root.hidden = id === null || (!point && index === undefined);
      if (id === null) return;
      const estimate: Estimate | undefined = point
        ? [point[1], point[2], point[3]]
        : index === undefined
          ? undefined
          : WARMING[id][index];
      if (!estimate) return;
      const [mean, lower, upper] = estimate;
      const digits = point ? 2 : 1;
      best.textContent = '+' + mean.toFixed(digits) + '°C';
      range.textContent = lower.toFixed(digits) + '–' + upper.toFixed(digits) + '°C';
      root.setAttribute(
        'title',
        id + (point ? ' · 5th–95th percentiles' : ' · very likely range') + ' vs 1850–1900',
      );
    },
  };
}

function period(index: Period, jump: (year: number) => void) {
  const a = value();
  const b = value();
  const year = PERIODS[index] + 9;
  const root = element(
    'button',
    { type: 'button', class: 'assessed-row', title: 'Jump to ' + String(year) },
    label(index),
    a.root,
    b.root,
  );
  root.addEventListener('click', () => {
    jump(year);
  });
  return {
    root,
    update({ scenario, compare }: ClimateShown, current: Period | undefined) {
      root.setAttribute('aria-current', current === index ? 'time' : 'false');
      a.update(scenario, index);
      b.update(compare, index);
    },
  };
}

/** Use the table for 2100 and as a fallback when the figure data are unavailable. */
export function assessedWarming(jump: (year: number) => void): {
  root: HTMLElement;
  update: (selection: ClimateShown, data?: WarmingSeries | null) => void;
} {
  const a = value();
  const b = value();
  const chart = warmingChart();
  const dates = element('small');
  const summary = element(
    'summary',
    {},
    element('span', {}, 'Global warming', dates),
    a.root,
    b.root,
  );
  const rows = ([0, 1, 2] as const).map((i) => period(i, jump));
  const legend = element('p', { class: 'climate-fine' });
  const root = element(
    'details',
    { class: 'assessed-warming' },
    summary,
    chart.root,
    legend,
    ...rows.map((row) => row.root),
    element(
      'p',
      { class: 'climate-fine' },
      'Select a period to move the bar to it. Each estimate is a 20-year global average above 1850–1900. Local maps use the highest milestone reached. ',
      element(
        'a',
        {
          href: 'https://www.ipcc.ch/report/ar6/wg1/downloads/report/IPCC_AR6_WGI_SPM_Stand_Alone.pdf#page=18',
          target: '_blank',
          rel: 'noopener noreferrer',
        },
        'IPCC AR6 Table SPM.1',
      ),
    ),
  );
  return {
    root,
    update(selection, data = null) {
      const { scenario, compare, year } = selection;
      const current = ([0, 1, 2] as const).find(
        (i) => year >= PERIODS[i] && year < PERIODS[i] + 20,
      );
      legend.replaceChildren(
        'Fixed periods · ',
        ...pathName(scenario),
        ...(compare ? [' and ', ...pathName(compare)] : []),
        ' · best estimate and very likely range',
      );
      chart.update(data, selection);
      if (data && year < 2100) {
        dates.textContent = String(year) + ' · 20-year mean';
      } else if (current === undefined) {
        dates.textContent =
          year === 2020
            ? 'First period starts in 2021'
            : 'Between assessed periods · see all three';
      } else {
        dates.textContent = label(current);
      }
      a.update(scenario, current, data, year);
      b.update(compare, current, data, year);
      for (const row of rows) row.update(selection, current);
    },
  };
}
