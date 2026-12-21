/**
 * The galaxies and quasars as GPU points (#1935, #1936), drawn over the globe's frame
 * (`LayerHost.drawOver`) in a scene of their own, in millions of light-years from Earth. Each
 * cloud (HECATE's nearby galaxies, or one DESI sky tile) is uploaded once; per frame only a
 * matrix, the zoom and each cloud's opacity change.
 *
 * Overlapping points add up, so a crowded patch glows brighter: more catalogued objects on that
 * part of the screen, not a measured density. Each point fades in as the camera's range
 * approaches its distance and is not drawn beyond twice the range.
 */

import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Camera,
  Color,
  LinearSRGBColorSpace,
  Points,
  Scene,
  ShaderMaterial,
} from 'three';
import type { Projection } from '../../globe/galaxyProjection';
import type { LayerHost } from '../../globe/layerHost';

/** sRGB colour per population, in the order of `KINDS` in data/skyTiles: bright galaxies,
 * luminous red galaxies, star-forming galaxies, quasars; then the 6dF Galaxy Survey's southern
 * galaxies (#1937). HECATE's nearby galaxies are kind 0. */
const COLOURS = [0x87bedf, 0xe8a18d, 0x8fd3b6, 0xbc9af5, 0xe6cf86] as const;
/** One point's opacity alone; where points overlap their light adds. */
const OPACITY = 0.45;
/** Beyond this range the same points crowd into less of the screen: each is dimmed as the square
 * root of the range, to at most `FAINTEST`, so the crowd stays readable rather than white. */
const CROWD_MLY = 6000;
const FAINTEST = 0.3;

/** How much each point is dimmed at a camera range, from 1 (not at all) to `FAINTEST`. */
function crowding(rangeMly: number): number {
  return Math.max(FAINTEST, Math.min(1, Math.sqrt(CROWD_MLY / rangeMly)));
}

const vertexShader = /* glsl */ `
attribute float distance;
attribute float kind;
uniform float range;
uniform float shell;
uniform float pointSize;
uniform vec3 colours[5];
varying float weight;
varying vec3 colour;
void main() {
  weight = clamp(2.0 * (2.0 - distance / range), 0.0, 1.0);
  // The past light cone (#1953): lit at the shell, faint beyond it, none yet nearer.
  if (shell >= 0.0) {
    float width = max(150.0, 0.04 * shell);
    weight *= distance < shell
      ? smoothstep(shell - width, shell, distance)
      : mix(1.0, 0.25, smoothstep(shell, shell + 2.0 * width, distance));
  }
  vec4 clip = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  if (weight <= 0.0 || clip.w <= 0.0) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    gl_PointSize = 0.0;
    return;
  }
  colour = colours[int(kind + 0.5)];
  // Ignore the globe's near and far planes: these points have no depth of their own.
  clip.z = 0.0;
  gl_Position = clip;
  gl_PointSize = pointSize;
}
`;

const fragmentShader = /* glsl */ `
uniform float opacity;
varying float weight;
varying vec3 colour;
void main() {
  gl_FragColor = vec4(colour, opacity * weight);
}
`;

/** Device pixels across a point: about what the canvas's cells drew for a lone galaxy. */
export function pointSize(width: number, pixelRatio: number): number {
  return (width < 740 ? 1.3 : 1.6) * Math.min(2, pixelRatio);
}

/** Points to draw: positions in Mly (x, y, z each), distance from Earth and population. */
export interface Cloud {
  readonly positions: Float32Array;
  readonly distances: Float32Array;
  readonly kinds: Uint8Array;
}

function material() {
  const uniforms = {
    range: { value: 1 },
    shell: { value: -1 },
    pointSize: { value: 1 },
    opacity: { value: OPACITY },
    // The shader writes the colours unconverted, as the canvas did.
    colours: { value: COLOURS.map((hex) => new Color().setHex(hex, LinearSRGBColorSpace)) },
  };
  const shader = new ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: AdditiveBlending,
  });
  return { shader, uniforms };
}

interface Layer {
  readonly points: Points<BufferGeometry, ShaderMaterial>;
  readonly uniforms: ReturnType<typeof material>['uniforms'];
}

export interface GalaxyPoints {
  /** Hands over a cloud's points once, under `key`, replacing any already there. */
  put(key: string, cloud: Cloud): void;
  /** Frees a cloud's GPU memory. */
  drop(key: string): void;
  /** Points held on the GPU. */
  readonly count: number;
  /**
   * Draws the clouds over this frame as `view` sees them at `rangeMly`, each at the opacity
   * `shown` gives it, from 0 (not drawn) to 1, all `formed` (0 to 1) as bright as the universe's
   * clock allows (#1950). With `shellMly`, only the past light cone's shell that far away is
   * lit (#1953).
   */
  draw(
    view: Projection,
    rangeMly: number,
    formed: number,
    shown: (key: string) => number,
    shellMly?: number,
  ): void;
  dispose(): void;
}

export function galaxyPoints(host: Pick<LayerHost, 'drawOver'>): GalaxyPoints {
  const scene = new Scene();
  // The view's matrix already takes millions of light-years to the screen: the camera only
  // carries it, unmoved, so the points need no world transform either.
  const camera = new Camera();
  const layers = new Map<string, Layer>();
  let count = 0;
  function drop(key: string) {
    const old = layers.get(key);
    if (!old) return;
    scene.remove(old.points);
    old.points.geometry.dispose();
    old.points.material.dispose();
    count -= old.points.geometry.getAttribute('distance').count;
    layers.delete(key);
  }
  return {
    put(key, { positions, distances, kinds }) {
      drop(key);
      const geometry = new BufferGeometry();
      geometry.setAttribute('position', new BufferAttribute(positions, 3));
      geometry.setAttribute('distance', new BufferAttribute(distances, 1));
      geometry.setAttribute('kind', new BufferAttribute(kinds, 1));
      const { shader, uniforms } = material();
      const points = new Points(geometry, shader);
      points.frustumCulled = false;
      points.matrixAutoUpdate = false;
      layers.set(key, { points, uniforms });
      scene.add(points);
      count += distances.length;
    },
    drop,
    get count() {
      return count;
    },
    draw(view, rangeMly, formed, shown, shellMly = -1) {
      let any = false;
      const size = pointSize(view.width, window.devicePixelRatio);
      const dim = crowding(rangeMly);
      for (const [key, { points, uniforms }] of layers) {
        const opacity = shown(key) * formed;
        points.visible = opacity > 0;
        any ||= points.visible;
        uniforms.range.value = rangeMly;
        uniforms.shell.value = shellMly;
        uniforms.pointSize.value = size;
        uniforms.opacity.value = OPACITY * dim * opacity;
      }
      if (!any) return;
      camera.projectionMatrix.copy(view.matrix);
      camera.projectionMatrixInverse.copy(view.matrix).invert();
      host.drawOver(scene, camera);
    },
    dispose() {
      for (const key of [...layers.keys()]) drop(key);
      scene.clear();
    },
  };
}
