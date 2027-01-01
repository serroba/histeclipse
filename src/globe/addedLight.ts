/**
 * Light added to the view: a glow, a corona, the Galaxy. The page's own sky shows through the
 * canvas, so each pixel says how opaque it is. Light must be as opaque there as it is bright. A
 * pixel with colour and no opacity is not one that browsers agree on: put straight on the page it
 * shows, but where the page's colours are first turned into a wider screen's (Display P3, as on
 * Apple's) it is divided by its opacity, and is gone.
 */

import { AddEquation, CustomBlending, OneFactor } from 'three';

/** The blending that adds light, and its opacity with it. */
export const ADDED_LIGHT = {
  transparent: true,
  depthWrite: false,
  blending: CustomBlending,
  blendEquation: AddEquation,
  blendSrc: OneFactor,
  blendDst: OneFactor,
  blendSrcAlpha: OneFactor,
  blendDstAlpha: OneFactor,
} as const;

/** GLSL: `light` as a pixel, as opaque as it is bright. */
export const AS_LIGHT = /* glsl */ `
vec4 asLight(vec3 light) {
  return vec4(light, clamp(max(light.r, max(light.g, light.b)), 0., 1.));
}
`;
