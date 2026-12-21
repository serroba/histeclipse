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
} from 'three';
import { nth, type Triple } from '../../closeUp/gaussians';
import { cross, dot, MLY_PER_KPC, toFrame } from '../../closeUp/pictureSpace';
import type { Frame } from '../../closeUp/volume';
import type { PreparedBody, TextureMap } from './volumeMaps';
import type { Projection } from '../../globe/galaxyProjection';
import type { LayerHost } from '../../globe/layerHost';
import { compositeShader, fragmentShader, vertexShader } from './volumeShader';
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

function load(body: PreparedBody) {
  const { grid } = body;
  const density = grid
    ? new Data3DTexture(grid.data, grid.size, grid.size, grid.slices)
    : new Data3DTexture(new Uint8Array(4), 1, 1, 1);
  density.magFilter = LinearFilter;
  density.minFilter = LinearFilter;
  density.needsUpdate = true;
  return {
    body,
    density,
    disc: textureOf(body.disc),
    young: textureOf(body.young),
    round: textureOf(body.round),
  };
}
type Loaded = ReturnType<typeof load>;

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
      'density',
      'hasGrid',
      'round',
      'roundReach',
      'hasRound',
      'fadeRadius',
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
  draw(view: Projection, bodies: readonly PreparedBody[], weight: number): void;
  dispose(): void;
}

/** How far a body is from the camera, Mly. */
const away = (body: PreparedBody, view: Projection) =>
  Math.hypot(
    body.frame.centre[0] - view.eye.x,
    body.frame.centre[1] - view.eye.y,
    body.frame.centre[2] - view.eye.z,
  );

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

function tracingMaterial(count: number) {
  return new ShaderMaterial({
    vertexShader,
    fragmentShader: fragmentShader(count),
    uniforms: bodyUniforms(count),
    depthTest: false,
    depthWrite: false,
    blending: NoBlending,
  });
}

export function volumePass(
  host: Pick<LayerHost, 'drawOver' | 'renderToTexture' | 'container' | 'requestRender'>,
): VolumePass {
  const camera = new Camera();
  const geometry = quadGeometry();
  const detail = volumeDetail(() => {
    host.requestRender();
  });
  const traced = new Scene();
  const shown = new Scene();
  const composite = compositeMaterial();
  const quad = new Mesh(geometry, composite);
  quad.frustumCulled = false;
  shown.add(quad);
  let held: readonly PreparedBody[] = [];
  let loaded: Loaded[] = [];
  let material: ShaderMaterial | null = null;
  let mesh: Mesh | null = null;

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
    material = tracingMaterial(bodies.length);
    mesh = new Mesh(geometry, material);
    mesh.frustumCulled = false;
    traced.add(mesh);
  }

  return {
    draw(view, bodies, weight) {
      if (weight <= 0) {
        detail.reset();
        return;
      }
      hold(bodies);
      if (material === null) return;
      const uniforms = material.uniforms as Record<string, { value: unknown }>;
      const farFirst = loaded.slice().sort((a, b) => away(b.body, view) - away(a.body, view));
      farFirst.forEach((body, index) => {
        setBody(uniforms, index, body, view);
      });
      const fade = uniforms['fade'];
      if (fade !== undefined) fade.value = weight;
      const image = detail.draw(
        view,
        weight,
        bodies.some((body) => body.id === 'm51'),
        (target, steps) => {
          const count = uniforms['raySteps'];
          if (count) count.value = steps;
          host.renderToTexture(target, traced, camera);
        },
      );
      const sampler = composite.uniforms['image'];
      if (sampler) sampler.value = image;
      host.drawOver(shown, camera);
    },
    dispose() {
      release();
      detail.dispose();
      geometry.dispose();
      composite.dispose();
      traced.clear();
      shown.clear();
    },
  };
}

/** How many kpc a body's box reaches from its centre, in Mly: for sizing it on screen. */
export function bodyReachMly(body: PreparedBody): number {
  return Math.hypot(...body.box) * MLY_PER_KPC;
}
