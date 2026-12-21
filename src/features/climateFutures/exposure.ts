import type { GeoPoint } from '../../core/geo';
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
export type HeatSample = (scenario: ScenarioId | null, start: number) => readonly (Spread | null)[];
export type Exposure = (lat: number, lon: number) => Promise<HeatSample | null>;

interface View {
  point: GeoPoint;
  year: number;
  scenario: ScenarioId;
  exposure?: Exposure;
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

function table(sample: HeatSample, start: number, first: ScenarioId, second: ScenarioId | null) {
  const scenarios = second ? [first, second] : [first];
  const columns = [sample(null, 1995), ...scenarios.map((id) => sample(id, start))];
  const headings = ['Per year', '1995–2014', ...scenarios].map((label) =>
    element('th', { scope: 'col' }, label),
  );
  const rows = labels.map((label, i) =>
    element(
      'tr',
      {},
      element('th', { scope: 'row' }, label),
      ...columns.map((col) => cell(col[i])),
    ),
  );
  return element(
    'table',
    { 'aria-label': 'Heat exposure' },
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

export function heatExposure(jump: (year: number) => void): {
  root: HTMLDetailsElement;
  update: (view: View, second: ScenarioId | null) => void;
} {
  const heading = element('strong');
  const panel = element('div');
  const root = element(
    'details',
    { class: 'heat-exposure plan-metric' },
    element('summary', {}, 'Heatwaves, hot nights and humidity'),
    heading,
    panel,
    notes(),
  );
  let view: View | undefined;
  let other: ScenarioId | null = null;
  let current:
    { source: Exposure; site: string; sample?: HeatSample | null; failed?: boolean } | undefined;
  function render() {
    if (!root.open || !view?.exposure) return;
    const { point, year, scenario, exposure } = view;
    const lat = Math.round(point.latitude);
    const lon = ((Math.round(point.longitude) + 540) % 360) - 180;
    const site = coordinates(lat, lon);
    const start = year - (year % 20);
    heading.textContent = site + ' · 1° sampling';
    if (year > 2099) {
      const back = element('button', { type: 'button' }, 'Show 2080–2099');
      back.addEventListener('click', () => {
        jump(2090);
      });
      panel.replaceChildren('Heat estimates cover 2020–2099. ', back);
      return;
    }
    if (current?.site !== site || current.source !== exposure) {
      const request: NonNullable<typeof current> = { source: exposure, site };
      current = request;
      void exposure(lat, lon).then(
        (sample) => {
          request.sample = sample;
          if (request === current) render();
        },
        () => {
          request.failed = true;
          if (request === current) render();
        },
      );
    }
    const { sample, failed } = current;
    if (!sample) {
      panel.textContent =
        failed === true
          ? 'Heat data unavailable.'
          : sample === null
            ? 'No land sample here.'
            : 'Loading heat data…';
      return;
    }
    heading.textContent = '1° sample · ' + site + ' · ' + String(start) + '–' + String(start + 19);
    panel.replaceChildren(
      table(sample, start, scenario, other),
      element(
        'p',
        { class: 'climate-fine' },
        '20-year averages. Model median and 10th–90th percentiles. A dash means unavailable.',
      ),
    );
  }
  root.addEventListener('toggle', render);
  return {
    root,
    update(next, second) {
      view = next;
      other = second;
      root.hidden = !next.exposure;
      render();
    },
  };
}
