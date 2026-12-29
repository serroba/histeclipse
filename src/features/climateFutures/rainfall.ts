import { RainExtremesSchema } from '../../data/rainExtremes';
import { element } from '../../ui/dom';
import { getJson, type Fetch } from '../../util/fetchJson';
import { periodComparison, type Exposure } from './exposure';
import { tileSource } from './exposureSource';

export function rainfallSource(base: string, fetchJson: Fetch): Exposure {
  const dir = base + 'data/rain-extremes/';
  const read = tileSource(
    dir,
    fetchJson,
    () => getJson(fetchJson, dir + 'index.json', RainExtremesSchema),
    {
      side: 20,
      limits: [6553, 6553, 366, 366],
      coverageMetric: 0,
    },
  );
  return async (lat, lon) => (lat === 90 ? null : read(lon + 180, lat + 90));
}

function notes() {
  return element(
    'details',
    {},
    element('summary', {}, 'How can downpours and dry spells both increase?'),
    element(
      'p',
      { class: 'climate-fine' },
      'More rain can fall in short bursts with longer gaps between them. We average each year’s wettest day, wettest five consecutive days, count of days with at least 20 mm, and longest run below 1 mm per day. The dry-day count resets each year. Precipitation includes snow as water. ',
      element(
        'a',
        {
          href: 'https://doi.org/10.57966/b54h-7s87',
          target: '_blank',
          rel: 'noopener noreferrer',
        },
        'World Bank · CMIP6',
      ),
    ),
    element(
      'p',
      { class: 'climate-fine' },
      'A 1-in-10-year event has a 10% chance in any given year. If that chance doubles, its return period falls to five years. It can still happen twice in a row. These averages cannot tell us the return period at your pin.',
    ),
    element(
      'p',
      { class: 'climate-fine' },
      'Across land at 2°C global warming, the IPCC projects about 1.7 such heavy rainfall events per decade, compared with one in 1850–1900. ',
      element(
        'a',
        {
          href: 'https://www.ipcc.ch/report/ar6/wg1/downloads/report/IPCC_AR6_WGI_SPM.pdf#page=18',
          target: '_blank',
          rel: 'noopener noreferrer',
        },
        'IPCC AR6 · Figure SPM.6',
      ),
    ),
  );
}

export function rainfallPanel(jump: (year: number) => void): ReturnType<typeof periodComparison> {
  return periodComparison(jump, {
    title: 'More downpours or longer dry spells?',
    name: 'Rainfall extremes',
    subject: 'Rainfall',
    className: 'rain-extremes',
    labels: ['Wettest day (mm)', 'Wettest 5 days (mm)', 'Days ≥20 mm', 'Longest dry spell (days)'],
    firstColumn: 'Per year',
    source: (view) => view.rainfall,
    grid: true,
    notes: notes(),
    caption:
      '20-year averages. Dry days have less than 1 mm. One sample per degree from a 0.25° grid.',
  });
}
