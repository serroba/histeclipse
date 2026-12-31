/**
 * How far the view is from the black hole, on the ruler every view in space is zoomed by
 * (`ui/viewRuler.ts`): the black hole at the top, out to its star at the bottom, with the
 * distance beside the knob in the same words and units.
 */

import { evenTrack, type TrackScale, type ZoomStop } from '../../../ui/railScale';
import { viewRuler, type ViewRuler } from '../../../ui/viewRuler';
import type { HoleSpace } from './space';
import { realTimeAt } from './turning';
import { ACROSS, besideView, nearestView, orbitView } from './views';
import { besideIt } from './words';

/** How far off a circle this wide, in radii of the horizon, fills the view's shorter side. */
const fills = (radius: number): number => radius / Math.tan(ACROSS / 2);

/** What there is on the way in, nearest first. */
function stopsOf(space: HoleSpace): ZoomStop[] {
  const { stream, disc } = space;
  const orbit = orbitView(space);
  return [
    { distance: besideView(space).away, label: 'Black hole', title: 'The black hole’s shadow' },
    // Only where the gas is drawn all the way: elsewhere there is nothing to see between.
    ...((stream || space.wind || space.outburst) && disc
      ? [
          {
            distance: realTimeAt(space),
            priority: 1,
            label: 'Inner disc',
            title: 'The inner disc, in real time',
          },
          { distance: fills(disc.outer), label: 'Whole disc', title: 'The disc of gas, whole' },
        ]
      : []),
    ...(orbit
      ? [{ distance: orbit.away, label: 'Its star', title: 'Its star’s whole orbit' }]
      : []),
  ];
}

export function holeScale(space: HoleSpace): TrackScale {
  const { nearest, farthest } = nearestView(space);
  return evenTrack(nearest, farthest, stopsOf(space));
}

/** `field` is the picture it stands beside; `zoom` makes the view so many times nearer. */
export function holeRuler(
  space: HoleSpace,
  field: HTMLElement,
  zoom: (factor: number, transition: 'glide' | 'instant') => void,
): Pick<ViewRuler, 'node' | 'say'> {
  let shown = nearestView(space).farthest;
  const ruler = viewRuler(
    {
      scale: holeScale(space),
      kilometres: (away) => away * space.horizonKm,
      from: 'from the black hole',
      meaning: (km) => `How far you are from the middle of the black hole. ${besideIt(km)}.`,
    },
    field,
    (distance, transition) => {
      zoom(shown / distance, transition);
    },
  );
  return {
    node: ruler.node,
    say(away) {
      shown = away;
      ruler.say(away);
    },
  };
}
