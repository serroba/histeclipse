import { loadReliefTiles } from '../data/reliefTiles';
import type { FeatureContext } from './feature';

const requested = new WeakSet<FeatureContext<'iceAgeEarth'>['iceAgeEarth']>();

/** Ice ages and future coasts use one height pyramid. The globe chooses visible tiles. */
export function requestTerrain({
  base,
  fetchJson,
  iceAgeEarth,
}: FeatureContext<'iceAgeEarth'>): void {
  if (!iceAgeEarth.tileLimits || requested.has(iceAgeEarth)) return;
  requested.add(iceAgeEarth);
  const folder = `${base}textures/relief-tiles/`;
  loadReliefTiles(`${folder}manifest.json`, fetchJson).then(
    (tiles) => {
      iceAgeEarth.setEarthTiles(tiles, folder);
    },
    (error: unknown) => {
      console.warn('Could not load the list of relief tiles:', error);
    },
  );
}
