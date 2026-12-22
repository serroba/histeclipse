import { droughtConfidence } from './regionalConfidence';
import { ClimateRegionsSchema } from '../../data/climateRegions';
import { RainDeficitsSchema } from '../../data/rainDeficits';
import { element } from '../../ui/dom';
import { CatalogError, getJson, type Fetch } from '../../util/fetchJson';
import { insideWrapped } from '../../util/polygons';
import { periodComparison, type PeriodSample } from './exposure';

async function read(base: string, fetchJson: Fetch) {
  const [atlas, data] = await Promise.all([
    getJson(fetchJson, base + 'data/climate-regions/index.json', ClimateRegionsSchema),
    getJson(fetchJson, base + 'data/rain-deficits/index.json', RainDeficitsSchema),
  ]);
  if (atlas.source !== data.source) throw new CatalogError('Mismatched Atlas release');
  return (latitude: number, longitude: number) => {
    const area = atlas.regions.find((r) => insideWrapped(r.rings, longitude, latitude));
    if (!area) return null;
    const rows = data.regions[area.id];
    if (!rows) return null;
    const sample: PeriodSample = (scenario, start) => {
      if (scenario === null) return rows[0] ?? [];
      const i = data.scenarios.findIndex((id) => id === scenario);
      const j = data.starts.findIndex((year) => year === start);
      return i < 0 || j < 0 ? [] : (rows[1 + i * data.starts.length + j] ?? []);
    };
    return { site: area.name, sample, assessment: droughtConfidence(area.id) };
  };
}

export function deficitSource(base: string, fetchJson: Fetch): DeficitSource {
  let pending: ReturnType<typeof read> | undefined;
  return async (latitude: number, longitude: number) => {
    pending ??= read(base, fetchJson);
    return (await pending)(latitude, longitude);
  };
}
export type DeficitSource = (
  lat: number,
  lon: number,
) => Promise<{ site: string; sample: PeriodSample; assessment: string } | null>;

function deficitNotes() {
  return element(
    'details',
    {},
    element('summary', {}, 'What counts as a drought here?'),
    element(
      'p',
      { class: 'climate-fine' },
      'We count two or more consecutive months with unusually little precipitation across the region, including snow as water. Each month must fall below its own 1995–2014 20th percentile in that model. This site calculation uses regional land and sea averages. Conditions at your pin can differ.',
    ),
    element(
      'p',
      { class: 'climate-fine' },
      'Duration and shortfall are averages per event. We add up the missing millimetres below the monthly thresholds on a 365-day calendar. Events can cross New Year and stop at the edges of each window. Longer dry spells can merge into fewer events.',
    ),
    element(
      'p',
      { class: 'climate-fine' },
      'Soil moisture drought affects water available to plants. Hydrological drought involves low flows or water stores. Both depend on more than rainfall. The IPCC assesses their regional direction separately. Local counts for these two types are unavailable. ',
      element(
        'a',
        {
          href: 'https://github.com/IPCC-WG1/Atlas/tree/ed29da33d38ae767d19caafd4cde06042cbe00f4/datasets-aggregated-regionally',
          target: '_blank',
          rel: 'noopener noreferrer',
        },
        'IPCC Atlas · CMIP6',
      ),
      ' · ',
      element(
        'a',
        {
          href: 'https://www.ipcc.ch/report/ar6/wg1/chapter/chapter-11/',
          target: '_blank',
          rel: 'noopener noreferrer',
        },
        'IPCC AR6 · Chapter 11',
      ),
    ),
  );
}

export function droughtPanel(jump: (year: number) => void): ReturnType<typeof periodComparison> {
  return periodComparison(jump, {
    title: 'Regional drought · rainfall deficits',
    name: 'Regional rainfall deficits',
    subject: 'Drought',
    className: 'rain-deficits',
    labels: ['Events per decade', 'Months per event', 'Shortfall (mm/event)'],
    firstColumn: 'Metric',
    source: (view) => view.deficits,
    grid: false,
    notes: deficitNotes(),
    caption: 'IPCC Atlas · Two or more unusually dry months in a row. SSP1-1.9 unavailable.',
  });
}
