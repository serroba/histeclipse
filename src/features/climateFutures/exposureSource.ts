import { HeatExposureSchema } from '../../data/heatExposure';
import { SCENARIOS } from '../../data/warmingTypes';
import { valueAt } from '../../util/arrays';
import { CatalogError, getJson, type Fetch } from '../../util/fetchJson';
import type { Exposure, HeatSample } from './exposure';

const side = 20;
const cells = side * side;
const metrics = 6;
const periods = 4;
const plane = cells * metrics * 3 * (1 + SCENARIOS.length * periods);

async function tile(fetchJson: Fetch, url: string) {
  const response = await fetchJson(url);
  if (!response.ok || !response.body) throw new CatalogError('Heat tile unavailable');
  const stream = response.body.pipeThrough(new DecompressionStream('deflate'));
  const bytes = new Uint8Array(await new Response(stream).arrayBuffer());
  if (bytes.length !== plane * 2) throw new CatalogError('Unexpected heat tile size');
  return bytes;
}

function sampleAt(bytes: Uint8Array, site: number): HeatSample | null {
  function value(row: number, metric: number, stat: number) {
    const i = ((row * metrics + metric) * 3 + stat) * cells + site;
    return valueAt(bytes, i) + 256 * valueAt(bytes, i + plane);
  }
  // The historical event count defines the common footprint for all scenarios.
  if (value(0, 4, 0) === 65535) return null;
  return (scenario, year) => {
    const row =
      scenario === null ? 0 : 1 + SCENARIOS.indexOf(scenario) * periods + (year - 2020) / 20;
    return Array.from({ length: metrics }, (_, metric) => {
      const median = value(row, metric, 0);
      const low = value(row, metric, 1);
      const high = value(row, metric, 2);
      if (low > median || median > high || high > 3660) return null;
      return [median / 10, low / 10, high / 10] as const;
    });
  };
}

/** Request the format and one local tile on expansion. Reuse it for every year and pathway. */
export function exposureSource(base: string, fetchJson: Fetch): Exposure {
  const dir = base + 'data/heat-exposure/';
  const cache = new Map<string, Promise<Uint8Array>>();
  let ready: Promise<unknown> | undefined;
  return async (lat, lon) => {
    if (lat === 90) return null;
    const x = lon + 180;
    const y = lat + 90;
    const name = String(Math.floor(y / side)) + '-' + String(Math.floor(x / side)) + '.bin';
    ready ??= getJson(fetchJson, dir + 'index.json', HeatExposureSchema);
    await ready;
    let pending = cache.get(name);
    if (!pending) {
      pending = tile(fetchJson, dir + 'tiles/' + name);
      cache.set(name, pending);
    }
    return sampleAt(await pending, (y % side) * side + (x % side));
  };
}
