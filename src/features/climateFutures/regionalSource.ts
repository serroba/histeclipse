import { ClimateRegionsSchema, RegionalSeriesSchema } from '../../data/climateRegions';
import { CatalogError, getJson, type Fetch } from '../../util/fetchJson';
import type { Regions } from './regional';

/** Keep the same loaders across timeline changes and return visits to a region. */
export function regionalSource(base: string, fetchJson: Fetch): Regions {
  const dir = base + 'data/climate-regions/';
  let pending: ReturnType<Regions> | undefined;
  return () => (pending ??= load());
  async function load() {
    const { regions, source } = await getJson(fetchJson, dir + 'index.json', ClimateRegionsSchema);
    if (new Set(regions.map((r) => r.id)).size !== regions.length) {
      throw new CatalogError('Duplicate Atlas region');
    }
    return regions.map(({ id, name, rings }) => ({
      id,
      name,
      rings,
      async read() {
        const series = await getJson(
          fetchJson,
          dir + 'series/' + id + '.json',
          RegionalSeriesSchema,
        );
        if (series.region !== id || series.source !== source) {
          throw new CatalogError('Unexpected Atlas region or release');
        }
        const keys = new Set<string>();
        for (const row of series.rows) {
          const key = [row.scenario, row.start, row.season].join('/');
          if (keys.has(key)) throw new CatalogError('Duplicate Atlas projection');
          keys.add(key);
          for (const metric of [row.temperature, row.precipitation]) {
            if (!metric) continue;
            const [median, low, high, up, down, n] = metric;
            if (low > median || median > high || up + down > n) {
              throw new CatalogError('Inconsistent Atlas model range or counts');
            }
          }
        }
        return series.rows;
      },
    }));
  }
}
