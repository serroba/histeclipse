/**
 * The stars round the Sun as the Milky Way's feature has them (`index.ts`): their layer, and the
 * way in to each: to its planets, or to the star itself.
 */

import { gaiaSample } from './gaiaSample';
import type { StarPoints } from '../../data/nearbyStars';
import type { GlobeLayer } from '../../globe/layerHost';
import type { FeatureContext } from '../feature';
import { gaiaStars } from './gaiaLayer';
import { measuredMark } from './measuredMark';
import type { StarFile } from './starFile';
import { starFlights } from './starFlights';
import { starNames } from './starNames';
import { zoomOnStars } from './starZoom';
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
        const flights = starFlights(host, points, cloud, (hip) => {
          void visitStar(context, hip);
        });
        zoomOnStars(host.container, flights);
        const systems = systemMarkers(host, points, cloud, flights);
        const names = starNames(host, points, file.names(points.count), flights);
        return (matrix, planets) => {
          if (matrix === null) flights.cancel();
          systems(matrix, planets);
          names(matrix);
        };
      },
      // From outside, Gaia's stars fill the mark (#2340); without their file it is as it was.
      (host) => gaiaStars(host, measuredMark(host), () => gaiaSample(context.fetchJson)),
    ),
  );
}

/** A star by its Hipparcos number: its planets, or the star itself where none are listed. */
async function visitStar(context: FeatureContext<'cards'>, hip: number): Promise<void> {
  // The catalogue of planets is large, and not needed until the stars are in view.
  const visits = await import('../../data/starVisits').catch(() => null);
  openSystem(context, visits?.destinationFor(hip) ?? String(hip) + '~star');
}

/** A star's planets or a star's close-up, as a link names it. */
export function openSystem(context: FeatureContext<'cards'>, exo: string): void {
  context.change((state) => ({ ...state, exo }));
}
