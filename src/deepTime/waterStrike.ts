/**
 * One icy impactor of the delivered water (#1142), as the globe plays it: whether it lies on the
 * side in view, and how it strikes. Shared by deep time's sketch and the formation clock (#1731).
 */

import type { WaterStrike } from './sketch';

/** A place on the globe, degrees: the shape the globe's own places have. */
interface Place {
  readonly latitude: number;
  readonly longitude: number;
}

/** An icy strike as the globe plays it: the shape of the globe's own impact, its icy kind. */
export interface IcyStrike {
  readonly place: Place;
  readonly craterKm: number;
  readonly fromAzimuth: number;
  readonly angleDegrees: number;
  readonly icy: true;
}

/** How far from where the camera looks a strike still plays, degrees: the side in view. */
const IN_VIEW_DEGREES = 70;
/** Drawn at this crater width, km: large enough to see from afar, as an illustration. */
const DRAWN_KM = 150;

/** Whether `strike` lies within `degrees` of `target` on the globe. */
export function inView(strike: WaterStrike, target: Place, degrees = IN_VIEW_DEGREES): boolean {
  const rad = Math.PI / 180;
  const cos =
    Math.sin(strike.lat * rad) * Math.sin(target.latitude * rad) +
    Math.cos(strike.lat * rad) *
      Math.cos(target.latitude * rad) *
      Math.cos((strike.lon - target.longitude) * rad);
  return cos >= Math.cos(degrees * rad);
}

/** A strike as the globe plays it: icy, from its own way in. */
export function strikeSpec(strike: WaterStrike): IcyStrike {
  return {
    place: { latitude: strike.lat, longitude: strike.lon },
    craterKm: DRAWN_KM,
    fromAzimuth: strike.fromAzimuth,
    angleDegrees: strike.angleDegrees,
    icy: true,
  };
}
