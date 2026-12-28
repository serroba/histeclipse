import { element } from '../../ui/dom';
import { report } from './oceanChanges';
import type { ScenarioId } from '../../data/warmingTypes';
import type { HeatSample } from './exposure';
import type { Residents } from './populationSource';
import { pathName } from './pathName';

interface HeatWindow {
  sample: HeatSample;
  start: number;
  paths: ScenarioId[];
}

const count = new Intl.NumberFormat('en', {
  notation: 'compact',
  maximumSignificantDigits: 3,
});

function exposure(
  { sample, start, paths }: HeatWindow,
  mode: string,
  read: Residents | null | undefined,
) {
  return paths.map((id) => {
    const days = sample(id, start)[3]?.[0];
    const examples = mode === '1000' || mode === '10000';
    const people = examples ? Number(mode) : read?.(id, start, mode === 'fixed');
    const label =
      people === null || people === undefined
        ? read === undefined
          ? 'Loading…'
          : 'Unavailable'
        : count.format(people) + ' residents';
    return element(
      'div',
      {},
      element('small', {}, ...pathName(id)),
      element('span', { class: 'population-count' }, label),
      element(
        'strong',
        {},
        people === null || people === undefined || days === undefined
          ? '—'
          : count.format(days * people) + ' person-days',
      ),
    );
  });
}

export function heatHealth(): {
  root: HTMLDetailsElement;
  update: (period: HeatWindow) => void;
} {
  const people = element(
    'select',
    { 'aria-label': 'Population assumption' },
    element('option', { value: 'projected' }, 'Projected'),
    element('option', { value: 'fixed' }, 'Fixed at 2020'),
    element('option', { value: '1000' }, 'Example · 1,000'),
    element('option', { value: '10000' }, 'Example · 10,000'),
  );
  const periodLabel = element('p', { class: 'climate-fine' });
  const result = element('div', {
    class: 'ocean-values',
    'aria-live': 'polite',
  });
  const root = element(
    'details',
    { class: 'heat-health' },
    element('summary', {}, 'Health and population exposure'),
    element(
      'p',
      {},
      'High humidity makes it harder to cool down by sweating. Older adults and people working outdoors can be especially vulnerable. Access to cooling matters. ',
      report('https://www.ipcc.ch/report/ar6/wg2/chapter/chapter-7/', 'IPCC health assessment'),
    ),
    element('label', {}, 'Population ', people),
    periodLabel,
    result,
    element(
      'p',
      { class: 'climate-fine' },
      'We multiply median heat index days by residents in the 1° area around the sample. One person on one hot day counts once. Everyone is assumed present daily. Illnesses and deaths cannot be inferred.',
    ),
    element(
      'p',
      { class: 'climate-fine' },
      'Compare average residents over the heat period with the same pathway’s 2020 population. The area can cross city or national boundaries. ',
      report('https://doi.org/10.48364/ISIMIP.261553', 'ISIMIP3b'),
      ' covers SSP1-2.6, SSP3-7.0 and SSP5-8.5. Try an example for gaps. A dash means unavailable.',
    ),
  );
  let current: HeatWindow | undefined;
  let pending: HeatSample | undefined;
  let residents: Residents | null | undefined;
  function render() {
    if (!root.open || !current) return;
    const { sample } = current;
    if (pending !== sample) {
      pending = sample;
      residents = undefined;
      const save = (data: Residents | null) => {
        if (pending !== sample) return;
        residents = data;
        render();
      };
      if (sample.population)
        void sample.population().then(save, () => {
          save(null);
        });
      else residents = null;
    }
    periodLabel.textContent =
      String(current.start) + '–' + String(current.start + 19) + ' · Per year at heat index ≥35°C';
    result.replaceChildren(...exposure(current, people.value, residents));
  }
  people.addEventListener('change', render);
  root.addEventListener('toggle', render);
  return {
    root,
    update(period) {
      root.hidden = false;
      current = period;
      render();
    },
  };
}
