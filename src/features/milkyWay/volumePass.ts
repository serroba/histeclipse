/**
 * A body in 3D drawn in space (#2038): each pixel's ray stepped through its light and dust
 * (`volumeShader.ts`) into a smaller picture first, then laid over the frame, its light added as
 * the flat picture's is (`picturePass.ts`). It is drawn through the galaxies' own projection
 * (`globe/galaxyProjection`), the rays worked out in double precision here, so the shader's
 * single precision only ever sees kiloparsecs round each body.
 */

import {
  AddEquation,
  BufferAttribute,
  BufferGeometry,
  Camera,
  ClampToEdgeWrapping,
  CustomBlending,
  DataTexture,
  DataUtils,
  HalfFloatType,
  LinearFilter,
  Mesh,
  NoBlending,
  OneFactor,
  OneMinusSrcAlphaFactor,
  RGBAFormat,
  Scene,
  ShaderMaterial,
  type Texture,
  WebGLRenderTarget,
} from 'three';
import { nth, type Triple } from '../../closeUp/gaussians';
import { cross, dot, MLY_PER_KPC, toFrame } from '../../closeUp/pictureSpace';
import { roundTable, type BodyVolume, type FaceMap, type Frame } from '../../closeUp/volume';
import type { Projection } from '../../globe/galaxyProjection';
import type { LayerHost } from '../../globe/layerHost';
import { compositeShader, fragmentShader, vertexShader } from './volumeShader';

/** Most pixels the bodies are traced at: they are soft, so a smaller picture scaled up loses
 * little, and a phone keeps its frame rate. */
const MOST_PIXELS = 400_000;
/** Texels a side of a rounder part's table. */
const ROUND_SIZE = 96;

/** A texture of `values`, `channels` a texel (1 or 3, or 4 as they are), as half floats. */
function halfTexture(
  size: number,
  values: Float32Array,
  channels: number,
  extra?: Float32Array,
): DataTexture {
  const data = new Uint16Array(size * size * 4);
  for (let texel = 0; texel < size * size; texel++) {
    for (let c = 0; c < 3; c++)
      data[texel * 4 + c] = DataUtils.toHalfFloat(nth(values, texel * channels + c));
    const fourth =
      extra !== undefined ? nth(extra, texel) : channels === 4 ? nth(values, texel * 4 + 3) : 0;
    data[texel * 4 + 3] = DataUtils.toHalfFloat(fourth);
  }
  const texture = new DataTexture(data, size, size, RGBAFormat, HalfFloatType);
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearFilter;
  texture.wrapS = ClampToEdgeWrapping;
  texture.wrapT = ClampToEdgeWrapping;
  texture.needsUpdate = true;
  return texture;
}

const empty = (): DataTexture => halfTexture(1, new Float32Array(4), 4);

/** A body's textures and fixed numbers for the shader. */
interface Loaded {
  readonly body: BodyVolume;
  readonly disc: DataTexture;
  readonly young: DataTexture;
  readonly round: DataTexture;
  readonly roundReach: readonly [number, number];
}

/** The disc's map for the GPU: its older stars' light, and its dust in the fourth channel; either
 * may be missing, as the Sombrero has dust but no disc of stars mapped. */
function discTexture(old: FaceMap | null, dust: FaceMap | null): DataTexture {
  const face = old ?? dust;
  if (face === null) return empty();
  const light = old?.values ?? new Float32Array(face.size * face.size * 3);
  return halfTexture(face.size, light, old?.channels ?? 3, dust?.values);
}

/** The map that sets where a body's disc texels lie, if it has one. */
export const discMap = (body: BodyVolume): FaceMap | null => body.old ?? body.dust;

function load(body: BodyVolume): Loaded {
  const map = (face: FaceMap | null) =>
    face === null ? empty() : halfTexture(face.size, face.values, face.channels);
  const roundReach = [Math.hypot(body.box[0], body.box[1]), body.box[2]] as const;
  return {
    body,
    disc: discTexture(body.old, body.dust),
    young: map(body.young),
    round:
      body.round.length === 0
        ? empty()
        : halfTexture(
            ROUND_SIZE,
            roundTable(body.round, ROUND_SIZE, roundReach[0], roundReach[1]),
            4,
          ),
    roundReach,
  };
}

/**
 * Where the camera is in `frame` (kpc), and the 3×3 matrix (column by column) that takes a
 * pixel's place on screen, (x, y, 1) from −1 to 1, to its ray's direction there.
 *
 * The globe's far plane is at infinity, so its matrix's depth row is its w row and it has no
 * inverse. Rows x, y and w are enough: the ray through screen place (u, v) is square to
 * x − u·w and to y − v·w, so it runs along their cross product, x×y + u·(y×w) + v·(w×x), which
 * is linear in (u, v, 1); it points where w grows, in front of the camera.
 */
export function rays(
  view: Pick<Projection, 'matrix' | 'eye'>,
  frame: Frame,
): { eye: Triple; turn: number[] } {
  const elements = view.matrix.elements;
  const row = (index: number): Triple => [
    nth(elements, index),
    nth(elements, 4 + index),
    nth(elements, 8 + index),
  ];
  const [x, y, w] = [row(0), row(1), row(3)];
  const ahead = cross(x, y);
  const forward = Math.sign(dot(w, ahead)) / Math.hypot(...ahead);
  const inFrame = (v: Triple) => frame.axes.map((axis) => forward * dot(axis, v));
  return {
    eye: toFrame(frame, [view.eye.x, view.eye.y, view.eye.z]),
    turn: [...inFrame(cross(y, w)), ...inFrame(cross(w, x)), ...inFrame(ahead)],
  };
}

function bodyUniforms(count: number) {
  const uniforms: Record<string, { value: unknown }> = { fade: { value: 0 } };
  for (let index = 0; index < count; index++)
    for (const name of [
      'eye',
      'turn',
      'box',
      'focus',
      'disc',
      'young',
      'extent',
      'hasDisc',
      'round',
      'roundReach',
      'hasRound',
      'layers',
      'reddening',
    ])
      uniforms[name + String(index)] = { value: null };
  return uniforms;
}

/** Sets slot `index`'s uniforms to `loaded` as `view` sees it. */
function setBody(
  uniforms: Record<string, { value: unknown }>,
  index: number,
  loaded: Loaded,
  view: Projection,
) {
  const { body } = loaded;
  const ray = rays(view, body.frame);
  const set = (name: string, value: unknown) => {
    const uniform = uniforms[name + String(index)];
    if (uniform !== undefined) uniform.value = value;
  };
  const dust = body.layers.dust;
  set('eye', ray.eye);
  set('turn', ray.turn);
  set('box', body.box);
  set('focus', body.focus);
  set('disc', loaded.disc);
  set('young', loaded.young);
  set('extent', discMap(body)?.extent ?? 1);
  set('hasDisc', discMap(body) === null ? 0 : 1);
  set('round', loaded.round);
  set('roundReach', loaded.roundReach);
  set('hasRound', body.round.length === 0 ? 0 : 1);
  const height = (profile: BodyVolume['layers']['old']) =>
    profile.kind === 'slab' ? profile.thickness : profile.height;
  set('layers', [
    height(body.layers.old),
    height(body.layers.young),
    height(dust),
    dust.kind === 'slab' ? 1 : 0,
  ]);
  set('reddening', body.reddening);
}

const quadGeometry = () => {
  const geometry = new BufferGeometry();
  geometry.setAttribute(
    'position',
    new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0]), 3),
  );
  geometry.setIndex([0, 1, 2, 2, 1, 3]);
  return geometry;
};

export interface VolumePass {
  /** Draws `bodies` over this frame as `view` sees them, faded by `weight`. */
  draw(view: Projection, bodies: readonly BodyVolume[], weight: number): void;
  dispose(): void;
}

/** How far a body is from the camera, Mly. */
const away = (body: BodyVolume, view: Projection) =>
  Math.hypot(
    body.frame.centre[0] - view.eye.x,
    body.frame.centre[1] - view.eye.y,
    body.frame.centre[2] - view.eye.z,
  );

/** Lays the traced image over the frame. */
function compositeMaterial(image: Texture): ShaderMaterial {
  return new ShaderMaterial({
    vertexShader,
    fragmentShader: compositeShader,
    uniforms: { image: { value: image } },
    transparent: true,
    depthTest: false,
    depthWrite: false,
    // As the flat picture's: its light added, the canvas opaque only as far as it is bright.
    blending: CustomBlending,
    blendEquation: AddEquation,
    blendSrc: OneFactor,
    blendDst: OneFactor,
    blendSrcAlpha: OneFactor,
    blendDstAlpha: OneMinusSrcAlphaFactor,
  });
}

export function volumePass(
  host: Pick<LayerHost, 'drawOver' | 'renderToTexture' | 'container'>,
): VolumePass {
  const camera = new Camera();
  const geometry = quadGeometry();
  const target = new WebGLRenderTarget(1, 1, { depthBuffer: false });
  target.texture.magFilter = LinearFilter;
  target.texture.minFilter = LinearFilter;
  const traced = new Scene();
  const shown = new Scene();
  const composite = compositeMaterial(target.texture);
  const quad = new Mesh(geometry, composite);
  quad.frustumCulled = false;
  shown.add(quad);
  let held: readonly BodyVolume[] = [];
  let loaded: Loaded[] = [];
  let material: ShaderMaterial | null = null;
  let mesh: Mesh | null = null;

  function release() {
    for (const { disc, young, round } of loaded)
      for (const texture of [disc, young, round]) texture.dispose();
    loaded = [];
    if (mesh !== null) traced.remove(mesh);
    material?.dispose();
    material = null;
  }

  function hold(bodies: readonly BodyVolume[]) {
    if (bodies === held) return;
    release();
    held = bodies;
    loaded = bodies.map(load);
    material = new ShaderMaterial({
      vertexShader,
      fragmentShader: fragmentShader(bodies.length),
      uniforms: bodyUniforms(bodies.length),
      depthTest: false,
      depthWrite: false,
      blending: NoBlending,
    });
    mesh = new Mesh(geometry, material);
    mesh.frustumCulled = false;
    traced.add(mesh);
  }

  function size() {
    const { clientWidth, clientHeight } = host.container;
    const ratio = Math.min(2, globalThis.devicePixelRatio || 1);
    const pixels = clientWidth * clientHeight * ratio * ratio;
    const share = ratio * Math.min(1, Math.sqrt(MOST_PIXELS / Math.max(1, pixels)));
    return [
      Math.max(1, Math.round(clientWidth * share)),
      Math.max(1, Math.round(clientHeight * share)),
    ] as const;
  }

  return {
    draw(view, bodies, weight) {
      hold(bodies);
      if (material === null || weight <= 0) return;
      const uniforms = material.uniforms as Record<string, { value: unknown }>;
      const farFirst = loaded.slice().sort((a, b) => away(b.body, view) - away(a.body, view));
      farFirst.forEach((body, index) => {
        setBody(uniforms, index, body, view);
      });
      const fade = uniforms['fade'];
      if (fade !== undefined) fade.value = weight;
      const [width, height] = size();
      if (target.width !== width || target.height !== height) target.setSize(width, height);
      host.renderToTexture(target, traced, camera);
      host.drawOver(shown, camera);
    },
    dispose() {
      release();
      target.dispose();
      geometry.dispose();
      composite.dispose();
      traced.clear();
      shown.clear();
    },
  };
}

/** How many kpc a body's box reaches from its centre, in Mly: for sizing it on screen. */
export function bodyReachMly(body: BodyVolume): number {
  return Math.hypot(...body.box) * MLY_PER_KPC;
}
