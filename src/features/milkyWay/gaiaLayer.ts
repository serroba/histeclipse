/**
 * The stars Gaia measured, seen from outside (#2340): a sample of the bright ones within 10,000
 * light-years of the Sun, each at its place in space, filling the outline marked "Measured star
 * by star" (`measuredMark.ts`). Coming in they give way to the Hipparcos stars (`starsLayer.ts`),
 * so none is drawn twice. If their file cannot be had, the mark stays as the Hipparcos stars
 * have it.
 */

import { AdditiveBlending, BufferAttribute, BufferGeometry, Points, ShaderMaterial } from 'three';
import type { GaiaStars } from '../../data/gaiaStars';
import type { LayerHost } from '../../globe/layerHost';
import { gaiaColours, gaiaDrawn, gaiaStrength, gaiaWanted } from './gaiaLight';
import type { MeasuredMark } from './measuredMark';
import { outlineRadius } from './measuredPart';
import { modelBlend } from './starLight';

/** The three.js layer the Galaxy's view draws alone (`galaxyLayer.ts`): these are on it too. */
const GALAXY_ONLY = 1;
/** Milliseconds the camera stays where they are seen before their file is asked for: a flight
 * past the Galaxy fetches nothing. */
const STAYS = 1000;

const VERTEX = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_vertex>
  attribute vec4 colour;
  attribute float twin;
  uniform float strength;
  uniform float alone;
  uniform float pixelRatio;
  uniform float reach;
  varying vec4 vColour;
  void main() {
    // One the Hipparcos stars have too waits until they have gone.
    vColour = vec4(colour.rgb, colour.a * strength * (1.0 - twin * (1.0 - alone)));
    // Fainter towards the reach, which is where the sample stops and not an edge of anything.
    vColour.a *= 1.0 - smoothstep(0.55, 1.0, length(position) / reach);
    gl_PointSize = (1.2 + colour.a) * pixelRatio;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    #include <logdepthbuf_vertex>
  }
`;

const FRAGMENT = /* glsl */ `
  #include <logdepthbuf_pars_fragment>
  varying vec4 vColour;
  void main() {
    #include <logdepthbuf_fragment>
    float r = 2.0 * length(gl_PointCoord - vec2(0.5));
    gl_FragColor = vec4(vColour.rgb, vColour.a * (1.0 - smoothstep(0.5, 1.0, r)));
  }
`;

function gaiaCloud(stars: GaiaStars) {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(stars.positions, 3));
  geometry.setAttribute('colour', new BufferAttribute(gaiaColours(stars), 4, true));
  const twins = new Uint8Array(stars.count);
  for (const place of stars.hipparcos) twins[place] = 1;
  geometry.setAttribute('twin', new BufferAttribute(twins, 1));
  const uniforms = {
    strength: { value: 0 },
    alone: { value: 0 },
    reach: { value: stars.reach },
    pixelRatio: { value: Math.min(globalThis.devicePixelRatio || 1, 2) },
  };
  const material = new ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  });
  const points = new Points(geometry, material);
  points.name = 'gaia-stars';
  points.frustumCulled = false;
  points.visible = false;
  points.matrixAutoUpdate = false;
  points.layers.enable(GALAXY_ONLY);
  /** Draw them for a camera `lightYears` out, seeing `fov` degrees: true if that changes the
   * picture. */
  const seenFrom = (lightYears: number, fov: number, known: boolean): boolean => {
    const radius = outlineRadius(stars.reach, lightYears, fov, globalThis.innerHeight);
    const strength = gaiaStrength(stars.count, radius, lightYears, known);
    if (uniforms.strength.value === strength && points.visible === strength > 0) return false;
    uniforms.strength.value = strength;
    uniforms.alone.value = modelBlend(lightYears) === 1 ? 1 : 0;
    geometry.setDrawRange(0, gaiaDrawn(stars.count, radius));
    points.visible = strength > 0;
    return true;
  };
  return { points, seenFrom };
}

/** The `mark`, with Gaia's stars in it once `want` has brought them: null if they cannot be had. */
export function gaiaStars(
  host: Pick<LayerHost, 'scene' | 'camera' | 'container' | 'afterRender' | 'requestRender'>,
  mark: MeasuredMark,
  want: () => Promise<GaiaStars | null>,
): MeasuredMark {
  let cloud: ReturnType<typeof gaiaCloud> | null = null;
  let at: readonly number[] | null = null;
  let staying: ReturnType<typeof setTimeout> | undefined;
  let asked = false;

  /** Light-years from Earth to the camera, or none where the stars are not shown. */
  const lightYears = (): number =>
    at === null ? 0 : host.camera.position.length() / Math.hypot(...at.slice(0, 3));

  function ask(): void {
    staying = undefined;
    if (!gaiaWanted(lightYears())) return;
    asked = true;
    void want().then((stars) => {
      if (stars === null) return;
      cloud = gaiaCloud(stars);
      host.scene.add(cloud.points);
      mark.drawn(stars.reach);
      draw();
      host.requestRender();
    });
  }

  function draw(): void {
    const from = lightYears();
    if (cloud !== null) {
      if (at !== null) {
        cloud.points.matrix.fromArray(at);
        cloud.points.matrixWorldNeedsUpdate = true;
      }
      if (cloud.seenFrom(from, host.camera.fov, host.container.hasAttribute('data-known')))
        host.requestRender();
    } else if (!asked && gaiaWanted(from)) staying ??= setTimeout(ask, STAYS);
    else {
      clearTimeout(staying);
      staying = undefined;
    }
  }

  host.afterRender(draw);
  return {
    place(matrix) {
      at = matrix;
      mark.place(matrix);
      draw();
    },
    stars(stars) {
      mark.stars(stars);
    },
    drawn(reach) {
      mark.drawn(reach);
    },
  };
}
