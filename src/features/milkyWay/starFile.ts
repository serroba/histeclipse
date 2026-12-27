/**
 * The measured stars' file, asked for once by whoever needs it first: the stars in space
 * (`starsLayer.ts`), as the camera heads out to them, or their chart in the Stars topic
 * (`starChart.ts`, #2341), which a wide screen can open from anywhere. With them, what the chart
 * draws of each: its colour index, beside the light and the colour the stars in space have, and
 * what the file holds of each kind of star (`starGroups.ts`).
 */

import { loadNearbyStars, starPoints } from '../../data/nearbyStars';
import { loadStarNames, namedStars, type NamedStar } from '../../data/starNames';
import { starColor } from '../../sky/starColor';
import type { FeatureContext } from '../feature';
import { groupsFound, starGroups, type GroupFound } from './starGroups';
import { starLight } from './starLight';
import type { LitStars } from './starsLayer';

/** The stars as their chart has them. */
export interface ChartedStars extends LitStars {
  /** B−V per star: not a number where it was not measured. */
  readonly bv: Float32Array;
  /** What the file holds of each kind, in the order of `STAR_GROUPS`. */
  readonly found: readonly GroupFound[];
}

export interface StarFile {
  /** The stars, or null if their file cannot be had. */
  readonly stars: () => Promise<LitStars | null>;
  /** The names the IAU gave them, for a file of `count` stars: rejects if they cannot be had. */
  readonly names: (count: number) => Promise<readonly NamedStar[]>;
  /** The stars with their chart's parts; their kinds' best known are named if the names came. */
  readonly charted: () => Promise<ChartedStars | null>;
}

export function starFile({
  base,
  fetchJson,
}: Pick<FeatureContext, 'base' | 'fetchJson'>): StarFile {
  let stars: Promise<(LitStars & Pick<ChartedStars, 'bv'>) | null> | undefined;
  let names: Promise<readonly NamedStar[]> | undefined;
  let charted: Promise<ChartedStars | null> | undefined;
  const load = () =>
    (stars ??= loadNearbyStars(`${base}data/nearby-stars.json`, fetchJson).then(
      (all) => ({
        ...starPoints(all, starColor),
        ...starLight(all.stars),
        groups: starGroups(all.stars),
        bv: Float32Array.from(all.stars, ([, , , , bv]) => bv ?? Number.NaN),
      }),
      () => null,
    ));
  const file: StarFile = {
    stars: load,
    names: (count) =>
      (names ??= loadStarNames(`${base}data/star-names.json`, fetchJson).then((named) =>
        namedStars(named, count),
      )),
    charted: () =>
      (charted ??= load().then(async (all) => {
        if (all === null) return null;
        const named = await file.names(all.count).catch(() => []);
        return { ...all, found: groupsFound(all.groups, all, named) };
      })),
  };
  return file;
}
