import type { GeoPoint } from '../../core/geo';
import type { WarmingLevel } from '../../data/warmingTypes';
import { element } from '../../ui/dom';
import { hottestDayAt, type HottestDays } from './hottestDays';

interface View {
  point: GeoPoint;
  level: WarmingLevel | null;
  fields: { heat: HottestDays | null; heatFailed: boolean };
}

export function heatOutlook(): { root: HTMLElement; update(view: View): void } {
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
    update({ fields, level, point }) {
      const data = fields.heat;
      if (!data || level === null) {
        value.textContent = '—';
        note.textContent =
          level === null ? 'Before first level' : fields.heatFailed ? 'Unavailable' : 'Loading…';
        return;
      }
      if (level === 3) {
        value.textContent = 'No 3°C map here';
        const at = (n: number) => hottestDayAt(data, n, point)?.change ?? '—';
        note.textContent = 'At 2°C global ' + at(2) + ' · At 4°C global ' + at(4);
        return;
      }
      const result = hottestDayAt(data, level, point);
      value.textContent = result?.change ?? '—';
      note.textContent = result?.agreement ?? 'No data here';
    },
  };
}
