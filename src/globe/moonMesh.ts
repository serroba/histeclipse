/**
 * Earth's Moon as a mesh (#379): tidally locked, its map's longitude 0 (at +X) turned to +Z,
 * which `lookAt()` aims at Earth, and shaded with Earth's shadow on it in an eclipse. Libration
 * (a few degrees of wobble) is left out.
 */

import { Mesh, ShaderMaterial, SphereGeometry, type Texture, type Vector3 } from 'three';

import { EARTH_SHADOW_ENLARGEMENT } from '../astro/occultation';
import { MOON_FRAGMENT, MOON_VERTEX } from './bodyShaders';
import { MOON_RADIUS_EARTH_RADII, SUN_RADIUS_EARTH_RADII } from './spaceFrame';

/** The Moon wearing `map`, lit from `sunPosition` (shared, moved in place); hidden at first. */
export function createMoonMesh(
  map: Texture,
  sunPosition: Vector3,
): Mesh<SphereGeometry, ShaderMaterial> {
  const geometry = new SphereGeometry(MOON_RADIUS_EARTH_RADII, 64, 32);
  geometry.rotateY(-Math.PI / 2);
  const moon = new Mesh(
    geometry,
    new ShaderMaterial({
      uniforms: {
        map: { value: map },
        sunPosition: { value: sunPosition },
        sunRadius: { value: SUN_RADIUS_EARTH_RADII },
        earthRadius: { value: EARTH_SHADOW_ENLARGEMENT },
      },
      vertexShader: MOON_VERTEX,
      fragmentShader: MOON_FRAGMENT,
    }),
  );
  moon.visible = false;
  return moon;
}
