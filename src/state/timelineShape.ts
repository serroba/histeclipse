/**
 * What the time panel shows at each scale (#1916). Earth's history belongs where Earth or the
 * Moon is in sight: out in the Solar System the date still places the planets, so the slider
 * stays without Earth's spans and chapters; out among the galaxies a day changes nothing
 * that can be seen, so the panel folds to a chip with the moment, which unfolds it again.
 */

import type { Scale } from '../astro/distanceScale';

/** The whole panel; the date without Earth's history; folded to the moment. */
export type TimelineShape = 'full' | 'plain' | 'folded';

/** The panel's shape at `scale`, or the whole panel, `unfolded` by the reader, there. */
export function timelineShape(scale: Scale, unfolded = false): TimelineShape {
  switch (scale) {
    case 'surface':
    case 'local':
      return 'full';
    case 'solar':
      return 'plain';
    case 'galaxy':
      return unfolded ? 'plain' : 'folded';
  }
}
