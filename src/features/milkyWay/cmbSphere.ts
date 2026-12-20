/**
 * The sphere of the oldest light (#1951): where the microwave background we see today left from,
 * drawn with Planck's map, over the globe's frame in a scene of its own as the galaxy points are
 * (galaxyPoints.ts), in millions of light-years from Earth, as near as space then had it.
 *
 * As it is set free it glows the colour of its temperature, about 3,000 kelvin, its ripples of 1
 * part in 100,000 shown far stronger; the glow reddens and fades as space stretches the light,
 * and below the Draper point the dark ages begin. From then the map is drawn in made-up colours,
 * warm red, cool blue, as the microwaves it has become can't be seen. Once the galaxies light up
 * it thins to a veil, so they show through.
 *
 * It is drawn only from outside, fading as the camera nears it: from inside, as today's view from
 * Earth is, it would cover the whole screen, a faint veil not worth a full-screen pass each frame,
 * which stalled software-drawn frames on CI.
 */

import {
  Camera,
  Color,
  FrontSide,
  LinearFilter,
  Mesh,
  NoColorSpace,
  RepeatWrapping,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  TextureLoader,
  type Texture,
} from 'three';
import { CMB_AGE, expansionAt } from '../../astro/expansion';
import { blackbodyColour, cmbGlow, cmbTemperature, galaxiesShown } from '../../deepTime/cosmicTime';
import type { Projection } from '../../globe/galaxyProjection';
import type { LayerHost } from '../../globe/layerHost';

/** The texture the pipeline writes (`histeclipse-pipeline cmb-sky`). */
export const CMB_TEXTURE = 'textures/cmb-planck.webp';
/** Where the oldest light we see left from, today's distance, Mly. */
export const LAST_SCATTERING_MLY = expansionAt(CMB_AGE).comoving * 1000;
/** How much stronger than the eye would see them its ripples are drawn while it glows. */
const RIPPLE_STRENGTH = 0.45;
/** What is left of the sphere once the galaxies have lit up: a veil. */
const VEIL = 0.14;
/** The sphere fades out as the camera comes within this fraction of its radius of its surface. */
const APPROACH = 0.5;

const vertexShader = /* glsl */ `
uniform float radius;
varying vec3 direction;
void main() {
  direction = position;
  vec4 clip = projectionMatrix * modelViewMatrix * vec4(position * radius, 1.0);
  // Ignore the globe's near and far planes, as the galaxy points do.
  clip.z = 0.0;
  gl_Position = clip;
}
`;

const fragmentShader = /* glsl */ `
uniform sampler2D map;
uniform vec3 tint;
uniform float glow;
uniform float opacity;
varying vec3 direction;
const float PI = 3.141592653589793;
// Made-up colours for the microwaves: cool blue, through pale, to warm red.
vec3 madeUp(float t) {
  vec3 pale = vec3(0.93, 0.88, 0.8);
  return t < 0.0 ? mix(pale, vec3(0.05, 0.25, 0.8), -t) : mix(pale, vec3(0.85, 0.18, 0.05), t);
}
void main() {
  // The texture is equatorial: right ascension east from 0h, declination up from the south.
  vec3 d = normalize(direction);
  vec2 uv = vec2(fract(atan(d.y, d.x) / (2.0 * PI)), 0.5 + asin(clamp(d.z, -1.0, 1.0)) / PI);
  float ripple = (texture2D(map, uv).r * 255.0 - 128.0) / 127.0;
  vec3 seen = tint * (1.0 + ${String(RIPPLE_STRENGTH)} * ripple);
  vec3 colour = mix(madeUp(ripple) * 0.75, seen, glow);
  gl_FragColor = vec4(colour, opacity * mix(0.55, 1.0, glow));
}
`;

export interface CmbSphere {
  /** Draws the sphere over this frame at `ageGyr`, as `view` sees it from `cameraMly` away. */
  draw(view: Projection, cameraMly: number, ageGyr: number): void;
  dispose(): void;
}

/** How strongly the sphere is drawn at `ageGyr`, 0 to 1: whole until the galaxies light up. */
export function cmbOpacity(ageGyr: number): number {
  return 1 - (1 - VEIL) * galaxiesShown(ageGyr);
}

function texture(url: string, ready: () => void): Texture {
  const map = new TextureLoader().load(url, ready);
  map.colorSpace = NoColorSpace;
  map.wrapS = RepeatWrapping;
  // No mipmaps: where right ascension wraps, a mip level would draw a seam.
  map.generateMipmaps = false;
  map.minFilter = LinearFilter;
  return map;
}

export function cmbSphere(
  host: Pick<LayerHost, 'drawOver' | 'requestRender'>,
  base: string,
): CmbSphere {
  const scene = new Scene();
  const camera = new Camera();
  let loaded = false;
  let map: Texture | null = null;
  const uniforms = {
    map: { value: null as Texture | null },
    radius: { value: LAST_SCATTERING_MLY },
    tint: { value: new Color() },
    glow: { value: 1 },
    opacity: { value: 1 },
  };
  const material = new ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    side: FrontSide,
  });
  const geometry = new SphereGeometry(1, 96, 48);
  const sphere = new Mesh(geometry, material);
  sphere.frustumCulled = false;
  sphere.matrixAutoUpdate = false;
  scene.add(sphere);
  return {
    draw(view, cameraMly, ageGyr) {
      // Fetched the first time there is a sphere to draw.
      if (map === null) {
        map = texture(`${base}${CMB_TEXTURE}`, () => {
          loaded = true;
          host.requestRender();
        });
        uniforms.map.value = map;
      }
      if (!loaded) return;
      const glow = cmbGlow(ageGyr);
      uniforms.glow.value = glow;
      uniforms.tint.value.setRGB(...blackbodyColour(cmbTemperature(ageGyr)));
      const out = cameraMly / (LAST_SCATTERING_MLY * view.stretch) - 1;
      const near = Math.min(1, Math.max(0, out / APPROACH));
      if (near === 0) return;
      uniforms.opacity.value = cmbOpacity(ageGyr) * near;
      camera.projectionMatrix.copy(view.matrix);
      camera.projectionMatrixInverse.copy(view.matrix).invert();
      host.drawOver(scene, camera);
    },
    dispose() {
      geometry.dispose();
      material.dispose();
      map?.dispose();
      scene.clear();
    },
  };
}
