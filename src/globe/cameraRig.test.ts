import { Matrix4, PerspectiveCamera, Quaternion, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { BODY_RADIUS } from './bodyRadius';
import type { CameraWorld, OrbitLike } from './cameraPoses';
import { CameraRig } from './cameraRig';
import { craftFocus, focusFrames, type Focus, type FocusFrames } from './focus';
import { verticalFov } from './projection';
import { MOON_RADIUS_EARTH_RADII } from './spaceFrame';
import type { Matrix3 } from '../astro/matrix';
import type { Body, GlobeCamera } from '../state/viewState';

/** Stands in for OrbitControls: it reports a change on every update, as a moving camera does. */
class FakeControls implements OrbitLike {
  readonly target = new Vector3();
  enablePan = true;
  enableDamping = false;
  dampingFactor = 0;
  minDistance = 0;
  maxDistance = Infinity;
  maxPolarAngle = Math.PI;
  enabled = false;
  zoomSpeed = 1;
  rotateSpeed = 1;
  disposed = false;
  readonly #listeners = new Map<string, (() => void)[]>();
  update(): boolean {
    this.emit('change');
    return true;
  }
  dispose(): void {
    this.disposed = true;
  }
  addEventListener(type: 'start' | 'change', listener: () => void): void {
    this.#listeners.set(type, [...(this.#listeners.get(type) ?? []), listener]);
  }
  emit(type: 'start' | 'change'): void {
    for (const listener of this.#listeners.get(type) ?? []) listener();
  }
}

interface Setup {
  readonly rig: CameraRig;
  readonly camera: PerspectiveCamera;
  readonly controls: FakeControls;
  readonly container: {
    dataset: Record<string, string>;
    clientWidth: number;
    clientHeight: number;
  };
  readonly positions: Map<Body, Vector3>;
  readonly loaded: Set<Body>;
  readonly state: { moonVisible: boolean; place: Vector3 | null; renders: number };
  readonly frames: FocusFrames;
}

function setUp(
  options: {
    focus?: Focus;
    start?: GlobeCamera;
    loaded?: readonly Body[];
    tiled?: boolean;
    lessMotion?: boolean;
  } = {},
): Setup {
  const positions = new Map<Body, Vector3>([
    ['earth', new Vector3()],
    ['moon', new Vector3(60, 0, 0)],
    ['sun', new Vector3(0, 0, -23_000)],
  ]);
  const loaded = new Set<Body>(options.loaded ?? ['earth', 'moon', 'sun']);
  const state = { moonVisible: true, place: null as Vector3 | null, renders: 0 };
  const frames = focusFrames({
    frame: (body) => ({
      position: positions.get(body) ?? new Vector3(),
      rotation: new Quaternion(),
    }),
    ready: (body) => loaded.has(body),
  });
  const world: CameraWorld = {
    frame: frames.frame,
    ready: frames.ready,
    radius: frames.radius,
    body: frames.body,
    place: () => state.place,
    moonVisible: () => state.moonVisible,
    invalidate: () => {
      state.renders += 1;
    },
  };
  const camera = new PerspectiveCamera(35, 1, 1e-4, 1e6);
  const controls = new FakeControls();
  const container = { dataset: {} as Record<string, string>, clientWidth: 800, clientHeight: 600 };
  const rig = new CameraRig({
    camera,
    container: container as unknown as HTMLElement,
    controls,
    world,
    focus: options.focus ?? 'earth',
    start: options.start ?? { target: { latitude: 0, longitude: 0 }, distance: 3 },
    tiled: options.tiled ?? false,
    lessMotion: () => options.lessMotion ?? false,
  });
  return { rig, camera, controls, container, positions, loaded, state, frames };
}

/** Run the frames until every flight has landed. */
function settle(rig: CameraRig): void {
  const later = performance.now() + 10_000;
  rig.step(later);
  rig.step(later + 10_000);
}

describe('the camera rig', () => {
  it('Given a link, When it is placed, Then the camera orbits the body at its distance', () => {
    const { rig, camera, controls, container } = setUp();
    rig.place({ target: { latitude: 0, longitude: 0 }, distance: 3 });
    expect(camera.position.length()).toBeCloseTo(3);
    expect(container.dataset['framed']).toBe('earth');
    expect(container.dataset['focus']).toBe('earth');
    expect(container.dataset['view']).toBe('free');
    expect(controls.enabled).toBe(true);
    expect(controls.enablePan).toBe(false);
    expect(controls.minDistance).toBeCloseTo(1.05);
  });

  it('keeps the observable universe in reach in the years and the Milky Way in deep time', () => {
    const { rig, camera, controls } = setUp();
    const site = { target: { latitude: 43.1, longitude: -97.4 }, distance: 3 };
    rig.place(site);
    expect(controls.maxDistance).toBe(2.6e20);
    rig.zoomTo(2.6e20);
    settle(rig);
    expect(camera.position.length() / 2.6e20).toBeCloseTo(1, 12);
    rig.setDeepTime(true);
    rig.place(site);
    expect(controls.maxDistance).toBe(5e14);
    rig.zoomTo(3.3e19);
    rig.setDeepTime(false);
    settle(rig);
    expect(camera.position.length() / 3.3e19).toBeCloseTo(1, 12);
    expect(controls.maxDistance).toBe(2.6e20);
    const heard: GlobeCamera[] = [];
    rig.onChange((state) => heard.push(state));
    camera.position.set(2.6e20 * (1 + Number.EPSILON), 0, 0);
    controls.emit('change');
    expect(heard.at(-1)?.distance).toBe(2.6e20);
  });

  it.each([
    ['centre', 1.17e8, 3400],
    ['galactic:gaia-bh1', 3.71e12, 2400],
    ['galactic:flare', 3.71e12, 2400],
  ] as const)(
    'tracks %s through the Galaxy before handing back the orbit controls',
    (point, distance, ms) => {
      const { rig, camera, controls, frames, container } = setUp();
      const overview = { target: { latitude: 0, longitude: 0 }, distance: 1e14 };
      rig.place(overview);
      const start = camera.position.clone();
      const target = new Vector3(2e13, 0, 0);
      rig.setFocus(point);
      rig.glideTo({ target: { latitude: 30, longitude: 0 }, distance });
      frames.holdPoint(point, target);
      rig.settleFocus();
      // Even if loading consumed several seconds, the first frame is the previous view.
      const first = performance.now() + 5000;
      rig.step(first);
      expect(camera.position.distanceTo(start)).toBeLessThan(1);
      expect(rig.approaching).toEqual(target);
      rig.step(first + ms / 2);
      expect(controls.enabled).toBe(false);
      expect(container.dataset['framed']).toBe('earth');
      const halfway = camera.position.distanceTo(target);
      expect(halfway).toBeGreaterThan(distance);
      expect(halfway).toBeLessThan(start.distanceTo(target));
      const direction = target.clone().sub(camera.position).normalize();
      expect(camera.getWorldDirection(new Vector3()).dot(direction)).toBeCloseTo(1, 10);
      rig.step(first + ms + 1);
      expect(rig.approaching).toBeNull();
      expect(container.dataset['framed']).toBe(point);
      expect(camera.position.distanceTo(target) / distance).toBeCloseTo(1, 8);
      expect(controls.enabled).toBe(true);
      rig.setFocus('earth');
      rig.glideTo(overview);
      settle(rig);
      expect(camera.position.distanceTo(start)).toBeLessThan(1);
    },
  );

  it('skips the approach marker and flight with reduced motion', () => {
    const { rig, frames, container } = setUp({ lessMotion: true });
    rig.place({ target: { latitude: 0, longitude: 0 }, distance: 1e14 });
    frames.holdPoint('centre', new Vector3(2e13, 0, 0));
    rig.setFocus('centre');
    rig.glideTo({ target: { latitude: 30, longitude: 0 }, distance: 1.17e8 });
    rig.step(performance.now());
    expect(container.dataset['framed']).toBe('centre');
    expect(rig.approaching).toBeNull();
  });

  it.each(['centre', 'galactic:outer', 'galactic:flare'] as const)(
    'keeps zooming in the same direction from %s when a pinch reaches the whole Milky Way',
    (point) => {
      const start = { target: { latitude: 0, longitude: 0 }, distance: 1.17e8 };
      const { rig, controls, frames, camera, container } = setUp({ focus: point, start });
      const centre = new Vector3(0, 4e13, 0);
      frames.holdPoint(point, centre);
      rig.settleFocus();
      const heard: Focus[] = [];
      rig.onChange((_, focus) => heard.push(focus));
      camera.position.set(1e13, 4e13, 0);
      controls.emit('change');
      expect(heard.at(-1)).toBe(point);
      camera.position.set(3.6e14 - 1, 4e13, 0);
      controls.emit('change');
      expect(heard.at(-1)).toBe('earth');
      expect(controls.target).toEqual(new Vector3());
      expect(camera.position).toEqual(new Vector3(3.6e14 - 1, 0, 0));
      expect(controls.minDistance).toBe(1.05);
      expect(container.dataset['framed']).toBe('earth');
      rig.zoomTo(2.6e20);
      settle(rig);
      expect(camera.position.x / 2.6e20).toBeCloseTo(1, 12);
    },
  );

  it('discards drag inertia before a flight or instant landing without publishing the overshoot', () => {
    const { rig, camera, controls } = setUp();
    const site = { target: { latitude: 43.1, longitude: -97.4 }, distance: 3 };
    rig.place(site);
    const start = camera.position.clone();
    const heard: GlobeCamera[] = [];
    rig.onChange((state) => heard.push(state));
    let residual = true;
    controls.update = () => {
      if (residual) camera.position.y += 1;
      if (!controls.enableDamping) residual = false;
      controls.emit('change');
      return true;
    };
    rig.flyTo({ latitude: -45, longitude: -56 });
    expect(camera.position).toEqual(start);
    expect(heard).toHaveLength(0);
    settle(rig);
    expect(heard.at(-1)?.target.latitude).toBeCloseTo(-45);
    residual = true;
    heard.length = 0;
    rig.place(site);
    expect(heard).toHaveLength(1);
    expect(camera.position).toEqual(start);
    expect(controls.enableDamping).toBe(true);
  });

  it('Given tiles, Then the camera may come nearer to Earth than without', () => {
    const { rig, controls } = setUp({ tiled: true });
    rig.place({ target: { latitude: 0, longitude: 0 }, distance: 3 });
    expect(controls.minDistance).toBeLessThan(1.05);
  });

  it('Given a body not loaded yet, Then Earth is framed until it has, and then the body', () => {
    const { rig, camera, container, loaded } = setUp({ focus: 'moon', loaded: ['earth'] });
    rig.place({ target: { latitude: 0, longitude: 0 }, distance: 4 });
    expect(container.dataset['framed']).toBe('earth');
    loaded.add('moon');
    rig.settleFocus();
    expect(container.dataset['framed']).toBe('moon');
    const fromMoon = camera.position
      .clone()
      .sub(new Vector3(60, 0, 0))
      .length();
    expect(fromMoon).toBeCloseTo(4 * BODY_RADIUS.moon);
  });

  it('Given a zoom past the nearest, Then it glides to the nearest the device allows', () => {
    const { rig, camera } = setUp();
    rig.place({ target: { latitude: 0, longitude: 0 }, distance: 3 });
    rig.zoomTo(0.5);
    settle(rig);
    expect(camera.position.length()).toBeCloseTo(1.05);
  });

  it('Given a dive to a galaxy’s heart, Then it takes as long as it is deep, for what it passes to be seen', () => {
    const far = { target: { latitude: 0, longitude: 0 }, distance: 1e14 };
    const { rig, camera, frames } = setUp({ focus: 'heart', start: far });
    const middle = new Vector3(5e8, 0, 0);
    frames.holdPoint('heart', middle);
    const off = () => camera.position.distanceTo(middle);
    rig.settleFocus();
    settle(rig);
    expect(off() / 1e14).toBeCloseTo(1, 6);
    rig.zoomTo(1e8);
    const start = performance.now();
    rig.step(start);
    rig.step(start + 3300);
    // Halfway in log distance at half of its 6.6 seconds, when any other zoom has long landed.
    expect(Math.log10(1e14 / off())).toBeCloseTo(3, 1);
    settle(rig);
    expect(off() / 1e8).toBeCloseTo(1, 6);
  });

  it('says whether a glide is still going, until it lands or the reader grabs the globe (#2239)', () => {
    const { rig, controls } = setUp();
    rig.place({ target: { latitude: 0, longitude: 0 }, distance: 4.5 });
    const out = rig.zoomTo(7.2);
    rig.step(0);
    rig.step(600);
    expect(out()).toBe(true);
    controls.emit('start');
    expect(out()).toBe(false);
    const again = rig.zoomTo(7.2);
    const replaced = rig.zoomTo(6);
    expect([again(), replaced()]).toEqual([false, true]);
    settle(rig);
    expect(replaced()).toBe(false);
  });

  it('Given a place, When the globe flies to it, Then it faces the camera at the same distance', () => {
    const { rig, camera } = setUp();
    rig.place({ target: { latitude: 0, longitude: 0 }, distance: 3 });
    rig.flyTo({ latitude: 0, longitude: 90 });
    settle(rig);
    expect(camera.position.length()).toBeCloseTo(3);
    const facing = camera.position.clone().normalize();
    expect(Math.abs(facing.x)).toBeLessThan(1e-6);
  });

  it('Given Back to an earlier view of Earth, Then the camera glides there and says so', () => {
    const { rig, camera, controls, container } = setUp();
    rig.place({ target: { latitude: 0, longitude: 0 }, distance: 1.5 });
    rig.glideTo({ target: { latitude: 0, longitude: 90 }, distance: 3 });
    // A glide, not a jump: the first frame has not arrived yet.
    expect(camera.position.length()).toBeCloseTo(1.5);
    settle(rig);
    expect(camera.position.length()).toBeCloseTo(3);
    expect(Math.abs(camera.position.clone().normalize().x)).toBeLessThan(1e-6);
    controls.emit('change');
    expect(container.dataset['distance']).toBe('3.00');
  });

  it('follows the latest slider input on each frame, replacing a glide and keeping the direction', () => {
    const { rig, camera, controls } = setUp({ focus: 'moon' });
    rig.place({ target: { latitude: 32, longitude: -20 }, distance: 3 });
    const offset = () => camera.position.clone().sub(controls.target);
    const direction = offset().normalize();
    rig.zoomTo(150);
    rig.step(0);
    rig.step(600);
    expect(offset().length() / MOON_RADIUS_EARTH_RADII).toBeCloseTo(Math.sqrt(3 * 150));
    rig.zoomTo(100, 'instant');
    rig.zoomTo(50, 'instant');
    rig.step(616);
    expect(offset().length() / MOON_RADIUS_EARTH_RADII).toBeCloseTo(50);
    rig.zoomTo(2, 'instant');
    rig.step(632);
    expect(offset().length() / MOON_RADIUS_EARTH_RADII).toBeCloseTo(2);
    expect(offset().normalize().distanceTo(direction)).toBeLessThan(1e-9);
    rig.step(2000);
    expect(offset().length() / MOON_RADIUS_EARTH_RADII).toBeCloseTo(2);
  });

  it('Given less motion asked for, When the view glides to a stop, Then it lands on the first frame', () => {
    const { rig, camera } = setUp({ lessMotion: true });
    rig.place({ target: { latitude: 0, longitude: 0 }, distance: 1.5 });
    rig.glideTo({ target: { latitude: 0, longitude: 90 }, distance: 3 });
    rig.step(performance.now());
    expect(camera.position.length()).toBeCloseTo(3);
    expect(Math.abs(camera.position.clone().normalize().x)).toBeLessThan(1e-6);
    // Landed: the next frame leaves it where it is.
    const landed = camera.position.clone();
    rig.step(performance.now() + 16);
    expect(camera.position.distanceTo(landed)).toBeLessThan(1e-9);
  });

  it('Given less motion asked for, When the globe turns to a place and zooms in, Then both land on the first frame; not asked, they are still on their way', () => {
    for (const lessMotion of [true, false]) {
      const { rig, camera } = setUp({ lessMotion });
      rig.place({ target: { latitude: 0, longitude: 0 }, distance: 3 });
      rig.flyTo({ latitude: 0, longitude: 90 });
      rig.zoomTo(2);
      const now = performance.now();
      rig.step(now);
      rig.step(now + 16);
      const facing = Math.abs(camera.position.clone().normalize().x);
      if (lessMotion) {
        expect(facing).toBeLessThan(1e-6);
        expect(camera.position.length()).toBeCloseTo(2);
      } else {
        expect(facing).toBeGreaterThan(0.5);
        expect(camera.position.length()).toBeGreaterThan(2.9);
      }
    }
  });

  it('Given less motion asked for, When another body is asked for, Then the camera is there on the first frame', () => {
    const { rig, camera, container } = setUp({ lessMotion: true });
    rig.place({ target: { latitude: 0, longitude: 0 }, distance: 3 });
    rig.setFocus('sun');
    rig.step(performance.now());
    expect(container.dataset['framed']).toBe('sun');
    expect(camera.position.distanceTo(new Vector3(0, 0, -23_000))).toBeCloseTo(
      4 * BODY_RADIUS.sun,
      3,
    );
  });

  it('Given a camera around the Moon, When Back names another, Then it is placed at once', () => {
    const { rig, camera } = setUp({ focus: 'moon' });
    rig.place({ target: { latitude: 0, longitude: 0 }, distance: 4 });
    rig.glideTo({ target: { latitude: 0, longitude: 0 }, distance: 6 });
    const fromMoon = camera.position
      .clone()
      .sub(new Vector3(60, 0, 0))
      .length();
    expect(fromMoon).toBeCloseTo(6 * BODY_RADIUS.moon);
  });

  it('Given Back to another body, When its flight is under way, Then it lands at the link’s camera', () => {
    const { rig, camera } = setUp();
    rig.place({ target: { latitude: 0, longitude: 0 }, distance: 3 });
    rig.setFocus('moon');
    const before = camera.position.clone();
    rig.glideTo({ target: { latitude: 0, longitude: 0 }, distance: 7 });
    // Still the flight's to make: no jump to the Moon before its first frame.
    expect(camera.position.distanceTo(before)).toBeLessThan(1e-9);
    settle(rig);
    const fromMoon = camera.position
      .clone()
      .sub(new Vector3(60, 0, 0))
      .length();
    expect(fromMoon).toBeCloseTo(7 * BODY_RADIUS.moon);
  });

  it('Given Back to a body still loading, Then the camera waits, and arrives at the link’s', () => {
    const { rig, camera, loaded } = setUp({ loaded: ['earth'] });
    rig.place({ target: { latitude: 0, longitude: 0 }, distance: 3 });
    rig.setFocus('moon');
    rig.glideTo({ target: { latitude: 0, longitude: 0 }, distance: 5 });
    loaded.add('moon');
    rig.settleFocus();
    settle(rig);
    const fromMoon = camera.position
      .clone()
      .sub(new Vector3(60, 0, 0))
      .length();
    expect(fromMoon).toBeCloseTo(5 * BODY_RADIUS.moon);
  });

  it('Given a figure tapped in the sky, Then the camera waits for it, then flies, not jumps, to orbit its middle', () => {
    const { rig, camera, frames, controls } = setUp();
    rig.place({ target: { latitude: 0, longitude: 0 }, distance: 3 });
    rig.setFocus('figure');
    const before = camera.position.clone();
    rig.glideTo({ target: { latitude: 0, longitude: 90 }, distance: 2e9 });
    const middle = new Vector3(5e8, 0, 0);
    frames.holdPoint('figure', middle);
    rig.settleFocus();
    // Still near Earth: the flight starts on the next frame.
    expect(camera.position.distanceTo(before)).toBeLessThan(1e-9);
    settle(rig);
    expect(camera.position.distanceTo(middle)).toBeCloseTo(2e9, -2);
    expect(controls.target.distanceTo(middle)).toBeLessThan(1e-6);
    // Asked again, held: flown again.
    rig.glideTo({ target: { latitude: 0, longitude: 0 }, distance: 3e9 });
    expect(camera.position.distanceTo(middle)).toBeCloseTo(2e9, -2);
    settle(rig);
    expect(camera.position.distanceTo(middle)).toBeCloseTo(3e9, -2);
  });

  it('Given a figure already held, When it is focused, Then the camera turns to it from where it is', () => {
    const { rig, camera, frames } = setUp();
    rig.place({ target: { latitude: 0, longitude: 0 }, distance: 3 });
    const middle = new Vector3(0, 0, 400);
    frames.holdPoint('figure', middle);
    const from = camera.position.distanceTo(middle);
    rig.setFocus('figure');
    settle(rig);
    expect(camera.position.distanceTo(middle)).toBeCloseTo(from, 6);
  });

  it('Given a link to a figure, Then once it is held the camera is placed at once', () => {
    const { rig, camera, frames } = setUp({
      focus: 'figure',
      start: { target: { latitude: 0, longitude: 0 }, distance: 1e9 },
    });
    frames.holdPoint('figure', new Vector3(1e8, 0, 0));
    rig.settleFocus();
    expect(camera.position.distanceTo(new Vector3(1e8, 0, 0))).toBeCloseTo(1e9, -2);
  });

  it('Given a grab, Then an automatic flight stops where it is', () => {
    const { rig, camera, controls } = setUp();
    rig.place({ target: { latitude: 0, longitude: 0 }, distance: 3 });
    const before = camera.position.clone();
    rig.flyTo({ latitude: 0, longitude: 90 });
    rig.zoomTo(2);
    controls.emit('start');
    settle(rig);
    expect(camera.position.distanceTo(before)).toBeLessThan(1e-9);
  });

  it('Given an attached viewpoint, Then neither a place nor a zoom moves the camera', () => {
    const { rig, camera } = setUp();
    rig.place({ target: { latitude: 0, longitude: 0 }, distance: 3 });
    rig.setViewpoint('earth-from-moon');
    settle(rig);
    const attached = camera.position.clone();
    rig.flyTo({ latitude: 0, longitude: 90 });
    rig.zoomTo(2);
    settle(rig);
    expect(camera.position.distanceTo(attached)).toBeLessThan(1e-9);
  });

  it('Given Earthrise, When where it is seen from changes, Then the camera flies there (#1465)', () => {
    const { rig, camera, positions } = setUp();
    rig.place({ target: { latitude: 0, longitude: 0 }, distance: 3 });
    rig.setViewpoint('earthrise');
    settle(rig);
    const moon = positions.get('moon') ?? new Vector3();
    const metres = (moon.distanceTo(camera.position) - MOON_RADIUS_EARTH_RADII) * 6_378_137;
    expect(metres).toBeCloseTo(110_000, -2);
    rig.setViewpoint('earthrise', 'smythii');
    settle(rig);
    const standing = (moon.distanceTo(camera.position) - MOON_RADIUS_EARTH_RADII) * 6_378_137;
    expect(standing).toBeCloseTo(-3765 + 1.7, 1);
    const there = camera.position.clone();
    rig.setViewpoint('earthrise', 'smythii');
    expect(rig.step(performance.now())).toBe(false);
    expect(camera.position.equals(there)).toBe(true);
  });

  it('Given no Moon yet, Then a viewpoint waits for it, and starts once it is placed', () => {
    const { rig, state, container } = setUp();
    rig.place({ target: { latitude: 0, longitude: 0 }, distance: 3 });
    state.moonVisible = false;
    rig.setViewpoint('moon-from-earth');
    expect(container.dataset['view']).toBe('free');
    rig.beforeBodiesMove(null);
    rig.afterBodiesMove();
    expect(container.dataset['view']).toBe('free');
    state.moonVisible = true;
    rig.beforeBodiesMove(null);
    rig.afterBodiesMove();
    expect(container.dataset['view']).toBe('moon-from-earth');
    expect(rig.viewpoint).toBe('moon-from-earth');
  });

  it('Given a waiting viewpoint, When the free view is asked for, Then it no longer waits', () => {
    const { rig, state, container } = setUp();
    rig.place({ target: { latitude: 0, longitude: 0 }, distance: 3 });
    state.moonVisible = false;
    rig.setViewpoint('moon-from-earth');
    rig.setViewpoint('free');
    state.moonVisible = true;
    rig.afterBodiesMove();
    expect(container.dataset['view']).toBe('free');
  });

  it('Given an attached viewpoint, When it is released, Then the camera flies to orbit what it looked at', () => {
    const { rig, container, controls } = setUp();
    rig.place({ target: { latitude: 0, longitude: 0 }, distance: 3 });
    expect(rig.release()).toBeNull();
    rig.setViewpoint('moon-from-earth');
    expect(controls.enabled).toBe(false);
    expect(rig.release()).toBe('moon');
    expect(rig.focus).toBe('moon');
    expect(container.dataset['view']).toBe('free');
    settle(rig);
    expect(container.dataset['framed']).toBe('moon');
    expect(controls.enabled).toBe(true);
    rig.setViewpoint('earth-from-here');
    expect(rig.release()).toBe('earth');
  });

  it('Given a place picked, Then the view of the Moon from Earth stands at it', () => {
    const { rig, camera, state } = setUp();
    state.place = new Vector3(1, 0, 0);
    rig.place({ target: { latitude: 0, longitude: 0 }, distance: 3 });
    rig.setViewpoint('moon-from-earth');
    settle(rig);
    expect(camera.position.x).toBeGreaterThan(0.9);
    expect(camera.position.x).toBeLessThan(1.2);
  });

  it('Given the view back at Earth from the Moon, Then the camera stands by the Moon', () => {
    const { rig, camera } = setUp({ focus: 'moon' });
    rig.place({ target: { latitude: 0, longitude: 0 }, distance: 4 });
    rig.setViewpoint('earth-from-here');
    settle(rig);
    expect(camera.position.distanceTo(new Vector3(60, 0, 0))).toBeLessThan(2);
  });

  it('Given the view back at Earth from Earth itself, Then it is seen from the Moon', () => {
    const { rig, camera } = setUp();
    rig.place({ target: { latitude: 0, longitude: 0 }, distance: 3 });
    rig.setViewpoint('earth-from-here');
    settle(rig);
    expect(camera.position.distanceTo(new Vector3(60, 0, 0))).toBeLessThan(2);
  });

  it('Given an attached viewpoint, Then a link only takes effect once the view is free again', () => {
    const { rig, camera } = setUp();
    rig.place({ target: { latitude: 0, longitude: 0 }, distance: 3 });
    rig.setViewpoint('earth-from-moon');
    settle(rig);
    const attached = camera.position.clone();
    rig.place({ target: { latitude: 0, longitude: 0 }, distance: 6 });
    expect(camera.position.distanceTo(attached)).toBeLessThan(1e-9);
  });

  it('Given an attached viewpoint, When the bodies move, Then it rides along with them', () => {
    const { rig, camera, positions } = setUp();
    rig.place({ target: { latitude: 0, longitude: 0 }, distance: 3 });
    rig.setViewpoint('earth-from-moon');
    settle(rig);
    const before = camera.position.clone();
    rig.beforeBodiesMove(null);
    positions.set('moon', new Vector3(0, 60, 0));
    rig.afterBodiesMove();
    expect(camera.position.distanceTo(before)).toBeGreaterThan(1);
  });

  it('Given a body asked for, Then the camera flies there; the same body again changes nothing', () => {
    const { rig, camera, container } = setUp();
    rig.place({ target: { latitude: 0, longitude: 0 }, distance: 3 });
    rig.setFocus('sun');
    settle(rig);
    expect(container.dataset['framed']).toBe('sun');
    const sun = new Vector3(0, 0, -23_000);
    // Arriving from Earth's side, four of its radii out.
    expect(camera.position.distanceTo(sun)).toBeCloseTo(4 * BODY_RADIUS.sun, 3);
    expect(camera.position.z).toBeGreaterThan(sun.z);
    const there = camera.position.clone();
    rig.setFocus('sun');
    settle(rig);
    expect(camera.position.distanceTo(there)).toBeLessThan(1e-6);
  });

  it('Given a body not loaded, When it is asked for, Then the camera waits for it', () => {
    const { rig, container, loaded } = setUp({ loaded: ['earth', 'sun'] });
    rig.place({ target: { latitude: 0, longitude: 0 }, distance: 3 });
    rig.setFocus('moon');
    settle(rig);
    expect(container.dataset['framed']).toBe('earth');
    loaded.add('moon');
    rig.afterBodiesMove();
    expect(container.dataset['framed']).toBe('moon');
  });

  it('Given a far camera, When Earth turns, Then the camera holds still in space', () => {
    const { rig, camera } = setUp();
    rig.place({ target: { latitude: 0, longitude: 0 }, distance: 50 });
    // A quarter turn about the scene's y axis.
    const turn: Matrix3 = [
      [0, 0, 1],
      [0, 1, 0],
      [-1, 0, 0],
    ];
    const before = camera.position.clone();
    rig.beforeBodiesMove(turn);
    expect(camera.position.length()).toBeCloseTo(50);
    expect(camera.position.distanceTo(before)).toBeGreaterThan(1);
  });

  it('Given a near camera, When Earth turns, Then it turns with Earth', () => {
    const { rig, camera } = setUp();
    rig.place({ target: { latitude: 0, longitude: 0 }, distance: 3 });
    const before = camera.position.clone();
    rig.beforeBodiesMove([
      [0, 0, 1],
      [0, 1, 0],
      [-1, 0, 0],
    ]);
    expect(camera.position.distanceTo(before)).toBeLessThan(1e-9);
  });

  it('Given a camera orbiting the Moon, When the Moon moves, Then the camera rides along', () => {
    const { rig, camera, positions, controls } = setUp({ focus: 'moon' });
    rig.place({ target: { latitude: 0, longitude: 0 }, distance: 4 });
    const offset = camera.position.clone().sub(positions.get('moon') ?? new Vector3());
    rig.beforeBodiesMove(null);
    positions.set('moon', new Vector3(0, 60, 0));
    rig.afterBodiesMove();
    const now = camera.position.clone().sub(new Vector3(0, 60, 0));
    expect(now.distanceTo(offset)).toBeLessThan(1e-9);
    expect(controls.target.y).toBe(60);
  });

  describe('on a craft (#796)', () => {
    /** Webb at L2, 235 Earth radii out, 10.6 m (its sunshield's half-length) in radius. */
    const L2 = new Vector3(0, 0, 235);
    const WEBB_RADIUS = 10.6 / 6_378_137;
    const webb = (at = L2, turn = new Quaternion()): Parameters<FocusFrames['hold']>[0] => ({
      id: 'd01093',
      about: 'earth',
      position: at.clone(),
      rotation: turn,
      radius: WEBB_RADIUS,
    });

    it('Given a craft held, When it is asked for, Then the camera flies to it, four of its radii out', () => {
      const { rig, camera, container, frames, controls } = setUp();
      rig.place({ target: { latitude: 0, longitude: 0 }, distance: 3 });
      frames.hold(webb());
      rig.setFocus(craftFocus('D01093'));
      settle(rig);
      expect(container.dataset['framed']).toBe('craft:d01093');
      expect(camera.position.distanceTo(L2) / WEBB_RADIUS).toBeCloseTo(4, 6);
      expect(controls.minDistance / WEBB_RADIUS).toBeCloseTo(1.3);
      // The view speaks of the body it is about.
      expect(rig.focus).toBe('earth');
      // A metre-sized craft comes inside the scene's usual near plane.
      expect(camera.near).toBeLessThan(WEBB_RADIUS);
    });

    it('Given a craft not held yet, Then the camera waits, and goes once it is', () => {
      const { rig, container, frames } = setUp();
      rig.place({ target: { latitude: 0, longitude: 0 }, distance: 3 });
      rig.setFocus(craftFocus('d01093'));
      settle(rig);
      expect(container.dataset['framed']).toBe('earth');
      frames.hold(webb());
      rig.afterBodiesMove();
      expect(container.dataset['framed']).toBe('craft:d01093');
    });

    it('Given a link to a craft, Then the camera is placed in its radii and its own axes', () => {
      const { rig, camera, frames } = setUp({ focus: craftFocus('d01093') });
      // Turned a quarter about the scene's y axis: its own +x is the scene's −z.
      const turn = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), Math.PI / 2);
      frames.hold(webb(L2, turn));
      rig.settleFocus();
      rig.place({ target: { latitude: 0, longitude: 0 }, distance: 5 });
      const offset = camera.position.clone().sub(L2).divideScalar(WEBB_RADIUS);
      expect(offset.length()).toBeCloseTo(5, 6);
      expect(offset.z).toBeCloseTo(-5, 4);
    });

    it('Given a camera on a craft, When the craft moves, Then it rides along to the millimetre', () => {
      const { rig, camera, frames, controls } = setUp({ focus: craftFocus('d01093') });
      frames.hold(webb());
      rig.settleFocus();
      rig.place({ target: { latitude: 30, longitude: 40 }, distance: 4 });
      const offset = camera.position.clone().sub(L2);
      const moved = new Vector3(1.3, -0.4, 236.1);
      rig.beforeBodiesMove(null);
      frames.hold(webb(moved));
      rig.afterBodiesMove();
      const metres = camera.position.clone().sub(moved).sub(offset).length() * 6_378_137;
      expect(metres).toBeLessThan(1e-3);
      expect(controls.target.distanceTo(moved)).toBe(0);
    });

    it('Given a camera on a craft, Then the views that stand on bodies are not offered', () => {
      const { rig, container, frames } = setUp({ focus: craftFocus('d01093') });
      frames.hold(webb());
      rig.settleFocus();
      rig.setViewpoint('moon-from-earth');
      settle(rig);
      expect(container.dataset['view']).toBe('free');
    });

    it('Given a camera on a craft, When a body is asked for, Then it leaves and the near plane returns', () => {
      const { rig, camera, frames, container } = setUp({ focus: craftFocus('d01093') });
      frames.hold(webb());
      rig.settleFocus();
      rig.place({ target: { latitude: 0, longitude: 0 }, distance: 4 });
      rig.step(performance.now());
      expect(camera.near).toBeLessThan(1e-6);
      rig.setFocus('earth');
      settle(rig);
      rig.step(performance.now() + 30_000);
      expect(container.dataset['framed']).toBe('earth');
      expect(camera.near).toBe(1e-4);
    });
  });

  it('Given a listener, Then it hears each move relative to the body in focus', () => {
    const { rig, controls, state } = setUp();
    rig.place({ target: { latitude: 0, longitude: 0 }, distance: 3 });
    const heard: GlobeCamera[] = [];
    const stop = rig.onChange((camera) => heard.push(camera));
    const renders = state.renders;
    controls.emit('change');
    expect(heard.at(-1)?.distance).toBeCloseTo(3);
    expect(state.renders).toBeGreaterThan(renders);
    stop();
    controls.emit('change');
    expect(heard).toHaveLength(1);
  });

  it('Given a link nearer than the device allows, Then a new listener hears where it stopped', () => {
    const { rig } = setUp({ start: { target: { latitude: 0, longitude: 0 }, distance: 1.01 } });
    rig.place({ target: { latitude: 0, longitude: 0 }, distance: 1.01 });
    const heard: GlobeCamera[] = [];
    rig.onChange((camera) => heard.push(camera));
    expect(heard).toHaveLength(1);
  });

  it('Given insets, Then they are kept, and the same insets again change nothing', () => {
    const { rig, camera, state } = setUp();
    rig.resize();
    rig.setInsets({ top: 40 });
    expect(rig.insets).toEqual({ top: 40, bottom: 0, right: 0, left: 0 });
    expect(camera.view?.offsetY).toBe(-20);
    // The date panel beside the globe moves it over to the right (#946).
    rig.setInsets({ left: 300 });
    expect(camera.view?.offsetX).toBe(-150);
    rig.setInsets({ left: 0 });
    const renders = state.renders;
    rig.setInsets({ top: 40 });
    expect(state.renders).toBe(renders);
  });

  it('When it is disposed, Then so are the controls', () => {
    const { rig, controls } = setUp();
    rig.dispose();
    expect(controls.disposed).toBe(true);
  });
});

describe('the field of view', () => {
  const none = { top: 0, bottom: 0, right: 0, left: 0 };

  it('Given a landscape screen, Then the narrower side, its height, gets the field of view', () => {
    expect(verticalFov(40, { width: 800, height: 600 }, none, true)).toBeCloseTo(40);
  });

  it('Given a portrait screen, Then the height gets more, so the width gets 40°', () => {
    expect(verticalFov(40, { width: 600, height: 800 }, none, true)).toBeGreaterThan(40);
  });

  it('Given panels over an attached view, Then the lens widens to frame the body in the room left', () => {
    const insets = { top: 100, bottom: 200, right: 0, left: 0 };
    const free = verticalFov(40, { width: 800, height: 600 }, insets, true);
    const attached = verticalFov(40, { width: 800, height: 600 }, insets, false);
    expect(free).toBeCloseTo(40);
    expect(attached).toBeGreaterThan(free);
  });

  it('Given the date panel beside an attached view, Then the lens widens for the narrower room (#946)', () => {
    const size = { width: 800, height: 600 };
    const open = verticalFov(40, size, { top: 0, bottom: 0, right: 0, left: 0 }, false);
    const beside = verticalFov(40, size, { top: 0, bottom: 0, right: 0, left: 400 }, false);
    expect(beside).toBeGreaterThan(open);
  });
});

describe('the Galaxy seen whole (#2331)', () => {
  // Its north pole along +x, its centre 4 × 10¹³ radii from Earth along −z.
  const galaxy = new Matrix4().set(0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, -4e13, 0, 0, 0, 1);

  it('Given a glide from Earth to a far view, Then the camera turns and pulls back in the same frames', () => {
    const { rig, camera } = setUp();
    rig.place({ target: { latitude: 0, longitude: 0 }, distance: 3 });
    const from = camera.position.clone().normalize();
    rig.glideTo({ target: { latitude: 60, longitude: 90 }, distance: 2.3e14 });
    const start = performance.now();
    rig.step(start);
    rig.step(start + 450);
    // Half way through the turn: off where it started, and already far from Earth.
    const turned = camera.position.clone().normalize().angleTo(from);
    expect(turned).toBeGreaterThan(0.3);
    expect(turned).toBeLessThan(1.5);
    expect(camera.position.length()).toBeGreaterThan(1000);
    expect(camera.position.length()).toBeLessThan(1e14);
    settle(rig);
    expect(camera.position.length()).toBeCloseTo(2.3e14, -4);
  });

  it('Given the Galaxy drawn and the camera above it, Then the view is moved onto its centre; near Earth it is not', () => {
    const { rig, camera } = setUp();
    rig.resize();
    rig.galaxy.place(galaxy);
    // Above the pole, leaning back from the centre: longitude 0 is the scene's +z here.
    rig.place({ target: { latitude: 0, longitude: 87 }, distance: 2.3e14 });
    rig.step(performance.now());
    const { offsetX = 0, offsetY = 0 } = camera.view ?? {};
    expect(Math.hypot(offsetX, offsetY)).toBeGreaterThan(5);
    rig.place({ target: { latitude: 0, longitude: 0 }, distance: 3 });
    rig.step(performance.now());
    expect(camera.view).toMatchObject({ offsetX: 0, offsetY: 0 });
    rig.galaxy.place(null);
    rig.place({ target: { latitude: 0, longitude: 87 }, distance: 2.3e14 });
    rig.step(performance.now());
    expect(camera.view).toMatchObject({ offsetX: 0, offsetY: 0 });
  });

  it('Given a flight from another body back to a far view of Earth, Then it lands the Galaxy’s way up', () => {
    const { rig, camera } = setUp({ focus: 'moon' });
    rig.galaxy.place(galaxy);
    rig.place({ target: { latitude: 0, longitude: 0 }, distance: 5 });
    rig.setFocus('earth');
    rig.glideTo({ target: { latitude: 0, longitude: 87 }, distance: 2.3e14 });
    settle(rig);
    expect(camera.up.x).toBeCloseTo(1, 3);
  });
});
