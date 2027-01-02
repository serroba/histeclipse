/**
 * The bodies beyond the Galaxy the camera can go to and turn round (#2036): a famous object or a
 * nearby galaxy, each with the target its view stands back from, and what stands for it in space
 * (#2037): its picture, where its file says where it lies on the sky; for a nearby galaxy with
 * none, a glow filling its outline.
 *
 * Pure: no DOM.
 */

import { closeFocus, nearest } from '../../globe/focus';
import type { CloseTarget } from '../../state/slices/display';
import { type FamousObject, famousByKey, famousDistanceMly, famousTarget } from './famousObjects';
import { famousPicture, famousPictureSky } from './famousPictures';
import type { PictureSky } from './famousPictureSources';
import { RADII_PER_LIGHT_YEAR, type Target } from './galaxyViews';
import { giantOf, nearestTo } from './giants/giants';
import { M87_NUCLEUS } from './heart/m87Pictures';
import { nearbyPicture, nearbyPictureSky } from './nearbyPictures';
import { NEIGHBOURS, neighbourColour, type Neighbour } from './neighbours';
import type { Shown } from './picturePass';
import { GLOW_REACH, placePicture, pictureStandOff, type PlacedPicture } from './pictureInSpace';

/**
 * Nearer than this, in millions of light-years, a galaxy lies inside the Milky Way's own view:
 * the Magellanic Clouds. Turning round one would swing the camera back in among the Galaxy's
 * stars, so their zoom stays about Earth; and facing one from Earth's side, the camera would be
 * where the scene beyond the Galaxy is not drawn, so neither is a picture of it in space.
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
 * its distance beyond it. One whose black hole is modelled is faced too, and turned round itself,
 * as the camera goes on in to it: with no picture, from where its marker is still alone.
 */
export function famousCloseTarget(item: FamousObject): Target {
  const target = famousTarget(item);
  const giant = giantOf(item);
  const sky = famousPictureSky(item.id);
  const shown = famousInSpace(item);
  if (sky === undefined || shown === null)
    return giant === undefined ? target : { ...target, standOff: UNPICTURED_MLY, facing: true };
  const { ra, dec } = giant === undefined ? sky : item;
  return { ...target, ra, dec, standOff: pictureStandOff(shown.placed), facing: true };
}

/**
 * A nearby galaxy's outline on the sky, as RC3 gives it, for a glow to fill where no picture of
 * it is placed: its long axis up and, as its marker's glow does, reaching past it; round where RC3
 * gives no angle.
 */
export function neighbourOutline(item: Neighbour): PictureSky {
  const across = (2 * Math.atan(item.diameterKly / (2000 * item.distanceMly)) * 648_000) / Math.PI;
  const height = across * GLOW_REACH;
  const ratio = item.positionAngle === null ? 1 : item.axisRatio;
  const { ra, dec } = item;
  return { ra, dec, width: height * ratio, height, up: item.positionAngle ?? 0 };
}

/** What stands for a nearby galaxy in space, and where on the sky. */
function nearbyInSpace(
  item: Neighbour,
): { sky: PictureSky } & ({ url: string } | { glow: string }) {
  const sky = nearbyPictureSky(item.id);
  const picture = nearbyPicture(item.id);
  if (sky !== undefined && picture !== undefined) return { sky, url: picture.large ?? picture.src };
  return { sky: neighbourOutline(item), glow: neighbourColour(item) };
}

/** A nearby galaxy in space: its picture, or a glow filling its outline; none for the Magellanic
 * Clouds. */
export function neighbourInSpace(item: Neighbour): Shown | null {
  if (neighbourClose(item) === null) return null;
  const { sky, ...look } = nearbyInSpace(item);
  return { id: item.id, ...look, placed: placePicture(sky, item.distanceMly) };
}

/** A nearby galaxy's view: facing what stands for it in space from Earth's side, filling most of
 * the view; for the Magellanic Clouds, far enough beyond to see them whole. */
export function neighbourCloseTarget(item: Neighbour): Target {
  const target = neighbourTarget(item);
  if (neighbourClose(item) === null) return target;
  const { sky } = nearbyInSpace(item);
  const standOff = pictureStandOff(placePicture(sky, item.distanceMly));
  // The camera goes on in to M87's black hole: it turns round that, not its picture's middle.
  const { ra, dec } = item.id === 'm87' ? M87_NUCLEUS : sky;
  return { ...target, ra, dec, standOff, facing: true };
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
  return item === undefined || neighbourClose(item) === null
    ? undefined
    : neighbourCloseTarget(item);
}

/** Built in depth from their pictures (`galaxyVolumes.ts`, `quintetVolumes.ts`,
 * `andromedaVolume.ts`): there is more of them to see from among their stars. */
const IN_DEPTH: ReadonlySet<string> = new Set(['m31', 'm51', 'm104', 'stephans-quintet']);

/** How far off a giant with no picture is first seen from, millions of light-years. */
const UNPICTURED_MLY = 60;

/** How many times nearer a flat picture is worth seeing than where the view arrives, the whole
 * of it in view: past this a pixel of it is a blot, and soon the whole screen one colour. */
const WORTH = 6;

/** The nearest the camera comes to a body beyond the Galaxy, in Earth radii. */
export function closeNearest(close: CloseTarget, target: Target): number {
  const giant = close.kind === 'famous' ? giantOf(close) : undefined;
  if (giant !== undefined) return nearestTo(giant) * RADII_PER_LIGHT_YEAR;
  const least = nearest(closeFocus(close), false);
  if (closeFocus(close) === 'heart' || IN_DEPTH.has(close.id)) return least;
  return Math.max(least, (target.standOff * 1e6 * RADII_PER_LIGHT_YEAR) / WORTH);
}
