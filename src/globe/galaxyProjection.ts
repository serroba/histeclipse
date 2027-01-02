import { Matrix4, Vector3, Vector4 } from 'three';
import { TODAY, expansionAt } from '../astro/expansion';
import { cosmicCloser } from '../deepTime/cosmicTime';
import type { LayerCore } from './layerHost';
import type { Box } from './spaceFrame';

export const KM_PER_MLY = 9_460_730_472_580.8e6;
const DEG = Math.PI / 180;

/** Apparent limb of an Earth-centred sphere in perspective. At the tangent,
 * sin(half-angle) = radius / distance. scale is screen pixels per Mly at Earth. */
export function limb(radius: number, distance: number, scale: number): number {
  if (distance <= radius) return Infinity;
  return (radius * scale) / Math.sqrt(1 - (radius / distance) ** 2);
}

/** Equatorial J2000 coordinates in millions of light-years from Earth. */
export function equatorial(ra: number, dec: number, distance: number): Vector3 {
  const r = distance * Math.cos(dec * DEG);
  return new Vector3(
    r * Math.cos(ra * DEG),
    r * Math.sin(ra * DEG),
    distance * Math.sin(dec * DEG),
  );
}

/** The view of what is far behind a black hole's model: none of it, while the model hides it
 * (`data-modelled`, from `giants/giantView.ts`). Names and dots lie over the globe's canvas, so
 * they would show in front of it. */
export function behindModel(view: Projection, { dataset }: HTMLElement): Projection {
  return dataset['modelled'] === undefined ? view : { ...view, project: () => null };
}

/** Use the globe's exact transform and perspective, including its off-centre mobile viewport.
 * Keep coordinates in doubles until the last division. We need only x, y and depth in front
 * of the eye, so these points don't share Earth's depth buffer or clipping planes.
 *
 * At `ageGyr` after the Big Bang (#1950) space had stretched less: catalogue positions, today's
 * distances from Earth, are drawn that much nearer it, the expansion model's scale factor then.
 * Sizes on screen (`scale`) stay in today's units, as galaxies hold together while space grows.
 * While space was under an eighth of today's size the drawing comes that many times closer
 * (#1951), `closer`, so the young universe is not a dot. `held`, every place stays where it is
 * today, and only the light in between moves. */
export function projection(
  host: Pick<LayerCore, 'camera' | 'container' | 'spaceToScene'>,
  ageGyr: number = TODAY,
  held = false,
): Projection | null {
  const { camera, container } = host;
  const scene = host.spaceToScene();
  const { clientWidth: width, clientHeight: height } = container;
  if (!scene || !width || !height) return null;
  const basis = new Matrix4().makeBasis(
    new Vector3(...scene([KM_PER_MLY, 0, 0])),
    new Vector3(...scene([0, KM_PER_MLY, 0])),
    new Vector3(...scene([0, 0, KM_PER_MLY])),
  );
  const epoch = expansionAt(ageGyr);
  const closer = held ? 1 : cosmicCloser(ageGyr);
  const stretch = held ? 1 : epoch.scale * closer;
  const matrix = new Matrix4()
    .multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    .multiply(basis)
    .scale(new Vector3(stretch, stretch, stretch));
  const position = new Vector4();
  const focal = (height * camera.projectionMatrix.elements[5] * basis.getMaxScaleOnAxis()) / 2;
  function project({ x, y, z }: Vector3) {
    position.set(x, y, z, 1).applyMatrix4(matrix);
    if (position.w <= 0) return null;
    return {
      x: (width * (1 + position.x / position.w)) / 2,
      y: (height * (1 - position.y / position.w)) / 2,
      scale: focal / position.w,
    };
  }
  // Where the camera is, in the catalogue's millions of light-years from Earth: stretched back.
  const eye = camera.position.clone().applyMatrix4(basis.clone().invert()).divideScalar(stretch);
  return {
    project,
    width,
    height,
    matrix,
    eye,
    stretch,
    closer,
    horizonMly: (epoch.horizon / epoch.scale) * 1000 * stretch,
  };
}

export interface Projection {
  width: number;
  height: number;
  matrix: Matrix4;
  /** The camera's position, in the catalogue's millions of light-years from Earth. */
  eye: Vector3;
  /** How much nearer than today's distances things are drawn: the size of space then, times
   * `closer`. 1 today. */
  stretch: number;
  /** How many times closer the young universe is drawn (#1951): 1 once space was an eighth of
   * today's size. */
  closer: number;
  /** How far light could have come since the Big Bang at that age, Mly, times `closer`: the
   * horizon then, as drawn. */
  horizonMly: number;
  /** What the names drawn in this view may not touch, px: none unless given. */
  taken?: readonly Box[];
  project(point: Vector3): { x: number; y: number; scale: number } | null;
}
