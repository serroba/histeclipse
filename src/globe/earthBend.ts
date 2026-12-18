import type { Camera, Vector3, Vector4 } from 'three';

// Labels and interactive fossils use the same coordinates as the ground shader.
// Only the main camera can have a fold. Offscreen cameras still see a sphere.
const bends = new WeakMap<Camera, Vector4>();

export function setBend(camera: Camera, fold: Vector4 | null): void {
  if (fold) bends.set(camera, fold);
  else bends.delete(camera);
}

export function bendOf(camera: Camera): Vector4 | undefined {
  return bends.get(camera);
}

/** Geographic point → eye space, matching bendShader.ts. Returns false beyond
 * the receding horizon. Work in radians and use the unit sphere's surface,
 * independent of any extra height the marker normally has above that sphere. */
export function bendPoint(point: Vector3, fold: Vector4): boolean {
  const k = 1 - fold.x;
  const lat = Math.atan2(point.y, Math.hypot(point.x, point.z));
  const lon = Math.atan2(-point.z, point.x) - fold.y;
  const dx = lon - 2 * Math.PI * Math.round(lon / (2 * Math.PI));
  const dy = lat - fold.z;
  if (k < 0.00001) {
    point.set(dx, dy, -fold.w);
    return true;
  }
  const around = 2 * Math.sin(0.5 * k * dx) ** 2 * Math.cos(k * lat);
  const drop = 2 * Math.sin(0.5 * k * dy) ** 2 + Math.cos(k * fold.z) * around;
  point.set(
    (Math.sin(k * dx) * Math.cos(k * lat)) / k,
    (Math.sin(k * dy) + Math.sin(k * fold.z) * around) / k,
    -fold.w - drop / k,
  );
  return (1 - drop) * (1 + k * fold.w) > 1;
}

/** In place, as Vector3.project does. */
export function projectGround(point: Vector3, camera: Camera, fold = bendOf(camera)): boolean {
  if (!fold) {
    const near = point.dot(camera.position) > point.lengthSq();
    point.project(camera);
    return near;
  }
  const near = bendPoint(point, fold);
  point.applyMatrix4(camera.projectionMatrix);
  return near;
}
