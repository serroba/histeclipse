/**
 * Tells of a constellation's figure while it is seen from beside it. Far enough out its stars are
 * one point in the Galaxy, and the story goes until the reader is back.
 */

import type { MarkerCardContent } from '../../../ui/markerCard';
import type { FeatureContext } from '../../feature';
import { vantage, type FigureInSpace } from '../figureInSpace';
import { placeCorner } from './placeCorner';

/** How many times as far out as the view beside it a figure is still told of. */
const STILL_SEEN = 8;

interface Told {
  readonly key: string;
  readonly figure: FigureInSpace;
  readonly told: MarkerCardContent;
}

export function figureTeller(context: Pick<FeatureContext<'camera'>, 'camera' | 'globe'>): {
  /** The figure seen from beside it, or none. */
  readonly tell: (next: Told | null) => void;
} {
  const corner = placeCorner(context);
  let now: Told | null = null;
  let near = true;
  function show(): void {
    corner.tell(
      now === null || !near ? null : { key: now.key, name: now.figure.name, told: now.told },
    );
  }
  context.camera.onCameraChange(({ distance }) => {
    if (now === null) return;
    const still = distance <= STILL_SEEN * vantage(now.figure).distance;
    if (still === near) return;
    near = still;
    show();
  });
  return {
    tell(next) {
      now = next;
      near = true;
      show();
    },
  };
}
