/**
 * The six curves the halo may carry besides fossil CO₂ (#2184), loaded: each one's record paired
 * with its paths ahead, from the site's two files of them.
 */

import { CurvePathsSchema } from '../../data/curvePaths';
import { GreatAccelerationSchema } from '../../data/greatAcceleration';
import { getJson, type Fetch } from '../../util/fetchJson';
import type { GreatCurve, GreatId } from './greatCurve';

export type Greats = ReadonlyMap<GreatId, GreatCurve>;

export async function loadGreats(base: string, fetchJson: Fetch): Promise<Greats> {
  const [record, paths] = await Promise.all([
    getJson(fetchJson, `${base}data/great-acceleration.json`, GreatAccelerationSchema),
    getJson(fetchJson, `${base}data/great-acceleration-paths.json`, CurvePathsSchema),
  ]);
  const measured = new Map(record.curves.map((curve) => [curve.id, curve]));
  return new Map(
    paths.curves.flatMap((ahead) => {
      const curve = measured.get(ahead.id);
      return curve === undefined ? [] : [[ahead.id, { measured: curve, ahead }] as const];
    }),
  );
}
