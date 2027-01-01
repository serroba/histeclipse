/**
 * Which place in the Galaxy the view tells of now: the one gone to, unless it has a story of its
 * own all the way in (Sagittarius A*, Omega Centauri), a journey (the flare) or a comparison (the
 * winds). A black hole's
 * waits for the file that weighs it. The Sun's is folded: the date, its light and its clock are
 * round it already.
 */

import { OMEGA_CENTAURI } from '../../../astro/blackHoleNames';
import { galacticName } from '../../../astro/milkyWay';
import type { MarkerCardContent } from '../../../ui/markerCard';
import type { FeatureContext } from '../../feature';
import { WINDS_VIEW } from '../galaxyTravel';
import { placeCorner } from './placeCorner';

const TOLD_ELSEWHERE: ReadonlySet<string> = new Set([
  'centre',
  'flare',
  WINDS_VIEW,
  OMEGA_CENTAURI.key,
]);

export interface PlaceTeller {
  /** The place gone to, or none. */
  readonly tell: (id: string | null) => void;
  /** What is known of it may have come: tell of it again. */
  readonly again: () => void;
}

export function placeTeller(
  context: Pick<FeatureContext, 'globe'>,
  known: (id: string) => MarkerCardContent | null,
): PlaceTeller {
  const corner = placeCorner(context);
  let at: string | null = null;
  function again(): void {
    if (at === null || TOLD_ELSEWHERE.has(at)) {
      corner.tell(null);
      return;
    }
    corner.tell({
      key: at,
      name: galacticName(at) ?? '',
      told: known(at),
      folded: at === 'sun',
    });
  }
  return {
    tell(id) {
      at = id;
      again();
    },
    again,
  };
}
