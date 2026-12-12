/**
 * Marks on and around Earth (#603): the place picked, a small pin standing on the ground; and in
 * deep time Earth's spin axis, its ends marked as the poles of the time shown.
 */

import {
  Color,
  CylinderGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  Vector3,
} from 'three';
import type { GeoPoint } from '../state/viewState';
import { geoToVector } from './geo';
import { labelTexture } from './labelTexture';

/** How far out the place pin floats, in Earth radii, so it shows above the ground. */
const PIN_HEIGHT = 1.004;

/** The place picked: a small pin standing on the ground, hidden until there is one. */
export class PlacePin {
  readonly mesh = new Mesh(
    new SphereGeometry(0.012, 16, 8),
    new MeshBasicMaterial({ color: new Color(1, 0.72, 0.3) }),
  );
  readonly #dataset: DOMStringMap;

  /** `dataset` is where the place is written, for the tests. */
  constructor(dataset: DOMStringMap) {
    this.#dataset = dataset;
    this.mesh.visible = false;
  }

  /** Stand on `place`, or take the pin away. */
  set(place: GeoPoint | null): void {
    this.mesh.visible = place !== null;
    if (place !== null) this.mesh.position.set(...geoToVector(place, PIN_HEIGHT));
    this.#dataset['location'] =
      place === null ? '' : `${place.latitude.toFixed(2)},${place.longitude.toFixed(2)}`;
  }

  /** Where the place is in the scene, on the ground under the pin; null with no place. */
  place(): Vector3 | null {
    return this.mesh.visible
      ? this.mesh.getWorldPosition(new Vector3()).divideScalar(PIN_HEIGHT)
      : null;
  }
}

/** Where on the axis its labels start: just off the globe, beside the axis. */
export const AXIS_LABEL_AT = 1.1;
/** An axis label's height, as a share of the view's: the same size on screen at any distance. */
const AXIS_LABEL_HEIGHT = 0.05;

/** The camera, in the axis's frame: kept, not made each frame. */
const EYE = new Vector3();
const TOWARDS = new Vector3();

/**
 * Whether `point` lies behind the globe (radius 1 about the origin) seen from `eye`: the line
 * between them passes through it.
 */
export function behindGlobe(point: Vector3, eye: Vector3): boolean {
  TOWARDS.subVectors(point, eye);
  const along = -eye.dot(TOWARDS) / TOWARDS.lengthSq();
  if (along <= 0 || along >= 1) return false;
  const nearest =
    (eye.x + TOWARDS.x * along) ** 2 +
    (eye.y + TOWARDS.y * along) ** 2 +
    (eye.z + TOWARDS.z * along) ** 2;
  return nearest < 1;
}

/**
 * A label beside the spin axis at `y`, starting at the axis: at the north end above the point,
 * at the south below, `stack` labels further out. Drawn the same size however near the camera
 * (#1614): sized in the scene, close up a pole's label grew past the globe, its end ("axis)")
 * alone in the middle of the screen, and far up the axis it was cut off at the top.
 */
export function axisLabel(text: string, y: number, colour?: string, stack = 0): Sprite {
  const width = 768;
  const label = new Sprite(
    new SpriteMaterial({
      map: labelTexture(text, width, colour, true),
      transparent: true,
      depthWrite: false,
      // Whole or not at all: the globe hid all but its end, "axis)" (#1614).
      depthTest: false,
      sizeAttenuation: false,
    }),
  );
  label.onBeforeRender = (_renderer, _scene, camera) => {
    if (label.parent === null) return;
    const from = label.parent.worldToLocal(EYE.setFromMatrixPosition(camera.matrixWorld));
    label.material.opacity = behindGlobe(label.position, from) ? 0 : 1;
  };
  label.scale.set((AXIS_LABEL_HEIGHT * width) / 128, AXIS_LABEL_HEIGHT, 1);
  // Its left edge a little right of the axis; out from the globe by a label's height a stack.
  label.center.set(-0.02, y > 0 ? -stack : 1 + stack);
  label.position.set(0, y, 0);
  return label;
}

/**
 * Earth's spin axis, hidden until deep time: the maps put the poles of their time at the top and
 * bottom, so the axis is the globe's own, and its poles are fixed by the reconstruction while
 * the continents move beneath them.
 */
export function createSpinAxis(): Group {
  const spinAxis = new Group();
  spinAxis.add(
    new Mesh(
      new CylinderGeometry(0.004, 0.004, 2.6, 8),
      new MeshBasicMaterial({ color: new Color(0.85, 0.9, 1), transparent: true, opacity: 0.7 }),
    ),
    axisLabel('North pole (spin axis)', AXIS_LABEL_AT),
    axisLabel('South pole (spin axis)', -AXIS_LABEL_AT),
  );
  spinAxis.visible = false;
  return spinAxis;
}
