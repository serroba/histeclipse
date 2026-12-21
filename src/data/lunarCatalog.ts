/** The lunar eclipse catalog in `public/data/lunar/`. */

import * as v from 'valibot';

import { EclipseCatalog, finite, geoPoint, integer, julianDayTT, type Fetch } from './catalog.ts';

export { CatalogError, yearOf, type Fetch } from './catalog.ts';

/** The contract of each of its files, published as JSON Schema by `dataContracts.test.ts` (#1320). */
export const LunarEclipseSchema = v.strictObject({
  /** Greatest eclipse, Terrestrial Time. Subtract `deltaT` seconds for Universal Time. */
  jdTT: julianDayTT,
  kind: v.picklist(['penumbral', 'partial', 'total']),
  umbralMagnitude: finite,
  penumbralMagnitude: finite,
  /** Moon's distance from the shadow axis in Earth radii; positive when it passes north. */
  gamma: finite,
  /** TT − UT in seconds, from the model named in the index. */
  deltaT: integer,
  /** Where the Moon is overhead at greatest eclipse. */
  sublunar: geoPoint,
});

export type LunarEclipse = v.InferOutput<typeof LunarEclipseSchema>;
export type LunarCatalog = EclipseCatalog<LunarEclipse>;

export const LunarCatalog = {
  load(baseUrl: string, fetchJson: Fetch): Promise<LunarCatalog> {
    return EclipseCatalog.load(baseUrl, fetchJson, 'lunar', LunarEclipseSchema);
  },
};
