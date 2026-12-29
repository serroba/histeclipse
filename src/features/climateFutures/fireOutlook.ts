import { fireConfidence } from './regionalConfidence';
import { ClimateRegionsSchema } from '../../data/climateRegions';
import { FireWeatherSchema } from '../../data/fireWeather';
import { SCENARIOS } from '../../data/warmingTypes';
import { element } from '../../ui/dom';
import { getJson, type Fetch } from '../../util/fetchJson';
import { insideWrapped } from '../../util/polygons';
import { coordinates } from './coordinates';
import { periodComparison, type PeriodSample } from './exposure';
import { tileSource } from './exposureSource';
import { hottestCell } from './hottestDays';

export type FireSource = (
  latitude: number,
  longitude: number,
) => Promise<{ site: string; sample: PeriodSample; assessment: string; counts: string } | null>;

export function fireSource(base: string, fetchJson: Fetch): FireSource {
  const dir = base + 'data/fire-weather/';
  const meta = () => getJson(fetchJson, dir + 'index.json', FireWeatherSchema);
  const areas = () =>
    getJson(fetchJson, base + 'data/climate-regions/index.json', ClimateRegionsSchema).catch(
      () => null,
    );
  let header: ReturnType<typeof meta> | undefined;
  let atlas: ReturnType<typeof areas> | undefined;
  const getHeader = () => (header ??= meta());
  const read = tileSource(dir, fetchJson, getHeader, {
    side: 12,
    limits: [366, 366],
    coverageMetric: 0,
  });
  return async (latitude, longitude) => {
    const { lat, lon, x, y } = hottestCell({ latitude, longitude });
    const sample = await read(x, y);
    if (!sample) return null;
    const area = await (atlas ??= areas());
    const region = area?.regions.find((r) => insideWrapped(r.rings, longitude, latitude));
    const { models } = await getHeader();
    const counts = SCENARIOS.map((id, i) => id + ' ' + String(models[i + 1])).join(', ');
    return {
      site: '2.5° cell · ' + coordinates(lat, lon),
      sample,
      assessment: (region ? region.name + ' · ' : '') + fireConfidence(region?.id ?? ''),
      counts: 'ETH model counts · historical ' + String(models[0]) + ', ' + counts + '.',
    };
  };
}

function notes() {
  return element(
    'details',
    {},
    element('summary', {}, 'What makes a fire-weather day?'),
    element(
      'p',
      { class: 'climate-fine' },
      'The Canadian Fire Weather Index combines heat, humidity, wind and rain. These conditions can help a fire spread. Ignition, fuel and land management also shape whether a fire starts and how much burns.',
    ),
    element(
      'p',
      { class: 'climate-fine' },
      'Extreme days exceed the local 95th percentile. Season length counts days above the midpoint of the local minimum and maximum. They can fall anywhere in the year, including across New Year. The two thresholds are independent, so a season can count fewer days than the extreme total.',
    ),
    element(
      'p',
      { class: 'climate-fine' },
      'ETH uses each model’s 1850–1899 thresholds. We compare average annual counts in each model’s own calendar with 1995–2014. One run per model, using daily mean humidity. Cells need a land sample and may include sea or desert. IPCC confidence describes the broader region, independently of these model counts. ',
      element(
        'a',
        {
          href: 'https://doi.org/10.3929/ethz-b-000583391',
          target: '_blank',
          rel: 'noopener noreferrer',
        },
        'ETH Zürich · CMIP6',
      ),
      ' · ',
      element(
        'a',
        {
          href: 'https://www.ipcc.ch/report/ar6/wg1/chapter/chapter-12/',
          target: '_blank',
          rel: 'noopener noreferrer',
        },
        'IPCC AR6 · Chapter 12',
      ),
    ),
  );
}

export function firePanel(jump: (year: number) => void): ReturnType<typeof periodComparison> {
  return periodComparison(jump, {
    title: 'How long could fire season last?',
    name: 'Fire weather',
    subject: 'Fire weather',
    className: 'fire-weather',
    labels: ['Extreme days', 'Season length (days)'],
    firstColumn: 'Per year',
    source: (view) => view.fire,
    grid: false,
    notes: notes(),
    caption: 'Weather conducive to fire. Season days can be scattered through the year.',
  });
}
