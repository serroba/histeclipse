import { element } from '../../ui/dom';
import { report } from './oceanChanges';

// Regional means in Ben-Yami and colleagues (2024), rounded to whole percent.
// Atlas references point to study areas, never to the value at a grid cell.
const amazon =
  'Amazon study areas · +5% in the north and +44% in the south. Earlier studies disagree on the rainfall response.';
const monsoon: Readonly<Record<string, string>> = {
  WAF: 'West African monsoon region · −29%',
  SAS: 'Indian summer monsoon region · −19%',
  EAS: 'East Asian summer monsoon region · −4%',
  SAM: amazon,
  NSA: amazon,
};

function consequence(id: string) {
  if (['NEU', 'WCE', 'MED', 'EEU'].includes(id))
    return 'Parts of Europe could become drier. Test how water supplies cope with prolonged dry periods.';
  if (['WAF', 'SAS', 'EAS', 'SEA'].includes(id))
    return 'African and Asian monsoons could weaken. Test whether planting dates still work with a shorter rainy season.';
  if (['SAM', 'NSA', 'NAU'].includes(id))
    return 'Southern Hemisphere monsoons could strengthen. Test how drainage handles a wetter rainy season.';
  return 'No regional assessment here for this stress test.';
}

export function collapseTest(): {
  root: HTMLDetailsElement;
  update: (id: string | undefined) => void;
} {
  const local = element('p');
  const amount = element('strong');
  const experiment = element(
    'div',
    {},
    element('p', {}, 'Potsdam study · annual rainfall change'),
    amount,
    element(
      'small',
      {},
      'Researchers added freshwater to the North Atlantic. In four selected models, weak flow persisted after the addition stopped. The percentages compare averages over 80 simulated years with pre-industrial controls. Study areas differ from Atlas regions. ',
      report('https://doi.org/10.1029/2023EF003959', 'Ben-Yami and colleagues (2024)'),
    ),
  );
  const root = element(
    'details',
    { class: 'amoc-collapse' },
    element('summary', {}, 'What if deep overturning collapsed?'),
    element('strong', {}, 'Stress test · no date or probability'),
    element(
      'p',
      {},
      'The tropical rain belt could move south. ',
      report('https://www.ipcc.ch/report/ar6/wg1/chapter/chapter-8/', 'IPCC AR6 §8.6'),
    ),
    local,
    experiment,
  );
  return {
    root,
    update(id) {
      local.textContent = id !== undefined ? consequence(id) : '';
      const study = id === undefined ? undefined : monsoon[id];
      experiment.hidden = study === undefined;
      amount.textContent = study ?? '';
    },
  };
}
