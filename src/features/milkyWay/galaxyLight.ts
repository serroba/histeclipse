/**
 * The Galaxy drawn as light over the globe's frame (#2342): the model's own points
 * (`astro/galaxyModel.ts`) as soft spots, with the dust's (`astro/galaxyDust.ts`) in front of
 * and behind them, and the same points again as single stars. Three passes into textures
 * (`galaxyLightShader.ts`), kept while the view holds still.
 */

import {
  type BufferAttribute,
  type BufferGeometry,
  Camera,
  CustomBlending,
  HalfFloatType,
  LinearFilter,
  Matrix4,
  Mesh,
  OneFactor,
  OneMinusSrcColorFactor,
  type PerspectiveCamera,
  PlaneGeometry,
  Points,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
  WebGLRenderTarget,
} from 'three';
import type { GalaxyModel } from '../../astro/galaxyModel';
import { afterGraphicsReset } from '../../globe/graphicsReset';
import type { LayerHost } from '../../globe/layerHost';
import { galaxyLightFragment, galaxyLightVertex, galaxyPictureFragment } from './galaxyLightShader';
import { dustGeometry, everyNthFirst, smooth, starGeometry } from './galaxyLightParts';
import { vertexShader } from './volumeShader';

type Host = Pick<LayerHost, 'drawOver' | 'renderToTexture' | 'container' | 'requestRender'>;

/** The part of the light in single stars. */
const GRAIN = 0.22;

const add = {
  transparent: true,
  depthTest: false,
  depthWrite: false,
  blending: CustomBlending,
  blendSrc: OneFactor,
  blendDst: OneFactor,
} as const;

function spots(
  defines: Record<string, string | number>,
  geometry: BufferGeometry,
  uniforms: Record<string, { value: unknown }>,
) {
  const points = new Points(
    geometry,
    new ShaderMaterial({
      ...add,
      defines,
      uniforms,
      vertexShader: galaxyLightVertex,
      fragmentShader: galaxyLightFragment,
    }),
  );
  points.frustumCulled = false;
  const scene = new Scene();
  scene.add(points);
  return scene;
}

/** How much of the light shows, 0 to 1, by how far the camera is out of the disc, kpc: all of it
 * from above or beyond, none in among its stars, where it is only a streak behind them. */
export function outside(camera: PerspectiveCamera, matrix: Matrix4): number {
  const at = camera.position.clone().applyMatrix4(matrix.clone().invert());
  return smooth(0.3, 3, Math.hypot(at.z, Math.max(0, Math.hypot(at.x, at.y) - 14)));
}

export interface GalaxyLight {
  /** The points were moved: to `ma` million years ago. */
  moved(ma: number): void;
  /** Draw it over this frame, the Galaxy placed by `matrix`, `fade` of it, each group's light. */
  draw(
    camera: PerspectiveCamera,
    matrix: Matrix4,
    fade: number,
    groups: readonly number[],
    known: boolean,
  ): void;
}

/** Whether this browser can add light up in a texture: without that, the points stay. */
export function canDrawLight(container: HTMLElement): boolean {
  const gl = container.querySelector('canvas')?.getContext('webgl2');
  if (!gl) return false;
  return ['EXT_color_buffer_float', 'EXT_color_buffer_half_float'].some(
    (name) => gl.getExtension(name) !== null,
  );
}

/** Pixels drawn, on a phone and on a wide screen: fewer while the view moves. */
const PIXELS = { phone: 700_000, wide: 2_000_000 } as const;
const MOVING = 0.45;
/** After this long with the view still, ms, it is drawn again with every pixel. */
const SETTLED_MS = 160;

/** Device pixels to a CSS pixel for a view this size. */
export function lightRatio(wide: number, high: number, device: number, moving: boolean): number {
  const most = Math.min(wide, high) <= 740 ? PIXELS.phone : PIXELS.wide;
  return Math.min(device, 2, Math.sqrt((most * (moving ? MOVING : 1)) / (wide * high)));
}

/** How much coarser than the rest the soft light is drawn, where a kpc is this many pixels. Its
 * wide spots are most of the cost, so while the view moves they get half the pixels each way. */
export function softScale(pxPerKpc: number, moving: boolean): number {
  const [least, across] = moving ? [0.1, 4.5] : [0.2, 9];
  return Math.min(0.5, Math.max(least, across / pxPerKpc));
}

const target = () =>
  new WebGLRenderTarget(1, 1, {
    type: HalfFloatType,
    depthBuffer: false,
    minFilter: LinearFilter,
    magFilter: LinearFilter,
  });

/** While the view moves one star in this many is drawn in the soft light, as many times as bright:
 * its spots are wide and lie many deep, and their number is most of what a frame costs. */
const FEWER = 3;

/** The three passes, each into a texture of its own `scale` of the view, and what they share. */
function threePasses(model: GalaxyModel, positions: BufferAttribute, ma: number) {
  const dust = target();
  const shared = {
    view: { value: new Matrix4() },
    lens: { value: new Matrix4() },
    pole: { value: new Vector3() },
    groups: { value: [1, 1, 1, 1, 1] },
    dust: { value: dust.texture },
  };
  const lanes = dustGeometry(ma);
  const stars = starGeometry(model, positions);
  const soft = everyNthFirst(stars, FEWER);
  const pass = (
    to: WebGLRenderTarget,
    geometry: BufferGeometry,
    share: number,
    defines: Record<string, string | number>,
    // The dust must not read the texture it is drawn into.
    reads: { value: unknown } = shared.dust,
  ) => {
    const own = {
      high: { value: 1 },
      size: { value: new Vector2(1, 1) },
      share: { value: share },
    };
    const scene = spots(defines, geometry, { ...shared, ...own, dust: reads });
    return { to, own, scene };
  };
  return {
    shared,
    lanes,
    dust: pass(dust, lanes.geometry, 1, { DUST: 1, FLAT: '.35' }, { value: null }),
    soft,
    smoothed: pass(target(), soft, 1 - GRAIN, { FLAT: '.3' }),
    grains: pass(target(), stars, GRAIN, { GRAIN: 1, FLAT: '1.' }),
  };
}

/** The picture made of them, laid over the frame. */
function pictureOf(smoothed: WebGLRenderTarget, grains: WebGLRenderTarget) {
  const uniforms = {
    smoothed: { value: smoothed.texture },
    grains: { value: grains.texture },
    fade: { value: 1 },
    grey: { value: 0 },
  };
  const full = new Mesh(
    new PlaneGeometry(2, 2),
    new ShaderMaterial({
      ...add,
      // Light over light, never past white.
      blendDst: OneMinusSrcColorFactor,
      defines: { STRETCH: '6.', WHITE: '2.6' },
      uniforms,
      vertexShader,
      fragmentShader: galaxyPictureFragment,
    }),
  );
  full.frustumCulled = false;
  const scene = new Scene();
  scene.add(full);
  return { uniforms, scene };
}

/** Whether what is drawn is changing, told each frame what it is: once it has been the same for a
 * while, `settled` is called, to draw it once more with every pixel. */
export function movement(settled: () => void): (view: string) => boolean {
  let last: string | null = null;
  let settling: ReturnType<typeof setTimeout> | undefined;
  return (view) => {
    if (view !== last && last !== null) {
      clearTimeout(settling);
      settling = setTimeout(() => {
        settling = undefined;
        settled();
      }, SETTLED_MS);
    }
    last = view;
    return settling !== undefined;
  };
}

export function galaxyLight(
  host: Host,
  model: GalaxyModel,
  positions: BufferAttribute,
  ma: number,
): GalaxyLight {
  const { shared, lanes, dust, soft, smoothed, grains } = threePasses(model, positions, ma);
  const picture = pictureOf(smoothed.to, grains.to);
  const flat = new Camera();
  const moves = movement(() => {
    host.requestRender();
  });
  let age = ma;
  let drawn = '';
  afterGraphicsReset(host.container, () => {
    drawn = '';
  });

  /** Draw one pass into its texture, this many pixels wide and high. */
  function paint({ to, own, scene }: typeof dust, wide: number, high: number): void {
    const [w, h] = [Math.ceil(wide), Math.ceil(high)];
    if (to.width !== w || to.height !== h) to.setSize(w, h);
    own.high.value = h;
    own.size.value.set(w, h);
    host.renderToTexture(to, scene, flat);
  }

  return {
    moved(to) {
      lanes.place(to);
      age = to;
    },
    draw(camera, matrix, fade, groups, known) {
      const { clientWidth: wide, clientHeight: high } = host.container;
      // In kiloparsecs from the camera, worked out in doubles.
      const view = shared.view.value.multiplyMatrices(camera.matrixWorldInverse, matrix);
      const perKpc = new Vector3().setFromMatrixColumn(view, 0).length();
      view.premultiply(new Matrix4().makeScale(1 / perKpc, 1 / perKpc, 1 / perKpc));
      const lens = shared.lens.value.copy(camera.projectionMatrix);
      const seen = [wide, high, age, ...groups, ...view.elements, ...lens.elements].join();
      const moving = moves(seen);
      const ratio = lightRatio(wide, high, globalThis.devicePixelRatio || 1, moving);
      if (drawn !== `${seen} ${String(ratio)}`) {
        drawn = `${seen} ${String(ratio)}`;
        shared.pole.value.setFromMatrixColumn(view, 2).normalize();
        shared.groups.value = [...groups];
        // The nearer the Galaxy, the wider each soft spot: fewer pixels hold it as well.
        const away = Math.max(1, new Vector3().setFromMatrixPosition(view).length());
        const pxPerKpc = (0.5 * high * ratio * lens.elements[5]) / away;
        const fine = ratio * softScale(pxPerKpc, moving);
        const few = moving ? FEWER : 1;
        soft.setDrawRange(0, Math.ceil(model.count / few));
        smoothed.own.share.value = (1 - GRAIN) * few;
        paint(dust, wide * ratio * 0.6, high * ratio * 0.6);
        paint(smoothed, wide * fine, high * fine);
        paint(grains, wide * ratio, high * ratio);
      }
      picture.uniforms.fade.value = fade;
      picture.uniforms.grey.value = Number(known);
      host.drawOver(picture.scene, flat);
    },
  };
}
