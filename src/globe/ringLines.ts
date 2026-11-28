/**
 * The rings of Uranus and Neptune as lines and bands in a planet's equator (#1329): the mesh's
 * x–z plane, so the group rides with the planet as a child. What they are is `planetRings.ts`'s.
 */

import {
  BufferGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  LineBasicMaterial,
  LineLoop,
  Mesh,
  MeshBasicMaterial,
  RingGeometry,
} from 'three';

import type { FarPlanet } from '../astro/planets';
import { FAR_RINGS, lineOpacity, SHEET_OPACITY } from './planetRings';
import { EARTH_RADIUS_KM } from './spaceFrame';

/** A neutral grey: the rings have no colour to speak of. */
const RING_COLOUR = '#aab3ba';
/** Points round each line: enough to look round with the planet filling the view. */
const SEGMENTS = 256;

/** A circle of `radius` in the x–z plane, as a loop's positions. */
export function circle(radius: number, segments = SEGMENTS): number[] {
  return Array.from({ length: segments }, (_, index) => {
    const angle = (index / segments) * 2 * Math.PI;
    return [radius * Math.cos(angle), 0, radius * Math.sin(angle)];
  }).flat();
}

/** A planet's rings, in Earth radii about the origin, to add to its mesh. */
export function ringLines(planet: FarPlanet): Group {
  const group = new Group();
  const { narrow, sheets } = FAR_RINGS[planet];
  for (const { innerKm, outerKm } of sheets) {
    const geometry = new RingGeometry(innerKm / EARTH_RADIUS_KM, outerKm / EARTH_RADIUS_KM, 128, 1);
    geometry.rotateX(-Math.PI / 2);
    group.add(
      new Mesh(
        geometry,
        new MeshBasicMaterial({
          color: RING_COLOUR,
          side: DoubleSide,
          transparent: true,
          opacity: SHEET_OPACITY,
          depthWrite: false,
        }),
      ),
    );
  }
  for (const { radiusKm, opticalDepth } of narrow) {
    const geometry = new BufferGeometry();
    geometry.setAttribute(
      'position',
      new Float32BufferAttribute(circle(radiusKm / EARTH_RADIUS_KM), 3),
    );
    group.add(
      new LineLoop(
        geometry,
        new LineBasicMaterial({
          color: RING_COLOUR,
          transparent: true,
          opacity: lineOpacity(opticalDepth),
          depthWrite: false,
        }),
      ),
    );
  }
  return group;
}
