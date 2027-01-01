/**
 * Draws pictures nested one inside another round a point far away (`m87Pictures.ts`), over the
 * globe's frame, as `picturePass.ts` draws one. The smallest is a billion times nearer its middle
 * than it is to us, far finer than the GPU's numbers can place it from Earth: each corner is
 * worked out here in full precision, on screen already, and the GPU only fills between them.
 */

import {
  AddEquation,
  BufferAttribute,
  BufferGeometry,
  Camera,
  CustomBlending,
  DoubleSide,
  Mesh,
  OneFactor,
  OneMinusSrcAlphaFactor,
  Scene,
  ShaderMaterial,
  type Texture,
  TextureLoader,
  Vector2,
  Vector4,
} from 'three';
import type { Projection } from '../../../globe/galaxyProjection';
import type { LayerHost } from '../../../globe/layerHost';
import { facing, type PlacedPicture, smoothstep } from '../pictureInSpace';

const vertexShader = /* glsl */ `
attribute vec4 corner;
varying vec2 place;
void main() {
  place = uv;
  gl_Position = corner;
}
`;

const fragmentShader = /* glsl */ `
uniform sampler2D picture;
uniform float opacity;
uniform float edge;
uniform vec2 hidden;
varying vec2 place;
void main() {
  vec2 side = min(place, 1.0 - place);
  float soft = smoothstep(0.0, edge, side.x) * smoothstep(0.0, edge, side.y);
  vec3 light = texture2D(picture, place).rgb * opacity * soft;
  // What is behind shows less where the picture is brighter, and none of it through a shadow.
  float shade = 1.0 - smoothstep(hidden.x, hidden.y, distance(place, vec2(0.5)));
  gl_FragColor = vec4(light, max(shade * opacity, max(light.r, max(light.g, light.b))));
}
`;

/** One of the pictures: its file, where it is, how wide its edges fade, and how much shows. */
export interface Sheet {
  readonly id: string;
  readonly url: string;
  readonly placed: PlacedPicture;
  readonly framed?: true;
  /** Nothing behind shows through it this far from its middle, in shares of its width, fading to
   * the second. */
  readonly hides?: readonly [number, number];
  readonly weight: number;
}

export interface NestPass {
  /** Draws the sheets over this frame; how much of the clearest one shows, 0 to 1. */
  draw(view: Projection, sheets: readonly Sheet[]): number;
  dispose(): void;
}

type Load = (url: string, loaded: () => void) => Texture;
const loadTexture: Load = (url, loaded) => new TextureLoader().load(url, loaded);

const CORNERS = [
  [-1, -1],
  [1, -1],
  [-1, 1],
  [1, 1],
] as const;

/** A sheet's corners on screen, x, y, z and w each, all over the middle's w so that they are
 * near 1, as the GPU's numbers like them. */
export function cornersInView(
  { matrix }: Pick<Projection, 'matrix'>,
  { centre, right, up }: PlacedPicture,
): Float32Array | null {
  const at = new Vector4();
  const middle = at.set(centre.x, centre.y, centre.z, 1).applyMatrix4(matrix).w;
  if (middle <= 0) return null;
  return new Float32Array(
    CORNERS.flatMap(([across, along]) => {
      const { x, y, z } = centre.clone().addScaledVector(right, across).addScaledVector(up, along);
      at.set(x, y, z, 1).applyMatrix4(matrix).divideScalar(middle);
      // Depth is not tested: kept within what is drawn.
      return [at.x, at.y, 0, at.w];
    }),
  );
}

function makeSheet(texture: Texture, { framed, hides }: Sheet) {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(12), 3));
  geometry.setAttribute('corner', new BufferAttribute(new Float32Array(16), 4));
  geometry.setAttribute('uv', new BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), 2));
  geometry.setIndex([0, 1, 2, 2, 1, 3]);
  const material = new ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: {
      picture: { value: texture },
      opacity: { value: 0 },
      edge: { value: framed === true ? 0.08 : 0.004 },
      hidden: { value: new Vector2(...(hides ?? [-2, -1])) },
    },
    transparent: true,
    depthTest: false,
    depthWrite: false,
    // Its own light over what is behind it, and the canvas opaque only as far as it is bright.
    blending: CustomBlending,
    blendEquation: AddEquation,
    blendSrc: OneFactor,
    blendDst: OneMinusSrcAlphaFactor,
    blendSrcAlpha: OneFactor,
    blendDstAlpha: OneMinusSrcAlphaFactor,
    side: DoubleSide,
  });
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  return mesh;
}

export function nestPass(
  host: Pick<LayerHost, 'drawOver' | 'requestRender' | 'maxAnisotropy'>,
  load: Load = loadTexture,
): NestPass {
  const scene = new Scene();
  const camera = new Camera();
  const held = new Map<string, { mesh: ReturnType<typeof makeSheet>; ready: boolean }>();

  function hold(sheet: Sheet) {
    const { id, url } = sheet;
    const known = held.get(id);
    if (known !== undefined) return known;
    const entry = { ready: false } as { mesh: ReturnType<typeof makeSheet>; ready: boolean };
    const texture = load(url, () => {
      entry.ready = true;
      host.requestRender();
    });
    texture.anisotropy = host.maxAnisotropy;
    entry.mesh = makeSheet(texture, sheet);
    scene.add(entry.mesh);
    held.set(id, entry);
    return entry;
  }

  return {
    draw(view, sheets) {
      let most = 0;
      for (const { mesh } of held.values()) mesh.visible = false;
      for (const sheet of sheets) {
        const { mesh, ready } = hold(sheet);
        // Flat, and facing us: it fades as it turns edge on, and from behind nothing was seen.
        const weight = sheet.weight * smoothstep(0.1, 0.4, facing(sheet.placed, view.eye));
        const corners = ready && weight > 0 ? cornersInView(view, sheet.placed) : null;
        if (corners === null) continue;
        const corner = mesh.geometry.getAttribute('corner') as BufferAttribute;
        corner.copyArray(corners);
        corner.needsUpdate = true;
        mesh.material.uniforms['opacity'] = { value: weight };
        mesh.visible = true;
        most = Math.max(most, weight);
      }
      if (most > 0) host.drawOver(scene, camera);
      return most;
    },
    dispose() {
      for (const { mesh } of held.values()) {
        const picture = mesh.material.uniforms['picture']?.value as Texture | undefined;
        picture?.dispose();
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
      held.clear();
      scene.clear();
    },
  };
}
