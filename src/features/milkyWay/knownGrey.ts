/**
 * The model in grey (#2339). With colour saying how we know it, the Galaxy's model gives up its
 * colours: its points and the glow at its centre lose their hue and some of their light, so that
 * whatever is still in colour is a star measured one by one (`starsLayer.ts`) or the mark of
 * them all (`measuredMark.ts`). One number per material, set when the choice is made: no point
 * is touched, and at 0 each colour is drawn exactly as it was.
 */

import { NormalBlending, type Material } from 'three';

/** What three.js's point and sprite shaders both end their colour with. */
export const COLOUR_OUT = 'outgoingLight = diffuseColor.rgb;';
/** A material to turn grey, and what grey: `kept` of each colour's light as the eye weighs it
 * (Rec. 709); or one `flat` grey for all of it, where its points' light adds up to white: then
 * they are drawn over one another while grey, not added. */
export type Greyable =
  | { readonly material: Material; readonly kept: number }
  | { readonly material: Material; readonly flat: number };

/** The grey a colour turns to, as GLSL. */
const greyOf = (to: Greyable): string =>
  'flat' in to
    ? `vec3(${to.flat.toFixed(3)})`
    : `vec3(${to.kept.toFixed(3)} * dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722)))`;

/** Give a material a `grey` to be drawn by, 0 (its own colours) to 1; how to set it. */
function greyable(to: Greyable): (grey: boolean) => void {
  const { material } = to;
  const uniform = { value: 0 };
  const own = material.blending;
  // three.js shares a compiled shader among materials alike: these differ by their grey.
  material.customProgramCacheKey = () => greyOf(to);
  material.onBeforeCompile = (shader) => {
    shader.uniforms['grey'] = uniform;
    shader.fragmentShader = `uniform float grey;\n${shader.fragmentShader.replace(
      COLOUR_OUT,
      `outgoingLight = mix(diffuseColor.rgb, ${greyOf(to)}, grey);`,
    )}`;
  };
  return (grey) => {
    uniform.value = Number(grey);
    material.blending = grey && 'flat' in to ? NormalBlending : own;
  };
}

/** `materials` made to turn grey together: the returned function says whether they are. */
export function greyed(materials: readonly Greyable[]): (grey: boolean) => void {
  const each = materials.map(greyable);
  return (grey) => {
    for (const set of each) set(grey);
  };
}
