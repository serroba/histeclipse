import { element } from '../../ui/dom';
import { heatReading, type HeatView } from './readings';

export function heatOutlook(): { root: HTMLElement; update(view: HeatView): void } {
  const value = element('strong');
  const note = element('summary');
  const root = element(
    'div',
    { class: 'plan-metric heat-outlook' },
    element('p', {}, 'Hottest day · 2.5° grid', value),
    element(
      'details',
      {},
      note,
      element(
        'p',
        { class: 'climate-fine' },
        'Change in the highest daytime temperature of the year vs 1850–1900. Model median for the surrounding 2.5° cell. This figure provides maps at 1.5°C, 2°C and 4°C of global warming. ',
        element(
          'a',
          {
            href: 'https://doi.org/10.5285/3f415b44b4334725bfcc572c9246aa60',
            target: '_blank',
            rel: 'noopener noreferrer',
          },
          'IPCC AR6 Figure 11.11',
        ),
      ),
    ),
  );
  return {
    root,
    update(view) {
      const sample = heatReading(view);
      value.textContent = sample.value;
      note.textContent = sample.note;
    },
  };
}
