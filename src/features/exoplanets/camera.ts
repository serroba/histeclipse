import { PerspectiveCamera, type WebGLRenderer } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { zoomStep, type ZoomFlight } from '../../globe/cameraPoses';
import { flightRadius } from './passage';
import type { Sight } from './sight';

/** Turning and zooming round what is looked at, which stays in the middle. */
export interface OrbitCamera {
  readonly camera: PerspectiveCamera;
  /** Stand where the whole of it shows, on the side the system or a body is first seen from. */
  stand(sight: Sight, body: boolean, azimuth: number): void;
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

// Require a fresh gesture at the far stop. The pinch that revealed the
// neighbourhood must leave time to explore it before returning to the figure.
function beyond(canvas: HTMLCanvasElement, ready: () => boolean, back: () => void) {
  let last = -Infinity;
  canvas.addEventListener(
    'wheel',
    (event) => {
      const now = performance.now();
      const fresh = now - last > 300 || event.deltaY > window.innerHeight;
      last = now;
      if (fresh && event.deltaY > 0 && ready()) back();
    },
    true,
  );
  function span(event: TouchEvent) {
    const [a, b] = Array.from(event.touches);
    return a && b ? Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) : 0;
  }
  let start = 0;
  canvas.addEventListener(
    'touchstart',
    (event) => {
      start = ready() ? span(event) : 0;
    },
    { passive: true },
  );
  canvas.addEventListener(
    'touchmove',
    (event) => {
      const gap = span(event);
      if (start > 0 && gap > 0 && gap < start * 0.85) {
        start = 0;
        back();
      }
    },
    { passive: true },
  );
}

export function orbitCamera(canvas: HTMLCanvasElement, back: () => void): OrbitCamera {
  const camera = new PerspectiveCamera(38, 1, 0.0005, 300);
  const controls = new OrbitControls(camera, canvas);
  controls.enablePan = false;
  beyond(
    canvas,
    () =>
      sight?.lightYears !== undefined && camera.position.length() >= controls.maxDistance * 0.999,
    back,
  );
  let sight: Sight | undefined;
  let glide: ZoomFlight | undefined;
  // A hand on the view takes over from a glide.
  controls.addEventListener('start', () => {
    glide = undefined;
  });
  function hold(next: Sight): void {
    sight = next;
    controls.zoomSpeed = next.lightYears ? 1.6 : 1;
    controls.minDistance = next.nearest;
    controls.maxDistance = next.limit;
    controls.update();
  }
  return {
    camera,
    stand(next, body, azimuth) {
      glide = undefined;
      if (body) camera.position.set(0.4, 0.3, 1);
      else camera.position.set(0.25, 1, 0.65);
      // Begin side-on to the journey, so pulling back reveals the Sun to
      // the left. Never rotate the camera in response to zoom.
      if (next.lightYears) {
        const radius = Math.hypot(camera.position.x, camera.position.z);
        camera.position.x = radius * Math.sin(azimuth);
        camera.position.z = radius * Math.cos(azimuth);
      }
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
      const to =
        instant && !sight?.lightYears
          ? Math.min(distance, (sight?.limit ?? Infinity) * 0.998)
          : distance;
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
    gone: () =>
      !sight?.lightYears && camera.position.length() >= (sight?.limit ?? Infinity) * (1 - 1e-9),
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

// Focal length in CSS pixels, used for both sides of the transition.
function focal(host: HTMLElement, camera: PerspectiveCamera) {
  return host.clientHeight / (2 * Math.tan((camera.fov * Math.PI) / 360));
}

/** A ray grazing the sphere is perpendicular to the radius at the limb. */
export function starlight(host: HTMLElement, eye: PerspectiveCamera, radius: number): number {
  if (radius === 0) {
    host.style.removeProperty('--limb');
    return 0;
  }
  const ratio = eye.position.length() / radius;
  const pixels = focal(host, eye) / Math.sqrt(ratio * ratio - 1);
  host.style.setProperty('--limb', String(pixels) + 'px');
  return pixels;
}

// Use a separate camera during arrival so its eased distance never triggers
// the orbit controls' zoom-out threshold. Keep the star at the same bearing.
export function entryCamera(host: HTMLElement): {
  readonly active: () => boolean;
  view(camera: PerspectiveCamera, radius: number): PerspectiveCamera;
} {
  const stage = host.closest<HTMLElement>('.exo-stage');
  const travelling = new PerspectiveCamera();
  const active = () => stage?.matches('.arriving,.receding') === true;
  let start: number | undefined;
  return {
    active,
    view(camera: PerspectiveCamera, radius: number) {
      camera.updateMatrixWorld();
      if (!active()) return camera;
      if (stage?.classList.contains('approaching') === false) start ??= performance.now();
      const t = start === undefined ? 0 : Math.min(1, (performance.now() - start) / 900);
      travelling.copy(camera);
      let factor = 9;
      if (stage?.matches('.from-space,.receding') === true) {
        const disc = flightRadius(stage.clientWidth, stage.clientHeight, 1);
        const distance = radius * Math.hypot(1, focal(host, camera) / disc);
        factor = distance / camera.position.length();
      }
      const pull = stage?.dataset['recede'];
      if (pull === undefined) travelling.position.multiplyScalar(1 + (factor - 1) * (1 - t) ** 3);
      else travelling.position.multiplyScalar(factor ** Number(pull));
      travelling.updateMatrixWorld();
      return travelling;
    },
  };
}
