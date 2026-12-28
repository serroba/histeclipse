import { PerspectiveCamera, type WebGLRenderer } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { zoomStep, type ZoomFlight } from '../../globe/cameraPoses';
import type { Sight } from './sight';

/** Turning and zooming round what is looked at, which stays in the middle. */
export interface OrbitCamera {
  readonly camera: PerspectiveCamera;
  /** Stand where the whole of it shows, on the side the system or a body is first seen from. */
  stand(sight: Sight, body: boolean): void;
  /** The view changed shape: show as much of the same as before. */
  refit(sight: Sight): void;
  /** Go to a distance, with a glide or at once. */
  readonly go: (distance: number, transition: 'glide' | 'instant') => void;
  /** Move on a glide for this frame. Returns how far away the camera is. */
  step(): number;
  /** Whether the camera has gone out past the farthest it can see this from. */
  readonly gone: () => boolean;
  dispose(): void;
}

export function orbitCamera(canvas: HTMLCanvasElement): OrbitCamera {
  const camera = new PerspectiveCamera(38, 1, 0.0005, 300);
  const controls = new OrbitControls(camera, canvas);
  controls.enablePan = false;
  let sight: Sight | undefined;
  let glide: ZoomFlight | undefined;
  // A hand on the view takes over from a glide.
  controls.addEventListener('start', () => {
    glide = undefined;
  });
  function hold(next: Sight): void {
    sight = next;
    controls.minDistance = next.nearest;
    controls.maxDistance = next.limit;
    controls.update();
  }
  return {
    camera,
    stand(next, body) {
      glide = undefined;
      if (body) camera.position.set(0.4, 0.3, 1);
      else camera.position.set(0.25, 1, 0.65);
      camera.position.setLength(next.reach);
      hold(next);
    },
    refit(next) {
      if (sight) camera.position.multiplyScalar(next.reach / sight.reach);
      glide = undefined;
      hold(next);
    },
    go(distance, transition) {
      const instant = transition === 'instant';
      // Dragging the ruler to its end stays in the view: a stop, a press or a pinch leaves it.
      const to = instant ? Math.min(distance, (sight?.limit ?? Infinity) * 0.998) : distance;
      glide = { from: camera.position.length(), to, start: null, instant };
    },
    step() {
      if (glide) {
        const now = performance.now();
        const at = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? Infinity : now;
        if (zoomStep(camera, controls, glide, now, at)) glide = undefined;
        controls.update();
      }
      return camera.position.length();
    },
    // A hair under, for the camera's roundoff.
    gone: () => camera.position.length() >= (sight?.limit ?? Infinity) * (1 - 1e-9),
    dispose() {
      controls.dispose();
    },
  };
}

export function fitScene(
  host: HTMLElement,
  camera: PerspectiveCamera,
  renderer: WebGLRenderer,
): void {
  const width = Math.max(1, host.clientWidth),
    height = Math.max(1, host.clientHeight);
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
}

// Use a separate camera during arrival so its eased distance never triggers
// the orbit controls' zoom-out threshold. Keep the star at the same bearing.
export function entryCamera(host: HTMLElement): {
  readonly active: () => boolean;
  view(camera: PerspectiveCamera): PerspectiveCamera;
} {
  const stage = host.closest('.exo-stage');
  const travelling = new PerspectiveCamera();
  const active = () => stage?.classList.contains('arriving') === true;
  let start: number | undefined;
  return {
    active,
    view(camera: PerspectiveCamera) {
      camera.updateMatrixWorld();
      if (!active()) return camera;
      if (stage?.classList.contains('approaching') === false) start ??= performance.now();
      const t = start === undefined ? 0 : Math.min(1, (performance.now() - start) / 900);
      travelling.copy(camera);
      travelling.position.multiplyScalar(1 + 8 * (1 - t) ** 3);
      travelling.updateMatrixWorld();
      return travelling;
    },
  };
}
