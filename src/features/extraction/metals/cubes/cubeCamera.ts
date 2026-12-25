/**
 * The camera among the cubes (#2075): it steps down from above to the picked cube, goes across to
 * the next, and stands where the whole of it fits the room the panels leave, until the reader
 * turns or zooms. Then it is theirs, until another cube is picked.
 */

import { PerspectiveCamera, Vector3 } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

import type { Plot } from './cubeModel';
import { TOWER_HEIGHT, TOWERS_FROM } from './sizes';
import { standFor, VIEW_ANGLE, type Room } from './stand';

/** Which way the camera is from a cube, seeing its front and its left side from a little above. */
const FROM = new Vector3(-0.52, 0.17, 0.84).normalize();
/** Where the way down starts: higher, and this many times as far. */
const FROM_ABOVE = new Vector3(-0.35, 0.8, 0.5).normalize();
const FARTHER = 7;
/** How long the way down takes, and going from one cube to another, ms. */
const DOWN_MS = 1600;
const ACROSS_MS = 1100;
/** How far out the reader may go, metres: far enough to see every cube in the row. */
const FARTHEST = 12_000;
/** How near, in the cube's sides from its middle: never inside it. */
const NEAREST = 1.05;
/** How far one press of an arrow key turns the view, radians, and of + or − goes in or out. */
const KEY_TURN = Math.PI / 24;
const KEY_ZOOM = 0.85;

interface Pose {
  readonly target: Vector3;
  /** From the target to the camera. */
  readonly offset: Vector3;
}

/** On the way from one pose to another. */
interface Glide {
  readonly from: Pose;
  /** Moves when the room does. */
  to: Pose;
  readonly ms: number;
  start: number | null;
}

export interface CubeCamera {
  readonly camera: PerspectiveCamera;
  /** What it looks at and turns round. */
  readonly target: Vector3;
  /** Goes to a cube: down from above the first time, across from where it is after that. */
  readonly visit: (plot: Plot, room: Room) => void;
  /** The room changed: stands where the cube fits it, unless the reader has moved. */
  readonly fit: (room: Room) => void;
  /** Moves on to a frame's time; whether it is still on its way. */
  readonly step: (now: number) => boolean;
  readonly dispose: () => void;
}

const ease = (t: number): number => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);

/** Between two poses: turning and going in or out by the same share of the way each moment. */
export function between(from: Pose, to: Pose, share: number): Pose {
  const near = from.offset.length();
  const far = to.offset.length();
  const offset = from.offset.clone().normalize().lerp(to.offset.clone().normalize(), share);
  const back = near * (far / near) ** share;
  // The place moves as the distance does, so a cube a hundred times larger does not rush past.
  const moved = Math.abs(far - near) < 1e-6 * far ? share : (back - near) / (far - near);
  return {
    target: from.target.clone().lerp(to.target, moved),
    offset: offset.normalize().multiplyScalar(back),
  };
}

/** Before a cube, where all of it, and the tower beside it, fits in the room there is. */
function before({ full, x }: Plot, room: Room): Pose {
  const size = full < TOWERS_FROM ? full : Math.max(full, TOWER_HEIGHT * 0.9);
  return {
    target: new Vector3(x + full * 0.5, size * 0.5, -full * 0.3),
    offset: FROM.clone().multiplyScalar(size * standFor(room).back),
  };
}

function orbit(camera: PerspectiveCamera, canvas: HTMLCanvasElement): OrbitControls {
  const controls = new OrbitControls(camera, canvas);
  controls.enablePan = false;
  // Never under the plain.
  controls.maxPolarAngle = Math.PI * 0.495;
  controls.maxDistance = FARTHEST;
  return controls;
}

/** Turns and zooms by the keys, once `take` has given the reader the camera. */
function keys(canvas: HTMLCanvasElement, controls: OrbitControls, take: () => void): void {
  const acts: Readonly<Record<string, () => void>> = {
    ArrowLeft: () => {
      controls.rotateLeft(KEY_TURN);
    },
    ArrowRight: () => {
      controls.rotateLeft(-KEY_TURN);
    },
    ArrowUp: () => {
      controls.rotateUp(KEY_TURN);
    },
    ArrowDown: () => {
      controls.rotateUp(-KEY_TURN);
    },
    '+': () => {
      controls.dollyIn(KEY_ZOOM);
    },
    '-': () => {
      controls.dollyOut(KEY_ZOOM);
    },
  };
  canvas.addEventListener('keydown', (event) => {
    const act = acts[event.key === '=' ? '+' : event.key];
    if (act === undefined || event.ctrlKey || event.metaKey || event.altKey) return;
    event.preventDefault();
    event.stopPropagation();
    take();
    act();
  });
}

/** `still` goes everywhere at once, for a reader who asked for less motion; `ask` asks for a frame. */
export function cubeCamera(canvas: HTMLCanvasElement, still: boolean, ask: () => void): CubeCamera {
  const camera = new PerspectiveCamera(VIEW_ANGLE, 1, 0.5, 200_000);
  const controls = orbit(camera, canvas);
  const { target } = controls;
  let at: Plot | null = null;
  let glide: Glide | null = null;
  let taken = false;

  function pose(to: Pose): void {
    target.copy(to.target);
    camera.position.copy(target).add(to.offset);
    controls.update();
  }

  /** There, or stopped by the reader on the way: from here they may not go into the cube. */
  function arrived(): void {
    glide = null;
    if (at !== null) {
      controls.minDistance = Math.min(at.full * NEAREST, controls.getDistance());
    }
  }

  function take(): void {
    taken = true;
    arrived();
  }

  controls.addEventListener('start', take);
  controls.addEventListener('change', ask);
  keys(canvas, controls, take);

  return {
    camera,
    target,
    visit(plot, room) {
      const to = before(plot, room);
      const above = FROM_ABOVE.clone().multiplyScalar(to.offset.length() * FARTHER);
      const from =
        at === null
          ? { target: to.target, offset: above }
          : { target: target.clone(), offset: camera.position.clone().sub(target) };
      const ms = at === null ? DOWN_MS : ACROSS_MS;
      at = plot;
      taken = false;
      controls.minDistance = 0;
      glide = { from, to, ms: still ? 0 : ms, start: null };
      ask();
    },
    fit(room) {
      const { width, height } = room;
      const { right, down } = standFor(room);
      camera.aspect = width / height;
      camera.setViewOffset(width, height, -right, -down, width, height);
      ask();
      if (at === null || taken) return;
      // On the way there, it goes to where the cube now fits.
      if (glide === null) pose(before(at, room));
      else glide.to = before(at, room);
    },
    step(now) {
      if (glide !== null) {
        glide.start ??= now;
        const share = glide.ms === 0 ? 1 : Math.min(1, (now - glide.start) / glide.ms);
        pose(between(glide.from, glide.to, ease(share)));
        if (share === 1) arrived();
      }
      camera.near = camera.position.distanceTo(target) / 200;
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      return glide !== null;
    },
    dispose() {
      controls.dispose();
    },
  };
}
