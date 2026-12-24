/**
 * The places within a region of ancient genomes (#2209): each a name at an approximate position,
 * with the people found there near the year shown, and the view that takes them all in. People
 * from one place stay together: where each lay within it is not known here. Pure.
 */

import { cellRows, type AncientGenomes, type KeepDating } from '../../data/ancientGenomes';
import { NARROW_SIDE_FOV_DEGREES } from '../../globe/projection';
import type { GlobeCamera } from '../../state/viewState';
import { elementAt } from '../../util/arrays';

export interface GenomePlace {
  /** Its index in the file, to find it again when tapped. */
  readonly place: number;
  readonly name: string;
  readonly latitude: number;
  readonly longitude: number;
  /** Its people's rows in the genomes file. */
  readonly rows: readonly number[];
}

/** A region as a link names it: its south-west corner, such as `48,14`. */
export function regionKey(data: AncientGenomes, cell: number): string {
  return elementAt(data.cells, cell).join(',');
}

/** The cell a link names, or null where the file has none. */
export function regionCell(data: AncientGenomes, key: string | null): number | null {
  const cell = data.cells.findIndex((corner) => corner.join(',') === key);
  return cell < 0 ? null : cell;
}

/** The places in a region with people near the year (astronomical), most people first. */
export function placesIn(
  data: AncientGenomes,
  cell: number,
  year: number,
  keep: KeepDating,
): readonly GenomePlace[] {
  const rows = new Map<number, number[]>();
  for (const row of cellRows(data, cell, year, keep)) {
    const place = elementAt(data.genomes, row)[5];
    rows.set(place, [...(rows.get(place) ?? []), row]);
  }
  return [...rows.entries()]
    .map(([place, people]): GenomePlace => {
      const [name, latitude, longitude] = elementAt(data.places, place);
      return { place, name, latitude, longitude, rows: people };
    })
    .sort((a, b) => b.rows.length - a.rows.length || a.name.localeCompare(b.name));
}

/** How far to stand from a single place, in Earth radii: enough coast to tell where it is. */
const ONE_PLACE = 1.3;
/** As near as the camera goes to several. */
const NEAREST = 1.1;
/** How far to stand back for each radian the places span. */
const STAND_BACK = 3.1;
/** The width of Earth's surface seen from a radius up, across the screen's narrower side. */
const SEEN_ACROSS = 2 * Math.tan((NARROW_SIDE_FOV_DEGREES / 2) * (Math.PI / 180));
/** On a phone the card is a sheet: how far above the globe's middle the free strip's is. */
const STRIP_ABOVE = 0.175;

const radians = (degrees: number): number => (degrees * Math.PI) / 180;
const degrees = (angle: number): number => (angle * 180) / Math.PI;

/** The screen, and whether cards open as a sheet over its lower half. */
export interface Screen {
  readonly width: number;
  readonly height: number;
  readonly sheet: boolean;
}

/**
 * The view that takes in every place, over their middle, further back the wider they lie. Under a
 * sheet it looks south of them, so they show in the strip left free above it.
 */
export function placesCamera(places: readonly GenomePlace[], screen: Screen): GlobeCamera {
  const latitudes = places.map((place) => place.latitude);
  const longitudes = places.map((place) => place.longitude);
  const [south, north] = [Math.min(...latitudes), Math.max(...latitudes)];
  // A region is two degrees wide, and none crosses the 180th meridian.
  const [west, east] = [Math.min(...longitudes), Math.max(...longitudes)];
  const middle = (south + north) / 2;
  const span = Math.max(radians(north - south), radians(east - west) * Math.cos(radians(middle)));
  const distance = places.length === 1 ? ONE_PLACE : Math.max(NEAREST, 1 + span * STAND_BACK);
  const perPixel = ((distance - 1) * SEEN_ACROSS) / Math.min(screen.width, screen.height);
  const lower = screen.sheet ? degrees(perPixel * screen.height * STRIP_ABOVE) : 0;
  return {
    target: { latitude: Math.max(-89, middle - lower), longitude: (west + east) / 2 },
    distance,
  };
}
