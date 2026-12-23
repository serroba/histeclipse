import { FishCatchSchema } from '../../data/fishCatch';
import { CatalogError, getJson, type Fetch } from '../../util/fetchJson';
import type { FishSource } from './fishPlan';

const side = 20;
const cells = side * side;
async function read(fetchJson: Fetch, url: string) {
  const response = await fetchJson(url);
  if (!response.ok || !response.body) throw new CatalogError('Catch tile unavailable');
  const stream = response.body.pipeThrough(new DecompressionStream('deflate'));
  const data = await new Response(stream).arrayBuffer();
  if (data.byteLength !== cells * 18 * 4) throw new CatalogError('Catch tile size mismatch');
  return new DataView(data);
}

export function fishSource(base: string, fetchJson: Fetch): FishSource {
  const dir = base + 'data/fish-catch/';
  const load = () => getJson(fetchJson, dir + 'index.json', FishCatchSchema);
  let header: ReturnType<typeof load> | undefined;
  const tiles = new Map<string, Promise<DataView>>();
  return async ({ latitude, longitude }) => {
    const x = Math.floor(longitude + 180) % 360;
    const y = Math.min(179, Math.floor(90 - latitude));
    const url =
      dir + 'tiles/' + String(Math.floor(y / side)) + '-' + String(Math.floor(x / side)) + '.bin';
    const { drivers, scenarios, starts } = await (header ??= load().catch((error: unknown) => {
      header = undefined;
      throw error;
    }));
    let pending = tiles.get(url);
    if (!pending) {
      pending = read(fetchJson, url).catch((error: unknown) => {
        tiles.delete(url);
        throw error;
      });
      tiles.set(url, pending);
    }
    const bytes = await pending;
    const site = (y % side) * side + (x % side);
    return {
      point: { latitude: 89.5 - y, longitude: x - 179.5 },
      monthly(driver, path, start) {
        const model = drivers.indexOf(driver);
        const p = scenarios.findIndex((id) => id === path);
        const t = starts.findIndex((year) => year === start);
        if (path === null ? start !== 1995 : p < 0 || t < 0) return null;
        const field = model * 9 + (path === null ? 0 : 1 + p * starts.length + t);
        const value = bytes.getFloat32(4 * (field * cells + site), true);
        return Number.isFinite(value) && value >= 0 ? value : null;
      },
    };
  };
}
