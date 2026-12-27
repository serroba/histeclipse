import type { ScenarioId } from '../../data/warmingTypes';
import { element } from '../../ui/dom';
import { pathName } from './pathName';

// AR6 WGI §9.6.4.2. Network medians, not station lookups.
function frequency(scenario: ScenarioId, year: number) {
  if (scenario === 'SSP1-1.9' || scenario === 'SSP3-7.0') return 'Pathway unavailable.';
  if (year !== 2050 && year !== 2100) return 'Choose 2050 or 2100.';
  const factors = {
    'SSP1-2.6': [19, 163],
    'SSP2-4.5': [22, 325],
    'SSP5-8.5': [30, 532],
  } as const;
  const factor = factors[scenario][year === 2050 ? 0 : 1];
  const rate =
    factor < 100
      ? 'about once every ' + String(Math.round(100 / factor)) + ' years'
      : (factor / 100).toFixed(1) + ' times per year';
  return String(factor) + '× · ' + rate;
}

export function coastFrequency(): {
  root: HTMLElement;
  update: (year: number, scenarios: ScenarioId[]) => void;
} {
  const rows = element('dl');
  const heading = element('strong');
  const root = element(
    'div',
    { class: 'coast-frequency' },
    heading,
    element('p', {}, 'How often could the historical 100-year water level be exceeded?'),
    rows,
    element(
      'p',
      { class: 'climate-fine' },
      'Median frequency across 634 gauges worldwide relative to 1995–2014 (medium confidence). These are average rates. Events can cluster. Flood frequency at your pin is unavailable.',
    ),
    element(
      'details',
      {},
      element('summary', {}, 'How water height and frequency differ'),
      element(
        'p',
        {},
        'At each gauge the historical threshold had a 1% annual chance of being exceeded. Holding tides and storm surges fixed, each centimetre of relative sea-level rise also lifts the 100-year still water level by one centimetre. The old threshold becomes easier to cross.',
      ),
      element(
        'p',
        {},
        'Heights are changes from local mean sea level in 1995–2014. There is no conversion to a land elevation datum. Wave run-up, terrain and flood defences are excluded. ',
        element(
          'a',
          {
            href: 'https://www.ipcc.ch/report/ar6/wg1/chapter/chapter-9/',
            target: '_blank',
            rel: 'noopener noreferrer',
          },
          'IPCC AR6 · §9.6.4.2',
        ),
      ),
    ),
  );
  return {
    root,
    update(year, scenarios) {
      heading.textContent = 'Worldwide tide gauges · ' + String(year);
      rows.replaceChildren(
        ...scenarios.flatMap((id) => [
          element('dt', {}, ...pathName(id)),
          element('dd', {}, frequency(id, year)),
        ]),
      );
    },
  };
}
