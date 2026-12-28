/**
 * Whether the camera is close over the Thames, where London's plan is drawn (#2060).
 *
 * Pure, and small: the layer's front asks it too.
 */

import type { GeoPoint } from '../../core/geo';
import type { ViewState } from '../../state/viewState';

/** The middle of the areas, from Twickenham to Southend. */
export const MIDDLE = { latitude: 51.49, longitude: 0.2 };
/** Degrees from it that are still by the Thames. */
const BY = { latitude: 1, longitude: 1.5 };
/** From this many Earth radii, 640 km up, the areas are more than a speck. */
const CLOSE = 1.1;

export const byThames = ({ latitude, longitude }: GeoPoint): boolean =>
  Math.abs(latitude - MIDDLE.latitude) < BY.latitude &&
  Math.abs(longitude - MIDDLE.longitude) < BY.longitude;

/** The areas' own reach, from Twickenham to Southend. */
export const REACH = { south: 51.42, north: 51.57, west: -0.35, east: 0.8 };
/** Degrees from them that are still beside them: some 20 km, a town or two away. */
const BESIDE = 0.25;

/** Whether a place is in or beside the plan's areas, where the plan is the place's to offer (#2394). */
export const besideThames = ({ latitude, longitude }: GeoPoint): boolean =>
  latitude > REACH.south - BESIDE &&
  latitude < REACH.north + BESIDE &&
  longitude > REACH.west - BESIDE &&
  longitude < REACH.east + BESIDE;

/** Whether the camera is close over the Thames. */
export const overThames = ({ camera }: Pick<ViewState, 'camera'>): boolean =>
  camera.distance < CLOSE && byThames(camera.target);
