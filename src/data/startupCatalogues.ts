import { DeltaT } from '../time/deltaT';
import type { Fetch } from '../util/fetchJson';
import { LunarCatalog } from './lunarCatalog';
import { SolarCatalog } from './solarCatalog';

/** The clock and both eclipse indexes must be ready before the first view is bound. */
export async function startupCatalogues(
  base: string,
  fetchJson: Fetch,
): Promise<[DeltaT, LunarCatalog, SolarCatalog]> {
  const start = performance.now();
  const loaded = await Promise.all([
    DeltaT.load(`${base}data/delta-t.json`, fetchJson),
    LunarCatalog.load(`${base}data/lunar/`, fetchJson),
    SolarCatalog.load(`${base}data/solar/`, fetchJson),
  ]);
  performance.measure('viewer.catalogues', { start });
  return loaded;
}
