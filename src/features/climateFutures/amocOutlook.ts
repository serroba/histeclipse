/** A basin-wide outlook. These projections depend on emissions and time, not a grid point. */
import type { ScenarioId } from '../../data/warmingTypes';
import { element } from '../../ui/dom';
import { iceFeedbacks } from './iceFeedbacks';
import { amocRegions } from './amocRegions';
import './amocOutlook.css';
import { pathName } from './pathName';

const CHAPTER = 'https://www.ipcc.ch/report/ar6/wg1/chapter/chapter-9/';
const BASELINE = 'https://www.ipcc.ch/report/ar6/wg1/figures/chapter-4/figure-4-6/';
const POTSDAM =
  'https://www.pik-potsdam.de/en/news/latest-news/possible-north-atlantic-overturning-circulation-shutdown-after-2100-in-high-emission-future/pik_news_view';
const STUDY = 'https://doi.org/10.1088/1748-9326/adfa3b';
const CORRECTION = 'https://doi.org/10.1088/1748-9326/ae09bd';

function source(label: string, href: string): HTMLAnchorElement {
  return element('a', { href, target: '_blank', rel: 'noopener noreferrer' }, label);
}

function scenario(path: ScenarioId, decline: string, range: string) {
  return element(
    'tr',
    {},
    element('th', { scope: 'row' }, ...pathName(path)),
    element('td', {}, element('strong', {}, decline)),
    element('td', {}, range),
  );
}

function projections(): HTMLTableElement {
  return element(
    'table',
    {},
    element('caption', {}, 'Weakening by 2100 compared with ', source('1995–2014', BASELINE)),
    element(
      'thead',
      {},
      element(
        'tr',
        {},
        ...['Emissions', 'Decline', 'Model range'].map((label) =>
          element('th', { scope: 'col' }, label),
        ),
      ),
    ),
    element(
      'tbody',
      {},
      scenario('SSP1-2.6', '24%', '4–46%'),
      scenario('SSP5-8.5', '39%', '17–55%'),
    ),
  );
}

export function amocOutlook(): ReturnType<typeof amocRegions> {
  const { root: regional, update } = amocRegions();
  const root = element(
    'section',
    { class: 'amoc-outlook', 'aria-label': 'AMOC outlook' },
    element(
      'p',
      {},
      'The Atlantic Meridional Overturning Circulation (AMOC) carries heat north. The ',
      source('IPCC', CHAPTER),
      ' finds it very likely to weaken this century under all emissions scenarios.',
    ),
    regional,
    projections(),
    element(
      'p',
      {},
      'The IPCC has low confidence in how much and how quickly flow will weaken. It has medium confidence that abrupt collapse will not occur before 2100.',
    ),
    element(
      'details',
      { class: 'ice-links' },
      element('summary', {}, 'Ice sheets and Atlantic circulation'),
      iceFeedbacks(),
    ),
    element('h3', {}, 'Could deep circulation stop later?'),
    element(
      'p',
      {},
      'Warming and meltwater from Greenland can make surface water less dense, so less of it sinks. As the flow weakens it can carry less salt north, reinforcing the slowdown. No precise warming threshold is established. Recovery could take centuries. ',
      source('IPCC AR6 · Chapter 4', 'https://www.ipcc.ch/report/ar6/wg1/chapter/chapter-4/'),
    ),
    element(
      'p',
      {},
      'A team from the ',
      source('Potsdam Institute for Climate Impact Research', POTSDAM),
      ' and other institutes studied simulations to 2300 or 2500. Deep northern overturning stopped after 2100 in all nine runs with very high emissions and some with lower emissions. Shallow currents continued.',
    ),
    element(
      'p',
      {},
      'These runs cannot establish the odds or date of collapse. They omit extra Greenland meltwater. The published correction covers the share of runs reaching shutdown by 2300, before the longest runs end.',
    ),
    element(
      'p',
      {},
      element('strong', {}, 'Water planners'),
      ' can test whether supplies would hold up through drier summers in northwestern Europe or shifts in tropical rainfall after a collapse.',
    ),
    element('footer', {}, source('2025 study', STUDY), source('Published correction', CORRECTION)),
  );
  return { root, update };
}
