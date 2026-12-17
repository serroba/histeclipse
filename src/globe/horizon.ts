import { Quaternion, Vector3, PerspectiveCamera } from 'three';
import type { Stage } from '../stage/stage';

interface Horizon {
  readonly name: string;
  readonly active: boolean;
  readonly pickCamera: PerspectiveCamera;
  readonly setHorizon: (depth: number) => void;
  resize(width: number, height: number): void;
  beforeRender(): boolean;
  afterRender(): void;
}

/**
 * Tilt the Earth under the fossil tree for the duration of a drawing. The camera rig keeps
 * orbiting the same place. Surface labels and the fossil's thread get the tilted projection
 * before we restore it, so this part must follow the globe's own afterRender.
 */
export function horizonPart(
  stage: Pick<Stage<PerspectiveCamera>, 'camera' | 'invalidate'>,
): Horizon {
  const { camera } = stage;
  const position = new Vector3();
  const orientation = new Quaternion();
  const right = new Vector3();
  let drawn: PerspectiveCamera | null = null;
  let lens: Pick<PerspectiveCamera, 'zoom' | 'view' | 'aspect'> | null = null;
  let width = 0;
  let height = 0;
  let depth = 0;
  return {
    name: 'horizon',
    get active() {
      return depth > 0;
    },
    get pickCamera() {
      return drawn ?? camera;
    },
    resize(w: number, h: number) {
      width = w;
      height = h;
    },
    setHorizon(value: number) {
      const next = Math.max(0, Math.min(1, value));
      if (next === depth) return;
      depth = next;
      stage.invalidate();
    },
    beforeRender() {
      const distance = depth ? camera.position.length() : 0;
      if (distance <= 1 || !width || !height) {
        drawn = null;
        return false;
      }
      position.copy(camera.position);
      orientation.copy(camera.quaternion);
      const { view, zoom, aspect } = camera;
      lens = { view, zoom, aspect };
      // Radii in screen heights. Keep some response to the user's zoom while framing the
      // horizon at 67% and the point the user faces at 82%, even on tall phone screens.
      const tangent = Math.sqrt(distance * distance - 1);
      const unit = 2 * tangent * Math.tan((camera.fov * Math.PI) / 360);
      const end = Math.max(0.85, Math.min(1.35, 1.05 * (3 / distance) ** 0.2));
      camera.zoom = zoom * (1 - depth) + unit * end * depth;
      const lift = (end - 0.15) * depth;
      const angle = tilt(distance, (lift * unit) / camera.zoom);
      right.set(1, 0, 0).applyQuaternion(orientation);
      camera.position.applyAxisAngle(right, angle);
      camera.rotateX(angle);
      const x = view?.enabled === true ? view.offsetX * (1 - depth) : 0;
      const y = view?.enabled === true ? view.offsetY * (1 - depth) : 0;
      // setViewOffset mutates the view object. Leave the rig's original untouched.
      camera.view = null;
      camera.setViewOffset(width, height, x, y - height * (lift + 0.32 * depth), width, height);
      camera.updateMatrixWorld();
      return false;
    },
    afterRender() {
      if (!lens) return;
      // Taps are raycast between frames. Keep the lens that actually drew this one.
      drawn ??= new PerspectiveCamera();
      drawn.copy(camera, false);
      camera.position.copy(position);
      camera.quaternion.copy(orientation);
      Object.assign(camera, lens);
      lens = null;
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
    },
  };
}

/** A surface point at angle a projects to sin(a) / (distance - cos(a)) in focal lengths.
 * Invert via tan(a/2) on the near side, where fraction is a share of the disc radius. */
function tilt(distance: number, fraction: number): number {
  const atLimb = Math.sqrt((distance - 1) / (distance + 1));
  return 2 * Math.atan((atLimb * fraction) / (1 + Math.sqrt(1 - fraction * fraction)));
}
