import { valueAt } from '../../util/arrays';
import type { GeoPoint } from '../../core/geo';
import type { ScenarioId } from '../../data/warmingTypes';
import { WatergapSchema } from '../../data/watergap';
import { CatalogError, getJson, type Fetch } from '../../util/fetchJson';

const side = 20;
const plane = side * side * 275;
export interface InlandSample {
  point: GeoPoint;
  seasonal: (
    scenario: ScenarioId | null,
    start: number,
    season: string,
  ) => readonly (number | null)[];
  peaks: (scenario: ScenarioId | null, start: number) => readonly (number | null)[];
  threshold: number | null;
}
export type InlandSource = (point: GeoPoint) => Promise<InlandSample | null>;

async function read(fetchJson: Fetch, url: string) {
  const response = await fetchJson(url);
  if (!response.ok || !response.body) throw new CatalogError('Water tile unavailable');
  const stream = response.body.pipeThrough(new DecompressionStream('deflate'));
  const bytes = new Uint8Array(await new Response(stream).arrayBuffer());
  if (bytes.length !== plane * 2) throw new CatalogError('Water tile size mismatch');
  return bytes;
}

function row(
  paths: readonly string[],
  starts: readonly number[],
  id: ScenarioId | null,
  start: number,
) {
  if (id === null) return 0;
  const p = paths.indexOf(id);
  const t = starts.indexOf(start);
  return p < 0 || t < 0 ? null : 1 + p * starts.length + t;
}

export function inlandSource(base: string, fetchJson: Fetch): InlandSource {
  const dir = base + 'data/watergap/';
  const load = () => getJson(fetchJson, dir + 'index.json', WatergapSchema);
  let pending: ReturnType<typeof load> | undefined;
  const cache = new Map<string, Promise<Uint8Array>>();
  return async ({ latitude, longitude }) => {
    // Nearest sampled centre, wrapping the eastern edge back to 179.75° W.
    const x = Math.floor(longitude + 180.25) % 360;
    const y = Math.floor(89.75 - latitude);
    if (y < 0 || y >= 180) return null;
    const name = String(Math.floor(y / side)) + '-' + String(Math.floor(x / side)) + '.bin';
    const { scenarios, starts, seasons, peakStarts } = await (pending ??= load().catch(
      (error: unknown) => {
        pending = undefined;
        throw error;
      },
    ));
    let tile = cache.get(name);
    if (!tile) {
      tile = read(fetchJson, dir + 'tiles/' + name).catch((error: unknown) => {
        cache.delete(name);
        throw error;
      });
      cache.set(name, tile);
    }
    const bytes = await tile;
    const site = (y % side) * side + (x % side);
    function value(field: number, count = false) {
      const i = field * side * side + site;
      const code = valueAt(bytes, i) + 256 * valueAt(bytes, plane + i);
      if (code === 65535) return null;
      if (count) return code <= 20 ? code : null;
      return Math.sinh((code - 32767) / 1000);
    }
    if (value(0) === null) return null;
    return {
      point: { latitude: 89.25 - y, longitude: x - 179.75 },
      seasonal(id, start, season) {
        const index = row(scenarios, starts, id, start);
        const which = seasons.findIndex((s) => s === season);
        if (index === null || which < 0) return [];
        return Array.from({ length: 4 }, (_, i) => value(20 * index + 4 * which + i));
      },
      threshold: value(260),
      peaks(id, start) {
        const index = row(scenarios, peakStarts, id, start);
        if (index === null) return [];
        return [value(261 + 2 * index), value(262 + 2 * index, true)];
      },
    };
  };
}
