/**
 * The selected body's picture in space (#2037), or the glow standing in for a nearby galaxy's,
 * drawn over the globe's frame
 * (`LayerHost.drawOver`) through the galaxies' own projection (`globe/galaxyProjection`), in
 * millions of light-years from Earth, as `galaxyPoints` draws them: one sheet, its picture
 * added to the light behind it, so the dark round its galaxies stays the sky's, its edges
 * softened so no frame shows. It fades in as it grows past its marker on screen and out as it
 * turns edge on (`pictureWeight`).
 */

import {
  AddEquation,
  BufferAttribute,
  BufferGeometry,
  Camera,
  CustomBlending,
  DataTexture,
  FrontSide,
  LinearFilter,
  OneFactor,
  OneMinusSrcAlphaFactor,
  Mesh,
  Scene,
  ShaderMaterial,
  type Texture,
  TextureLoader,
} from 'three';
import type { Projection } from '../../globe/galaxyProjection';
import type { LayerHost } from '../../globe/layerHost';
import {
  facing,
  glowPixels,
  pictureCorners,
  pictureWeight,
  type PlacedPicture,
} from './pictureInSpace';

const vertexShader = /* glsl */ `
varying vec2 place;
void main() {
  place = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const fragmentShader = /* glsl */ `
uniform sampler2D picture;
uniform float opacity;
varying vec2 place;
void main() {
  // The last 8% of each side fades to nothing, so the frame does not show against the sky.
  vec2 edge = min(place, 1.0 - place);
  float soft = smoothstep(0.0, 0.08, edge.x) * smoothstep(0.0, 0.08, edge.y);
  vec3 light = texture2D(picture, place).rgb * opacity * soft;
  // Its light, covering the page behind the canvas only as far as it is bright.
  gl_FragColor = vec4(light, max(light.r, max(light.g, light.b)));
}
`;

/** What to draw, and where it is: a picture, from its file, or the glow of a colour (#rrggbb)
 * that stands in for one. */
export type Shown = { readonly id: string; readonly placed: PlacedPicture } & (
  { readonly url: string } | { readonly glow: string }
);

export interface PicturePass {
  /** Draws `shown` over this frame as `view` sees it, or nothing for null; how much of it
   * shows, from 0 to 1, for its marker to give way. */
  draw(view: Projection, shown: Shown | null): number;
  dispose(): void;
}

type Load = (url: string, loaded: (texture: Texture) => void) => Texture;

const loadTexture: Load = (url, loaded) => new TextureLoader().load(url, loaded);

/** A glow's pixels a side: it is smooth, so few are needed. */
const GLOW_SIZE = 64;

function glowTexture(colour: string): Texture {
  const texture = new DataTexture(glowPixels(colour, GLOW_SIZE), GLOW_SIZE, GLOW_SIZE);
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

/** The sheet's look: its picture's light, faded by `opacity`, drawn over all else. */
function sheetMaterial(uniforms: {
  picture: { value: Texture | null };
  opacity: { value: number };
}): ShaderMaterial {
  return new ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    // Its light added to what is behind it; the canvas made opaque only as far as it is bright:
    // where space is the page's own background through the canvas, a sheet opaque throughout
    // would black that out round what it shows.
    blending: CustomBlending,
    blendEquation: AddEquation,
    blendSrc: OneFactor,
    blendDst: OneFactor,
    blendSrcAlpha: OneFactor,
    blendDstAlpha: OneMinusSrcAlphaFactor,
    // Its face is to Earth: from behind it is not drawn.
    side: FrontSide,
  });
}

export function picturePass(
  host: Pick<LayerHost, 'drawOver' | 'requestRender' | 'maxAnisotropy' | 'container'>,
  load: Load = loadTexture,
): PicturePass {
  const scene = new Scene();
  // The view's matrix already takes millions of light-years to the screen.
  const camera = new Camera();
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(12), 3));
  geometry.setAttribute('uv', new BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), 2));
  geometry.setIndex([0, 1, 2, 2, 1, 3]);
  const uniforms = { picture: { value: null as Texture | null }, opacity: { value: 0 } };
  const material = sheetMaterial(uniforms);
  const sheet = new Mesh(geometry, material);
  sheet.frustumCulled = false;
  sheet.matrixAutoUpdate = false;
  scene.add(sheet);
  let id: string | null = null;
  let ready = false;

  function hold(shown: Shown) {
    if (shown.id === id) return;
    id = shown.id;
    ready = false;
    uniforms.picture.value?.dispose();
    const texture =
      'url' in shown
        ? load(shown.url, () => {
            if (uniforms.picture.value !== texture) return;
            ready = true;
            host.requestRender();
          })
        : glowTexture(shown.glow);
    ready = !('url' in shown);
    // The picture's own bytes, drawn as they are: the canvas is sRGB too.
    texture.anisotropy = host.maxAnisotropy;
    uniforms.picture.value = texture;
    const position = geometry.getAttribute('position') as BufferAttribute;
    position.copyArray(pictureCorners(shown.placed));
    position.needsUpdate = true;
    geometry.computeBoundingSphere();
  }

  return {
    draw(view, shown) {
      const { dataset } = host.container;
      if (shown === null) {
        delete dataset['pictureInSpace'];
        return 0;
      }
      hold(shown);
      const middle = view.project(shown.placed.centre);
      const size = middle === null ? 0 : middle.scale * view.stretch * shown.placed.extentMly;
      const weight = pictureWeight(size, facing(shown.placed, view.eye));
      if (!ready || weight <= 0) {
        delete dataset['pictureInSpace'];
        return ready ? weight : 0;
      }
      uniforms.opacity.value = weight;
      camera.projectionMatrix.copy(view.matrix);
      camera.projectionMatrixInverse.copy(view.matrix).invert();
      host.drawOver(scene, camera);
      dataset['pictureInSpace'] = shown.id;
      return weight;
    },
    dispose() {
      delete host.container.dataset['pictureInSpace'];
      uniforms.picture.value?.dispose();
      geometry.dispose();
      material.dispose();
      scene.clear();
    },
  };
}
