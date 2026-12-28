import { Vector3, type PerspectiveCamera } from 'three';
import type { OrbitControls } from 'three/addons/controls/OrbitControls.js';

/** The opening view's distance, and a tapped name's, in the model's units. */
export const distance = 3.12;
export const CLOSE = 1;

export function travel(
  camera: PerspectiveCamera,
  controls: OrbitControls,
): {
  stop(): void;
  focus(point?: Vector3): void;
  /** Glide in or out, still turning round the same point. */
  zoom(length: number): void;
} {
  let frame = 0;
  const stop = () => {
    cancelAnimationFrame(frame);
  };
  controls.addEventListener('start', stop);
  function fly(destination: Vector3, length: number) {
    stop();
    const origin = controls.target.clone();
    const start = camera.position.clone();
    const end = start.clone().sub(origin).setLength(length).add(destination);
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
  }
  return {
    stop,
    focus(point) {
      fly(point ?? new Vector3(), point ? CLOSE : distance);
    },
    zoom(length) {
      fly(controls.target.clone(), length);
    },
  };
}
