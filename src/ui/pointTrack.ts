/**
 * The zoom rail's ruler round a point in space that is no body of the Solar System: the black
 * hole at the Galaxy's centre, one a star left, a constellation, a galaxy. It is measured from
 * there, so it names what is there, then those of the usual stops far enough out to take in both
 * it and us: "Moon" or "Saturn", said of a distance from another galaxy, would be untrue. Pure.
 */

import { evenTrack, stopsFor, type RailScale, type TrackScale, type ZoomStop } from './railScale';

/** A point the camera goes round, and what the ruler says of it. Distances are in Earth radii. */
export interface RailPoint {
  readonly name: string;
  /** The nearest the camera comes to it. */
  readonly near: number;
  /** What there is to see at it, nearest first. */
  readonly own: readonly ZoomStop[];
  /** How far it is from us. */
  readonly off: number;
  /** For one whose view ends at the Milky Way: the way to the Galaxy's own view, whose ruler
   * goes on from there. */
  readonly toGalaxy?: () => void;
}

export function pointTrack({ near, own, off, toGalaxy }: RailPoint, scale: RailScale): TrackScale {
  const last = own.at(-1)?.distance ?? near;
  // A spiral arm can need as much room as the whole Galaxy.
  const far = toGalaxy ? Math.max(scale.galaxy, last) : scale.far;
  const beyond = stopsFor(scale).filter(
    ({ distance }) => distance > Math.max(off, last) && distance <= far,
  );
  return evenTrack(near, far, [...own, ...beyond]);
}
