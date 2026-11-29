import { Texture, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { createMoonMesh } from './moonMesh';
import { MOON_RADIUS_EARTH_RADII } from './spaceFrame';

describe('Earth’s Moon as a mesh', () => {
  it('Given its map and the Sun, Then it is the Moon’s size, hidden, sharing where the Sun is', () => {
    const map = new Texture();
    const sun = new Vector3(1, 2, 3);
    const moon = createMoonMesh(map, sun);
    expect(moon.visible).toBe(false);
    moon.geometry.computeBoundingSphere();
    expect(moon.geometry.boundingSphere?.radius).toBeCloseTo(MOON_RADIUS_EARTH_RADII, 6);
    const uniforms = moon.material.uniforms as Record<string, { value: unknown }>;
    expect(uniforms['map']?.value).toBe(map);
    expect(uniforms['sunPosition']?.value).toBe(sun);
  });

  it('Given its map’s longitude 0 at +X, Then it is turned to face +Z, where lookAt aims', () => {
    const moon = createMoonMesh(new Texture(), new Vector3());
    // A vertex on the equator at longitude 0: SphereGeometry's u = 0.5 lies at −X, turned −90°.
    const position = moon.geometry.getAttribute('position');
    const uv = moon.geometry.getAttribute('uv');
    let found = false;
    for (let k = 0; k < position.count; k += 1) {
      if (Math.abs(uv.getX(k) - 0.5) < 1e-9 && Math.abs(uv.getY(k) - 0.5) < 1e-9) {
        expect(position.getZ(k)).toBeCloseTo(MOON_RADIUS_EARTH_RADII, 6);
        found = true;
      }
    }
    expect(found).toBe(true);
  });
});
