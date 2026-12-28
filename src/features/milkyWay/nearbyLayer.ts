/**
 * The stars round the Sun as the Milky Way's feature has them (`index.ts`): their layer, and the
 * way to one's planets.
 */

import { loadGaiaStars } from '../../data/gaiaStars';
import type { StarPoints } from '../../data/nearbyStars';
import type { GlobeLayer } from '../../globe/layerHost';
import type { FeatureContext } from '../feature';
import { gaiaStars } from './gaiaLayer';
import { measuredMark } from './measuredMark';
import type { StarFile } from './starFile';
import { starNames } from './starNames';
import { starsLayer, type StarsInput } from './starsLayer';
import { systemMarkers } from './systemMarkers';

/**
 * The stars round the Sun, fetched once the camera heads out to them, and those with planets.
 * `got` is told of them when they come: a tap on the Galaxy finds them too (`galaxyHere.ts`).
 * Their `file` is the one their chart is drawn from (`starFile.ts`).
 */
export function nearbyLayer(
  context: FeatureContext<'camera' | 'cards'>,
  got: (points: StarPoints) => void,
  file: StarFile,
): GlobeLayer<StarsInput | null> {
  return context.globe.addLayer(
    starsLayer(
      file.stars,
      (host, points, cloud) => {
        got(points);
        const systems = systemMarkers(host, points, cloud, (hip) => {
          openSystem(context, String(hip));
        });
        const names = starNames(host, points, file.names(points.count));
        return (matrix, halo) => {
          systems(matrix, halo);
          names(matrix);
        };
      },
      // From outside, Gaia's stars fill the mark (#2340); without their file it is as it was.
      (host) =>
        gaiaStars(host, measuredMark(host), () =>
          loadGaiaStars(context.fetchJson).catch(() => null),
        ),
    ),
  );
}

/** A star's planets, by its Hipparcos number. */
export function openSystem(context: FeatureContext<'cards'>, exo: string): void {
  context.change((state) => ({ ...state, exo }));
}
