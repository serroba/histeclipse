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
  type Object3D,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  Vector2,
  Vector3,
} from 'three';
import type { GeoPoint } from '../state/viewState';
import { closeUp } from './closeUp';
import { bendOf } from './earthBend';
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
  readonly #anchor = new Vector3();

  /** `dataset` is where the place is written, for the tests. */
  constructor(dataset: DOMStringMap) {
    this.#dataset = dataset;
    this.mesh.visible = false;
    // The same size on screen from close up as from a little way off.
    this.mesh.onBeforeRender = (_renderer, _scene, camera) => {
      const share = closeUp(camera);
      this.mesh.scale.setScalar(share);
      // On the opening map the fold has placed it (`earthFold.ts`).
      if (bendOf(camera) === undefined)
        this.mesh.position.copy(this.#anchor).multiplyScalar(1 + (PIN_HEIGHT - 1) * share);
      this.mesh.updateMatrixWorld();
    };
  }

  /** Stand on `place`, or take the pin away. */
  set(place: GeoPoint | null): void {
    this.mesh.visible = place !== null;
    if (place !== null) {
      this.#anchor.set(...geoToVector(place));
      this.mesh.position
        .copy(this.#anchor)
        .multiplyScalar(1 + (PIN_HEIGHT - 1) * this.mesh.scale.x);
    }
    this.#dataset['location'] =
      place === null ? '' : `${place.latitude.toFixed(2)},${place.longitude.toFixed(2)}`;
  }

  /** Where the place is in the scene, on the ground under the pin; null with no place. */
  place(): Vector3 | null {
    if (!this.mesh.visible) return null;
    // The drawn pin moves while the surface bends. Labels need its original site.
    const point = this.#anchor.clone();
    return this.mesh.parent?.localToWorld(point) ?? point;
  }
}

/** Where on the axis its labels start: just off the globe, beside the axis. */
export const AXIS_LABEL_AT = 1.1;
/** An axis label's height, as a share of the view's: the same size on screen at any distance. */
const AXIS_LABEL_HEIGHT = 0.05;

/** The camera, in the axis's frame: kept, not made each frame. */
const EYE = new Vector3();
const TOWARDS = new Vector3();
const ON_SCREEN = new Vector3();
const SIZE = new Vector2();

/** The share of a label's height its letters fill, about its middle; the rest is clear canvas. */
const INK = 0.5;

/** Pixels the panels cover at the top and the bottom of the view, which labels keep clear of. */
export type Covered = () => { readonly top: number; readonly bottom: number };

/** What each spin axis's labels keep clear of: its own, and the labels layers add to it. */
const COVERED = new WeakMap<Object3D, Covered>();

/**
 * Where on a label its anchor sits (`center.y`, as three.js has it) so that its letters show
 * between the panels: where it was made to sit, or else on the far side of its point, towards
 * the globe; null when neither fits. `point` is the label's point on screen, in pixels down from
 * the top, and `tall` its height in pixels.
 */
export function clearPlace(
  home: number,
  point: number,
  tall: number,
  free: { readonly top: number; readonly bottom: number },
): number | null {
  const fits = (anchor: number): boolean => {
    const middle = point + (anchor - 0.5) * tall;
    return middle - (INK * tall) / 2 >= free.top && middle + (INK * tall) / 2 <= free.bottom;
  };
  if (fits(home)) return home;
  return fits(1 - home) ? 1 - home : null;
}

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
  // Its left edge a little right of the axis; out from the globe by a label's height a stack.
  const home = y > 0 ? -stack : 1 + stack;
  label.onBeforeRender = (renderer, _scene, camera) => {
    if (label.parent === null) return;
    const from = label.parent.worldToLocal(EYE.setFromMatrixPosition(camera.matrixWorld));
    let shown = !behindGlobe(label.position, from);
    // A label that would run under the time bar showed only the tops of its letters above the
    // bar's edge (#1743), and one past the top of the view only their feet: it moves to the far
    // side of its point, towards the globe, and where that does not fit either, it hides.
    const covered = COVERED.get(label.parent);
    if (shown && covered !== undefined) {
      const height = renderer.getSize(SIZE).y;
      const ndc = ON_SCREEN.setFromMatrixPosition(label.matrixWorld).project(camera).y;
      // Drawn the same size at any distance: its height on screen is the projection's alone.
      const tall = camera.projectionMatrix.elements[5] * label.scale.y * (height / 2);
      const { top, bottom } = covered();
      const anchor = clearPlace(home, ((1 - ndc) * height) / 2, tall, {
        top,
        bottom: height - bottom,
      });
      label.center.y = anchor ?? home;
      shown = anchor !== null;
    }
    label.material.opacity = shown ? 1 : 0;
  };
  label.scale.set((AXIS_LABEL_HEIGHT * width) / 128, AXIS_LABEL_HEIGHT, 1);
  label.center.set(-0.02, home);
  label.position.set(0, y, 0);
  return label;
}

/**
 * Earth's spin axis, hidden until deep time: the maps put the poles of their time at the top and
 * bottom, so the axis is the globe's own, and its poles are fixed by the reconstruction while
 * the continents move beneath them. Its labels keep clear of what `covered` says the panels cover
 * (#1743).
 */
export function createSpinAxis(covered?: Covered): Group {
  const spinAxis = new Group();
  if (covered !== undefined) COVERED.set(spinAxis, covered);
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
