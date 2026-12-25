/**
 * What the page says of the time at each scale (#1916). A date means something where Earth or
 * another body is close enough to show it: its day and night, its seasons, its eclipses. Out in
 * the Solar System the spacecraft and comet layers keep the date visible, without Earth's
 * history. The small bodies follow the zoom without changing the timeline.
 * Among the galaxies a day or a century changes nothing that can be seen: the one time there
 * is the universe's age. An eclipse picked owns the time wherever it is watched from.
 */

import type { Scale } from '../astro/distanceScale';
import type { Layer } from '../layers/layers';

/**
 * The whole panel and date line; the date and its slider without Earth's history; no time at
 * all; the universe's age in place of the date.
 */
export type TimelineShape = 'full' | 'plain' | 'none' | 'cosmic';

/** The layers placed in the Solar System by the date: each is somewhere else on another day. */
export const DATED_IN_SPACE: readonly Layer[] = ['spacecraft', 'comets'];

/** The time shown at `scale` with `layers` on, and an eclipse `picked` or not. */
export function timelineShape(
  scale: Scale,
  layers: ReadonlySet<Layer>,
  picked = false,
): TimelineShape {
  if (picked) return 'full';
  switch (scale) {
    case 'surface':
    case 'local':
      return 'full';
    case 'solar':
      return DATED_IN_SPACE.some((layer) => layers.has(layer)) ? 'plain' : 'none';
    case 'galaxy':
      return 'cosmic';
  }
}
