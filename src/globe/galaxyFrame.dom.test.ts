// @vitest-environment happy-dom
import { Matrix4, PerspectiveCamera, Vector3, Quaternion } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { describe, expect, it } from 'vitest';

import {
  drawnFrom,
  followed,
  GalaxyFrame,
  orbitAbout,
  shiftShare,
  upShare,
  type FrameState,
} from './galaxyFrame';
import { MILKY_WAY_DISTANCE } from '../state/viewState';

/** Earth radii in a light-year. */
const LY = 9_460_730_472_580.8 / 6378.137;

describe('how far the Galaxy’s frame holds, by the camera’s distance from Earth (#2331)', () => {
  it('leaves the views near Earth and among the nearby stars as they are', () => {
    expect(upShare(3)).toBe(0);
    expect(upShare(1000 * LY)).toBe(0);
    expect(shiftShare(1000 * LY)).toBe(0);
  });

  it('holds wholly at the Milky Way stop, on any screen', () => {
    expect(upShare(MILKY_WAY_DISTANCE)).toBe(1);
    expect(shiftShare(MILKY_WAY_DISTANCE)).toBe(1);
    expect(upShare(2 * MILKY_WAY_DISTANCE)).toBe(1);
    expect(shiftShare(2 * MILKY_WAY_DISTANCE)).toBe(1);
  });

  it('keeps the Sun in the middle from behind it, 40,000 light-years out, the plane level', () => {
    expect(upShare(40_000 * LY)).toBe(1);
    expect(shiftShare(40_000 * LY)).toBe(0);
  });

  it('lets go beyond the Galaxy, by the Local Group’s stop', () => {
    expect(upShare(1.6e16)).toBe(0);
    expect(shiftShare(1.6e16)).toBe(0);
    const between = upShare(1e15);
    expect(between).toBeGreaterThan(0);
    expect(between).toBeLessThan(1);
  });

  it('follows a jump over a few frames, and lands when it is near or told to', () => {
    const next = followed(0, 1, 16);
    expect(next).toBeGreaterThan(0.05);
    expect(next).toBeLessThan(0.2);
    expect(followed(0.9995, 1, 16)).toBe(1);
    expect(followed(0, 1, Infinity)).toBe(1);
    expect(followed(0, 1, Number.NaN)).toBe(1);
  });
});

describe('the orbit controls’ axis', () => {
  it('turns three.js’s controls about a new way up, as they keep the first one privately', () => {
    const camera = new PerspectiveCamera(40, 1, 1, 1e6);
    camera.position.set(0, 0, 10);
    const controls = new OrbitControls(camera, document.createElement('div'));
    // If this fails after an upgrade of three.js, its fields have new names: see `orbitAbout`.
    expect(orbitAbout(controls, new Vector3(1, 0, 0))).toBe(true);
    camera.up.set(1, 0, 0);
    // Seen from along the new axis, the camera is at its pole: the controls keep it just off.
    camera.position.set(10, 0, 0);
    controls.update();
    expect(camera.position.x).toBeCloseTo(10, 6);
    // Back to the scene's own.
    expect(orbitAbout(controls, new Vector3(0, 1, 0))).toBe(true);
    camera.up.set(0, 1, 0);
    camera.position.set(0, 10, 0);
    controls.update();
    expect(camera.position.y).toBeCloseTo(10, 6);
    controls.dispose();
  });

  it('says so of controls without the axis, and leaves them be', () => {
    expect(orbitAbout({}, new Vector3(1, 0, 0))).toBe(false);
  });
});

/**
 * A Galaxy laid in the scene with its north pole along +x and its centre 4 × 10¹³ radii from
 * Earth along −z, as the layer's matrix has it: the model's z is its pole, its origin its centre.
 */
function galaxy(): Matrix4 {
  return new Matrix4().set(0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, -4e13, 0, 0, 0, 1);
}

/** A camera above the pole, leaning 3° back from the centre, looking at Earth. */
function above(distance: number): PerspectiveCamera {
  const camera = new PerspectiveCamera(40, 1, 1e9, 1e16);
  const lean = (3 * Math.PI) / 180;
  camera.position.set(Math.cos(lean) * distance, 0, Math.sin(lean) * distance);
  return camera;
}

/** A frame on `camera`, with the lens's shift and the rig's state in hand. */
function framed(camera: PerspectiveCamera, controls: object = {}, width = 600) {
  const state: { -readonly [K in keyof FrameState]: FrameState[K] } = {
    wanted: true,
    posed: false,
    still: false,
    standing: null,
  };
  const shift = { x: 0, y: 0 };
  const lens = {
    size: { width, height: 600 },
    setShift: (x: number, y: number): void => {
      shift.x = x;
      shift.y = y;
    },
  };
  const frame = new GalaxyFrame(camera, controls, lens, () => state);
  const round = (now: number, update: () => boolean = () => false): boolean =>
    frame.round(now, update);
  return { frame, state, shift, round };
}

describe('the Galaxy’s frame on the camera', () => {
  it('Given the Galaxy drawn and the camera above it, Then its pole is the way up and its centre is drawn above Earth', () => {
    const camera = above(MILKY_WAY_DISTANCE);
    const controls = new OrbitControls(camera, document.createElement('div'));
    const { frame, shift, round } = framed(camera, controls);
    frame.place(galaxy());
    const due = round(0, () => {
      controls.update();
      return false;
    });
    expect(due).toBe(false);
    expect(camera.up.x).toBeCloseTo(1, 6);
    // The centre lies straight above the middle, where Earth is: the Sun below the centre.
    expect(shift.x).toBeCloseTo(0, 3);
    expect(shift.y).toBeLessThan(-50);
    const drawn = drawnFrom(camera, new Vector3(0, 0, -4e13), 600);
    expect(shift.y).toBeCloseTo(drawn?.y ?? NaN, 6);
    controls.dispose();
  });

  it('Given the camera near Earth, or the Galaxy not drawn, Then nothing changes', () => {
    const camera = above(MILKY_WAY_DISTANCE);
    const far = framed(camera);
    far.round(0);
    expect(far.shift).toEqual({ x: 0, y: 0 });
    expect(far.frame.upAt(camera.position).y).toBe(1);
    const near = above(3);
    near.lookAt(0, 0, 0);
    const close = framed(near);
    close.frame.place(galaxy());
    close.frame.land();
    close.round(16);
    expect(close.shift).toEqual({ x: 0, y: 0 });
    expect(near.up.y).toBe(1);
  });

  it('Given the camera lets go of Earth, Then the view slides back over a few frames, not at once', () => {
    const camera = above(MILKY_WAY_DISTANCE);
    camera.up.set(1, 0, 0);
    camera.lookAt(0, 0, 0);
    const { frame, state, shift, round } = framed(camera);
    frame.place(galaxy());
    round(0);
    const whole = shift.y;
    state.wanted = false;
    expect(round(50)).toBe(true);
    const part = shift.y;
    expect(Math.abs(part)).toBeLessThan(Math.abs(whole));
    expect(Math.abs(part)).toBeGreaterThan(0);
    expect(round(5000)).toBe(false);
    expect(shift).toEqual({ x: 0, y: 0 });
  });

  it('Given less motion is asked for, Then the view lands at once', () => {
    const camera = above(MILKY_WAY_DISTANCE);
    camera.up.set(1, 0, 0);
    camera.lookAt(0, 0, 0);
    const { frame, state, shift, round } = framed(camera);
    frame.place(galaxy());
    round(0);
    state.wanted = false;
    state.still = true;
    expect(round(16)).toBe(false);
    expect(shift).toEqual({ x: 0, y: 0 });
  });

  it('says another frame is due when the camera moved', () => {
    const { round } = framed(above(3));
    expect(round(0, () => true)).toBe(true);
  });

  it('never moves the view farther than half the narrower side, nor for a centre behind the camera', () => {
    const camera = above(MILKY_WAY_DISTANCE);
    camera.up.set(1, 0, 0);
    camera.lookAt(0, 0, 0);
    const { frame, shift, round } = framed(camera, {}, 20);
    frame.place(galaxy());
    round(0);
    expect(shift.y).toBe(-10);
    // Looking the other way.
    camera.lookAt(camera.position.clone().multiplyScalar(2));
    round(16);
    expect(shift).toEqual({ x: 0, y: 0 });
  });

  it('Given the camera on what stands on the ground, Then its way up is that one’s', () => {
    const camera = above(2);
    const controls = { _quat: new Quaternion(), _quatInverse: new Quaternion() };
    const { state, round } = framed(camera, controls);
    Object.assign(state, { wanted: false, standing: new Vector3(0, 0, 1) });
    round(0);
    expect(camera.up.toArray()).toEqual([0, 0, 1]);
    Object.assign(state, { standing: null });
    round(16);
    expect(camera.up.toArray()).toEqual([0, 1, 0]);
  });

  it('leaves a pose its own way up on the way, and lands it on the frame’s', () => {
    const camera = above(MILKY_WAY_DISTANCE);
    camera.up.set(0, 0, 1);
    const { frame, state, round } = framed(camera);
    frame.place(galaxy());
    state.posed = true;
    round(0);
    expect(camera.up.z).toBe(1);
    state.posed = false;
    expect(round(16)).toBe(false);
  });

  it('says where a flight to a far view should end its way up', () => {
    const { frame, state } = framed(above(3));
    frame.place(galaxy());
    expect(frame.upAt(new Vector3(MILKY_WAY_DISTANCE, 0, 0)).x).toBeCloseTo(1, 6);
    expect(frame.upAt(new Vector3(3, 0, 0)).y).toBe(1);
    const pose = { eye: [MILKY_WAY_DISTANCE, 0, 0], target: [0, 0, 0], fovDegrees: 40 } as const;
    expect(frame.landing({ ...pose }).up?.[0]).toBeCloseTo(1, 6);
    state.wanted = false;
    expect(frame.landing({ ...pose }).up).toBeUndefined();
    frame.place(null);
    expect(frame.upAt(new Vector3(MILKY_WAY_DISTANCE, 0, 0)).y).toBe(1);
  });
});
