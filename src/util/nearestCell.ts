/**
 * The nearest measured cell of a packed map to a place (#528, #531): a city lies on land, and the
 * sea it asks about lies beside it. A cell is measured where the image's alpha is not 0.
 */

import type { Packed } from './packedImage';

const RADIANS = Math.PI / 180;
/** The longest way from a place to a cell measured, in the map's cells and in km. */
const REACH_CELLS = 4;
const REACH_KM = 250;
const KM_PER_DEGREE = 111.2;

/** A place, in degrees. */
interface Place {
  readonly latitude: number;
  readonly longitude: number;
}

export interface NearestCell {
  /** Its number in the map, row by row. */
  readonly cell: number;
  /** Where it is, to begin a sentence with. */
  readonly where: string;
}

/** The nearest cell measured within reach of a place, on a map from 90°N and 180°W to 180°E. */
export function nearestCell(packed: Packed, place: Place): NearestCell | null {
  const { width, height, data } = packed;
  const [y, x] = [
    ((90 - place.latitude) / 180) * (height - 1),
    ((place.longitude + 180) / 360) * (width - 1),
  ];
  const narrowing = Math.max(0.2, Math.cos(place.latitude * RADIANS));
  const across = Math.ceil(REACH_CELLS / narrowing);
  let best: { readonly cell: number; readonly km: number } | null = null;
  for (let row = Math.round(y) - REACH_CELLS; row <= Math.round(y) + REACH_CELLS; row += 1) {
    if (row < 0 || row >= height) continue;
    for (let column = Math.round(x) - across; column <= Math.round(x) + across; column += 1) {
      // The first and last columns are the same meridian, 180°.
      const cell = row * width + ((column + (width - 1)) % (width - 1));
      if (data[cell * 4 + 3] === 0) continue;
      const km = Math.hypot(row - y, (column - x) * narrowing) * KM_PER_DEGREE;
      if (km <= REACH_KM && (best === null || km < best.km)) best = { cell, km };
    }
  }
  if (best === null) return null;
  // A cell is about 110 km across: nearer than that is the place itself.
  const where =
    best.km < KM_PER_DEGREE
      ? 'At the place picked'
      : `At the nearest sea measured, about ${String(Math.round(best.km / 10) * 10)} km away`;
  return { cell: best.cell, where };
}
