/**
 * The sampled galaxies and quasars as GPU points (#1935), drawn over the globe's frame
 * (`LayerHost.drawOver`) in a scene of their own, in millions of light-years from Earth. The 2D
 * canvas projected and binned every point on the CPU each frame, which capped how many we could
 * show. Here the positions are uploaded once and only a matrix and the zoom change per frame.
 *
 * Overlapping points add up, so a crowded patch glows brighter: more sampled objects on that
 * part of the screen, not a measured density. Each point fades in as the camera's range
 * approaches its distance and is not drawn beyond twice the range, as before.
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
import type { Cloud } from './galaxyField';

export type Kind = 'field' | 'red' | 'quasars';

/** sRGB colours as the canvas drew them: survey blue, salmon red galaxies, violet quasars. */
const COLOURS: Record<Kind, number> = { field: 0x87bedf, red: 0xe8a18d, quasars: 0xbc9af5 };
/** One point's opacity alone; where points overlap their light adds. */
const OPACITY = 0.45;

const vertexShader = /* glsl */ `
attribute float distance;
uniform float range;
uniform float pointSize;
varying float weight;
void main() {
  weight = clamp(2.0 * (2.0 - distance / range), 0.0, 1.0);
  vec4 clip = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  if (weight <= 0.0 || clip.w <= 0.0) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    gl_PointSize = 0.0;
    return;
  }
  // Ignore the globe's near and far planes: these points have no depth of their own.
  clip.z = 0.0;
  gl_Position = clip;
  gl_PointSize = pointSize;
}
`;

const fragmentShader = /* glsl */ `
uniform vec3 colour;
uniform float opacity;
varying float weight;
void main() {
  gl_FragColor = vec4(colour, opacity * weight);
}
`;

/** Device pixels across a point: about what the canvas's cells drew for a lone galaxy. */
export function pointSize(width: number, pixelRatio: number): number {
  return (width < 740 ? 1.3 : 1.6) * Math.min(2, pixelRatio);
}

function material(kind: Kind) {
  const uniforms = {
    range: { value: 1 },
    pointSize: { value: 1 },
    opacity: { value: OPACITY },
    // The shader writes the colour unconverted, as the canvas did.
    colour: { value: new Color().setHex(COLOURS[kind], LinearSRGBColorSpace) },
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
  /** Hands over a population's positions, once, when it has loaded. */
  set(kind: Kind, cloud: Cloud): void;
  /**
   * Draws the populations `shown` over this frame, as `view` sees them at `rangeMly`, `formed`
   * (0 to 1) as bright as the universe's clock allows (#1950).
   */
  draw(
    view: Projection,
    rangeMly: number,
    formed: number,
    shown: Readonly<Record<Kind, boolean>>,
  ): void;
  dispose(): void;
}

export function galaxyPoints(host: Pick<LayerHost, 'drawOver'>): GalaxyPoints {
  const scene = new Scene();
  // The view's matrix already takes millions of light-years to the screen: the camera only
  // carries it, unmoved, so the points need no world transform either.
  const camera = new Camera();
  const layers = new Map<Kind, Layer>();
  return {
    set(kind, { positions, distances }) {
      const old = layers.get(kind);
      if (old) {
        scene.remove(old.points);
        old.points.geometry.dispose();
        old.points.material.dispose();
      }
      const geometry = new BufferGeometry();
      geometry.setAttribute('position', new BufferAttribute(positions, 3));
      geometry.setAttribute('distance', new BufferAttribute(distances, 1));
      const { shader, uniforms } = material(kind);
      const points = new Points(geometry, shader);
      points.frustumCulled = false;
      points.matrixAutoUpdate = false;
      layers.set(kind, { points, uniforms });
      scene.add(points);
    },
    draw(view, rangeMly, formed, shown) {
      let any = false;
      const size = pointSize(view.width, window.devicePixelRatio);
      for (const [kind, { points, uniforms }] of layers) {
        points.visible = shown[kind] && formed > 0;
        uniforms.opacity.value = OPACITY * formed;
        any ||= points.visible;
        uniforms.range.value = rangeMly;
        uniforms.pointSize.value = size;
      }
      if (!any) return;
      camera.projectionMatrix.copy(view.matrix);
      camera.projectionMatrixInverse.copy(view.matrix).invert();
      host.drawOver(scene, camera);
    },
    dispose() {
      for (const { points } of layers.values()) {
        points.geometry.dispose();
        points.material.dispose();
      }
      layers.clear();
      scene.clear();
    },
  };
}
