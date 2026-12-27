import type { GeoPoint } from '../../core/geo';
import type { ScenarioId } from '../../data/warmingTypes';
import { element } from '../../ui/dom';
import { coordinates } from './coordinates';
import { foodPlan } from './foodPlan';
import type { Replace } from './otherPaths';
import { report } from './oceanChanges';

type Driver = 'GFDL-ESM4' | 'IPSL-CM6A-LR';
interface CatchSample {
  point: GeoPoint;
  monthly: (model: Driver, scenario: ScenarioId | null, start: number) => number | null;
}
export type FishSource = (point: GeoPoint) => Promise<CatchSample>;
type Change = number | 'zero' | null;

function change(data: CatchSample, driver: Driver, path: ScenarioId, start: number): Change {
  const base = data.monthly(driver, null, 1995);
  const future = data.monthly(driver, path, start);
  if (base === null || future === null) return null;
  if (base === 0) return 'zero';
  return Math.round(1000 * (future / base - 1)) / 10;
}

function direction(a: Change, b: Change) {
  if (typeof a !== 'number' || typeof b !== 'number') return '—';
  if (a > 0 && b > 0) return 'Both rise';
  if (a < 0 && b < 0) return 'Both fall';
  if (a === 0 && b === 0) return 'Both near zero change';
  return a * b < 0 ? 'Opposite' : 'Mixed';
}

function amount(value: Change) {
  if (value === null) return '—';
  if (value === 'zero') return 'Zero base';
  if (value === 0) return '0%';
  return (value > 0 ? '+' : '') + value.toLocaleString('en') + '%';
}

function summary(data: CatchSample, start: number, paths: ScenarioId[]) {
  const columns = paths.map((path) => {
    const a = change(data, 'GFDL-ESM4', path, start);
    const b = change(data, 'IPSL-CM6A-LR', path, start);
    return [amount(a), amount(b), direction(a, b)];
  });
  const rows = ['GFDL-ESM4', 'IPSL-CM6A-LR', 'Direction'].map((name, i) =>
    element(
      'tr',
      {},
      element('th', { scope: 'row' }, name),
      ...columns.map((values) => element('td', {}, element('strong', {}, values[i] ?? '—'))),
    ),
  );
  return element(
    'table',
    { 'aria-label': 'Change in marine catch' },
    element(
      'thead',
      {},
      element(
        'tr',
        {},
        ...['Climate model', ...paths].map((name) => element('th', { scope: 'col' }, name)),
      ),
    ),
    element('tbody', {}, ...rows),
  );
}

function results(data: CatchSample, start: number, paths: ScenarioId[]) {
  const label = element(
    'p',
    {},
    element('b', {}, String(start) + '–' + String(start + 19)),
    ' · 1° cell at ' + coordinates(data.point.latitude, data.point.longitude),
  );
  if (
    data.monthly('GFDL-ESM4', null, 1995) === null &&
    data.monthly('IPSL-CM6A-LR', null, 1995) === null
  )
    return element(
      'div',
      {},
      label,
      element(
        'p',
        {},
        'No marine catch reference here. Try a pin offshore. Inland fisheries and aquaculture are outside this model.',
      ),
    );
  // The table is of changes, a column for each path: with no path to show there is none.
  if (paths.length === 0) return element('div', {}, label);
  return element(
    'div',
    {},
    label,
    element(
      'p',
      { class: 'climate-fine' },
      'Change in average commercial catch at sea, including discards, from 1995–2014. Fishing effort stays at its 2015 level.',
    ),
    summary(data, start, paths),
    element(
      'p',
      { class: 'climate-fine' },
      'Each run uses its own reference. A dash means unavailable. A zero base rules out a percentage change. Small catches can give large percentages.',
    ),
  );
}

function methods() {
  return element(
    'details',
    {},
    element('summary', {}, 'Fishing effort and model agreement'),
    element(
      'p',
      {},
      'BOATS models wild marine catch by size. Changes reflect both the climate and the shift from variable historical fishing effort to fixed future effort. Fleets could move or change gear, and fishing rules could change.',
    ),
    element(
      'p',
      {},
      'Two climate models drive the same fisheries model. Direction compares changes rounded to 0.1%. Agreement between two runs cannot establish confidence in a local forecast.',
    ),
    element(
      'p',
      {},
      'Averages cover 20 complete years. The cell does not identify species, sustainable quotas or what reaches a port. ',
      report('https://www.isimip.org/impactmodels/details/10/', 'ISIMIP3b · BOATS'),
      ' · ',
      report('https://doi.org/10.5194/gmd-11-1421-2018', 'FishMIP'),
      ' · ',
      report('https://www.ipcc.ch/report/ar6/wg2/chapter/chapter-3/', 'IPCC oceans'),
    ),
  );
}

export function fishPlan(
  jump: (year: number) => void,
  compare: () => void,
  replace: Replace,
): ReturnType<typeof foodPlan<CatchSample>> {
  return foodPlan<CatchSample>(
    {
      title: 'Marine fisheries',
      className: 'marine-fisheries',
      subject: 'Fisheries',
      controls: [],
      methods: methods(),
      source: (view) => view.fisheries,
      results,
    },
    jump,
    compare,
    replace,
  );
}
