/**
 * Pieces of land as the graphics card draws them close up (#2078, #2060): their corners on the
 * globe, the lines round each ring, and the triangles that fill each edge but for its holes.
 *
 * Pure.
 */

import { ShapeUtils, Vector2 } from 'three';

import { finerCorners as unpacked } from '../util/packedRings';
import { geoToVector } from './geo';

/** A piece of land: whose it is, by its place in a list, and its rings, its edge first. */
export interface GroundPiece {
  readonly of: number;
  readonly rings: readonly (readonly number[])[];
}

export interface GroundShape {
  /** Three numbers a corner, on a globe of radius 1. */
  readonly corners: Float32Array<ArrayBuffer>;
  /** Whose each corner is. */
  readonly of: Uint16Array<ArrayBuffer>;
  /** Two corners a line. */
  readonly lines: Uint32Array<ArrayBuffer>;
  /** Three corners a triangle. */
  readonly faces: Uint32Array<ArrayBuffer>;
}

/** A packed ring's corners, longitude first, in degrees. */
function places(ring: readonly number[], perDegree: number): Vector2[] {
  const flat = unpacked(ring, perDegree);
  return Array.from(
    { length: flat.length / 2 },
    (_, i) => new Vector2(flat[2 * i + 1], flat[2 * i]),
  );
}

export function groundShape(pieces: readonly GroundPiece[], perDegree: number): GroundShape {
  const corners: number[] = [];
  const whose: number[] = [];
  const lines: number[] = [];
  const faces: number[] = [];
  for (const { of, rings } of pieces) {
    const [edge = [], ...holes] = rings.map((ring) => places(ring, perDegree));
    const start = whose.length;
    for (const face of ShapeUtils.triangulateShape(edge, holes))
      faces.push(...face.map((corner) => start + corner));
    for (const ring of [edge, ...holes]) {
      const first = whose.length;
      ring.forEach(({ x, y }, i) => {
        corners.push(...geoToVector({ latitude: y, longitude: x }));
        whose.push(of);
        lines.push(first + i, first + ((i + 1) % ring.length));
      });
    }
  }
  return {
    corners: Float32Array.from(corners),
    of: Uint16Array.from(whose),
    lines: Uint32Array.from(lines),
    faces: Uint32Array.from(faces),
  };
}
