import { element } from '../../ui/dom';
import type { SeaLevels } from './seaLevel';

/** The upper end of the low-confidence projection is a stress test. Never
 * fold this value into the likely range used for the standard projections. */
export function iceStress(data: SeaLevels, year: number): number | null {
  const curve = data.index.curves.find(
    (row) => row.scenario === 'SSP5-8.5' && row.confidence === 'low',
  );
  if (!curve) return null;
  return curve.values[data.index.quantiles.indexOf(0.83)]?.[curve.years.indexOf(year)] ?? null;
}

export function iceStory(): { root: HTMLDetailsElement; update(data: SeaLevels): void } {
  const values = element('div', { class: 'horizon-stress' });
  const root = element(
    'details',
    {},
    element('summary', {}, 'What if ice sheets lose mass faster?'),
    element(
      'p',
      { class: 'climate-fine' },
      'SSP5-8.5 only · Global rise from 1995–2014. The upper figures below include deeply uncertain ice-sheet processes. Use them to test plans against a high-impact outcome outside the assessed likely range.',
    ),
    values,
    element(
      'p',
      { class: 'climate-fine' },
      'These are the 83rd percentiles of a separate low-confidence projection. The chance of reaching these levels is uncertain. ',
      element(
        'a',
        {
          href: 'https://www.ipcc.ch/report/ar6/wg1/chapter/chapter-9/',
          target: '_blank',
          rel: 'noopener noreferrer',
        },
        'IPCC AR6 · Chapter 9',
      ),
    ),
  );
  let shown: SeaLevels | undefined;
  return {
    root,
    update(data: SeaLevels) {
      if (shown === data) return;
      shown = data;
      values.replaceChildren(
        ...[2050, 2100, 2150].map((year) => {
          const metres = iceStress(data, year);
          return element(
            'div',
            {},
            String(year),
            element('strong', {}, metres === null ? 'Unavailable' : metres.toFixed(2) + ' m'),
          );
        }),
      );
    },
  };
}
