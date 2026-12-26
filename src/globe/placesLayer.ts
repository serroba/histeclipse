/**
 * Thousands of places lit on the ground (#2077), such as gas flares and Roman mines, each a soft point of light: drawn by the
 * graphics card in one go, so a phone draws them as one thing. A year's change sends one number a
 * place; nothing is drawn while nothing changes.
 *
 * Three.js glue; each feature works out how bright its own places are.
 */

import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  NormalBlending,
  Points,
  ShaderMaterial,
  type WebGLRenderer,
} from 'three';

import { geoToVector } from './geo';
import type { LayerFactory, Triple } from './layerHost';

/** Places lit alike. The places are laid out again only when the list is another. */
export interface Lit {
  readonly at: readonly (readonly [number, number, ...unknown[]])[];
  /** Each place's light, in the places' order: none at 0, full at 1, and only wider past it. */
  readonly light: Float32Array<ArrayBuffer>;
  /** Linear red, green and blue. */
  readonly tint: Triple;
  /** The colour of its heart, where it is hottest. */
  readonly heart: Triple;
  /** Whether lights that overlap add up, as fires do; else a crowd of them keeps its colour. */
  readonly adds: boolean;
  /** How bright they all are, 0 to 1, from a distance in Earth radii; as bright from any without. */
  readonly from?: (distance: number) => number;
}

/** Just off the ground, so it is not lost in it. */
const LIFT = 1.0015;

const vertexShader = /* glsl */ `
#include <common>
#include <logdepthbuf_pars_vertex>
attribute float light;
uniform float scale;
uniform float ratio;
uniform float all;
varying float strength;
void main() {
  vec4 seen = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * seen;
  // Nearer, wider, but only as the square root: from afar the small ones still show, and close
  // by the large ones do not run into one another.
  float zoom = sqrt(scale / ratio / -seen.z);
  gl_PointSize = light > 0.0 ? ratio * min(zoom * (0.13 + 0.9 * light), 60.0) : 0.0;
  strength = light > 0.0 ? all * (0.45 + 0.55 * light) : 0.0;
  #include <logdepthbuf_vertex>
}
`;

const fragmentShader = /* glsl */ `
#include <logdepthbuf_pars_fragment>
uniform vec3 tint;
uniform vec3 heart;
varying float strength;
void main() {
  float near = max(0.0, 1.0 - 2.0 * distance(gl_PointCoord, vec2(0.5)));
  if (strength * near <= 0.0) discard;
  #include <logdepthbuf_fragment>
  // Its heart at the middle, its own colour round it.
  vec3 colour = mix(tint, heart, near * near * 0.6);
  gl_FragColor = vec4(colour, strength * near * near);
  #include <colorspace_fragment>
}
`;

/** Half the picture's height in its own dots, and how many of those a page's dot has. */
function measure(renderer: WebGLRenderer, material: ShaderMaterial, focal: number): void {
  const { uniforms } = material;
  if (uniforms['scale'] !== undefined)
    uniforms['scale'].value = (renderer.domElement.height / 2) * focal;
  if (uniforms['ratio'] !== undefined) uniforms['ratio'].value = renderer.getPixelRatio();
}

export const placesLayer: LayerFactory<Lit | null> = (host) => {
  const tint = new Color();
  const heart = new Color();
  const all = { value: 1 };
  const material = new ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: {
      scale: { value: 1 },
      ratio: { value: 1 },
      all,
      tint: { value: tint },
      heart: { value: heart },
    },
    transparent: true,
    depthWrite: false,
  });
  let from: Lit['from'];
  const geometry = new BufferGeometry();
  const points = new Points(geometry, material);
  points.name = 'extraction-places';
  points.frustumCulled = false;
  // After the detailed ground laid down close up, which would cover them.
  points.renderOrder = 1;
  points.visible = false;
  points.onBeforeRender = (renderer, _scene, camera) => {
    measure(renderer, material, camera.projectionMatrix.elements[5]);
    all.value = from?.(camera.position.length()) ?? 1;
  };
  host.onEarth.add(points);
  let laid: Lit['at'] | null = null;
  let light: Lit['light'] | null = null;

  function lay(at: Lit['at']): void {
    const places = new Float32Array(at.length * 3);
    at.forEach(([latitude, longitude], i) => {
      places.set(geoToVector({ latitude, longitude }, LIFT), i * 3);
    });
    geometry.setAttribute('position', new BufferAttribute(places, 3));
    laid = at;
  }

  return {
    update(lit) {
      points.visible = lit !== null;
      host.requestRender();
      if (lit === null) return;
      if (lit.at !== laid) lay(lit.at);
      if (lit.light !== light) geometry.setAttribute('light', new BufferAttribute(lit.light, 1));
      light = lit.light;
      from = lit.from;
      tint.setRGB(...lit.tint);
      heart.setRGB(...lit.heart);
      material.blending = lit.adds ? AdditiveBlending : NormalBlending;
    },
    dispose() {
      points.removeFromParent();
      geometry.dispose();
      material.dispose();
    },
  };
};
