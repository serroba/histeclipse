import type { ScenarioId } from '../../data/warmingTypes';
import { element } from '../../ui/dom';
import { pathName } from './pathName';

function runoff(id: string, season: string) {
  const summer = season === 'Jun–Aug';
  if (['WSB', 'ESB', 'NEU', 'NWN', 'NEN', 'RAR', 'WNA'].includes(id))
    return 'In snow-fed basins, earlier snowmelt shifts flows towards spring and leaves less water for summer (high confidence).';
  if (id === 'TIB')
    return 'The Himalayas and Tibetan Plateau face declining summer runoff as glaciers shrink (medium confidence).';
  if (id === 'WAF') return 'River flows in summer are projected to decline (medium confidence).';
  if (id === 'MED' || id === 'WSAF' || id === 'ESAF')
    return 'The gap between wet and dry months is projected to widen (high confidence).';
  if (id === 'SAM')
    return 'In the Amazon basin, wet and dry months are projected to diverge further (medium confidence).';
  if (id === 'SAS' || id === 'SEA')
    return 'In most monsoon regions the contrast in runoff between wettest and driest months grows by about 3–5% per degree of global warming (medium confidence).';
  return summer
    ? 'June–August runoff assessment unavailable.'
    : 'Seasonal runoff assessment unavailable.';
}

function soils(id: string) {
  const locations: Readonly<Record<string, string>> = {
    MED: 'the Mediterranean',
    WSAF: 'southern Africa',
    ESAF: 'southern Africa',
    WNA: 'south-western North America',
    SWS: 'south-western South America',
    SAU: 'south-western Australia',
  };
  const location = locations[id];
  return location !== undefined
    ? 'More evaporation and plant water loss are projected to dry soils in ' +
        location +
        ' (high confidence).'
    : 'Regional soil moisture outlook unavailable.';
}

function recharge(id: string) {
  const directions: Readonly<Record<string, string>> = {
    MED: 'less in the Mediterranean',
    NEU: 'more in northern Europe',
    NEAF: 'more in East Africa',
    SEAF: 'more in East Africa',
    CNA: 'less in the central US',
    EAS: 'less in eastern China',
    SWS: 'less in southern Chile',
  };
  const result = directions[id];
  return result !== undefined
    ? 'One multi-model study projects ' + result + '. Local aquifers can differ.'
    : 'Regional groundwater recharge outlook unavailable.';
}

function southernEurope(path: ScenarioId, season: string, year: number) {
  if (path !== 'SSP1-2.6' && path !== 'SSP3-7.0') return 'Pathway unavailable in this comparison.';
  if (year < 2071) return 'Choose 2071–2100 for this study.';
  if (path === 'SSP1-2.6') return 'Less runoff in both half-years, especially April–September.';
  if (season === 'Jun–Aug') return 'April–September runoff falls 40–60%.';
  if (season === 'Dec–Feb') return 'October–March runoff falls by over 20%.';
  return 'Runoff falls 40–60% in April–September and over 20% in October–March.';
}

function link(label: string, href: string) {
  return element('a', { href, target: '_blank', rel: 'noopener noreferrer' }, label);
}

function references() {
  return element(
    'p',
    { class: 'climate-fine' },
    'IPCC AR6 · ',
    link('Water cycle', 'https://www.ipcc.ch/report/ar6/wg1/chapter/chapter-8/'),
    ' · ',
    link('Runoff', 'https://www.ipcc.ch/report/ar6/wg1/chapter/chapter-11/'),
    ' · ',
    link('Regions', 'https://www.ipcc.ch/report/ar6/wg1/chapter/chapter-12/'),
    ' · ',
    link('Groundwater', 'https://www.ipcc.ch/report/ar6/wg2/chapter/chapter-4/'),
  );
}

export function waterSupply(jump: (year: number) => void): {
  root: HTMLDetailsElement;
  update: (region: string | undefined, season: string, year: number, paths: ScenarioId[]) => void;
} {
  const context = element('div');
  const estimates = element('div');
  const later = element('button', { type: 'button' }, 'View 2090');
  later.addEventListener('click', () => {
    jump(2090);
  });
  const regional = element(
    'div',
    {},
    element('strong', {}, 'Southern Europe · total runoff'),
    element(
      'p',
      {},
      'Half-year averages for 2071–2100 against 1851–1880. These cover a wider period than the seasonal rainfall above. ',
      link('Cook and colleagues (2020)', 'https://doi.org/10.1029/2019EF001461'),
    ),
    estimates,
    later,
  );
  const root = element(
    'details',
    { class: 'water-supply' },
    element('summary', {}, 'Runoff, soil moisture and groundwater'),
    regional,
    element('strong', {}, 'Regional outlook as the climate warms'),
    element(
      'p',
      { class: 'climate-fine' },
      'These findings span studies and time periods. Values for the exact pin, year and scenario are unavailable.',
    ),
    context,
    element(
      'p',
      {},
      'Recharge is water entering an aquifer. Pumping can still lower water levels. Assessing water stress also requires demand, withdrawals and reservoir operations.',
    ),
    references(),
  );
  return {
    root,
    update(id, season, year, paths) {
      root.hidden = id === undefined;
      regional.hidden = id !== 'MED';
      later.hidden = year >= 2071 || !paths.some((s) => s === 'SSP1-2.6' || s === 'SSP3-7.0');
      estimates.replaceChildren();
      context.replaceChildren();
      if (id === undefined) return;
      if (id === 'MED')
        for (const path of paths)
          estimates.append(
            element(
              'p',
              {},
              element('strong', {}, ...pathName(path), ' · '),
              southernEurope(path, season, year),
            ),
          );
      for (const [label, detail] of [
        ['Runoff', runoff(id, season)],
        ['Soil moisture', soils(id)],
        ['Recharge', recharge(id)],
      ] as const)
        context.append(element('p', {}, element('strong', {}, label + ' · '), detail));
    },
  };
}
