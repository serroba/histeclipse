import type { ScenarioId } from '../../data/warmingTypes';
import { element } from '../../ui/dom';
import { coordinates } from './coordinates';
import type { CropSample } from './cropSource';
import { report } from './oceanChanges';
import { foodPlan } from './foodPlan';
import type { Replace } from './otherPaths';
import { pathHeads } from './pathName';

const labels = {
  mai: 'Maize',
  ri1: 'Rice · first season',
  soy: 'Soybean',
  swh: 'Spring wheat',
  wwh: 'Winter wheat',
};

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
  const headers = pathHeads(['Water', '1995–2014'], paths);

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

export function cropPlan(
  jump: (year: number) => void,
  compare: () => void,
  replace: Replace,
): ReturnType<typeof foodPlan<CropSample>> {
  const crop = element(
    'select',
    { 'aria-label': 'Crop' },
    ...Object.entries(labels).map(([value, name]) => element('option', { value }, name)),
  );
  return foodPlan<CropSample>(
    {
      title: 'How could crop yields change?',
      className: 'crop-yields',
      subject: 'Crop',
      controls: [crop],
      methods: assumptions(),
      source: (view) => view.crops,
      results: (sample, start, paths) => results(sample, start, crop.value, paths),
    },
    jump,
    compare,
    replace,
  );
}
