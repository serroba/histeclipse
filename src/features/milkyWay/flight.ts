import { Vector3, type Points } from 'three';
import { holdStar } from '../../ui/starArrival';
import type { LayerHost } from '../../globe/layerHost';

/** Travel in the star cloud's frame. The globe camera keeps the reader's exact return pose.
 * Translate the catalogue relative to the eye, bringing the chosen star onto the optical axis
 * before closing the remaining distance. At arrival the system viewer takes over in AU. */
export function approach(
  host: LayerHost,
  cloud: Points,
  star: Vector3,
  arrive: () => void,
  restored?: () => void,
): (() => void) | undefined {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    arrive();
    return undefined;
  }
  const beacon = document.createElement('div');
  beacon.className = 'star-approach';
  host.container.append(beacon);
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
    beacon.remove();
    restored?.();
    cloud.matrix.copy(origin);
    cloud.matrixWorldNeedsUpdate = true;
    host.requestRender();
  }
  function step(now: number) {
    const progress = Math.min(1, Math.max(0, now - start) / 1100);
    const t = progress * progress * (3 - 2 * progress);
    // Stop short of the eye so the star never passes behind the camera.
    const aim = Math.min(1, progress * 1.6);
    const remaining = ray
      .clone()
      .lerp(ahead, aim * aim * (3 - 2 * aim))
      .multiplyScalar(0.0001 + 0.9999 * (1 - t) ** 2);
    const projected = remaining.clone().add(eye).project(host.camera);
    beacon.style.left = String(50 + projected.x * 50) + '%';
    beacon.style.top = String(50 - projected.y * 50) + '%';
    beacon.style.transform = 'translate(-50%, -50%) scale(' + String(0.16 + t * 0.84) + ')';
    cloud.matrix.setPosition(remaining.sub(ray).add(offset));
    cloud.matrixWorldNeedsUpdate = true;
    host.requestRender();
    if (progress < 1) {
      frame = requestAnimationFrame(step);
      return;
    }
    const box = beacon.getBoundingClientRect();
    holdStar(host.container.ownerDocument, {
      x: box.left + box.width / 2,
      y: box.top + box.height / 2,
      release: restore,
    });
    arrive();
  }
  return restore;
}
