import { Vector3, type PerspectiveCamera } from 'three';
import type { OrbitControls } from 'three/addons/controls/OrbitControls.js';

export const distance = 3.12;
export function travel(
  camera: PerspectiveCamera,
  controls: OrbitControls,
): {
  stop(): void;
  focus(point?: Vector3): void;
} {
  let frame = 0;
  const stop = () => {
    cancelAnimationFrame(frame);
  };
  controls.addEventListener('start', stop);
  return {
    stop,
    focus(point) {
      stop();
      const origin = controls.target.clone();
      const destination = point ?? new Vector3();
      const start = camera.position.clone();
      const end = start
        .clone()
        .sub(origin)
        .setLength(point ? 1 : distance)
        .add(destination);
      const time = performance.now();
      function step(t: number) {
        const u = Math.min(1, Math.max(0, (t - time) / 650));
        const a = u * u * (3 - 2 * u);
        camera.position.lerpVectors(start, end, a);
        controls.target.lerpVectors(origin, destination, a);
        controls.update();
        if (u < 1) frame = requestAnimationFrame(step);
      }
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) step(time + 650);
      else frame = requestAnimationFrame(step);
    },
  };
}
