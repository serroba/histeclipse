/**
 * The Galaxy's own frame for the free camera, far out (#2331). The camera turns about Earth,
 * which lies 26,700 light-years from the Galaxy's centre, with Earth's pole as its way up. Seen
 * whole, the Galaxy then sits off to one side and at an angle of its own. So from where the
 * Galaxy fills the view:
 *
 * - the way up becomes the Galaxy's north pole, and a drag turns the view about it: the plane
 *   lies level seen from the side, and from above the disc turns like a record;
 * - the view is shifted so that the Galaxy's centre, not Earth, is in the middle of the space
 *   the panels leave free.
 *
 * Both come in with the camera's distance from Earth and go again beyond the Galaxy, where a
 * view is laid out by the sky's north once more. The Galaxy's layer says where it is drawn.
 */

import { Quaternion, Vector3, type Matrix4, type PerspectiveCamera } from 'three';

import type { Projection } from './projection';
import type { CameraPose } from './spaceFrame';

/** Earth radii from Earth between which the way up turns from Earth's pole to the Galaxy's:
 * about 2,000 to 20,000 light-years. */
const UP_FROM = 3e12;
const UP_BY = 3e13;
/** And between which the view moves from Earth to the Galaxy's centre: about 40,000 to 130,000
 * light-years, so a view from behind the Sun keeps the Sun in the middle. */
const SHIFT_FROM = 6e13;
const SHIFT_BY = 2e14;
/** Beyond the Galaxy both go again, by the time it is a small patch. */
const OUT_FROM = 5e14;
const OUT_BY = 2e15;
/** How fast a share follows a jump, as when the camera lets go of the black hole: ms. */
const FOLLOW_MS = 150;
/** A share this near its aim is there. */
const THERE = 0.002;

const SCENE_UP = new Vector3(0, 1, 0);

/** 0 up to `from`, 1 from `by`, smooth between, by the logarithm of `distance`. */
function ramp(distance: number, from: number, by: number): number {
  const t = Math.min(1, Math.max(0, Math.log(distance / from) / Math.log(by / from)));
  return t * t * (3 - 2 * t);
}

/** How far the way up is the Galaxy's, 0 to 1, `distance` Earth radii from Earth. */
export function upShare(distance: number): number {
  return ramp(distance, UP_FROM, UP_BY) * (1 - ramp(distance, OUT_FROM, OUT_BY));
}

/** How far the view is centred on the Galaxy's centre, 0 to 1. */
export function shiftShare(distance: number): number {
  return ramp(distance, SHIFT_FROM, SHIFT_BY) * (1 - ramp(distance, OUT_FROM, OUT_BY));
}

/** `share` moved towards `aim` over `ms`: there at once if `ms` is not finite. */
export function followed(share: number, aim: number, ms: number): number {
  const next = Number.isFinite(ms) ? aim + (share - aim) * Math.exp(-ms / FOLLOW_MS) : aim;
  return Math.abs(next - aim) < THERE ? aim : next;
}

/** The orbit controls' axis, kept private by three.js: the camera's way up when they were made. */
interface OrbitAxis {
  _quat?: Quaternion;
  _quatInverse?: Quaternion;
}

/**
 * Turn the orbit controls about `up`. three.js reads the camera's way up once, when the
 * controls are made; without its two fields (another version) the axis stays as it was, and
 * false says so.
 */
export function orbitAbout(controls: object, up: Vector3): boolean {
  const { _quat: quat, _quatInverse: inverse } = controls as OrbitAxis;
  if (quat === undefined || inverse === undefined) return false;
  quat.setFromUnitVectors(up, SCENE_UP);
  inverse.copy(quat).invert();
  return true;
}

/**
 * Where `point` is drawn from the middle of the view, px right and down, for a camera whose
 * matrices are current; null behind the camera.
 */
export function drawnFrom(
  camera: PerspectiveCamera,
  point: Vector3,
  height: number,
): { x: number; y: number } | null {
  const seen = point.clone().applyMatrix4(camera.matrixWorldInverse);
  if (seen.z > -1e-9) return null;
  const focal = height / 2 / Math.tan((camera.fov * Math.PI) / 360);
  return { x: (focal * seen.x) / -seen.z, y: (-focal * seen.y) / -seen.z };
}

/** How the camera stands just now, as its rig knows. */
export interface FrameState {
  /** Whether the free camera is about Earth: the frame holds only then. */
  readonly wanted: boolean;
  /** Whether the camera's way up is its own just now, as on a flight between poses. */
  readonly posed: boolean;
  /** Whether less motion is asked for: the shares then land at once. */
  readonly still: boolean;
  /** The way up of what the camera is on, where that stands on the ground. */
  readonly standing: Vector3 | null;
}

export class GalaxyFrame {
  #centre: Vector3 | null = null;
  readonly #pole = new Vector3(0, 1, 0);
  #up = 0;
  #shift = 0;
  #last: number | null = null;
  readonly #way = new Vector3(0, 1, 0);
  readonly #camera: PerspectiveCamera;
  readonly #controls: object;
  readonly #lens: Pick<Projection, 'size' | 'setShift'>;
  readonly #state: () => FrameState;

  constructor(
    camera: PerspectiveCamera,
    controls: object,
    lens: Pick<Projection, 'size' | 'setShift'>,
    state: () => FrameState,
  ) {
    this.#camera = camera;
    this.#controls = controls;
    this.#lens = lens;
    this.#state = state;
  }

  /** The Galaxy as drawn: its model (kpc, centre at the origin, north pole +z) in the scene;
   * null for not drawn. */
  place(matrix: Matrix4 | null): void {
    if (matrix === null) {
      this.#centre = null;
      return;
    }
    this.#centre = new Vector3().setFromMatrixPosition(matrix);
    this.#pole.setFromMatrixColumn(matrix, 2).normalize();
  }

  /** The next shares land at once: the camera was put somewhere, not moved there. */
  land(): void {
    this.#last = null;
  }

  /** The way up for a camera at `eye`, about Earth. */
  upAt(eye: Vector3): Vector3 {
    return this.#blend(this.#centre === null ? 0 : upShare(eye.length()), new Vector3());
  }

  /** `pose`, the free camera's, with the way up a flight to it should end on. */
  landing(pose: CameraPose): CameraPose {
    if (!this.#state().wanted) return pose;
    const up = this.upAt(new Vector3(...pose.eye));
    return { ...pose, up: [up.x, up.y, up.z] };
  }

  #blend(share: number, into: Vector3): Vector3 {
    if (share <= 0) return into.copy(SCENE_UP);
    const turn = new Quaternion().setFromUnitVectors(SCENE_UP, this.#pole);
    return into.copy(SCENE_UP).applyQuaternion(new Quaternion().slerp(turn, share));
  }

  /**
   * A frame at `now`, ms: set the way up, let `update` aim the camera (the orbit controls'
   * own update, which says whether it moved), then move the view onto the Galaxy's centre.
   * Whether the camera moved or a share is still on its way, so another frame is due.
   */
  round(now: number, update: () => boolean): boolean {
    const settling = this.#aim(now);
    const moved = update();
    const { width, height } = this.#lens.size;
    const shift = this.#shifted(height, Math.min(width, height) / 2);
    this.#lens.setShift(shift.x, shift.y);
    return moved || settling;
  }

  /** Move the shares on and set the way up, the camera's and the controls'. */
  #aim(now: number): boolean {
    const { wanted, posed, still, standing } = this.#state();
    const held = wanted && this.#centre !== null;
    const distance = this.#camera.position.length();
    const ms = this.#last === null || still ? Infinity : now - this.#last;
    this.#last = now;
    const [upAim, shiftAim] = held ? [upShare(distance), shiftShare(distance)] : [0, 0];
    // A pose brings its own way up, and lands on the frame's.
    this.#up = posed ? upAim : followed(this.#up, upAim, ms);
    this.#shift = followed(this.#shift, shiftAim, ms);
    this.#blend(this.#up, this.#way);
    if (standing !== null) this.#way.copy(standing);
    if (!posed && orbitAbout(this.#controls, this.#way)) this.#camera.up.copy(this.#way);
    return this.#up !== upAim || this.#shift !== shiftAim;
  }

  /**
   * How far to move the view, px right and down, so the Galaxy's centre is drawn in the
   * middle. Never more than `reach` px either way.
   */
  #shifted(height: number, reach: number): { x: number; y: number } {
    if (this.#shift <= 0 || this.#centre === null) return { x: 0, y: 0 };
    this.#camera.updateMatrixWorld();
    const drawn = drawnFrom(this.#camera, this.#centre, height);
    if (drawn === null) return { x: 0, y: 0 };
    const within = (px: number): number => Math.max(-reach, Math.min(reach, px * this.#shift));
    return { x: within(drawn.x), y: within(drawn.y) };
  }
}
