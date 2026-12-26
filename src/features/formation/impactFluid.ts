/**
 * The simulated impact's particles drawn as one molten body, not as dots: each is drawn as a small
 * ball into a picture of distances, the picture is smoothed where balls touch, and the smoothed
 * surface is lit and coloured by its heat (screen-space fluid rendering:
 * [van der Laan, Green & Sainz 2009](vanDerLaan2009)). Droplets apart from the rest stay droplets. Round them, a soft glow of vapour.
 *
 * Three.js glue for `impactPlayer.ts`, which adds its object to the impact's group.
 */

import {
  BufferAttribute,
  BufferGeometry,
  Color,
  CustomBlending,
  Group,
  HalfFloatType,
  Mesh,
  NearestFilter,
  OneFactor,
  PlaneGeometry,
  Points,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
  WebGLRenderTarget,
  ZeroFactor,
  type Camera,
  type IUniform,
  type ShaderMaterialParameters,
  type WebGLRenderer,
} from 'three';
import { adaptiveScale } from '../../globe/adaptiveScale';
import { KIND, type ImpactRun } from './impactRun';
import {
  BALL_FRAGMENT,
  BALL_VERTEX,
  FLAT_VERTEX,
  LIT_FRAGMENT,
  SMOOTH_FRAGMENT,
  VAPOUR_FRAGMENT,
  VAPOUR_VERTEX,
} from './impactShaders';

/** How wide each pass of smoothing is, as a share of the widest. */
const PASSES = [1, 0.55, 0.22];
/** Of the particles, how many glow with vapour, each for as many: soft, so few are enough. */
const GLOWING = 1 / 4;
/** The scale the last one ended at: the next opened on this device starts from it. */
let learned = 1;
/** Where the light comes from, as the camera sees it. */
const LIGHT = new Vector3(0.45, 0.55, 0.7);

export interface ImpactFluid {
  readonly object: Group;
  /** Each particle's place (x, y, z, Earth radii) and heat (0 to 1): write them, then `moved`. */
  readonly places: Float32Array;
  readonly heats: Float32Array;
  moved(): void;
  /** How much of it is seen, 0 to 1. */
  show(opacity: number): void;
  dispose(): void;
}

/** Shader inputs shared by the passes, set once a frame. */
function sharedUniforms(radius: number) {
  return {
    /** The picture the pass reads. */
    image: { value: null } as IUniform,
    /** Pixels an Earth radius takes at a distance of one, in the picture and on the canvas. */
    pixels: { value: 1 },
    canvasPixels: { value: 1 },
    /** Earth's centre's distance, and the furthest drawn, for the logarithmic depth. */
    middle: { value: 0 },
    far: { value: 1 },
    /** The widest smoothing's reach goes by this, the biggest ball's radius. */
    radius: { value: radius },
    /** The step a smoothing pass takes, and its width's share of the widest. */
    along: { value: new Vector2() },
    share: { value: 1 },
    /** A pixel, and the view's half height and width at a distance of one. */
    texel: { value: new Vector2() },
    slope: { value: new Vector2() },
    opacity: { value: 1 },
    /** How many particles each one glowing stands for. */
    standsFor: { value: 1 },
    light: { value: LIGHT },
  };
}
type Shared = ReturnType<typeof sharedUniforms>;

/** The picture of distances, drawn and smoothed: two targets, each pass from one to the other. */
interface Picture {
  /**
   * Make it as `camera` sees the particles at `object`, at `scale` of its full size; `uniforms`
   * are left ready to light it.
   */
  make(renderer: WebGLRenderer, camera: Camera, object: Group, scale: number): void;
  dispose(): void;
}

/** Run `draw` over a clear, empty background, then put `renderer` back as it was. */
function aside(renderer: WebGLRenderer, clear: Color, draw: () => void): void {
  const target = renderer.getRenderTarget();
  const alpha = renderer.getClearAlpha();
  const auto = renderer.autoClear;
  renderer.getClearColor(clear);
  renderer.setClearColor(0x000000, 0);
  renderer.autoClear = true;
  draw();
  renderer.setRenderTarget(target);
  renderer.setClearColor(clear, alpha);
  renderer.autoClear = auto;
}

/** A sheet over the whole view, whose shader has the say of each pixel. */
function overView(
  uniforms: Shared,
  material: ShaderMaterialParameters,
): Mesh<PlaneGeometry, ShaderMaterial> {
  return new Mesh(
    new PlaneGeometry(2, 2),
    new ShaderMaterial({ uniforms, vertexShader: FLAT_VERTEX, ...material }),
  );
}

/** `mesh` alone in a scene, drawn wherever it is. */
function alone(mesh: Mesh | Points): Scene {
  mesh.frustumCulled = false;
  const scene = new Scene();
  scene.add(mesh);
  return scene;
}

function pictureOf(geometry: BufferGeometry, uniforms: Shared, mostPixels: number): Picture {
  const options = {
    type: HalfFloatType,
    minFilter: NearestFilter,
    magFilter: NearestFilter,
    generateMipmaps: false,
  } as const;
  const first = new WebGLRenderTarget(1, 1, { ...options, depthBuffer: true });
  const second = new WebGLRenderTarget(1, 1, { ...options, depthBuffer: false });

  const balls = new Points(
    geometry,
    new ShaderMaterial({ uniforms, vertexShader: BALL_VERTEX, fragmentShader: BALL_FRAGMENT }),
  );
  balls.matrixAutoUpdate = false;
  const ballScene = alone(balls);
  ballScene.matrixWorldAutoUpdate = false;

  const smooth = overView(uniforms, {
    fragmentShader: SMOOTH_FRAGMENT,
    depthTest: false,
    depthWrite: false,
  });
  const smoothScene = alone(smooth);

  const size = new Vector2();
  const centre = new Vector3();
  const clear = new Color();

  /** Fit the picture to the canvas, and the uniforms to `camera`. */
  function fit(renderer: WebGLRenderer, camera: Camera, object: Group, scale: number): void {
    renderer.getDrawingBufferSize(size);
    const share = scale * Math.min(1, Math.sqrt(mostPixels / Math.max(1, size.x * size.y)));
    const width = Math.max(1, Math.round(size.x * share));
    const height = Math.max(1, Math.round(size.y * share));
    if (first.width !== width || first.height !== height) {
      first.setSize(width, height);
      second.setSize(width, height);
    }
    // The view's half width and height at a distance of one, from the projection itself.
    const [across, , , , , up] = camera.projectionMatrix.elements;
    uniforms.slope.value.set(1 / across, 1 / up);
    uniforms.texel.value.set(1 / width, 1 / height);
    uniforms.pixels.value = (height * up) / 2;
    uniforms.canvasPixels.value = (size.y * up) / 2;
    centre.setFromMatrixPosition(object.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
    uniforms.middle.value = -centre.z;
    balls.matrixWorld.copy(object.matrixWorld);
  }

  function draw(renderer: WebGLRenderer, camera: Camera): void {
    const { image, along, share, texel } = uniforms;
    image.value = null;
    renderer.setRenderTarget(first);
    renderer.render(ballScene, camera);
    for (const wide of PASSES) {
      share.value = wide;
      for (const [from, to, x, y] of [
        [first, second, 1, 0],
        [second, first, 0, 1],
      ] as const) {
        image.value = from.texture;
        along.value.set(x * texel.value.x, y * texel.value.y);
        renderer.setRenderTarget(to);
        renderer.render(smoothScene, camera);
      }
    }
    image.value = first.texture;
  }

  return {
    make(renderer, camera, object, scale) {
      fit(renderer, camera, object, scale);
      aside(renderer, clear, () => {
        draw(renderer, camera);
      });
    },
    dispose() {
      first.dispose();
      second.dispose();
      balls.material.dispose();
      smooth.geometry.dispose();
      smooth.material.dispose();
    },
  };
}

/** The particles' geometry, over the arrays their places and heats are written to. */
function particles({ kinds, sizes }: ImpactRun, places: Float32Array, heats: Float32Array) {
  const geometry = new BufferGeometry();
  const theia = Float32Array.from(kinds, (kind) => ((kind & KIND.theia) === 0 ? 0 : 1));
  geometry.setAttribute('position', new BufferAttribute(places, 3));
  geometry.setAttribute('heat', new BufferAttribute(heats, 1));
  geometry.setAttribute('size', new BufferAttribute(sizes, 1));
  geometry.setAttribute('theia', new BufferAttribute(theia, 1));
  return geometry;
}

/** The same particles in a scattered order, so the first few are an even share of them all. */
function scattered(geometry: BufferGeometry, count: number): BufferGeometry {
  const same = new BufferGeometry();
  for (const name of ['position', 'heat', 'size'])
    same.setAttribute(name, geometry.getAttribute(name));
  // Steps of the golden ratio, to the nearest that visits every one.
  const common = (a: number, b: number): number => (b === 0 ? a : common(b, a % b));
  let stride = Math.max(1, Math.round(count * 0.618));
  while (common(stride, count) !== 1) stride += 1;
  same.setIndex(Array.from({ length: count }, (_, k) => (k * stride) % count));
  return same;
}

/** The fluid of `run`, its surface worked out at `mostPixels` at most. */
export function impactFluid(run: ImpactRun, mostPixels: number): ImpactFluid {
  const places = new Float32Array(3 * run.count);
  const heats = new Float32Array(run.count);
  const geometry = particles(run, places, heats);
  const uniforms = sharedUniforms(run.sizes.reduce((most, size) => Math.max(most, size), 0));
  const picture = pictureOf(geometry, uniforms, mostPixels);
  const adaptive = adaptiveScale(learned, (scale) => {
    learned = scale;
  });

  const surface = overView(uniforms, { fragmentShader: LIT_FRAGMENT, transparent: true });
  surface.frustumCulled = false;

  const vapour = new Points(
    scattered(geometry, run.count),
    new ShaderMaterial({
      uniforms,
      vertexShader: VAPOUR_VERTEX,
      fragmentShader: VAPOUR_FRAGMENT,
      transparent: true,
      depthWrite: false,
      // Light added, and only light: the canvas stays as clear as it was, so no dark halo shows
      // over the page behind it.
      blending: CustomBlending,
      blendSrc: OneFactor,
      blendDst: OneFactor,
      blendSrcAlpha: ZeroFactor,
      blendDstAlpha: OneFactor,
    }),
  );
  vapour.frustumCulled = false;
  vapour.renderOrder = 1;

  const object = new Group();
  object.add(surface, vapour);
  // Just before the surface is drawn: its picture made, as this camera sees it.
  surface.onBeforeRender = (renderer, _scene, camera) => {
    uniforms.far.value = (camera as Camera & { far: number }).far;
    adaptive.time();
    const scale = adaptive.step();
    // Fewer sprites too, each brighter, where frames come slowly.
    const glowing = Math.ceil(run.count * GLOWING * scale);
    vapour.geometry.setDrawRange(0, glowing);
    uniforms.standsFor.value = run.count / glowing;
    picture.make(renderer, camera, object, scale);
  };

  return {
    object,
    places,
    heats,
    moved() {
      for (const name of ['position', 'heat']) {
        (geometry.getAttribute(name) as BufferAttribute).needsUpdate = true;
      }
    },
    show(opacity) {
      object.visible = opacity > 0;
      uniforms.opacity.value = opacity;
    },
    dispose() {
      picture.dispose();
      geometry.dispose();
      surface.geometry.dispose();
      surface.material.dispose();
      vapour.geometry.dispose();
      vapour.material.dispose();
      object.removeFromParent();
    },
  };
}
