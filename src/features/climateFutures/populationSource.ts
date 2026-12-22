import type { ScenarioId } from '../../data/warmingTypes';
import { HeatPopulationSchema } from '../../data/heatPopulation';
import { CatalogError, getJson, type Fetch } from '../../util/fetchJson';

export type Residents = (id: ScenarioId, start: number, fixed: boolean) => number | null;

async function tile(fetchJson: Fetch, url: string) {
  const response = await fetchJson(url);
  if (!response.ok || !response.body) throw new CatalogError('Population tile unavailable');
  const stream = response.body.pipeThrough(new DecompressionStream('deflate'));
  const bytes = await new Response(stream).arrayBuffer();
  if (bytes.byteLength !== 900 * 15 * 4) throw new CatalogError('Unexpected population tile size');
  return new DataView(bytes);
}

/** Same integer centre as the heat sample, including at the date line. */
export function populationSource(
  base: string,
  fetchJson: Fetch,
): (lat: number, lon: number) => Promise<Residents> {
  const dir = base + 'data/heat-population/';
  const load = () => getJson(fetchJson, dir + 'index.json', HeatPopulationSchema);
  let header: ReturnType<typeof load> | undefined;
  const cache = new Map<string, Promise<DataView>>();
  return async (lat, lon) => {
    const { scenarios, starts } = await (header ??= load());
    const x = lon + 180;
    const y = lat + 90;
    const name = String(Math.floor(y / 30)) + '-' + String(Math.floor(x / 30)) + '.bin';
    const pending = cache.get(name) ?? tile(fetchJson, dir + 'tiles/' + name);
    cache.set(name, pending);
    const bytes = await pending;
    const offset = ((y % 30) * 30 + (x % 30)) * 15;
    return (id, start, fixed) => {
      const path = scenarios.findIndex((s) => s === id);
      const window = starts.findIndex((s) => s === start);
      if (path < 0 || window < 0) return null;
      const count = bytes.getInt32(4 * (offset + path * 5 + (fixed ? 0 : 1 + window)), true);
      return count < 0 ? null : count;
    };
  };
}
