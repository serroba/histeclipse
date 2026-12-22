import { element } from '../../ui/dom';
import { report } from './oceanChanges';
import type { ScenarioId } from '../../data/warmingTypes';
import type { PeriodSample } from './exposure';

interface HeatWindow {
  sample: PeriodSample;
  start: number;
  paths: ScenarioId[];
}

const count = new Intl.NumberFormat('en', { maximumFractionDigits: 0 });

function exposure({ sample, start, paths }: HeatWindow, people: number) {
  return paths.map((id) => {
    const days = sample(id, start)[3]?.[0];
    return element(
      'div',
      {},
      element('small', {}, id),
      element('strong', {}, days === undefined ? 'Unavailable' : count.format(days * people)),
    );
  });
}

export function heatHealth(): {
  root: HTMLDetailsElement;
  update: (period: HeatWindow) => void;
} {
  const people = element(
    'select',
    { 'aria-label': 'Example population' },
    element('option', { value: '1000' }, '1,000 people'),
    element('option', { value: '10000' }, '10,000 people'),
  );
  const result = element('div', { class: 'ocean-values', 'aria-live': 'polite' });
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
    element('label', {}, 'Example population ', people),
    element('p', {}, 'Person-days per year · Heat index ≥35°C'),
    result,
    element(
      'p',
      { class: 'climate-fine' },
      'One person on one hot day counts once. We multiply the median number of heat index days by the group size, assuming everyone is present every day. Try changing the group size.',
    ),
    element(
      'p',
      { class: 'climate-fine' },
      'This threshold helps compare exposure. Personal risk varies. The calculation cannot predict illnesses or deaths.',
    ),
  );
  let current: HeatWindow;
  function update(period: HeatWindow) {
    root.hidden = false;
    current = period;
    result.replaceChildren(...exposure(period, Number(people.value)));
  }
  people.addEventListener('change', () => {
    update(current);
  });
  return { root, update };
}
