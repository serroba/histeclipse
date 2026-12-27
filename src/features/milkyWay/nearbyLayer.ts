/**
 * The stars round the Sun as the Milky Way's feature has them (`index.ts`): their layer, and the
 * way to one's planets.
 */

import { loadNearbyStars, starPoints } from '../../data/nearbyStars';
import type { GlobeLayer } from '../../globe/layerHost';
import { starColor } from '../../sky/starColor';
import type { FeatureContext } from '../feature';
import { measuredMark } from './measuredMark';
import { starLight } from './starLight';
import { starsLayer, type StarsInput } from './starsLayer';
import { systemMarkers } from './systemMarkers';

/** The stars round the Sun, fetched once the camera heads out to them, and those with planets. */
export function nearbyLayer(
  context: FeatureContext<'camera' | 'cards'>,
): GlobeLayer<StarsInput | null> {
  return context.globe.addLayer(
    starsLayer(
      () =>
        loadNearbyStars(`${context.base}data/nearby-stars.json`, context.fetchJson).then(
          (all) => ({ ...starPoints(all, starColor), ...starLight(all.stars) }),
          () => null,
        ),
      (host, points, cloud) =>
        systemMarkers(host, points, cloud, (hip) => {
          openSystem(context, String(hip));
        }),
      measuredMark,
    ),
  );
}

/** A star's planets, by its Hipparcos number. */
export function openSystem(context: FeatureContext<'cards'>, exo: string): void {
  context.change((state) => ({ ...state, exo }));
}
