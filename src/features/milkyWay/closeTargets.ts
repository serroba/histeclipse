/**
 * The bodies beyond the Galaxy the camera can go to and turn round (#2036): a famous object or a
 * nearby galaxy, each with the target its view stands back from, and a famous object's picture
 * in space where its file says where it lies on the sky (#2037).
 *
 * Pure: no DOM.
 */

import type { CloseTarget } from '../../state/slices/display';
import { type FamousObject, famousByKey, famousDistanceMly, famousTarget } from './famousObjects';
import { famousPicture, famousPictureSky } from './famousPictures';
import type { Target } from './galaxyViews';
import { NEIGHBOURS, type Neighbour } from './neighbours';
import type { Shown } from './picturePass';
import { placePicture, pictureStandOff, type PlacedPicture } from './pictureInSpace';

/**
 * Nearer than this, in millions of light-years, a galaxy lies inside the Milky Way's own view:
 * the Magellanic Clouds. Turning round one would swing the camera back in among the Galaxy's
 * stars, so their zoom stays about Earth.
 */
const NEAREST_MLY = 1;

/** A nearby galaxy's view: far enough beyond it to see it whole. */
export function neighbourTarget(item: Neighbour): Target {
  return { ...item, standOff: Math.max(0.32, item.diameterKly * 0.0052) };
}

/** A famous object's picture in space: none without one, or where its file does not say where
 * it lies on the sky. */
export function famousInSpace(item: FamousObject): Shown | null {
  const sky = famousPictureSky(item.id);
  const picture = famousPicture(item.id);
  if (sky === undefined || picture === undefined) return null;
  const placed: PlacedPicture = placePicture(sky, famousDistanceMly(item));
  return { id: item.id, url: picture.large ?? picture.src, placed };
}

/**
 * A famous object's view: where it has a picture in space, facing the picture's middle from
 * Earth's side, the picture filling most of the view (the object's own place is in it, or by
 * it: Earendel's is its lensing cluster's, just past its picture's edge); otherwise a third of
 * its distance beyond it.
 */
export function famousCloseTarget(item: FamousObject): Target {
  const target = famousTarget(item);
  const sky = famousPictureSky(item.id);
  const shown = famousInSpace(item);
  if (sky === undefined || shown === null) return target;
  const { ra, dec } = sky;
  return { ...target, ra, dec, standOff: pictureStandOff(shown.placed), facing: true };
}

export function famousClose(item: Pick<FamousObject, 'id'>): CloseTarget {
  return { kind: 'famous', id: item.id };
}

/** A nearby galaxy's close-up; null for one the camera stays about Earth for. */
export function neighbourClose(item: Pick<Neighbour, 'id' | 'distanceMly'>): CloseTarget | null {
  return item.distanceMly < NEAREST_MLY ? null : { kind: 'galaxy', id: item.id };
}

/** The target a close-up stands back from: none for a body not known, or one too near. */
export function closeTarget(close: CloseTarget): Target | undefined {
  if (close.kind === 'famous') {
    const item = famousByKey(`famous-${close.id}`);
    return item === undefined ? undefined : famousCloseTarget(item);
  }
  const item = NEIGHBOURS.find((galaxy) => galaxy.id === close.id);
  return item === undefined || neighbourClose(item) === null ? undefined : neighbourTarget(item);
}
