/**
 * Where the camera stands for each way of looking (#379): orbiting a body, or attached to a
 * viewpoint that the bodies place. The scene says where the bodies are through a `CameraWorld`.
 */

import { type PerspectiveCamera, Quaternion, Vector3 } from 'three';
import type { Focus, FocusFrame } from './focus';
import { cameraFromPosition, cameraPosition, geoToVector } from './geo';
import { orbitAbout } from './galaxyFrame';
import { EYE_METRES, MOON_SITES } from './moonSites';
import {
  attachedPose,
  earthFromPose,
  earthrisePose,
  EARTH_RADIUS_KM,
  MOON_RADIUS_EARTH_RADII,
  standingPose,
  type CameraPose,
} from './spaceFrame';
import type { MoonStand } from '../state/slices/display';
import {
  CAMERA_DISTANCE_RANGE,
  DEFAULT_CAMERA,
  ENCELADUS_CAMERA,
  type Body,
  type GeoPoint,
  type GlobeCamera,
  type Viewpoint,
  wholeGalaxy,
} from '../state/viewState';
import type { Matrix3 } from '../astro/matrix';
import { NARROW_SIDE_FOV_DEGREES } from './projection';

/** What the camera needs to know of the bodies and the craft, which the scene owns. */
export interface CameraWorld {
  /** Where a body or craft is and how its own coordinates turn into the scene's axes. */
  frame(focus: Focus): FocusFrame;
  /** Whether a body has loaded, or a craft is held, so the camera can go there. */
  ready(focus: Focus): boolean;
  /** Its radius in scene units: the camera's distance from it is in these. */
  radius(focus: Focus): number;
  /** The nearest the camera comes to it, where what holds it there says. */
  least?(focus: Focus): number | undefined;
  /** The body the view speaks of: a body itself, or the one a craft is about. */
  body(focus: Focus): Body;
  /** Where the place picked is, on the ground, or null with none picked. */
  place(): Vector3 | null;
  /** Whether the Moon is placed, which the attached viewpoints look at. */
  moonVisible(): boolean;
  /** Something moved: draw the next frame. */
  invalidate(): void;
}

/** The parts of three's OrbitControls the rig uses, so tests can stand in for them. */
export interface OrbitLike {
  readonly target: Vector3;
  enablePan: boolean;
  enableDamping: boolean;
  dampingFactor: number;
  minDistance: number;
  maxDistance: number;
  maxPolarAngle: number;
  enabled: boolean;
  zoomSpeed: number;
  rotateSpeed: number;
  update(): boolean;
  dispose(): void;
  addEventListener(type: 'start' | 'change', listener: () => void): void;
}

export interface CameraRigOptions {
  readonly camera: PerspectiveCamera;
  readonly container: HTMLElement;
  readonly controls: OrbitLike;
  readonly world: CameraWorld;
  readonly focus: Focus;
  /** Where the camera starts, relative to `focus`. */
  readonly start: GlobeCamera;
  /** Whether Earth's tiles let the camera come closest (#578). */
  readonly tiled: boolean;
  /** Whether less motion is asked for: each flight then lands on its first frame. */
  readonly lessMotion?: () => boolean;
}

/** The orbit controls as the rig starts them: no panning, damped, out to the scene's reach. */
export function orbitSettings(controls: OrbitLike, nearest: number): void {
  controls.enablePan = false;
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.rotateSpeed = 0.5;
  controls.zoomSpeed = 0.8;
  controls.minDistance = nearest;
  controls.maxDistance = CAMERA_DISTANCE_RANGE.max;
}

/** Rotation along the sphere (a slerp), which also handles flying to the opposite side. */
export interface TurnFlight {
  readonly from: Vector3;
  readonly rotation: Quaternion;
  readonly start: number;
}
/** A turn of the globe to face a place takes this long. */
const TURN_MS = 900;

/** Consume any angular inertia before taking over from a drag. OrbitControls clears
 * its deltas on an undamped update. Keep that intermediate pose off screen and
 * out of camera change events, then start the flight from the last visible pose. */
export function stopOrbit(camera: PerspectiveCamera, controls: OrbitLike): void {
  if (!controls.enabled) return;
  const position = camera.position.clone();
  const orientation = camera.quaternion.clone();
  controls.enableDamping = false;
  controls.update();
  controls.enableDamping = true;
  camera.position.copy(position);
  camera.quaternion.copy(orientation);
}

export function startTurn(
  camera: PerspectiveCamera,
  controls: OrbitLike,
  target: GeoPoint,
): TurnFlight {
  stopOrbit(camera, controls);
  const from = camera.position.clone().normalize();
  const to = new Vector3(...geoToVector(target)).normalize();
  const rotation = new Quaternion().setFromUnitVectors(from, to);
  return { from, rotation, start: performance.now() };
}

/** Move `camera` along a turn at `now`, keeping its distance: whether the turn has landed. */
export function turnStep(camera: PerspectiveCamera, flight: TurnFlight, now: number): boolean {
  const progress = Math.min(1, (now - flight.start) / TURN_MS);
  const eased = 1 - (1 - progress) ** 3;
  const distance = camera.position.length();
  const step = new Quaternion().slerp(flight.rotation, eased);
  camera.position.copy(flight.from).applyQuaternion(step).setLength(distance);
  return progress === 1;
}

/**
 * Distances from the body in focus, in scene units; it starts on the first frame, timed by the
 * frames' own clock (which can run apart from performance.now()).
 */
export interface ZoomFlight {
  readonly instant: boolean;
  readonly from: number;
  readonly to: number;
  /** How long it takes, where that is not as long as any other. */
  readonly ms?: number;
  start: number | null;
}

/** A zoom from one stop to another, however far: eased in log distance, so it reads as one move. */
const ZOOM_MS = 1200;

/** A dive that passes one picture after another, each to be seen on the way (`passesMuch`): as long as
 * it is deep, this much for every tenfold. */
const DIVE_MS_PER_TENFOLD = 1100;

export function diveMs(from: number, to: number): number {
  return Math.max(ZOOM_MS, Math.abs(Math.log10(to / from)) * DIVE_MS_PER_TENFOLD);
}

/**
 * Move `camera` along a zoom, up to the controls' farthest: from the frame `now` it was first
 * stepped in, to `at` (later, or the end of time to land at once). Whether the zoom has landed.
 */
export function zoomStep(
  camera: PerspectiveCamera,
  controls: Pick<OrbitLike, 'target' | 'maxDistance'>,
  flight: ZoomFlight,
  now: number,
  at: number,
): boolean {
  flight.start ??= now;
  const progress = flight.instant ? 1 : Math.min(1, (at - flight.start) / (flight.ms ?? ZOOM_MS));
  const { target, maxDistance } = controls;
  const length =
    flight.from * (Math.min(flight.to, maxDistance) / flight.from) ** easeInOut(progress);
  const offset = camera.position.clone().sub(target).setLength(length);
  camera.position.copy(target).add(offset);
  return progress === 1;
}

/** Ease in and out: a gentle start and landing, fast through the long middle. */
export function easeInOut(progress: number): number {
  return progress < 0.5 ? 4 * progress ** 3 : 1 - (-2 * progress + 2) ** 3 / 2;
}

/** The camera relative to the body in focus. */
export function relativeCamera(world: CameraWorld, focus: Focus, eye: Vector3): GlobeCamera {
  const { position, rotation } = world.frame(focus);
  const local = eye
    .clone()
    .sub(position)
    .applyQuaternion(rotation.clone().invert())
    .divideScalar(world.radius(focus));
  const camera = cameraFromPosition([local.x, local.y, local.z]);
  // A round trip through the body's frame can add thousands of radii at the outer
  // limit. Keep the distance in a shared link within the range its reader accepts.
  return { ...camera, distance: Math.min(camera.distance, CAMERA_DISTANCE_RANGE.max) };
}

/** Arriving at a body, the camera stops this many of its radii from the centre. */
const FOCUS_DISTANCE = 4;

/** What stands on the ground is come to from the south-east, from a little above it. */
const STANDING_CAMERA: GlobeCamera = { target: { latitude: 14, longitude: -60 }, distance: 4 };
/** As low as the camera goes round it: just above the ground (radians from straight up). */
const ABOVE_THE_GROUND = (88 * Math.PI) / 180;

/**
 * Where the camera arrives at `focus` from `eye`: on the side facing it (for the Sun, Earth's,
 * the side SDO saw last), except on Enceladus where the view takes in the jets. A held point,
 * a figure light-years across, the black hole's stars or a body beyond the Galaxy, is turned to
 * from where the camera is.
 */
export function arrival(world: CameraWorld, focus: Focus, eye: Vector3): GlobeCamera {
  if (focus === 'enceladus') return ENCELADUS_CAMERA;
  const { position, rotation, upright } = world.frame(focus);
  if (upright === true) return STANDING_CAMERA;
  const toward = (focus === 'sun' ? new Vector3() : eye.clone())
    .sub(position)
    .applyQuaternion(rotation.clone().invert());
  const distances: Partial<Record<Focus, number>> = {
    earth: DEFAULT_CAMERA.distance,
    figure: toward.length() / world.radius(focus),
    centre: toward.length() / world.radius(focus),
    close: toward.length() / world.radius(focus),
  };
  return {
    target: cameraFromPosition([toward.x, toward.y, toward.z]).target,
    distance: distances[focus] ?? FOCUS_DISTANCE,
  };
}

/** The pose orbiting `focus` from `state`, which is in its radii and its own axes. */
export function focusPose(world: CameraWorld, focus: Focus, state: GlobeCamera): CameraPose {
  const { position, rotation } = world.frame(focus);
  const eye = new Vector3(
    ...cameraPosition({ ...state, distance: state.distance * world.radius(focus) }),
  )
    .applyQuaternion(rotation)
    .add(position);
  const up = wayUp(world, focus);
  return {
    eye: [eye.x, eye.y, eye.z],
    target: [position.x, position.y, position.z],
    fovDegrees: NARROW_SIDE_FOV_DEGREES,
    ...(up === null ? {} : { up: [up.x, up.y, up.z] }),
  };
}

/** The way up of what stands on the ground in `focus`; null for anything else. */
export function wayUp(world: CameraWorld, focus: Focus): Vector3 | null {
  const { rotation, upright } = world.frame(focus);
  return upright === true ? new Vector3(0, 1, 0).applyQuaternion(rotation) : null;
}

/**
 * Centre `controls` on `focus`, `least` of its radii the nearest they let the camera come. About
 * what stands on the ground they turn upright, and never below that ground.
 */
export function centreOn(
  controls: OrbitLike,
  world: CameraWorld,
  focus: Focus,
  least: number,
): void {
  controls.target.copy(world.frame(focus).position);
  controls.minDistance = least * world.radius(focus);
  const up = wayUp(world, focus);
  const turning = up !== null && orbitAbout(controls, up);
  controls.maxPolarAngle = turning ? ABOVE_THE_GROUND : Math.PI;
}

/** Where an attached viewpoint stands, as the bodies are now; Earthrise from `stand`. */
export function attachedLivePose(
  world: CameraWorld,
  viewpoint: Exclude<Viewpoint, 'free'>,
  focus: Body,
  stand: MoonStand = 'orbit',
): CameraPose {
  // Away from Earth: stand on the body in focus and look back at Earth (from Earth itself,
  // the Moon is the nearest place to look back from).
  if (viewpoint === 'earth-from-here') {
    const body = focus === 'earth' ? 'moon' : focus;
    const { position } = world.frame(body);
    return earthFromPose([position.x, position.y, position.z], world.radius(body));
  }
  const { position: moon, rotation } = world.frame('moon');
  if (viewpoint === 'earthrise' && stand !== 'orbit') {
    // Standing at a place on the Moon (#1465): its way up, turned as the Moon is now.
    const site = MOON_SITES[stand];
    const up = new Vector3(...geoToVector(site)).normalize().applyQuaternion(rotation);
    const eyes = (site.groundMetres + EYE_METRES) / 1000 / EARTH_RADIUS_KM;
    return standingPose(
      [moon.x, moon.y, moon.z],
      [up.x, up.y, up.z],
      MOON_RADIUS_EARTH_RADII + eyes,
    );
  }
  if (viewpoint === 'earthrise') {
    const pole = new Vector3(0, 1, 0).applyQuaternion(rotation);
    return earthrisePose([moon.x, moon.y, moon.z], [pole.x, pole.y, pole.z]);
  }
  // From Earth, stand where the place picked sees the Moon from.
  const place = world.place();
  return attachedPose(
    viewpoint,
    [moon.x, moon.y, moon.z],
    place === null ? null : [place.x, place.y, place.z],
  );
}

/** Put `camera` where `pose` says, looking at `target` (set to the pose's), its way up the pose's. */
export function aimCamera(camera: PerspectiveCamera, target: Vector3, pose: CameraPose): void {
  camera.position.set(...pose.eye);
  camera.up.set(...(pose.up ?? [0, 1, 0]));
  target.set(...pose.target);
  camera.lookAt(target);
}

/** The pose `camera` is in, looking at `target` with `fovDegrees` on the narrower side. */
export function poseOf(camera: PerspectiveCamera, target: Vector3, fovDegrees: number): CameraPose {
  const { position, up } = camera;
  return {
    eye: [position.x, position.y, position.z],
    target: [target.x, target.y, target.z],
    fovDegrees,
    up: [up.x, up.y, up.z],
  };
}

/** The body a grab on an attached viewpoint flies to orbit: the one it looked at, or flew over. */
export function releasedTo(viewpoint: Viewpoint): Body {
  return viewpoint === 'moon-from-earth' || viewpoint === 'earthrise' ? 'moon' : 'earth';
}

/** `position` turned by `turn`, a rotation in the scene's axes. */
export function turned(turn: Matrix3, position: Vector3): Vector3 {
  const [row0, row1, row2] = turn;
  const { x, y, z } = position;
  return new Vector3(
    row0[0] * x + row0[1] * y + row0[2] * z,
    row1[0] * x + row1[1] * y + row1[2] * z,
    row2[0] * x + row2[1] * y + row2[2] * z,
  );
}

/**
 * At the Milky Way stop, a camera about the black hole or a place in the Galaxy turns about
 * Earth again, keeping its viewing direction and the zoom in progress: a normal focus flight
 * would take it all the way back to Earth's surface. Whether it did.
 */
export function backToEarth(
  focus: Focus,
  camera: PerspectiveCamera,
  controls: Pick<OrbitLike, 'target'>,
  lookTarget: Vector3,
): boolean {
  const held = focus === 'centre' || focus.startsWith('galactic:');
  if (!held || !wholeGalaxy(camera.position.distanceTo(controls.target))) return false;
  camera.position.sub(controls.target);
  controls.target.set(0, 0, 0);
  lookTarget.copy(controls.target);
  return true;
}
