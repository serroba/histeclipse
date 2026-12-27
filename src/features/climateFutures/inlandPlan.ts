import type { ScenarioId } from '../../data/warmingTypes';
import { element } from '../../ui/dom';
import { coordinates } from './coordinates';
import type { PlaceView } from './readings';
import type { InlandSample } from './inlandSource';
import { otherPaths, type Replace } from './otherPaths';
import './inlandPlan.css';

/** The paths this model pairing was run on. */
const COVERED: readonly ScenarioId[] = ['SSP1-2.6', 'SSP3-7.0', 'SSP5-8.5'];
const periods = [2021, 2041, 2061, 2081];
const months = ['Annual', 'Dec–Feb', 'Mar–May', 'Jun–Aug', 'Sep–Nov'];
type View = Pick<PlaceView, 'point' | 'year' | 'scenario' | 'inland'>;
function display(value: number | null | undefined) {
  if (value === null || value === undefined) return '—';
  if (value === 0) return '0';
  if (Math.abs(value) < 0.01) return value < 0 ? '>−0.01' : '<0.01';
  return String(Number(value.toPrecision(3)));
}

function table(
  name: string,
  labels: string[],
  paths: ScenarioId[],
  columns: (readonly (number | null)[])[],
) {
  const headings = ['Metric', '1995–2014', ...paths].map((label) =>
    element('th', { scope: 'col' }, label),
  );
  return element(
    'table',
    { 'aria-label': name },
    element('thead', {}, element('tr', {}, ...headings)),
    element(
      'tbody',
      {},
      ...labels.map((label, i) =>
        element(
          'tr',
          {},
          element('th', { scope: 'row' }, label),
          ...columns.map((col) => element('td', {}, element('strong', {}, display(col[i])))),
        ),
      ),
    ),
  );
}

function results(data: InlandSample, season: string, start: number, paths: ScenarioId[]) {
  const ids = [null, ...paths];
  const period = String(start) + '–' + String(start + 19);
  const box = element(
    'div',
    {},
    element('strong', {}, season + ' · ' + period),
    table(
      'Seasonal water',
      ['Flow (m³/s)', 'Runoff (mm)', 'Soil water (mm)', 'Recharge (mm)'],
      paths,
      ids.map((id) => data.seasonal(id, start, season)),
    ),
  );
  box.append(element('strong', {}, 'Annual river peaks · ' + period));
  if (start === 2041 || start === 2081) {
    const threshold = data.threshold;
    box.append(
      table(
        'Annual peaks',
        ['Peak (m³/s)', 'Years above'],
        paths,
        ids.map((id) => data.peaks(id, start)),
      ),
      element(
        'p',
        { class: 'climate-fine' },
        threshold !== null && threshold > 0
          ? 'Years out of 20 when the peak exceeded ' +
              display(threshold) +
              ' m³/s, the historical 90th percentile of annual peaks. Roughly a 10-year event in the baseline.'
          : 'No positive historical threshold for counting exceedances.',
      ),
    );
  } else
    box.append(
      element(
        'p',
        { class: 'climate-fine' },
        'Peak comparisons cover 2041–2060 and 2081–2100 only.',
      ),
    );
  return box;
}

function methods() {
  return element(
    'details',
    {},
    element('summary', {}, 'What these water estimates mean'),
    element(
      'p',
      {},
      'One WaterGAP2-2e simulation driven by GFDL-ESM4. Both historical and future columns are modelled. The sampled 0.5° cell may drain a different river from your pin. Samples are spaced 1° apart.',
    ),
    element(
      'p',
      {},
      'Flow averages river discharge. Runoff and groundwater recharge are totals for the selected months. Soil water is the average amount stored. Each seasonal value averages 20 years. December, January and February use months inside that window.',
    ),
    element(
      'p',
      {},
      'Peak is the average of each year’s highest daily flow. Counts use the whole year and the same historical threshold. Twenty years cannot establish a rare flood probability. Local return periods, flood depth and extent are unavailable.',
    ),
    element(
      'p',
      {},
      'Land use and direct human influences follow historical conditions, then stay at 2015 settings. Future demand, withdrawals and dam decisions can change supply. ',
      element(
        'a',
        {
          href: 'https://doi.org/10.48364/ISIMIP.230418.10',
          target: '_blank',
          rel: 'noopener noreferrer',
        },
        'ISIMIP3b · Global water',
      ),
    ),
  );
}

function controls(jump: (year: number) => void, render: () => void) {
  const choices = periods.map((start) => {
    const b = element('button', { type: 'button' }, String(start + 9));
    b.addEventListener('click', () => {
      jump(start + 9);
    });
    return b;
  });
  const season = element(
    'select',
    { 'aria-label': 'Months for water comparison' },
    ...months.map((m) => element('option', {}, m)),
  );
  season.addEventListener('change', render);
  return {
    bar: element('div', { class: 'climate-row' }, ...choices),
    season,
    update(year: number) {
      const active = periods.find((p) => year >= p && year < p + 20);
      choices.forEach((b, i) => {
        b.setAttribute('aria-pressed', String(active === periods[i]));
      });
      return active;
    },
  };
}

function layout(choice: ReturnType<typeof controls>, gaps: HTMLElement) {
  const body = element('div');
  const point = element('strong');
  const root = element(
    'details',
    { class: 'period-comparison inland-plan plan-metric' },
    element('summary', {}, 'River flow and water supply'),
    gaps,
    point,
    element(
      'p',
      { class: 'climate-fine' },
      'ISIMIP3b · One model pairing. Choose a year to see its 20-year average. A dash means unavailable.',
    ),
    choice.bar,
    choice.season,
    body,
    methods(),
  );
  return { root, body, point };
}

export function inlandPlan(
  jump: (year: number) => void,
  replace: Replace,
): {
  root: HTMLDetailsElement;
  update: (view: View, second: ScenarioId | null) => void;
} {
  const choice = controls(jump, render);
  const gaps = otherPaths(COVERED, replace);
  const { root, body, point } = layout(choice, gaps.root);
  let view: View | undefined;
  let paths: ScenarioId[] = [];
  let active: View | undefined;
  let sample: InlandSample | null | undefined;
  let failure = false;
  function request(next: View) {
    const load = next.inland;
    if (!load) return;
    active = next;
    sample = undefined;
    failure = false;
    void load(next.point).then(
      (data) => {
        if (active === next) {
          sample = data;
          render();
        }
      },
      () => {
        if (active === next) {
          failure = true;
          render();
        }
      },
    );
  }
  function needsSample(next: View) {
    return (
      !active ||
      active.inland !== next.inland ||
      active.point.latitude !== next.point.latitude ||
      active.point.longitude !== next.point.longitude
    );
  }
  function render() {
    if (!view?.inland || !root.open) return;
    // A path with no estimate is said first, and has no column of dashes.
    const shown = gaps.update(paths);
    const start = choice.update(view.year);
    if (needsSample(view)) request(view);
    point.textContent = sample
      ? 'Model cell · ' + coordinates(sample.point.latitude, sample.point.longitude)
      : '';
    if (!sample) {
      body.textContent = failure
        ? 'Water data unavailable.'
        : sample === null
          ? 'No land sample here.'
          : 'Loading water data…';
      return;
    }
    if (start === undefined) {
      body.textContent = 'Choose a period from 2021 onwards.';
      return;
    }
    body.replaceChildren(results(sample, choice.season.value, start, shown));
  }
  root.addEventListener('toggle', () => {
    if (failure) active = undefined;
    render();
  });
  return {
    root,
    update(next, second) {
      view = next;
      paths = second ? [next.scenario, second] : [next.scenario];
      root.hidden = !next.inland;
      render();
    },
  };
}
