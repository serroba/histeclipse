/** Where the camera stops on the way in to M87's black hole. Pure: no DOM. */

import { RADII_PER_LIGHT_YEAR } from '../galaxyViews';
import { standOffFor } from './m87Pictures';
import type { Stretch } from './m87Story';

const RADII_PER_MLY = 1e6 * RADII_PER_LIGHT_YEAR;
/** The whole galaxy's stop, arcseconds across: Hubble's picture filling most of the view. */
const GALAXY_ACROSS = 116;

/** Where a stretch's stop is, Earth radii from M87's nucleus; the whole galaxy's for none. */
export function heartStop(stretch: Stretch | null, distanceMly: number): number {
  return standOffFor(stretch?.stop ?? GALAXY_ACROSS, distanceMly) * RADII_PER_MLY;
}
