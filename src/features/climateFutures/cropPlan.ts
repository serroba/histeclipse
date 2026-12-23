import type { ScenarioId } from '../../data/warmingTypes';
import { element } from '../../ui/dom';
import { coordinates } from './coordinates';
import type { CropSample } from './cropSource';
import { report } from './oceanChanges';
import type { PlaceView } from './readings';

type View = Pick<PlaceView, 'crops' | 'point' | 'scenario' | 'year'>;
const labels = {
  mai: 'Maize',
  ri1: 'Rice · first season',
  soy: 'Soybean',
  swh: 'Spring wheat',
  wwh: 'Winter wheat',
};
const periods = [2020, 2040, 2060, 2080];

function assumptions() {
  return element(
    'details',
    {},
    element('summary', {}, 'Land use, irrigation and adaptation'),
    element(
      'p',
      {},
      'A yield shows what might grow in this cell. It does not tell us which land is farmed or how much food people produce.',
    ),
    element(
      'p',
      {},
      'Rainfed crops rely on rainfall. Irrigated crops can have different planting dates. Local water limits may make full irrigation impractical.',
    ),
    element(
      'p',
      {},
      'CO₂ changes with the pathway. Management stays at 2015 settings. Farmers could change varieties, planting dates or fertiliser use. These runs leave out that adaptation.',
    ),
    element(
      'p',
      {},
      'One crop model (pDSSAT) driven by GFDL-ESM4. Other models may differ. Seasons can cross calendar years. ',
      report('https://doi.org/10.48364/ISIMIP.723340', 'ISIMIP3b data'),
      ' · ',
      report('https://doi.org/10.1038/s43016-021-00400-y', 'Methods'),
      ' · ',
      report('https://www.ipcc.ch/report/ar6/wg2/chapter/chapter-5/', 'IPCC food assessment'),
    ),
  );
}

function table(data: CropSample, crop: string, start: number, paths: ScenarioId[]) {
  const headers = ['Water', '1995–2014', ...paths].map((text) =>
    element('th', { scope: 'col' }, text),
  );

  const rows = [false, true].map((irrigated) => {
    const base = data.yieldAt(crop, irrigated, null, 1995);
    const cells = [null, ...paths].map((path) => {
      const value = path ? data.yieldAt(crop, irrigated, path, start) : base;
      if (value === null) return element('td', { 'aria-label': 'Unavailable' }, '—');

      const cell = element('td', {}, element('strong', {}, value.toFixed(2)));
      if (path && base !== null) {
        const change = value - base;
        cell.append(element('small', {}, (change > 0 ? '+' : '') + change.toFixed(2)));
      }
      return cell;
    });
    return element(
      'tr',
      {},
      element('th', { scope: 'row' }, irrigated ? 'Fully irrigated' : 'Rainfed'),
      ...cells,
    );
  });
  if (!rows.some((row) => row.querySelector('strong')))
    return element(
      'p',
      {},
      'No complete yield series here for this crop and selection. Try another crop or pin.',
    );
  return element(
    'div',
    {},
    element(
      'table',
      { 'aria-label': 'Crop yields' },
      element('thead', {}, element('tr', {}, ...headers)),
      element('tbody', {}, ...rows),
    ),
    element(
      'p',
      { class: 'climate-fine' },
      'Smaller numbers show change from 1995–2014 under the same water supply. A dash means unavailable.',
    ),
  );
}

function results(sample: CropSample, start: number, crop: string, paths: ScenarioId[]) {
  return element(
    'div',
    {},
    element(
      'p',
      {},
      element('b', {}, String(start) + '–' + String(start + 19)),
      ' · 0.5° cell at ' + coordinates(sample.point.latitude, sample.point.longitude),
    ),
    element(
      'p',
      { class: 'climate-fine' },
      'Dry tonnes per hectare, averaged over 20 growing seasons in one model pair. Full irrigation assumes enough water.',
    ),
    table(sample, crop, start, paths),
  );
}

function layout(jump: (year: number) => void, compare: () => void) {
  const crop = element(
    'select',
    { 'aria-label': 'Crop' },
    ...Object.entries(labels).map(([value, name]) => element('option', { value }, name)),
  );
  const choices = periods.map((start) => {
    const button = element('button', { type: 'button' }, String(start + 10));
    button.onclick = () => {
      jump(start + 10);
    };
    return button;
  });
  const body = element('div', { 'aria-live': 'polite' });
  const switchPaths = element('button', { type: 'button' }, 'Compare SSP1-2.6 and SSP5-8.5');
  switchPaths.onclick = compare;
  const missing = element('p');
  const root = element(
    'details',
    { class: 'period-comparison plan-metric crop-yields' },
    element('summary', {}, 'Crop yields'),
    crop,
    element('div', { class: 'climate-row' }, ...choices),
    missing,
    switchPaths,
    body,
    assumptions(),
  );
  return { root, crop, choices, missing, switchPaths, body };
}

export function cropPlan(
  jump: (year: number) => void,
  compare: () => void,
): {
  root: HTMLDetailsElement;
  update: (view: View, second: ScenarioId | null) => void;
} {
  const { root, crop, choices, missing, switchPaths, body } = layout(jump, compare);
  let view: View | undefined;
  let paths: ScenarioId[] = [];
  let active: View | undefined;
  let sample: CropSample | undefined;
  let failed = false;
  function render() {
    if (!root.open || !view?.crops) return;
    const next = view;
    const start = periods.find((p) => next.year >= p && next.year < p + 20);
    choices.forEach((b, i) => {
      b.setAttribute('aria-pressed', String(periods[i] === start));
    });
    const gaps = paths.filter((id) => id !== 'SSP1-2.6' && id !== 'SSP5-8.5');
    switchPaths.hidden = !gaps.length;
    missing.hidden = !gaps.length;
    missing.textContent = gaps.length ? 'Unavailable for ' + gaps.join(' and ') + '.' : '';
    if (start === undefined) {
      body.textContent = 'Choose a year from 2020 to 2099.';
      return;
    }
    if (
      active?.crops !== view.crops ||
      active.point.latitude !== view.point.latitude ||
      active.point.longitude !== view.point.longitude
    ) {
      active = next;
      sample = undefined;
      failed = false;
      void view.crops(view.point).then(
        (data) => {
          if (active === next) {
            sample = data;
            render();
          }
        },
        () => {
          if (active === next) {
            failed = true;
            render();
          }
        },
      );
    }
    if (!sample) {
      body.textContent = failed
        ? 'Crop data unavailable. Reopen to retry.'
        : 'Loading crop yields…';
      return;
    }
    body.replaceChildren(results(sample, start, crop.value, paths));
  }
  crop.onchange = render;
  root.addEventListener('toggle', () => {
    if (failed) active = undefined;
    render();
  });
  return {
    root,
    update(next, second) {
      view = next;
      paths = second ? [next.scenario, second] : [next.scenario];
      root.hidden = !next.crops;
      render();
    },
  };
}
