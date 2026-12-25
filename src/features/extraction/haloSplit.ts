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
  angleOf,
  haloBands,
  haloPaths,
  OVER_BANDS,
  polar,
  stacked,
  type HaloFrame,
  type Triangles,
} from './haloShape';
import { heldYear, valueAt } from './model';
import { pathFollowed, type YearAhead } from './paths';

/** Half the width of the line of what is left, Earth radii. */
const LINE_HALF_WIDTH = 0.006;
/** How much of their colours the bands of a path keep. */
const PATH_KEEPS = 0.6;

/** Triangles of several drawings as one, the last over the others. */
function joined(...parts: readonly Triangles[]): Triangles {
  return {
    positions: parts.flatMap(({ positions }) => positions),
    colours: parts.flatMap(({ colours }) => colours),
  };
}

/** What is left each year to `year`, as a white line over the bands. */
function leftLine(curve: HaloDrawing, frame: HaloFrame, year: number): Triangles {
  const net = curve.split?.net ?? [];
  const positions: number[] = [];
  for (let i = 0; i < heldYear(curve, year) - curve.first; i += 1) {
    const at = (index: number, side: 1 | -1) => {
      const radius = frame.base + valueAt(net, index) * frame.scale + side * LINE_HALF_WIDTH;
      const [x, y] = polar(radius, angleOf(frame, curve.first + index));
      return [x, y, OVER_BANDS];
    };
    positions.push(
      ...[at(i, -1), at(i + 1, -1), at(i + 1, 1), at(i, -1), at(i + 1, 1), at(i, 1)].flat(),
    );
  }
  return { positions, colours: positions.map(() => 1) };
}

/** All that is drawn of the record to `year`: its bands, and of a split curve all its parts. */
export function haloRecord(curve: HaloDrawing, frame: HaloFrame, year: number): Triangles {
  const out = haloBands(curve, frame, year);
  if (curve.split === undefined) return out;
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
    stacked({ first, bands: each, way, keeps: PATH_KEEPS }, frame, last + 1, followed.year);
  return joined(drawn(bands, 1), drawn([inward], -1), lines);
}
