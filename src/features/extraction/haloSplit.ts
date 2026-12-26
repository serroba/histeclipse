/**
 * The rest of a halo whose bands run both ways (#2062): the band inside the circle, the line of
 * what is left over them all, and past today the bands of the path followed. These are dimmer
 * than the record's, start a year after it ends, and carry a dashed line in place of its solid
 * one, so that a projection does not read as a measurement.
 *
 * Pure.
 */

import type { HaloDrawing } from './curve';
import {
  haloBands,
  haloPaths,
  joined,
  NOT_RECORD_KEEPS,
  stacked,
  type HaloFrame,
  type Triangles,
} from './haloShape';
import { overLines, ribbon } from './haloOver';
import { heldYear, type Tint } from './model';
import { pathFollowed, type YearAhead } from './paths';

const WHITE: Tint = [1, 1, 1];

/** What is left each year to `year`, as a white line over the bands. */
function leftLine(curve: HaloDrawing, frame: HaloFrame, year: number): Triangles {
  const { first, split } = curve;
  return ribbon(
    { first, values: split?.net ?? [], light: WHITE },
    frame,
    first,
    heldYear(curve, year),
  );
}

/** All that is drawn of the record to `year`: its bands, and of a split curve all its parts. */
export function haloRecord(curve: HaloDrawing, frame: HaloFrame, year: number): Triangles {
  const out = haloBands(curve, frame, year);
  if (curve.split === undefined)
    return curve.lines === undefined ? out : joined(out, overLines(curve, frame, year));
  const { first } = curve;
  const inward = stacked(
    { first, bands: [curve.split.inward], way: -1, keeps: 1 },
    frame,
    first,
    heldYear(curve, year),
  );
  return joined(out, inward, leftLine(curve, frame, year));
}

/** All that is drawn of the paths: their lines, and of a split curve the bands of the followed. */
export function haloAhead(
  curve: HaloDrawing,
  frame: HaloFrame,
  ahead: YearAhead | null,
): Triangles {
  const { paths, split, last } = curve;
  if (split === undefined) return haloPaths(paths, frame, ahead);
  const lines = haloPaths(paths, frame, ahead, last);
  const followed = pathFollowed(paths, ahead);
  const own = followed === null ? undefined : split.ahead.get(followed.path.id);
  if (followed === null || own === undefined) return lines;
  const { first, bands, inward } = own;
  const drawn = (each: typeof bands, way: 1 | -1) =>
    stacked({ first, bands: each, way, keeps: NOT_RECORD_KEEPS }, frame, last + 1, followed.year);
  return joined(drawn(bands, 1), drawn([inward], -1), lines);
}
