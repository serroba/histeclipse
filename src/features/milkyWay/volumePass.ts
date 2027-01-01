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
  Data3DTexture,
  HalfFloatType,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  NoBlending,
  OneFactor,
  OneMinusSrcAlphaFactor,
  RGBAFormat,
  Scene,
  ShaderMaterial,
  type Texture,
} from 'three';
import { nth, type Triple } from '../../closeUp/gaussians';
import { cross, dot, MLY_PER_KPC, toFrame, unit } from '../../closeUp/pictureSpace';
import type { Frame } from '../../closeUp/volume';
import { smoothstep } from './pictureInSpace';
import type { PreparedBody, TextureMap } from './volumeMaps';
import type { Projection } from '../../globe/galaxyProjection';
import { afterGraphicsReset } from '../../globe/graphicsReset';
import type { LayerHost } from '../../globe/layerHost';
import { type BodyMaps, compositeShader, fragmentShader, vertexShader } from './volumeShader';
import { volumeDetail } from './volumeDetail';

function textureOf(map: TextureMap | null) {
  const { data, size } = map ?? { data: new Uint16Array(4), size: 1 };
  const texture = new DataTexture(data, size, size, RGBAFormat, HalfFloatType);
  texture.magFilter = LinearFilter;
  if (map?.levels) texture.mipmaps = map.levels;
  texture.minFilter = map?.levels ? LinearMipmapLinearFilter : LinearFilter;
  texture.wrapS = ClampToEdgeWrapping;
  texture.wrapT = ClampToEdgeWrapping;
  texture.needsUpdate = true;
  return texture;
}

function gridOf(grid: PreparedBody['grid']) {
  const density = grid
    ? new Data3DTexture(grid.data, grid.size, grid.size, grid.slices)
    : new Data3DTexture(new Uint8Array(4), 1, 1, 1);
  density.magFilter = LinearFilter;
  density.minFilter = LinearFilter;
  density.needsUpdate = true;
  return density;
}

function load(body: PreparedBody) {
  return {
    body,
    density: gridOf(body.grid),
    disc: textureOf(body.disc),
    young: textureOf(body.young),
    round: textureOf(body.round),
  };
}
type Loaded = ReturnType<typeof load>;

/** Which maps each body has, for the shader to declare no others. */
const mapsOf = ({ disc, young, round, grid }: PreparedBody): BodyMaps => ({
  disc: disc !== null,
  young: young !== null,
  round: round !== null,
  density: grid !== null,
});

/** A stand-in is whole within the first of these angles of our line of sight, gone by the second. */
const ON_LINE_DEGREES = [5, 20] as const;

/** How much of `body` shows to a camera at `eye`: all of it, but for one that is only a stand-in
 * for what Earth sees there. */
export function strengthOf(
  { onOurLine, frame }: Pick<PreparedBody, 'onOurLine' | 'frame'>,
  eye: { readonly x: number; readonly y: number; readonly z: number },
): number {
  if (onOurLine !== true) return 1;
  const [x, y, z] = frame.centre;
  const ahead = unit([x - eye.x, y - eye.y, z - eye.z]);
  const angle = Math.acos(Math.min(1, Math.max(-1, dot(ahead, unit(frame.centre)))));
  return 1 - smoothstep(ON_LINE_DEGREES[0], ON_LINE_DEGREES[1], (angle * 180) / Math.PI);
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
  const uniforms: Record<string, { value: unknown }> = {
    fade: { value: 0 },
    raySteps: { value: 48 },
    order: { value: Array.from({ length: count }, (_, index) => index) },
  };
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
      'strength',
      'density',
      'hasGrid',
      'round',
      'roundReach',
      'hasRound',
      'fadeRadius',
      'edgeLight',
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
  frame: Frame,
) {
  const { body } = loaded;
  const ray = rays(view, frame);
  const set = (name: string, value: unknown) => {
    const uniform = uniforms[name + String(index)];
    if (uniform !== undefined) uniform.value = value;
  };
  const dust = body.layers.dust;
  set('strength', strengthOf({ onOurLine: body.onOurLine ?? false, frame }, view.eye));
  set('eye', ray.eye);
  set('turn', ray.turn);
  set('box', body.box);
  set('focus', body.focus);
  set('disc', loaded.disc);
  set('density', loaded.density);
  set('hasGrid', body.grid ? 1 : 0);
  set('young', loaded.young);
  set('extent', body.extent);
  set('hasDisc', body.disc === null ? 0 : 1);
  set('round', loaded.round);
  set('roundReach', [Math.hypot(body.box[0], body.box[1]), body.box[2]]);
  set('hasRound', body.round === null ? 0 : 1);
  const height = (profile: PreparedBody['layers']['old']) =>
    profile.kind === 'slab' ? profile.thickness : profile.height;
  set('fadeRadius', body.fadeRadius ?? 0);
  set('edgeLight', body.edgeLight ?? 1);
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
  /** Draws `bodies` over this frame as `view` sees them, faded by `weight`; one with a frame in
   * `moved`, by its id, there instead of in its own. */
  draw(
    view: Projection,
    bodies: readonly PreparedBody[],
    weight: number,
    moved?: ReadonlyMap<string, Frame>,
  ): void;
  dispose(): void;
}

/** How far a body is from the camera, Mly. */
const away = ({ centre }: Frame, { eye }: Projection) =>
  Math.hypot(centre[0] - eye.x, centre[1] - eye.y, centre[2] - eye.z);

/** Lays the traced image over the frame. */
function compositeMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    vertexShader,
    fragmentShader: compositeShader,
    uniforms: { image: { value: null } },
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

/** `blank`: what the trace reads where a body has no map. A disc with no young stars does read
 * theirs, for how far the disc bends: it must be zero. */
function tracingMaterial(
  bodies: readonly PreparedBody[],
  blank: { readonly map: Texture; readonly grid: Texture },
) {
  return new ShaderMaterial({
    vertexShader,
    fragmentShader: fragmentShader(bodies.map(mapsOf)),
    uniforms: {
      ...bodyUniforms(bodies.length),
      noMap: { value: blank.map },
      noGrid: { value: blank.grid },
    },
    depthTest: false,
    depthWrite: false,
    blending: NoBlending,
  });
}

/** Sets every body for this frame, each in its slot, and the order to lay them down: farthest first. */
function setBodies(
  uniforms: Record<string, { value: unknown }>,
  loaded: readonly Loaded[],
  view: Projection,
  moved: ReadonlyMap<string, Frame> | undefined,
) {
  const distances = loaded.map((item, index) => {
    const frame = moved?.get(item.body.id) ?? item.body.frame;
    setBody(uniforms, index, item, view, frame);
    return away(frame, view);
  });
  const order = uniforms['order'];
  if (order === undefined) return;
  order.value = distances
    .map((_, index) => index)
    .sort((a, b) => nth(distances, b) - nth(distances, a));
}

/** Several bodies, or one with a grid to stand in for it, are too much to trace sharply while the
 * view moves. */
const heavy = (bodies: readonly PreparedBody[]) =>
  bodies.length > 1 || bodies.some(({ id, grid }) => id === 'm51' || grid !== null);

export function volumePass(
  host: Pick<LayerHost, 'drawOver' | 'renderToTexture' | 'container' | 'requestRender'>,
): VolumePass {
  const camera = new Camera();
  const geometry = quadGeometry();
  const detail = volumeDetail(() => {
    host.requestRender();
  });
  const stopWatching = afterGraphicsReset(host.container, () => {
    detail.reset();
  });
  const traced = new Scene();
  const shown = new Scene();
  const composite = compositeMaterial();
  const quad = new Mesh(geometry, composite);
  quad.frustumCulled = false;
  shown.add(quad);
  const blank = { map: textureOf(null), grid: gridOf(null) };
  let held: readonly PreparedBody[] = [];
  let loaded: Loaded[] = [];
  let material: ShaderMaterial | null = null;
  let mesh: Mesh | null = null;
  let movedBefore: ReadonlyMap<string, Frame> | undefined;

  function release() {
    detail.reset();
    for (const { disc, young, round, density } of loaded)
      for (const texture of [disc, young, round, density]) texture.dispose();
    loaded = [];
    if (mesh !== null) traced.remove(mesh);
    material?.dispose();
    material = null;
  }

  function hold(bodies: readonly PreparedBody[]) {
    if (bodies === held) return;
    release();
    held = bodies;
    loaded = bodies.map(load);
    material = tracingMaterial(bodies, blank);
    mesh = new Mesh(geometry, material);
    mesh.frustumCulled = false;
    traced.add(mesh);
  }

  return {
    draw(view, bodies, weight, moved) {
      if (weight <= 0) {
        detail.reset();
        return;
      }
      hold(bodies);
      if (material === null) return;
      const uniforms = material.uniforms as Record<string, { value: unknown }>;
      // A body moved while the camera is still has to be traced again.
      if (moved !== movedBefore) detail.reset();
      movedBefore = moved;
      setBodies(uniforms, loaded, view, moved);
      const fade = uniforms['fade'];
      if (fade !== undefined) fade.value = weight;
      const image = detail.draw(view, weight, heavy(bodies), (target, steps) => {
        const count = uniforms['raySteps'];
        if (count) count.value = steps;
        host.renderToTexture(target, traced, camera);
      });
      const sampler = composite.uniforms['image'];
      if (sampler) sampler.value = image;
      host.drawOver(shown, camera);
    },
    dispose() {
      stopWatching();
      release();
      detail.dispose();
      geometry.dispose();
      composite.dispose();
      blank.map.dispose();
      blank.grid.dispose();
      traced.clear();
      shown.clear();
    },
  };
}

/** How many kpc a body's box reaches from its centre, in Mly: for sizing it on screen. */
export function bodyReachMly(body: PreparedBody): number {
  return Math.hypot(...body.box) * MLY_PER_KPC;
}
