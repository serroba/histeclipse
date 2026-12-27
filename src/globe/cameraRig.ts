/** The scene owns the bodies. The rig moves the camera between their frames (#379). */
import { type PerspectiveCamera, Vector3 } from 'three';
import { isCraft, isPoint, nearest, nearPlane, type Focus } from './focus';
import {
  aimCamera,
  arrival,
  backToEarth,
  startTurn,
  stopOrbit,
  turnStep,
  zoomStep,
  attachedLivePose,
  easeInOut,
  focusPose,
  orbitSettings,
  relativeCamera,
  poseOf,
  releasedTo,
  turned,
  type CameraRigOptions,
  type CameraWorld,
  type OrbitLike,
  type TurnFlight,
  type ViewFlight,
  type ZoomFlight,
} from './cameraPoses';
import { controlSpeeds } from './controlSpeeds';
import { cameraAttributes } from './geo';
import { GalaxyFrame } from './galaxyFrame';
import { createProjection, type Insets, type Projection } from './projection';
import { blendPose } from './cameraFlight';
import type { CameraPose } from './spaceFrame';
import {
  CAMERA_DISTANCE_RANGE,
  DEFAULT_CAMERA,
  nearestDistance,
  type Body,
  type GeoPoint,
  type GlobeCamera,
  type Viewpoint,
} from '../state/viewState';
import type { Matrix3 } from '../astro/matrix';
import type { StagePart } from '../stage/stage';
import type { MoonStand } from '../state/slices/display';

/** Flights between viewpoints cross up to 60 Earth radii: quick, but long enough to follow. */
const VIEW_FLIGHT_MS = 1600;
/** Beyond this distance (Earth radii) the view holds still in space and Earth turns in it. */
const INERTIAL_VIEW_DISTANCE = 20;

export class CameraRig implements StagePart {
  #viewpoint: Viewpoint = 'free';
  #deepTime = false;
  #pendingViewpoint: Viewpoint | null = null;
  /** Where Earthrise is seen from (#1465). */
  #stand: MoonStand = 'orbit';
  #focus: Focus;
  /** A focus asked for before its body loaded; the camera is placed there once it has. */
  #pendingFocus: boolean;
  /** Asked to glide while the figure in focus was not yet held: flown to, not placed, after. */
  #glideOnSettle = false;
  /** Where the camera orbits, relative to the body in focus; kept while a viewpoint is attached. */
  #focusCamera: GlobeCamera;
  /** Noted before the bodies move, for a camera that rides along with its body. */
  #riding: GlobeCamera | null = null;
  #turn: TurnFlight | null = null;
  #view: ViewFlight | null = null;
  #zoom: ZoomFlight | null = null;
  readonly #lookTarget = new Vector3();
  readonly #listeners = new Set<(camera: GlobeCamera, focus: Focus) => void>();
  readonly #camera: PerspectiveCamera;
  readonly #container: HTMLElement;
  readonly #controls: OrbitLike;
  readonly #world: CameraWorld;
  readonly #tiled: boolean;
  readonly #lessMotion: () => boolean;
  readonly #projection: Projection;
  /** The Galaxy's frame, far out (#2331): its layer says where it is drawn. */
  readonly galaxy: GalaxyFrame;

  constructor(options: CameraRigOptions) {
    this.#camera = options.camera;
    this.#container = options.container;
    this.#controls = options.controls;
    this.#world = options.world;
    this.#tiled = options.tiled;
    this.#lessMotion = options.lessMotion ?? (() => false);
    this.#focus = options.focus;
    this.#focusCamera = options.start;
    this.#pendingFocus = !options.world.ready(options.focus);
    this.#projection = createProjection(options.camera, options.container, () => {
      options.world.invalidate();
    });
    this.galaxy = new GalaxyFrame(options.camera, options.controls, this.#projection, () => ({
      wanted: this.#viewpoint === 'free' && this.#focus === 'earth',
      posed: this.#viewpoint !== 'free' || this.#view !== null,
      still: this.#lessMotion(),
    }));
    this.#container.dataset['view'] = this.#viewpoint;
    this.#container.dataset['focus'] = this.#focus;
    this.#setUpControls();
  }

  /** The body the view speaks of: the one in focus, or the one the craft in focus is about. */
  get focus(): Body {
    return this.#world.body(this.#focus);
  }

  get viewpoint(): Viewpoint {
    return this.#viewpoint;
  }

  get insets(): Insets {
    return this.#projection.insets;
  }

  /** Advance flights and damping; keep frames going until the camera comes to rest. */
  step(now: number): boolean {
    const flying = this.#view !== null || this.#turn !== null || this.#zoom !== null;
    // With less motion asked for, each flight is stepped to the moment it ends: it lands now.
    const at = flying && this.#lessMotion() ? Number.POSITIVE_INFINITY : now;
    if (this.#view !== null) this.#stepView(at, this.#view);
    else if (this.#turn !== null && turnStep(this.#camera, this.#turn, at)) this.#turn = null;
    if (this.#zoom !== null && this.#view === null) {
      // The controls report the move, which puts the camera in the link.
      if (zoomStep(this.#camera, this.#controls, this.#zoom, now, at)) this.#zoom = null;
      this.#world.invalidate();
    }
    const controls = this.#controls;
    const distance = this.#camera.position.distanceTo(controls.target);
    const speeds = controlSpeeds(distance, this.#world.radius(this.#focus), this.#camera.fov);
    nearPlane(this.#camera, Math.min(distance, this.#camera.position.distanceTo(this.#lookTarget)));
    controls.zoomSpeed = speeds.zoom;
    controls.rotateSpeed = speeds.rotate;
    // update() keeps damping going after the pointer is released; it reports movement via
    // 'change'. The Galaxy's frame is set round it.
    const moved = this.galaxy.round(now, () => controls.enabled && controls.update());
    return flying || moved;
  }

  /** In deep time the modern survey is unavailable, so wheel and pinch stop at our Galaxy. */
  setDeepTime(deepTime: boolean): void {
    this.#deepTime = deepTime;
    const reach = deepTime ? 5e14 : CAMERA_DISTANCE_RANGE.max;
    const radius = this.#world.radius(this.#focus);
    this.#controls.maxDistance = Math.min(CAMERA_DISTANCE_RANGE.max * radius, reach);
  }

  setFocus(focus: Focus): void {
    if (focus === this.#focus && this.#viewpoint === 'free') return;
    this.#flyToFocus(focus);
  }

  setViewpoint(next: Viewpoint, stand: MoonStand = 'orbit'): void {
    if (next === 'free') this.#pendingViewpoint = null;
    const moved = stand !== this.#stand && next === 'earthrise';
    this.#stand = stand;
    if (next === this.#viewpoint && !moved) return;
    // Attached viewpoints stand on bodies: not on a craft.
    if (next !== 'free' && isCraft(this.#focus)) return;
    if (next !== 'free' && (!this.#world.moonVisible() || !this.#world.ready(this.#focus))) {
      this.#pendingViewpoint = next;
      return;
    }
    this.#startViewFlight(next);
  }

  /** Turn the globe smoothly so `target` faces the camera, keeping the distance. */
  flyTo(target: GeoPoint): void {
    // Attached viewpoints are placed by the bodies, not by places on the ground.
    if (this.#viewpoint !== 'free' || this.#focus !== 'earth') return;
    this.#turn = startTurn(this.#camera, this.#controls, target);
    this.#world.invalidate();
  }

  /** Zoom in the same direction: a glide, or the slider's next frame. Says if it is still going. */
  zoomTo(distance: number, transition: 'glide' | 'instant' = 'glide'): () => boolean {
    if (this.#viewpoint !== 'free') return () => false;
    const { minDistance, target } = this.#controls;
    // A destination may also leave deep time, so apply the upper limit in zoomStep.
    const to = Math.max(distance * this.#world.radius(this.#focus), minDistance);
    const from = this.#camera.position.distanceTo(target);
    const flight = { from, to, start: null, instant: transition === 'instant' };
    this.#zoom = flight;
    this.#world.invalidate();
    return () => this.#zoom === flight;
  }

  /** Glide to `state` (#581): on Earth turn and zoom, to a held point fly, else placed (`place`). */
  glideTo(state: GlobeCamera): void {
    if (this.#viewpoint !== 'free') return;
    if (this.#view !== null || this.#pendingFocus) {
      this.#focusCamera = state;
      this.#glideOnSettle = isPoint(this.#focus);
    } else if (isPoint(this.#focus) || this.#focus === 'sun') this.#flyTo(state);
    else if (this.#focus !== 'earth') this.place(state);
    else {
      this.flyTo(state.target);
      this.zoomTo(state.distance);
    }
  }
  /** Put the camera where a link says, relative to the body in focus. */
  place(state: GlobeCamera): void {
    [this.#turn, this.#zoom, this.#focusCamera] = [null, null, state];
    this.galaxy.land();
    if (this.#viewpoint !== 'free') return;
    if (!this.#world.ready(this.#focus)) {
      // Hold the usual view of Earth until the body arrives.
      this.#applyPose(focusPose(this.#world, 'earth', DEFAULT_CAMERA));
      this.#container.dataset['framed'] = 'earth';
      return;
    }
    stopOrbit(this.#camera, this.#controls);
    this.#applyPose(focusPose(this.#world, this.#focus, state));
    this.#container.dataset['framed'] = this.#focus;
    this.#orbitFocus();
  }

  /** A drag or a wheel on an attached viewpoint: fly to orbit the body it looked at. */
  release(): Body | null {
    // Also mid-flight: a grab on the way in is a change of mind.
    if (this.#viewpoint === 'free') return null;
    const body = releasedTo(this.#viewpoint);
    this.#flyToFocus(body);
    return body;
  }

  setInsets(next: Partial<Insets>): void {
    this.#projection.setInsets(next, this.#viewpoint === 'free');
  }

  resize(): void {
    this.#projection.resize(this.#viewpoint === 'free');
  }

  /**
   * Before the bodies move: turn a far camera by `turn` (Earth's turn since the last moment, in
   * the scene's axes) so it keeps its place in space, and note where a camera orbiting the Moon
   * or Sun is relative to it. Once they have moved, `afterBodiesMove` carries it along.
   */
  beforeBodiesMove(turn: Matrix3 | null): void {
    const free = this.#viewpoint === 'free' && this.#view === null;
    const far = this.#camera.position.length() > INERTIAL_VIEW_DISTANCE;
    if (turn !== null && this.#focus === 'earth' && free && far && this.#turn === null) {
      this.#camera.position.copy(turned(turn, this.#camera.position));
      // The next frame's controls.update() reports the move. Reporting it here would reach the
      // app while it is still rendering this moment, and the stale camera would win.
      this.#camera.lookAt(0, 0, 0);
    }
    const riding = this.#focus !== 'earth' && free && !this.#pendingFocus;
    this.#riding = riding ? relativeCamera(this.#world, this.#focus, this.#camera.position) : null;
  }

  afterBodiesMove(): void {
    // Releasing a held point must leave the eye in place for the flight back.
    if (!this.#world.ready(this.#focus)) this.#riding = null;
    if (this.#riding !== null) {
      // The next frame's controls.update() reports the move (see beforeBodiesMove).
      this.#applyPose(focusPose(this.#world, this.#focus, this.#riding));
      this.#controls.target.copy(this.#world.frame(this.#focus).position);
      this.#riding = null;
    }
    this.settleFocus();
    if (this.#pendingViewpoint !== null && this.#world.moonVisible()) {
      this.#startViewFlight(this.#pendingViewpoint);
      this.#pendingViewpoint = null;
    } else if (this.#viewpoint !== 'free' && this.#view === null) {
      // Attached viewpoints ride along with the bodies.
      this.#applyPose(this.#livePose());
    }
  }

  /** Once the body a link centres on has arrived, go there: as the link says, or glided to. */
  settleFocus(): void {
    if (!this.#pendingFocus || !this.#world.ready(this.#focus)) return;
    this.#pendingFocus = false;
    if (this.#viewpoint !== 'free') return;
    if (this.#glideOnSettle) this.#flyTo(this.#focusCamera);
    else this.place(this.#focusCamera);
  }

  /** Called while the user moves the camera, relative to the body in focus. */
  onChange(listener: (camera: GlobeCamera, focus: Focus) => void): () => void {
    this.#listeners.add(listener);
    // A link nearer than this device lets the camera come (#578): say where it stopped.
    const held = this.#focusCamera.distance < nearest(this.#focus, this.#tiled);
    if (held && this.#viewpoint === 'free' && this.#world.ready(this.#focus)) {
      listener(relativeCamera(this.#world, this.#focus, this.#camera.position), this.#focus);
    }
    return () => this.#listeners.delete(listener);
  }

  dispose(): void {
    this.#controls.dispose();
  }

  #setUpControls(): void {
    const controls = this.#controls;
    orbitSettings(controls, nearestDistance('earth', this.#tiled));
    // Grabbing the globe cancels an automatic flight.
    controls.addEventListener('start', () => {
      [this.#turn, this.#zoom] = [null, null];
    });
    controls.addEventListener('change', () => {
      if (!controls.enableDamping) return; // stopOrbit is discarding a pending drag.
      this.#world.invalidate();
      if (backToEarth(this.#focus, this.#camera, controls, this.#lookTarget)) {
        controls.minDistance = nearestDistance('earth', this.#tiled);
        this.#focus = 'earth';
        Object.assign(this.#container.dataset, { focus: 'earth', framed: 'earth' });
      }
      const state = relativeCamera(this.#world, this.#focus, this.#camera.position);
      Object.assign(this.#container.dataset, cameraAttributes(state));
      for (const listener of this.#listeners) listener(state, this.#focus);
    });
  }

  #currentPose(): CameraPose {
    return poseOf(this.#camera, this.#lookTarget, this.#projection.narrowFov);
  }

  #livePose(): CameraPose {
    const viewpoint = this.#viewpoint;
    // Far out, a flight back to Earth's view lands the Galaxy's way up.
    if (viewpoint === 'free')
      return this.galaxy.landing(focusPose(this.#world, this.#focus, this.#focusCamera));
    return attachedLivePose(this.#world, viewpoint, this.focus, this.#stand);
  }

  #applyPose(pose: CameraPose): void {
    aimCamera(this.#camera, this.#lookTarget, pose);
    this.#projection.setFov(pose.fovDegrees, this.#viewpoint === 'free');
  }

  /** Hand the camera to the orbit controls, centred on the body in focus. */
  #orbitFocus(): void {
    const controls = this.#controls;
    const radius = this.#world.radius(this.#focus);
    controls.target.copy(this.#world.frame(this.#focus).position);
    controls.minDistance = nearest(this.#focus, this.#tiled) * radius;
    this.setDeepTime(this.#deepTime);
    controls.enabled = true;
    controls.update();
  }

  /**
   * Centre on a body and fly there, arriving a few radii out on the side facing the camera, or
   * for the Sun on the side facing Earth: the side SDO saw last, with the corona around it.
   */
  #flyToFocus(body: Focus): void {
    const from = this.#currentPose();
    this.#focusCamera = arrival(this.#world, body, this.#camera.position);
    this.#focus = body;
    this.#pendingFocus = !this.#world.ready(body);
    this.#glideOnSettle = false;
    this.#container.dataset['focus'] = body;
    this.#viewpoint = 'free';
    this.#container.dataset['view'] = 'free';
    this.#pendingViewpoint = null;
    [this.#turn, this.#zoom, this.#view] = [null, null, null];
    this.#controls.enabled = false;
    if (this.#pendingFocus) return;
    this.#view = { from, start: performance.now() };
    this.#world.invalidate();
  }

  /** Fly to `state`, relative to the figure in focus, from wherever the camera is. */
  #flyTo(state: GlobeCamera): void {
    this.#focusCamera = state;
    this.#controls.enabled = false;
    [this.#turn, this.#zoom, this.#glideOnSettle] = [null, null, false];
    this.#view = { from: this.#currentPose(), start: performance.now() };
    this.#world.invalidate();
  }

  #startViewFlight(next: Viewpoint): void {
    const from = this.#currentPose();
    if (this.#viewpoint === 'free' && this.#view === null) {
      this.#focusCamera = relativeCamera(this.#world, this.#focus, this.#camera.position);
    }
    [this.#viewpoint, this.#turn] = [next, null];
    this.#view = { from, start: performance.now() };
    this.#world.invalidate();
    // Orbiting resumes once a flight back to the free view lands.
    this.#controls.enabled = false;
    this.#container.dataset['view'] = next;
  }

  #stepView(now: number, flight: ViewFlight): void {
    const progress = Math.min(1, (now - flight.start) / VIEW_FLIGHT_MS);
    this.#applyPose(blendPose(flight.from, this.#livePose(), easeInOut(progress)));
    if (progress < 1) return;
    this.#view = null;
    // Orbit controls report the landing, which puts the camera in the link.
    if (this.#viewpoint === 'free') {
      this.#container.dataset['framed'] = this.#focus;
      this.#orbitFocus();
    }
  }
}
