import type { GeoPoint } from '../../core/geo';
import { CropYieldsSchema } from '../../data/cropYields';
import type { ScenarioId } from '../../data/warmingTypes';
import { CatalogError, getJson, type Fetch } from '../../util/fetchJson';

const side = 20;
const cells = side * side;
export interface CropSample {
  point: GeoPoint;
  yieldAt: (
    crop: string,
    irrigated: boolean,
    path: ScenarioId | null,
    start: number,
  ) => number | null;
}
export type CropSource = (point: GeoPoint) => Promise<CropSample>;

async function tile(fetchJson: Fetch, url: string) {
  const response = await fetchJson(url);
  if (!response.ok || !response.body) throw new CatalogError('Crop tile unavailable');
  const stream = response.body.pipeThrough(new DecompressionStream('deflate'));
  const data = await new Response(stream).arrayBuffer();
  if (data.byteLength !== cells * 90 * 2) throw new CatalogError('Crop tile size mismatch');
  return new DataView(data);
}

export function cropSource(base: string, fetchJson: Fetch): CropSource {
  const dir = base + 'data/crop-yields/';
  const load = () => getJson(fetchJson, dir + 'index.json', CropYieldsSchema);
  let index: ReturnType<typeof load> | undefined;
  const cache = new Map<string, Promise<DataView>>();
  return async ({ latitude, longitude }) => {
    const x = Math.floor((longitude + 180) * 2) % 720;
    const y = Math.min(359, Math.floor((90 - latitude) * 2));
    const url =
      dir + 'tiles/' + String(Math.floor(y / side)) + '-' + String(Math.floor(x / side)) + '.bin';
    const { crops, scenarios, starts } = await (index ??= load().catch((error: unknown) => {
      index = undefined;
      throw error;
    }));
    let pending = cache.get(url);
    if (!pending) {
      pending = tile(fetchJson, url).catch((error: unknown) => {
        cache.delete(url);
        throw error;
      });
      cache.set(url, pending);
    }
    const bytes = await pending;
    const site = (y % side) * side + (x % side);
    return {
      point: { latitude: 89.75 - y / 2, longitude: x / 2 - 179.75 },
      yieldAt(crop, irrigated, path, start) {
        const c = crops.findIndex((id) => id === crop);
        const p = scenarios.findIndex((id) => id === path);
        const t = starts.findIndex((year) => year === start);
        if (c < 0 || (path === null ? start !== 1995 : p < 0 || t < 0)) return null;
        const period = path === null ? 0 : 1 + p * starts.length + t;
        const field = (2 * c + Number(irrigated)) * 9 + period;
        const value = bytes.getUint16(2 * (field * cells + site), true);
        return value === 65535 ? null : value / 100;
      },
    };
  };
}
