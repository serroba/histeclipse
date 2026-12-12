/**
 * The Milky Way's band across the sky view: where the Galaxy's plane lies for the place, the
 * moment and so the time of year shown, from the Galactic coordinate frame. Each pixel of the
 * band's dome finds its own direction (`fragmentDirection`), turns it into Galactic longitude
 * and latitude by one matrix set at each moment, and glows by how near the plane it is.
 *
 * The place of the band is exact. Its glow is a sketch, not a photograph: a band a few degrees
 * wide, brighter and thicker towards the Galactic centre in Sagittarius, fading away from it;
 * its dark lanes are not drawn. It shows only in a dark sky, as the stars' limit says: gone by
 * twilight, as the real one is.
 */

import {
  AdditiveBlending,
  BackSide,
  Matrix3 as ThreeMatrix3,
  Mesh,
  ShaderMaterial,
  SphereGeometry,
} from 'three';
import { multiply, transpose, type Matrix3, type Vector3 } from '../astro/matrix';
import { FRAGMENT_DIRECTION, DOME_VERTEX } from './skyShaders';
import type { ProjectionUniforms } from './skyFrame';

/**
 * J2000 (ICRS) to Galactic coordinates: rows are the Galactic axes, x towards the centre, y
 * towards longitude 90° (the way the Galaxy turns), z to the north Galactic pole. Skyfield's
 * `galactic_frame` (Galactic System II), which agrees with the Hipparcos definition to 10⁻⁷.
 */
export const J2000_TO_GALACTIC: Matrix3 = [
  [-0.0548755394, -0.8734371047, -0.4838349918],
  [0.4941094536, -0.4448295943, 0.7469822487],
  [-0.8676661357, -0.1980763896, 0.4559837945],
];

/** The scene's axes from the horizon frame's: x east, y up, z south (`skyFrame.toScene`). */
const SCENE_FROM_HORIZON: Matrix3 = [
  [1, 0, 0],
  [0, 0, 1],
  [0, -1, 0],
];

/**
 * From a direction in the scene to Galactic coordinates, for the moment whose horizon matrix
 * (`horizonMatrix`, J2000 to x east, y north, z up) is `horizon`. Refraction, a fraction of a
 * degree low in the sky, is left out: the band is broad and soft.
 */
export function sceneToGalactic(horizon: Matrix3): Matrix3 {
  return multiply(J2000_TO_GALACTIC, multiply(transpose(horizon), transpose(SCENE_FROM_HORIZON)));
}

const DEGREES = 180 / Math.PI;

/** Galactic longitude (−180° to 180°, 0 at the centre) and latitude of a Galactic vector. */
export function galacticOf([x, y, z]: Vector3): { l: number; b: number } {
  const length = Math.hypot(x, y, z);
  return { l: Math.atan2(y, x) * DEGREES, b: Math.asin(z / length) * DEGREES };
}

/** The band's glow, 0 to 1, at Galactic longitude `l` and latitude `b`, degrees: the sketch. */
export function bandGlow(l: number, b: number): number {
  const towardsCentre = Math.exp(-((l / 50) ** 2));
  const width = 4 + 4 * Math.exp(-((l / 25) ** 2));
  return (0.35 + 0.65 * towardsCentre) * Math.exp(-0.5 * (b / width) ** 2);
}

/** How much of the band shows for the faintest star that can be seen: none in twilight. */
export function bandVisibility(limit: number): number {
  const t = Math.min(1, Math.max(0, (limit - 4.5) / 1.5));
  return t * t * (3 - 2 * t);
}

/** The same glow in GLSL, and the band's colour: the stars' white, a little blue. */
const BAND_FRAGMENT = /* glsl */ `
  ${FRAGMENT_DIRECTION}
  uniform mat3 sceneToGalactic;
  uniform float visibility;

  void main() {
    vec3 direction = fragmentDirection();
    float altitude = degrees(asin(clamp(direction.y, -1.0, 1.0)));
    if (altitude < 0.0 || visibility <= 0.0) discard;
    vec3 g = sceneToGalactic * direction;
    float l = degrees(atan(g.y, g.x));
    float b = degrees(asin(clamp(g.z, -1.0, 1.0)));
    float towardsCentre = exp(-pow(l / 50.0, 2.0));
    float width = 4.0 + 4.0 * exp(-pow(l / 25.0, 2.0));
    float glow = (0.35 + 0.65 * towardsCentre) * exp(-0.5 * pow(b / width, 2.0));
    // Dimmed near the horizon, through more air, as the stars are.
    float air = smoothstep(0.0, 20.0, altitude);
    gl_FragColor = vec4(vec3(0.72, 0.78, 0.95) * glow * visibility * air * 0.28, 1.0);
  }
`;

/** The band as drawn: a dome of its own, under the stars. */
export class SkyBand {
  readonly mesh: Mesh;
  readonly uniforms;

  constructor(projection: ProjectionUniforms) {
    this.uniforms = {
      ...projection,
      sceneToGalactic: { value: new ThreeMatrix3() },
      visibility: { value: 0 },
    };
    this.mesh = new Mesh(
      new SphereGeometry(400, 64, 32),
      new ShaderMaterial({
        uniforms: this.uniforms,
        vertexShader: DOME_VERTEX,
        fragmentShader: BAND_FRAGMENT,
        side: BackSide,
        blending: AdditiveBlending,
        transparent: true,
        depthTest: false,
        depthWrite: false,
      }),
    );
    this.mesh.frustumCulled = false;
    // After the sky's dome, before the stars.
    this.mesh.renderOrder = 0.5;
  }

  /** Lay the band for a moment's horizon, as faint as the darkness of the sky allows. */
  place(horizon: Matrix3, limit: number): void {
    const m = sceneToGalactic(horizon);
    // Row by row: three.js sets a Matrix3 row-major and GLSL applies it as written.
    this.uniforms.sceneToGalactic.value.set(...m[0], ...m[1], ...m[2]);
    this.uniforms.visibility.value = bandVisibility(limit);
    this.mesh.visible = this.uniforms.visibility.value > 0;
  }
}
