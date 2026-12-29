import { waterSupply } from './waterSupply';
import type { GeoPoint } from '../../core/geo';
import type { ScenarioId } from '../../data/warmingTypes';
import { element } from '../../ui/dom';
import { insideWrapped, type Ring } from '../../util/polygons';
import './regional.css';
import { pathName } from './pathName';

const STARTS = [2021, 2041, 2081] as const;
const SEASONS = ['Annual', 'Dec–Feb', 'Mar–May', 'Jun–Aug', 'Sep–Nov'] as const;
type Spread = readonly [
  median: number,
  p10: number,
  p90: number,
  rising: number,
  falling: number,
  models: number,
];

interface Projection {
  scenario: ScenarioId;
  start: number;
  season: string;
  temperature: Spread | null;
  precipitation: Spread | null;
}

export interface Area {
  id: string;
  name: string;
  rings: readonly Ring[];
  read: () => Promise<readonly Projection[]>;
}

export type Regions = () => Promise<readonly Area[]>;

interface View {
  year: number;
  scenario: ScenarioId;
  point: GeoPoint;
  regions?: Regions;
}

function metric(data: Spread | null, heat: boolean) {
  const block = element('div');
  if (!data) return element('div', {}, 'Unavailable');
  const [median, low, high, up, down, count] = data;
  const signed = (value: number) => {
    const amount = Math.abs(value).toFixed(1);
    return (Number(amount) === 0 ? '' : value > 0 ? '+' : '−') + amount;
  };
  block.append(
    element('strong', {}, signed(median) + (heat ? '°C' : ' mm')),
    element('span', {}, signed(low) + ' to ' + signed(high)),
    element(
      'small',
      {},
      String(up) +
        '/' +
        String(count) +
        (heat ? ' warmer' : ' wetter') +
        ' · ' +
        String(down) +
        (heat ? ' cooler' : ' drier'),
    ),
  );
  return block;
}

function column(rows: readonly Projection[], name: ScenarioId, start: number, season: string) {
  const row = rows.find((r) => r.scenario === name && r.start === start && r.season === season);
  return element(
    'div',
    {},
    element('strong', {}, ...pathName(name)),
    metric(row?.temperature ?? null, true),
    metric(row?.precipitation ?? null, false),
  );
}

function periodLabel(start: number) {
  return String(start) + '–' + String(start + 19);
}

function controls(jump: (year: number) => void, refresh: () => void) {
  const buttons = STARTS.map((start) => {
    const button = element('button', { type: 'button' }, periodLabel(start));
    button.addEventListener('click', () => {
      jump(start + 9);
    });
    return button;
  });
  const season = element(
    'select',
    { 'aria-label': 'Months for regional comparison' },
    ...SEASONS.map((s) => element('option', {}, s)),
  );
  season.addEventListener('change', refresh);
  const root = element('div', {}, element('div', { class: 'climate-row' }, ...buttons), season);
  return {
    root,
    season,
    setYear(year: number) {
      const start = STARTS.find((n) => year >= n && year < n + 20);
      buttons.forEach((b, i) => {
        b.setAttribute('aria-pressed', String(STARTS[i] === start));
      });
      return start;
    },
  };
}

function comparison(
  rows: readonly Projection[],
  start: number,
  season: string,
  first: ScenarioId,
  second: ScenarioId | null,
) {
  const grid = element(
    'div',
    { class: 'regional-grid' },
    element(
      'div',
      {},
      element('span', {}, 'Change'),
      element('span', {}, 'Temp.'),
      element('span', {}, 'Precip.'),
    ),
    column(rows, first, start, season),
  );
  if (second) grid.append(column(rows, second, start, season));
  return grid;
}

/** A response for an earlier pin updates only its own cache entry. */
export function once<T>(
  refresh: () => void,
): (load: () => Promise<readonly T[]>) => readonly T[] | null | undefined {
  type Load = () => Promise<readonly T[]>;
  const cache = new WeakMap<Load, readonly T[] | null | undefined>();
  function save(load: Load, data: readonly T[] | null) {
    cache.set(load, data);
    refresh();
  }
  return (load: Load) => {
    if (!cache.has(load)) {
      cache.set(load, undefined);
      void load().then(
        (data) => {
          save(load, data);
        },
        () => {
          save(load, null);
        },
      );
    }
    return cache.get(load);
  };
}

function methods() {
  return element(
    'p',
    { class: 'climate-fine' },
    'Changes in the regional average over land and sea since 1995–2014. The globe keeps its annual warming-level map. Figures show the model median, 10th–90th percentiles and model counts by direction. Rain and snow totals use mm of water because percentages can mislead in dry places. ',
    element(
      'a',
      {
        href: 'https://github.com/IPCC-WG1/Atlas/tree/ed29da33d38ae767d19caafd4cde06042cbe00f4/datasets-aggregated-regionally',
        target: '_blank',
        rel: 'noopener noreferrer',
      },
      'IPCC Atlas · CMIP6',
    ),
  );
}

export function regionalPlan(jump: (year: number) => void): {
  root: HTMLDetailsElement;
  update: (view: View, second: ScenarioId | null) => void;
} {
  const summary = element('summary', {}, 'How could the seasons change here?');
  const area = element('strong');
  const panel = element('div');
  const choice = controls(jump, render);
  const water = waterSupply(jump);
  const root = element(
    'details',
    { class: 'regional-plan plan-metric' },
    summary,
    area,
    choice.root,
    panel,
    methods(),
    water.root,
  );
  let view: View | undefined;
  let other: ScenarioId | null = null;
  const index = once<Area>(render);
  const read = once<Projection>(render);
  function render() {
    if (!view || !root.open || !view.regions) return;
    const { regions, year, scenario, point } = view;
    const start = choice.setYear(year);
    const areas = index(regions);
    if (!areas) {
      water.root.hidden = true;
      area.textContent = '';
      panel.textContent = areas === null ? 'Regional data unavailable' : 'Finding region…';
      return;
    }
    const match = areas.find((r) => insideWrapped(r.rings, point.longitude, point.latitude));
    area.textContent = match?.name ?? '';
    if (!match) {
      water.root.hidden = true;
      panel.textContent = 'No region covers this point.';
      return;
    }
    water.update(match.id, choice.season.value, year, other ? [scenario, other] : [scenario]);
    if (start === undefined) {
      panel.textContent = 'Choose a period above. This year falls outside the three windows.';
      return;
    }
    const rows = read(match.read);
    if (!rows) {
      panel.textContent = rows === null ? 'Regional data unavailable' : 'Loading…';
      return;
    }
    panel.replaceChildren(comparison(rows, start, choice.season.value, scenario, other));
    if (scenario === 'SSP1-1.9' || other === 'SSP1-1.9') {
      panel.append(
        element(
          'p',
          { class: 'climate-fine' },
          'This Atlas dataset has no regional projections for SSP1-1.9.',
        ),
      );
    }
  }
  root.addEventListener('toggle', render);
  return {
    root,
    update(current, second) {
      view = current;
      other = second;
      root.hidden = !current.regions;
      render();
    },
  };
}
