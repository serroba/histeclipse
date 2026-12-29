import type * as v from 'valibot';
import { CoastGaugesSchema } from '../../data/coastGauges';
import type { ScenarioId } from '../../data/warmingTypes';
import type { GeoPoint } from '../../core/geo';
import { angularDistance } from '../../eclipses/visibility';
import { element } from '../../ui/dom';
import { getJson, type Fetch } from '../../util/fetchJson';
import { coordinates } from './coordinates';
import type { PlaceView } from './readings';
import { once } from './regional';
import { pathName } from './pathName';

type Gauge = v.InferOutput<typeof CoastGaugesSchema>['gauges'][number];
export type Gauges = () => Promise<readonly Gauge[]>;
export function gaugeSource(base: string, fetchJson: Fetch): Gauges {
  return async () =>
    (await getJson(fetchJson, base + 'data/coast-gauges/index.json', CoastGaugesSchema)).gauges;
}

function nearest(records: readonly Gauge[], point: GeoPoint) {
  let km = 50;
  let matches: Gauge[] = [];
  for (const row of records) {
    const distance =
      (angularDistance(point, { latitude: row[1], longitude: row[2] }) * Math.PI * 6371) / 180;
    if (distance > km) continue;
    if (distance < km) matches = [];
    km = distance;
    matches.push(row);
  }
  return { km, matches };
}

function factor(value: number) {
  return String(Number(value.toPrecision(3))) + '×';
}
function projection(gauge: Gauge, scenario: ScenarioId, year: number) {
  const i = ['SSP1-2.6', 'SSP2-4.5', 'SSP5-8.5'].indexOf(scenario);
  if (i < 0) return 'Pathway unavailable.';
  if (year !== 2050 && year !== 2100) return 'Choose 2050 or 2100.';
  const row = gauge[3][2 * i + (year === 2050 ? 0 : 1)];
  if (!row) return 'No estimate.';
  const [mm, low, mid, high] = row;
  if (low <= 0 || low > mid || mid > high) return 'No estimate.';
  const rate =
    mid >= 50
      ? String(Number((mid / 100).toPrecision(3))) + ' per year'
      : 'once in about ' + String(Math.round(100 / mid)) + ' years';
  return element(
    'div',
    {},
    element('strong', {}, (mm > 0 ? '+' : '') + String(mm / 10) + ' cm'),
    element('br'),
    factor(mid) + ' as often',
    element('br'),
    element(
      'span',
      { class: 'climate-fine' },
      factor(low) + ' to ' + factor(high) + ' · ' + rate + ' on average',
    ),
  );
}

function recordsAt(records: readonly Gauge[], point: GeoPoint, paths: ScenarioId[], year: number) {
  const { matches, km } = nearest(records, point);
  const box = element('div');
  if (matches.length === 0) return element('p', {}, 'No tide gauge within 50 km of this pin.');
  if (matches.length > 1)
    box.append(
      element('p', {}, 'Several records share the nearest position. Estimates can differ.'),
    );
  for (const g of matches) {
    box.append(
      element('strong', {}, g[0].replace(/([a-z])([A-Z])/g, '$1 $2') + ' · ' + String(year)),
      element(
        'p',
        { class: 'climate-fine' },
        coordinates(Number(g[1].toFixed(3)), Number(g[2].toFixed(3))) +
          ' · ' +
          String(Math.round(km)) +
          ' km away',
      ),
      element(
        'dl',
        {},
        ...paths.flatMap((path) => [
          element('dt', {}, ...pathName(path)),
          element('dd', {}, projection(g, path, year)),
        ]),
      ),
    );
  }
  return box;
}

type View = Pick<PlaceView, 'point' | 'scenario' | 'year' | 'gauges'>;
export function gaugePlan(jump: (year: number) => void): {
  root: HTMLDetailsElement;
  update: (view: View, second: ScenarioId | null) => void;
} {
  const data = element('div');
  const controls = element(
    'div',
    { class: 'climate-row' },
    ...[2050, 2100].map((year) => {
      const button = element('button', { type: 'button' }, String(year));
      button.addEventListener('click', () => {
        jump(year);
      });
      return button;
    }),
  );
  const root = element(
    'details',
    { class: 'gauge-plan plan-metric' },
    element('summary', {}, 'What could a nearby tide gauge record?'),
    element(
      'p',
      {},
      'How often could water exceed the 1995–2014 hundred-year level at this gauge?',
    ),
    controls,
    data,
    element(
      'p',
      { class: 'climate-fine' },
      'Median change in relative sea level, plus the frequency multiplier and its 17th–83rd percentile range. The historical threshold had a 1% annual chance of being exceeded. Events can cluster.',
    ),
    element(
      'p',
      { class: 'climate-fine' },
      'With tides and storm surges held fixed, the extreme still water level shifts by the same amount as mean sea level. No wave run-up, land elevation datum or defences are modelled. A nearby gauge can be on a different coast. Property flooding is unavailable. ',
      element(
        'a',
        {
          href: 'https://doi.org/10.5285/6b33327d0d0d4bcca872b431279086db',
          target: '_blank',
          rel: 'noopener noreferrer',
        },
        'Hermans and colleagues · IPCC AR6 Fig. 9.32',
      ),
    ),
  );
  const load = once<Gauge>(render);
  let view: View | undefined;
  let paths: ScenarioId[] = [];
  function render() {
    if (!root.open || !view?.gauges) return;
    const records = load(view.gauges);
    for (const b of controls.children)
      b.setAttribute('aria-pressed', String(b.textContent === String(view.year)));
    if (!records) {
      data.textContent = records === null ? 'Gauge data unavailable.' : 'Finding tide gauge…';
      return;
    }
    data.replaceChildren(recordsAt(records, view.point, paths, view.year));
  }
  root.addEventListener('toggle', render);
  return {
    root,
    update(next, second) {
      view = next;
      paths = second ? [next.scenario, second] : [next.scenario];
      root.hidden = !next.gauges;
      render();
    },
  };
}
