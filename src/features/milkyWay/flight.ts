import { Vector3, type Points } from 'three';
import type { LayerHost } from '../../globe/layerHost';

/** Travel in the star cloud's frame. The globe camera keeps the reader's exact return pose.
 * Translate the catalogue relative to the eye, bringing the chosen star onto the optical axis
 * before closing the remaining distance. At arrival the system viewer takes over in AU. */
export function approach(
  host: LayerHost,
  cloud: Points,
  star: Vector3,
  arrive: () => void,
): (() => void) | undefined {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    arrive();
    return undefined;
  }
  const start = performance.now();
  const origin = cloud.matrix.clone();
  const from = star.clone().applyMatrix4(origin);
  const eye = host.camera.position.clone();
  const ray = from.clone().sub(eye);
  const ahead = host.camera.getWorldDirection(new Vector3()).multiplyScalar(ray.length());
  const offset = new Vector3().setFromMatrixPosition(origin);
  let frame = requestAnimationFrame(step);
  function restore() {
    cancelAnimationFrame(frame);
    cloud.matrix.copy(origin);
    cloud.matrixWorldNeedsUpdate = true;
    host.requestRender();
  }
  function step(now: number) {
    const progress = Math.min(1, Math.max(0, now - start) / 1100);
    if (progress === 1) {
      restore();
      arrive();
      return;
    }
    const t = progress * progress * (3 - 2 * progress);
    const remaining = ray
      .clone()
      .lerp(ahead, Math.min(1, t * 2))
      .multiplyScalar((1 - t) ** 2);
    cloud.matrix.setPosition(remaining.sub(ray).add(offset));
    cloud.matrixWorldNeedsUpdate = true;
    host.requestRender();
    frame = requestAnimationFrame(step);
  }
  return restore;
}
