import {
  type BufferGeometry,
  type Mesh,
  type Object3D,
  type PerspectiveCamera,
  PlaneGeometry,
  type ShaderMaterial,
  Vector3,
  type Vector4,
} from 'three';
import { nearestDistance } from '../state/viewState';
import type { Stage } from '../stage/stage';
import { bendPoint, setBend } from './earthBend';
import type { CameraRig } from './cameraRig';
import { installFlatInput } from './flatInput';
import type { Picking } from './picking';
import { cameraFromPosition } from './geo';

export interface ProjectionControl {
  change(flat: number, immediate: boolean): void;
  watch(render: (flat: number, target: number) => void): void;
}

interface World {
  container: HTMLElement;
  earth: Mesh<BufferGeometry, ShaderMaterial>;
  atmosphere: Object3D;
  pin: Object3D;
  rig: Pick<CameraRig, 'place'>;
  picking: Pick<Picking, 'pickGround'>;
  tiled: boolean;
}

// The angle advances at constant speed. Reversing simply changes its sign,
// so re-grabbing a moving fold never jumps to one of the endpoints.
function foldMotion(draw: (progress: number, target: number) => void) {
  let current = 0;
  let target = 0;
  let previous = 0;
  return {
    change(flat: number, immediate: boolean) {
      target = flat;
      if (immediate) current = flat;
      previous = performance.now();
      draw(current, target);
    },
    step(now: number) {
      if (current === target) return false;
      const angle = Math.acos(1 - 2 * current);
      const stride = (Math.max(0, now - previous) * Math.PI) / 800;
      const next = angle + Math.sign(target - current) * stride;
      previous = now;
      const progress = (1 - Math.cos(Math.max(0, Math.min(Math.PI, next)))) / 2;
      current = target > current ? Math.min(target, progress) : Math.max(target, progress);
      draw(current, target);
      return true;
    },
  };
}

type WorldStage = Stage<PerspectiveCamera>;

function mapView(camera: PerspectiveCamera, canvas: HTMLCanvasElement, tiled: boolean) {
  const state = cameraFromPosition(camera.position.toArray());
  const matrix = camera.projectionMatrix.elements;
  return {
    camera: state,
    pixelsPerRadian: (canvas.clientHeight * matrix[5]) / (2 * (state.distance - 1)),
    originX: (canvas.clientWidth * (1 - matrix[8])) / 2,
    originY: (canvas.clientHeight * (1 + matrix[9])) / 2,
    minDistance: nearestDistance('earth', tiled),
    // Keep the map within the camera range that still shows surface labels.
    maxDistance: 11.99,
  };
}

/** What marks the tiles, and a layer drawn with `UNROLL` (`bendShader.ts`), as unrolling too. */
const UNROLLS = ['earthTile', 'unrolls'];

/** Use the globe's own textures, shader parts and tile patches. Any geometry
 * in space or on a spherical shell belongs to the round view only. Restore
 * visibility immediately after rendering so layer updates remain authoritative. */
function surface(stage: WorldStage, { earth, atmosphere, pin }: World) {
  const { camera } = stage;
  const sphere = earth.geometry;
  const fold = earth.material.uniforms['earthFold']?.value as Vector4;
  const hidden: Object3D[] = [];
  const pinHome = new Vector3();
  let grid: PlaneGeometry | undefined;
  function hide(object: Object3D): void {
    if (!object.visible) return;
    hidden.push(object);
    object.visible = false;
  }
  function restore(): void {
    earth.geometry = sphere;
    setBend(camera, null);
    fold.set(0, 0, 0, 0);
  }
  return {
    project(flat: number) {
      if (flat === 0) {
        if (fold.x) restore();
        return;
      }
      const { x, y, z } = camera.position;
      fold.set(
        flat,
        Math.atan2(-z, x),
        Math.atan2(y, Math.hypot(x, z)),
        camera.position.length() - 1,
      );
      setBend(camera, fold);
      grid ??= new PlaneGeometry(2, 1, 192, 96);
      earth.geometry = grid;
      if (flat >= 0.3) hide(atmosphere);
      for (const child of stage.scene.children) {
        if (child !== earth && child !== atmosphere) hide(child);
      }
      for (const child of earth.children) {
        if (child !== pin && !UNROLLS.some((name) => child.userData[name] === true)) hide(child);
      }
      if (pin.visible) {
        pinHome.copy(pin.position);
        if (!bendPoint(pin.position, fold)) hide(pin);
        // Above the ground, but no more than the pin itself is close up (#2060).
        pin.position.z += 0.004 * pin.scale.x;
        pin.position.applyQuaternion(camera.quaternion).add(camera.position);
      }
    },
    reset() {
      if (fold.x && (pin.visible || hidden.includes(pin))) pin.position.copy(pinHome);
      for (const child of hidden) child.visible = true;
      hidden.length = 0;
    },
    dispose() {
      restore();
      grid?.dispose();
    },
  };
}

/** A projection of the main stage, including during ordinary playback. */
export function installEarthFold(stage: WorldStage, world: World): ProjectionControl {
  const { container, rig, picking, tiled } = world;
  const canvas = stage.renderer.domElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const ground = surface(stage, world);
  let flat = 0;
  let render: ((progress: number, target: number) => void) | undefined;
  const motion = foldMotion((value, target) => {
    if ((value === 1) !== (flat === 1)) {
      if (value === 1) {
        canvas.tabIndex = 0;
        canvas.setAttribute('aria-label', 'Earth map. Arrow keys pan, plus and minus zoom.');
      } else {
        canvas.removeAttribute('tabindex');
        canvas.removeAttribute('aria-label');
      }
    }
    flat = value;
    container.dataset['flat'] = value.toFixed(3);
    render?.(value, target);
  });
  const release = installFlatInput(canvas, {
    view: () => (flat === 1 ? mapView(stage.camera, canvas, tiled) : null),
    move(next) {
      rig.place(next);
      stage.invalidate();
    },
    pick: picking.pickGround.bind(picking),
  });
  stage.add({
    name: 'earthFold',
    step: (now) => motion.step(now),
    beforeRender() {
      ground.project(flat);
      return false;
    },
    afterRender() {
      ground.reset();
    },
    dispose() {
      release();
      ground.dispose();
    },
  });
  return {
    watch(listener) {
      render = listener;
    },
    change(value, immediate) {
      motion.change(value, immediate || reduced.matches);
      stage.invalidate();
    },
  };
}
