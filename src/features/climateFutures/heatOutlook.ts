import { coordinates } from './coordinates';
import { hottestCell } from './hottestDays';
import { element } from '../../ui/dom';
import { heatReading, type HeatView } from './readings';

export function hottestDayMethod(): { root: HTMLElement; update(view: HeatView): void } {
  const centre = element('span');
  const root = element(
    'p',
    { class: 'climate-fine' },
    centre,
    ' The model median shows how much the year’s highest daytime temperature changes from 1850–1900. The IPCC maps cover 1.5°C, 2°C and 4°C of global warming. No estimate is available at 3°C in this series. ',
    element(
      'a',
      {
        href: 'https://doi.org/10.5285/3f415b44b4334725bfcc572c9246aa60',
        target: '_blank',
        rel: 'noopener noreferrer',
      },
      'IPCC AR6 Figure 11.11',
    ),
  );
  return {
    root,
    update({ point }) {
      const { lat, lon } = hottestCell(point);
      centre.textContent = 'Hottest day · 2.5° cell centred at ' + coordinates(lat, lon) + '.';
    },
  };
}

export function heatOutlook(): { root: HTMLElement; update(view: HeatView): void } {
  const method = hottestDayMethod();
  const value = element('strong');
  const note = element('summary');
  const root = element(
    'div',
    { class: 'plan-metric heat-outlook' },
    element('p', {}, 'Hottest day · 2.5° grid', value),
    element('details', {}, note, method.root),
  );
  return {
    root,
    update(view) {
      method.update(view);
      const sample = heatReading(view);
      value.textContent = sample.value;
      note.textContent = sample.note;
    },
  };
}
