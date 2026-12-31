import type { Animation, animation } from './evolution';
import type { Nebula } from './catalogue';
import type { Particles } from './projection';
import type { Scene } from 'three';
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
    function place(u: number) {
      const a = u * u * (3 - 2 * u);
      camera.position.lerpVectors(start, end, a);
      controls.target.lerpVectors(origin, destination, a);
      controls.update();
    }
    // Subtracting the start from a synthetic end time can round down and
    // schedule a stray frame that moves a reduced-motion camera backwards.
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      place(1);
      return;
    }
    const time = performance.now();
    function step(t: number) {
      const u = Math.min(1, Math.max(0, (t - time) / 650));
      place(u);
      if (u < 1) frame = requestAnimationFrame(step);
    }
    frame = requestAnimationFrame(step);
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

/** Reuse the camera for the illustration. The original orbit and selection survive it. */
export function timeView(
  id: Nebula['id'],
  model: Particles,
  light: number[],
  {
    camera,
    controls,
    canvas,
  }: { camera: PerspectiveCamera; controls: OrbitControls; canvas: HTMLCanvasElement },
  flight: ReturnType<typeof travel>,
  draw: () => void,
): {
  scene: () => Scene | undefined;
  start: (build: typeof animation) => { seek: Animation['seek']; end: () => void };
} {
  let motion: Animation | undefined;
  return {
    scene: () => motion?.scene,
    start: (build: typeof animation) => {
      flight.stop();
      controls.saveState();
      const active = build(id, model, light);
      motion = active;
      const label = canvas.getAttribute('aria-label') ?? '';
      canvas.setAttribute('aria-label', '3D illustration. Drag to orbit, pinch or scroll to zoom.');
      controls.target.set(0, 0, 0);
      camera.position.set(0, id === 'pillars' ? 1.25 : 0, id === 'sn1987a' ? 1.85 : distance);
      controls.update();
      let fieldEye: Vector3 | undefined;
      const nearest = controls.minDistance;
      return {
        seek(chapter, path) {
          active.seek(chapter, path);
          if (path && !fieldEye) {
            fieldEye = camera.position.clone();
            controls.minDistance = 1.1;
            camera.position.set(0, 1.25, distance);
            controls.update();
          } else if (!path && fieldEye) {
            camera.position.copy(fieldEye);
            fieldEye = undefined;
            controls.minDistance = nearest;
            controls.update();
          }
          draw();
        },
        end() {
          motion = undefined;
          active.dispose();
          canvas.setAttribute('aria-label', label);
          controls.minDistance = nearest;
          controls.reset();
          draw();
        },
      };
    },
  };
}
