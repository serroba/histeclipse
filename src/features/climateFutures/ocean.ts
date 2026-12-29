import { frozenLand } from './frozenLand';
import { oceanChanges, report } from './oceanChanges';
import { element } from '../../ui/dom';
import type { ScenarioId } from '../../data/warmingTypes';
import type { PlaceView } from './readings';

import type oceanSeries from './oceanSeries.json';
import { pathName } from './pathName';
type Series = typeof oceanSeries;
type View = Pick<PlaceView, 'year' | 'scenario' | 'regions'> & Partial<Pick<PlaceView, 'point'>>;

export function reading(row: number[] | undefined): HTMLElement {
  const [mean, low, high] = row ?? [];
  if (mean === undefined || low === undefined || high === undefined)
    return element('span', {}, 'Unavailable');
  return element(
    'div',
    {},
    element('strong', {}, mean.toFixed(3)),
    element('small', {}, low.toFixed(3) + '–' + high.toFixed(3)),
  );
}

function annual(series: Series, year: number, paths: ScenarioId[]) {
  const i = year - series.start;
  return element(
    'div',
    { class: 'regional-grid' },
    element(
      'div',
      {},
      element('span', {}, String(year)),
      element('span', {}, 'Ice · M km²'),
      element('span', {}, 'Surface pH'),
    ),
    ...paths.map((id) => {
      const data = series.paths[id];
      return element(
        'div',
        {},
        element('span', {}, ...pathName(id)),
        reading(data.ice[i]),
        reading(data.ph[i]),
      );
    }),
  );
}

export function oceanPlan(
  jump: (year: number) => void,
  load = async () => (await import('./oceanSeries.json')).default,
): {
  root: HTMLDetailsElement;
  update: (view: View, other: ScenarioId | null) => void;
} {
  const land = frozenLand(jump);
  const changes = oceanChanges(jump);
  const body = element('div');
  const last = element('button', { type: 'button' }, 'See 2099');
  last.addEventListener('click', () => {
    jump(2099);
  });
  const root = element(
    'details',
    { class: 'ocean-plan plan-metric' },
    element('summary', {}, 'What changes in oceans, snow and ice?'),
    element(
      'p',
      {},
      'September Arctic sea ice area in million km² and global ocean surface pH. Local values unavailable.',
    ),
    body,
    last,
    element(
      'p',
      { class: 'climate-fine' },
      'Model mean and 5th–95th percentiles. These are absolute levels. Lower pH means more acidic water. ',
    ),
    report(
      'https://doi.org/10.5285/98af2184e13e4b91893ab72f301790db',
      'IPCC AR6 SPM.8b–c · Fyfe and colleagues · CC BY 4.0',
    ),
    changes.root,
    land.root,
  );
  return oceanTimeline<View>(root, load, (view, paths, series) => {
    changes.update(view.year, paths);
    land.update(view);
    last.hidden = view.year !== 2100;
    if (!last.hidden) {
      body.textContent = 'Sea ice and pH unavailable in 2100. The series end in 2099.';
    } else if (series) {
      body.replaceChildren(annual(series, view.year, paths));
    } else {
      body.textContent = series === null ? 'Series unavailable.' : 'Loading series…';
    }
  });
}

export function oceanTimeline<T extends Pick<PlaceView, 'year' | 'scenario'>>(
  root: HTMLDetailsElement,
  load: () => Promise<Series>,
  show: (view: T, paths: ScenarioId[], series: Series | null | undefined) => void,
): {
  root: HTMLDetailsElement;
  update(view: T, other: ScenarioId | null): void;
} {
  let view: T | undefined;
  let paths: ScenarioId[] = [];
  let requested = false;
  let series: Series | null | undefined;
  function render() {
    if (!root.open || !view) return;
    show(view, paths, series);
    if (view.year !== 2100 && !requested) {
      requested = true;
      void load().then(save, () => {
        save(null);
      });
    }
  }
  function save(data: Series | null) {
    series = data;
    render();
  }
  root.addEventListener('toggle', render);
  return {
    root,
    update(next, other) {
      view = next;
      paths = other ? [next.scenario, other] : [next.scenario];
      render();
    },
  };
}
