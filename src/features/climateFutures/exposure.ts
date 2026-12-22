import type { Residents } from './populationSource';
import { heatHealth } from './heatHealth';
import type { PlaceView } from './readings';
import type { ScenarioId } from '../../data/warmingTypes';
import { element } from '../../ui/dom';
import { coordinates } from './coordinates';
import './exposure.css';

const labels = [
  'Days ≥35°C',
  'Days ≥40°C',
  'Nights >20°C',
  'Heat index ≥35°C',
  'Heatwaves',
  'Days per wave',
];
type Spread = readonly [median: number, p10: number, p90: number];
export type PeriodSample = (
  scenario: ScenarioId | null,
  start: number,
) => readonly (Spread | null)[];
export type HeatSample = PeriodSample & {
  population?: () => Promise<Residents>;
};
export type Exposure = (lat: number, lon: number) => Promise<HeatSample | null>;

type View = Pick<
  PlaceView,
  'point' | 'year' | 'scenario' | 'exposure' | 'deficits' | 'rainfall' | 'fire'
>;
interface Result {
  assessment?: string;
  counts?: string;
  site: string;
  sample: PeriodSample;
}
type Source = (lat: number, lon: number) => Promise<PeriodSample | Result | null>;
interface Config {
  title: string;
  name: string;
  subject: string;
  className: string;
  labels: readonly string[];
  firstColumn: string;
  source: (view: View) => Source | undefined;
  grid: boolean;
  notes: HTMLDetailsElement;
  caption: string;
  health?: ReturnType<typeof heatHealth>;
}

function cell(value: Spread | null | undefined) {
  if (!value) return element('td', { 'aria-label': 'Unavailable' }, '—');
  const [median, low, high] = value;
  return element(
    'td',
    {},
    element('strong', {}, median.toFixed(1)),
    element('small', {}, low.toFixed(1) + '–' + high.toFixed(1)),
  );
}

function table(
  config: Config,
  sample: PeriodSample,
  start: number,
  first: ScenarioId,
  second: ScenarioId | null,
) {
  const scenarios = second ? [first, second] : [first];
  const columns = [sample(null, 1995), ...scenarios.map((id) => sample(id, start))];
  const headings = [config.firstColumn, '1995–2014', ...scenarios].map((label) =>
    element('th', { scope: 'col' }, label),
  );
  const rows = config.labels.map((label, i) =>
    element(
      'tr',
      {},
      element('th', { scope: 'row' }, label),
      ...columns.map((col) => cell(col[i])),
    ),
  );
  return element(
    'table',
    { 'aria-label': config.name },
    element('thead', {}, element('tr', {}, ...headings)),
    element('tbody', {}, ...rows),
  );
}

function notes() {
  return element(
    'details',
    {},
    element('summary', {}, 'How heat is counted'),
    element(
      'p',
      { class: 'climate-fine' },
      'The historical and future columns show model estimates. Days use daily highs and nights use daily lows. The heat index combines humidity and temperature. Its row counts days when the apparent temperature reaches 35°C or more.',
    ),
    element(
      'p',
      { class: 'climate-fine' },
      'Heatwaves are counted in the hottest 120 days locally. The World Bank’s Excess Heat Factor (EHF2) compares two-day temperatures with the local 95th percentile and the previous 30 days. Days per wave shows average duration. Longer spells can merge into fewer events.',
    ),
    element(
      'p',
      { class: 'climate-fine' },
      'One sample per degree from a 0.25° grid. Coasts, elevation and city heat may differ at your pin. ',
      element(
        'a',
        {
          href: 'https://doi.org/10.57966/b54h-7s87',
          target: '_blank',
          rel: 'noopener noreferrer',
        },
        'World Bank · CMIP6',
      ),
    ),
  );
}

export function heatExposure(jump: (year: number) => void): ReturnType<typeof periodComparison> {
  return periodComparison(jump, {
    title: 'Heatwaves, hot nights and humidity',
    name: 'Heat exposure',
    subject: 'Heat',
    className: 'heat-exposure',
    labels,
    firstColumn: 'Per year',
    source: (view) => view.exposure,
    grid: true,
    notes: notes(),
    health: heatHealth(),
    caption: '20-year averages.',
  });
}

function location(view: View, grid: boolean) {
  const { latitude, longitude } = view.point;
  const lat = grid ? Math.round(latitude) : latitude;
  const lon = grid ? ((Math.round(longitude) + 540) % 360) - 180 : longitude;
  return { lat, lon, site: coordinates(lat, lon) };
}

function message(config: Config, failed: boolean | undefined, result: null | undefined) {
  if (failed === true) return config.subject + ' data unavailable.';
  if (result === null) return config.grid ? 'No land sample here.' : 'No sample here.';
  return 'Loading ' + config.subject.toLowerCase() + ' data…';
}

function context(result: Result) {
  const block = element('div');
  if (result.assessment !== undefined)
    block.append(
      element(
        'p',
        { class: 'climate-fine' },
        element(
          'a',
          {
            href: 'https://www.ipcc.ch/report/ar6/wg1/downloads/report/IPCC_AR6_WGI_Chapter12.pdf',
            target: '_blank',
            rel: 'noopener noreferrer',
          },
          'IPCC AR6 · mid-century',
        ),
        ' · Intermediate or higher emissions. ' + result.assessment,
      ),
    );
  if (result.counts !== undefined)
    block.append(element('p', { class: 'climate-fine' }, result.counts));
  return block;
}

function layout(config: Config) {
  const heading = element('strong');
  const panel = element('div');
  const root = element(
    'details',
    { class: 'period-comparison plan-metric ' + config.className },
    element('summary', {}, config.title),
    heading,
    panel,
    ...(config.health ? [config.health.root] : []),
    config.notes,
  );
  return { heading, panel, root };
}

export function periodComparison(
  jump: (year: number) => void,
  config: Config,
): {
  root: HTMLDetailsElement;
  update: (view: View, second: ScenarioId | null) => void;
} {
  const { heading, panel, root } = layout(config);
  let view: View | undefined;
  let other: ScenarioId | null = null;
  let current:
    { source: Source; site: string; result?: Result | null; failed?: boolean } | undefined;
  function render() {
    if (!root.open || !view) return;
    const exposure = config.source(view);
    if (!exposure) return;
    const { year, scenario } = view;
    const { lat, lon, site } = location(view, config.grid);
    const start = year - (year % 20);
    heading.textContent = '';
    if (year < 2020 || year > 2099) {
      if (config.health) config.health.root.hidden = true;
      const back = element('button', { type: 'button' }, 'Show 2080–2099');
      back.addEventListener('click', () => {
        jump(2090);
      });
      panel.replaceChildren(config.subject + ' estimates cover 2020–2099. ', back);
      return;
    }
    if (current?.site !== site || current.source !== exposure) {
      const request: NonNullable<typeof current> = { source: exposure, site };
      current = request;
      void exposure(lat, lon).then(
        (sample) => {
          request.result =
            typeof sample === 'function' ? { site: '1° sample · ' + site, sample } : sample;
          if (request === current) render();
        },
        () => {
          request.failed = true;
          if (request === current) render();
        },
      );
    }
    const { result, failed } = current;
    if (!result) {
      if (config.health) config.health.root.hidden = true;
      panel.textContent = message(config, failed, result);
      return;
    }
    const paths = other ? [scenario, other] : [scenario];
    config.health?.update({ sample: result.sample, start, paths });
    heading.textContent = result.site + ' · ' + String(start) + '–' + String(start + 19);
    panel.replaceChildren(
      table(config, result.sample, start, scenario, other),
      element(
        'p',
        { class: 'climate-fine' },
        config.caption + ' Model median and 10th–90th percentiles. A dash means unavailable.',
      ),
      context(result),
    );
  }
  root.addEventListener('toggle', render);
  return {
    root,
    update(next, second) {
      view = next;
      other = second;
      root.hidden = !config.source(next);
      render();
    },
  };
}
