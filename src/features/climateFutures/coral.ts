import { element } from '../../ui/dom';
import { report } from './oceanChanges';

const levels = [
  { warming: '1.5°C', decline: '70–90%', confidence: 'high' },
  { warming: '2°C', decline: 'More than 99%', confidence: 'very high' },
] as const;

function reefLoss() {
  const result = element('p', { 'aria-live': 'polite' });
  const buttons = levels.map((level) => {
    const button = element('button', { class: 'climate-pick', type: 'button' }, level.warming);
    button.addEventListener('click', () => {
      select(level);
    });
    return button;
  });
  function select(level: (typeof levels)[number]) {
    buttons.forEach((button, i) => {
      button.setAttribute('aria-pressed', String(levels[i] === level));
    });
    result.replaceChildren(
      element('b', {}, level.decline + ' further decline'),
      ' in tropical reefs worldwide at ' +
        level.warming +
        ' (' +
        level.confidence +
        ' confidence).',
    );
  }
  select(levels[0]);
  return element(
    'div',
    {},
    element(
      'p',
      {},
      report('https://www.ipcc.ch/sr15/chapter/spm/', 'IPCC assessment'),
      ' · Global warming above 1850–1900',
    ),
    element(
      'div',
      { class: 'climate-row', role: 'group', 'aria-label': 'Reef warming comparison' },
      ...buttons,
    ),
    result,
    element(
      'p',
      { class: 'climate-fine' },
      'Relative to reefs remaining at the 2018 assessment. The selected year and pathways stay fixed. Local reef loss and bleaching dates are unavailable.',
    ),
  );
}

export function coral(...ocean: HTMLElement[]): HTMLDetailsElement {
  return element(
    'details',
    { class: 'plan-metric coral' },
    element('summary', {}, 'Tropical coral reefs'),
    reefLoss(),
    element(
      'p',
      {},
      element('b', {}, 'Bleaching. '),
      'During a marine heatwave, corals can lose the algae that give them colour and food. They may recover as the water cools. Repeated heat can kill them before the reef rebuilds.',
    ),
    ...ocean,
    element(
      'p',
      {},
      'At 100 reef sites, the median gap between severe bleaching events fell to six years by the end of the ',
      report('https://doi.org/10.1126/science.aan8048', '1980–2016 study'),
      '.',
    ),
    element(
      'p',
      {},
      'The ',
      report(
        'https://www.pik-potsdam.de/en/output/infodesk/tipping-elements/tipping-elements',
        'Potsdam Institute',
      ),
      ' suggests widespread die-off could take about a decade once triggered. The proposed trigger of 1–2°C global warming is uncertain.',
    ),
    element(
      'p',
      {},
      'Some reefs may shift irreversibly to algae-dominated habitats. As reef structures erode, fish lose shelter and coasts lose protection from waves. ',
      report('https://www.ipcc.ch/report/ar6/wg2/chapter/chapter-3/', 'IPCC ocean impacts'),
    ),
    element(
      'details',
      {},
      element('summary', {}, 'How certain are the percentages?'),
      element(
        'p',
        {},
        'Two studies modelled where repeated heat puts reefs at risk of lasting damage. The percentages give no odds of a particular reef dying. A later review found that other models can project smaller losses.',
      ),
      report('https://doi.org/10.1038/nclimate1674', 'Frieler'),
      ' · ',
      report('https://doi.org/10.5194/esd-7-327-2016', 'Schleussner'),
      ' · ',
      report('https://doi.org/10.5194/esd-7-327-2016-corrigendum', 'Corrected reef label'),
      ' · ',
      report('https://doi.org/10.1038/s41467-024-46255-2', '2024 review'),
    ),
  );
}
