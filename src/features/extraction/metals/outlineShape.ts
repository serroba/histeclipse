/**
 * A square's mines (#2078) as the graphics card draws them: their corners on the globe, the lines
 * round each ring, the triangles that fill each edge but for its holes, and how full each mine is
 * by a year.
 *
 * Pure.
 */

import { ShapeUtils, Vector2 } from 'three';

import type { MineSquare, OutlinedMine } from '../../../data/mineOutlines';
import { geoToVector } from '../../../globe/geo';
import { total } from '../places/dated';
import { greenAgain } from './landCleared';

export interface SquareShape {
  /** Three numbers a corner, on a globe of radius 1. */
  readonly corners: Float32Array<ArrayBuffer>;
  /** The mine each corner is of, by its place in the square's list. */
  readonly mines: Uint16Array<ArrayBuffer>;
  /** Two corners a line. */
  readonly lines: Uint32Array<ArrayBuffer>;
  /** Three corners a triangle. */
  readonly faces: Uint32Array<ArrayBuffer>;
}

/** A ring's corners, longitude first, in degrees. */
function unpacked(ring: readonly number[], perDegree: number): Vector2[] {
  let latitude = 0;
  let longitude = 0;
  return Array.from({ length: ring.length / 2 }, (_, i) => {
    latitude += ring[2 * i] ?? 0;
    longitude += ring[2 * i + 1] ?? 0;
    return new Vector2(longitude / perDegree, latitude / perDegree);
  });
}

export function squareShape({ mines, perDegree }: MineSquare): SquareShape {
  const corners: number[] = [];
  const of: number[] = [];
  const lines: number[] = [];
  const faces: number[] = [];
  mines.forEach(([, , , , packed], mine) => {
    const [edge = [], ...holes] = packed.map((ring) => unpacked(ring, perDegree));
    const start = of.length;
    for (const face of ShapeUtils.triangulateShape(edge, holes))
      faces.push(...face.map((corner) => start + corner));
    for (const ring of [edge, ...holes]) {
      const first = of.length;
      ring.forEach(({ x, y }, i) => {
        corners.push(...geoToVector({ latitude: y, longitude: x }));
        of.push(mine);
        lines.push(first + i, first + ((i + 1) % ring.length));
      });
    }
  });
  return {
    corners: Float32Array.from(corners),
    mines: Uint16Array.from(of),
    lines: Uint32Array.from(lines),
    faces: Uint32Array.from(faces),
  };
}

/** What tells a mine seen green again from the rest, whose fullness is 1 at most. */
export const GREEN = 2;

/**
 * How full a mine is once `over` of the steps are: the part of its land cleared by then, 0 where
 * none was. At the last step, a mine most of whose land has no known year is that part of it,
 * below nought: the drawing gives it the other colour, as the lights have from afar. And one with
 * half or more of its cleared land seen green again is as full as it was, and `GREEN` more.
 */
export function fullness([, undated, cleared, regrown]: OutlinedMine, over: number): number {
  const seen = total(cleared.slice(0, over));
  const all = undated + total(cleared);
  if (over === cleared.length && undated > seen) return -undated / all;
  const full = seen / Math.max(all, 1);
  return greenAgain(seen, total(regrown.slice(0, over))) ? GREEN + full : full;
}
