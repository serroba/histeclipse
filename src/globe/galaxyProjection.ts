import { Matrix4, Vector3, Vector4 } from 'three';
import type { LayerCore } from './layerHost';

export const KM_PER_MLY = 9_460_730_472_580.8e6;
const DEG = Math.PI / 180;

/** Equatorial J2000 coordinates in millions of light-years from Earth. */
export function equatorial(ra: number, dec: number, distance: number): Vector3 {
  const r = distance * Math.cos(dec * DEG);
  return new Vector3(
    r * Math.cos(ra * DEG),
    r * Math.sin(ra * DEG),
    distance * Math.sin(dec * DEG),
  );
}

/** Use the globe's exact transform and perspective, including its off-centre mobile viewport.
 * Keep coordinates in doubles until the last division. We need only x, y and depth in front
 * of the eye, so these points don't share Earth's depth buffer or clipping planes. */
export function projection(
  host: Pick<LayerCore, 'camera' | 'container' | 'spaceToScene'>,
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
  const matrix = new Matrix4()
    .multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    .multiply(basis);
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
  // Where the camera is, in the same millions of light-years from Earth.
  const eye = camera.position.clone().applyMatrix4(basis.clone().invert());
  return { project, width, height, matrix, eye };
}

export interface Projection {
  width: number;
  height: number;
  matrix: Matrix4;
  /** The camera's position, in millions of light-years from Earth. */
  eye: Vector3;
  project(point: Vector3): { x: number; y: number; scale: number } | null;
}
