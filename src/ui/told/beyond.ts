/**
 * Where the camera goes to see a thing among the planets that has no close-up of its own: beyond
 * it, looking back at the Sun. The thing is then near the middle of the view, the nearest to us,
 * and the Sun behind it shows how far out it is.
 *
 * Pure: no DOM.
 */

import { SUN_RADIUS_KM } from '../../astro/stellarSize';
import type { Triple } from '../../globe/layerHost';
import type { GlobeCamera } from '../../state/viewState';

/** How far below the Sun the thing is seen, as a slope: some 9°, clear of the Sun's own name. */
const BELOW = Math.tan((9 * Math.PI) / 180);
const DEGREES = 180 / Math.PI;

/** `km` is the thing's place from the Sun (J2000). `least` is the nearest the camera stays, km. */
export function beyond(km: Triple, least = 0): GlobeCamera {
  const out = Math.hypot(...km);
  const distance = Math.max(out * 1.5, least);
  // The camera is raised just enough for the thing to sit that far below the line to the Sun.
  const raised = Math.asin(Math.min(0.5, (BELOW * (distance - out)) / out)) * DEGREES;
  const latitude = Math.asin(km[2] / out) * DEGREES;
  return {
    target: {
      latitude: Math.min(80, latitude + raised),
      longitude: Math.atan2(km[1], km[0]) * DEGREES,
    },
    distance: distance / SUN_RADIUS_KM,
  };
}
