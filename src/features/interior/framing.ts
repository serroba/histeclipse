import { Quaternion, Vector3, type OrthographicCamera } from 'three';
import type { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { Stage } from '../../stage/stage';
import type { InteriorView } from '../../state/slices/sheets';
import { zoomMotion } from './zoomMotion';
import { depthZoom } from './depthZoom';
import { sectionCentre } from './cutaway';
import { km, radius, RADIUS, SHELLS } from './model';

const START = new Vector3(-0.52, 0.24, 0.84).setLength(3);
const DETAIL = new Vector3(-0.28, 0.35, 0.9).setLength(3);
const CENTRE = new Vector3();
const SCALE_KM = [2000, 1000, 500, 200, 100, 50, 20, 10, 5, 2, 1];

function labelScale(stage: Stage<OrthographicCamera>, scale: HTMLElement) {
  const { camera } = stage;
  const perPixel =
    ((camera.right - camera.left) * RADIUS) / (camera.zoom * stage.renderer.domElement.clientWidth);
  const size = SCALE_KM.find((n) => n <= 110 * perPixel) ?? 0.5;
  scale.style.width = String(size / perPixel) + 'px';
  scale.textContent = km(size) + ' km';
}

function resize(camera: OrthographicCamera, width: number, height: number) {
  const unit = 1.13 / Math.max(1, Math.min(width, height));
  camera.left = -(camera.right = width * unit);
  camera.bottom = -(camera.top = height * unit);
  camera.updateProjectionMatrix();
}

function zoomTo(camera: OrthographicCamera, controls: OrbitControls, zoom: number) {
  camera.zoom = Math.min(controls.maxZoom, Math.max(controls.minZoom, zoom));
  camera.updateProjectionMatrix();
}

function closeZoom(view: Exclude<InteriorView, 'whole'>) {
  const { top, base } = SHELLS[view];
  return base === 0 ? (1.4 * RADIUS) / top : Math.min(200, (1.55 * RADIUS) / (top - base));
}

function flight(
  camera: OrthographicCamera,
  controls: OrbitControls,
  target: Vector3,
  direction: Vector3,
  zoom: number,
  start: number,
) {
  const origin = controls.target.clone();
  const fromDirection = camera.position.clone().sub(origin).normalize();
  const turn = new Quaternion().setFromUnitVectors(fromDirection, direction.clone().normalize());
  const rotation = new Quaternion();
  const from = camera.zoom;
  return (now: number) => {
    const t = Math.max(0, Math.min(1, (now - start) / 550));
    const u = t * t * (3 - 2 * t);
    const z = t === 1 ? zoom : from * (zoom / from) ** u;
    const pan = from === zoom ? u : (1 - from / z) / (1 - from / zoom);
    controls.target.lerpVectors(origin, target, pan);
    rotation.identity().slerp(turn, u);
    camera.position
      .copy(fromDirection)
      .applyQuaternion(rotation)
      .multiplyScalar(3)
      .add(controls.target);
    camera.zoom = z;
    camera.updateProjectionMatrix();
    return t < 1;
  };
}

interface Framing {
  readonly reset: () => void;
  readonly closeUp: () => void;
  readonly zoom: (factor: number) => void;
  focus(view: InteriorView, first: boolean): void;
}

/** Move the orbit pivot with the zoom. Interpolating in screen space keeps the chosen
 * section in view through the much larger change of scale needed for the crust. */
export function framing(
  stage: Stage<OrthographicCamera>,
  controls: OrbitControls,
  scale: HTMLElement,
  choose: (view: InteriorView | null) => void,
): Framing {
  const { camera } = stage;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let view: InteriorView = 'whole';
  let fit = 1;
  let fly: ((now: number) => boolean) | undefined;
  const depth = depthZoom(camera, controls, choose);
  let previous = camera.zoom;
  controls.minZoom = 0.6;
  function interrupt() {
    fly = undefined;
  }
  function apply(zoom: number) {
    zoomTo(camera, controls, zoom);
    changed();
  }
  const motion = zoomMotion(stage, controls, reduced, apply, interrupt);
  controls.addEventListener('start', interrupt);
  controls.addEventListener('change', changed);
  function changed() {
    stage.invalidate();
    if (camera.zoom === previous) return;
    previous = camera.zoom;
    depth.moved();
  }
  function move(target: Vector3, direction: Vector3, zoom: number, animate: boolean) {
    motion.cancel();
    const start = performance.now();
    const tween = flight(camera, controls, target, direction, zoom, start);
    fly = (now) => {
      if (!tween(now)) fly = undefined;
      previous = camera.zoom;
      controls.update();
      stage.invalidate();
      return true;
    };
    fly(animate && !reduced.matches ? start : start + 550);
  }
  stage.add({
    resize: resize.bind(null, camera),
    step: (now) => fly?.(now) ?? false,
    afterRender() {
      controls.rotateSpeed = Math.max(0.16, Math.min(1, Math.sqrt(fit / camera.zoom)));
      labelScale(stage, scale);
    },
  });
  return {
    reset() {
      depth.inspect();
      move(CENTRE, START, fit, false);
    },
    closeUp() {
      if (view === 'whole') return;
      depth.inspect();
      move(sectionCentre(view), DETAIL, closeZoom(view), true);
    },
    zoom(factor) {
      motion.zoom(depth.factor(factor));
    },
    focus(next, first) {
      view = next;
      fit = RADIUS / radius(next);
      if (!depth.select(next, first)) return;
      move(CENTRE, START, fit, !first);
    },
  };
}
