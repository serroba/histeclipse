import { populationSource } from './populationSource';
import { HeatExposureSchema } from '../../data/heatExposure';
import { SCENARIOS } from '../../data/warmingTypes';
import { valueAt } from '../../util/arrays';
import { CatalogError, getJson, type Fetch } from '../../util/fetchJson';
import type { Exposure, PeriodSample } from './exposure';

interface Grid {
  side: number;
  limits: readonly number[];
  coverageMetric: number;
}

const periods = 4;

async function tile(fetchJson: Fetch, url: string, plane: number) {
  const response = await fetchJson(url);
  if (!response.ok || !response.body) throw new CatalogError('Climate tile unavailable');
  const stream = response.body.pipeThrough(new DecompressionStream('deflate'));
  const bytes = new Uint8Array(await new Response(stream).arrayBuffer());
  if (bytes.length !== plane * 2) throw new CatalogError('Unexpected climate tile size');
  return bytes;
}

function sampleAt(bytes: Uint8Array, site: number, grid: Grid, plane: number): PeriodSample | null {
  const cells = grid.side * grid.side;
  const metrics = grid.limits.length;
  function value(row: number, metric: number, stat: number) {
    const i = ((row * metrics + metric) * 3 + stat) * cells + site;
    return valueAt(bytes, i) + 256 * valueAt(bytes, i + plane);
  }
  // One historical metric defines the common footprint for all scenarios.
  if (value(0, grid.coverageMetric, 0) === 65535) return null;
  return (scenario, year) => {
    const row =
      scenario === null ? 0 : 1 + SCENARIOS.indexOf(scenario) * periods + (year - 2020) / 20;
    return Array.from({ length: metrics }, (_, metric) => {
      const median = value(row, metric, 0);
      const low = value(row, metric, 1);
      const high = value(row, metric, 2);
      if (low > median || median > high || high > valueAt(grid.limits, metric) * 10) return null;
      return [median / 10, low / 10, high / 10] as const;
    });
  };
}

/** Request the format and one local tile on expansion. Reuse it for every year and pathway. */
export function exposureSource(base: string, fetchJson: Fetch): Exposure {
  const dir = base + 'data/heat-exposure/';
  const read = tileSource(
    dir,
    fetchJson,
    () => getJson(fetchJson, dir + 'index.json', HeatExposureSchema),
    {
      side: 20,
      limits: [366, 366, 366, 366, 366, 366],
      coverageMetric: 4,
    },
  );
  const population = populationSource(base, fetchJson);
  return async (lat, lon) => {
    if (lat === 90) return null;
    const sample = await read(lon + 180, lat + 90);
    return sample && Object.assign(sample, { population: () => population(lat, lon) });
  };
}

/** All layers share the same byte planes and periods, with a layer-specific footprint and units. */
export function tileSource(
  dir: string,
  fetchJson: Fetch,
  header: () => Promise<unknown>,
  grid: Grid,
): (x: number, y: number) => Promise<PeriodSample | null> {
  const { side } = grid;
  const plane = side * side * grid.limits.length * 3 * (1 + SCENARIOS.length * periods);
  const cache = new Map<string, Promise<Uint8Array>>();
  let ready: Promise<unknown> | undefined;
  return async (x, y) => {
    const name = String(Math.floor(y / side)) + '-' + String(Math.floor(x / side)) + '.bin';
    ready ??= header();
    await ready;
    let pending = cache.get(name);
    if (!pending) {
      pending = tile(fetchJson, dir + 'tiles/' + name, plane);
      cache.set(name, pending);
    }
    return sampleAt(await pending, (y % side) * side + (x % side), grid, plane);
  };
}
