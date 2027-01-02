import { PerspectiveCamera, Quaternion, Vector3 } from 'three';
import { describe, expect, it, vi } from 'vitest';

import { BODY_RADIUS } from './bodyRadius';
import { arrival, centreOn, focusPose, type OrbitLike } from './cameraPoses';
import {
  closeFocus,
  craftFocus,
  focusFrames,
  focusOf,
  isCraft,
  isPoint,
  nearest,
  nearestIn,
  nearPlane,
  passesMuch,
  ROUND_EARTH,
} from './focus';

const moon = { position: new Vector3(60, 0, 0), rotation: new Quaternion() };
const webb = {
  id: 'd01093',
  about: 'earth' as const,
  position: new Vector3(0, 0, 235),
  rotation: new Quaternion(),
  radius: 1.66e-6,
};

function frames(moved?: (move: () => void) => void) {
  return focusFrames(
    {
      frame: (body) =>
        body === 'moon' ? moon : { position: new Vector3(), rotation: new Quaternion() },
      ready: (body) => body !== 'saturn',
    },
    moved,
  );
}

describe('the nearest the camera comes to a point held', () => {
  it('is what its holder says, and the point’s own where it says nothing', () => {
    const world = frames();
    const at = new Vector3(1e16, 0, 0);
    world.holdPoint('close', at, 4e14);
    expect(nearestIn(world, 'close', false)).toBe(4e14);
    world.holdPoint('close', at);
    expect(nearestIn(world, 'close', false)).toBe(nearest('close', false));
    world.holdPoint('close', null);
    expect(nearestIn(world, 'close', false)).toBe(nearest('close', false));
    expect(nearestIn(world, 'moon', false)).toBe(nearest('moon', false));
    expect(nearestIn({}, 'moon', false)).toBe(nearest('moon', false));
  });
});

describe('what the camera centres on (#796)', () => {
  it('Given a view round anything, Then ROUND_EARTH centres it on Earth again', () => {
    const earth = { ...ROUND_EARTH, ma: null };
    expect(focusOf(earth)).toBe('earth');
    for (const at of [
      { focus: 'mars' },
      { on: { id: 'D01093', site: null } },
      { galactic: 'perseus' },
      { centre: 'eht' },
      { constellation: 'Ori' },
      { close: { kind: 'galaxy', id: 'm51' } },
    ] as const) {
      const away = { ...earth, ...at } as Parameters<typeof focusOf>[0];
      expect(focusOf(away)).not.toBe('earth');
      expect(focusOf({ ...away, ...ROUND_EARTH })).toBe('earth');
    }
    // As far out as the flight home lands, so the zoom says so from the start.
    const world = {
      ...frames(),
      moonVisible: () => true,
      place: () => null,
      invalidate: vi.fn(),
    };
    const landing = arrival(world, 'earth', new Vector3(0, 0, 1e9));
    expect(ROUND_EARTH.camera.distance).toBe(landing.distance);
  });

  it('lands in sight of the south pole even when approaching Enceladus from the north', () => {
    const world = {
      ...frames(),
      moonVisible: () => true,
      place: () => null,
      invalidate: vi.fn(),
    };
    const landing = arrival(world, 'enceladus', new Vector3(0, 100, 0));
    expect(landing.target.latitude).toBeLessThan(0);
    expect(landing.distance).toBeGreaterThan(
      arrival(world, 'titan', new Vector3(0, 100, 0)).distance,
    );
  });

  it('Given a telescope standing on the ground, Then its up is the view’s, and the camera stays above the ground', () => {
    // On the equator, where up is +X in the scene.
    const turn = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), new Vector3(1, 0, 0));
    const made = frames();
    const world = { ...made, moonVisible: () => true, place: () => null, invalidate: vi.fn() };
    made.hold({
      ...webb,
      id: 'fast',
      position: new Vector3(1, 0, 0),
      rotation: turn,
      upright: true,
    });
    const there = arrival(world, 'craft:fast', new Vector3(0, 3, 0));
    expect(there.target.latitude).toBeGreaterThan(5);
    expect(there.target.latitude).toBeLessThan(30);
    const pose = focusPose(world, 'craft:fast', there);
    expect(pose.up?.map((each) => Math.round(each * 1e6) / 1e6)).toEqual([1, 0, 0]);
    expect(pose.eye[0]).toBeGreaterThan(1);

    const controls = {
      _quat: new Quaternion(),
      _quatInverse: new Quaternion(),
      target: new Vector3(),
      minDistance: 0,
      maxPolarAngle: 9,
    };
    centreOn(controls as unknown as OrbitLike, world, 'craft:fast', 1.3);
    expect(controls.target.toArray()).toEqual([1, 0, 0]);
    expect(controls.minDistance).toBeCloseTo(1.3 * webb.radius, 12);
    expect(controls.maxPolarAngle).toBeLessThan(Math.PI / 2);
    expect(new Vector3(1, 0, 0).applyQuaternion(controls._quat).y).toBeCloseTo(1, 6);
    // One in space has no ground, and keeps the scene's way up.
    made.hold(webb);
    centreOn(controls as unknown as OrbitLike, world, 'craft:d01093', 1.3);
    expect(controls.maxPolarAngle).toBe(Math.PI);
    expect(focusPose(world, 'craft:d01093', there).up).toBeUndefined();
  });

  it('Given a view, Then its focus is the craft named, else the body', () => {
    const none = {
      on: null,
      constellation: null,
      galactic: null,
      centre: null,
      close: null,
      ma: null,
    };
    expect(focusOf({ ...none, focus: 'moon' })).toBe('moon');
    expect(
      focusOf({
        ...none,
        focus: 'earth',
        on: { kind: 'craft', id: 'd01093' },
        constellation: 'Ori',
      }),
    ).toBe('craft:d01093');
    // A constellation in 3D, from Earth, today: its figure; in deep time, or from Mars, not.
    expect(focusOf({ ...none, focus: 'earth', constellation: 'Ori' })).toBe('figure');
    expect(focusOf({ ...none, focus: 'earth', constellation: 'Ori', ma: 0 })).toBe('figure');
    expect(focusOf({ ...none, focus: 'earth', constellation: 'Ori', ma: 66 })).toBe('earth');
    expect(focusOf({ ...none, focus: 'mars', constellation: 'Ori' })).toBe('mars');
    // The black hole gone in to, from Earth, today: it, before any figure.
    expect(focusOf({ ...none, focus: 'earth', centre: 'sgra', constellation: 'Ori' })).toBe(
      'centre',
    );
    expect(focusOf({ ...none, focus: 'earth', centre: 'sgra', ma: 66 })).toBe('earth');
    // A body beyond the Galaxy gone to (#2036): from Earth, today, after the rest.
    const quintet = { kind: 'famous', id: 'stephans-quintet' } as const;
    expect(focusOf({ ...none, focus: 'earth', close: quintet })).toBe('close');
    expect(focusOf({ ...none, focus: 'earth', close: quintet, ma: 66 })).toBe('earth');
    expect(focusOf({ ...none, focus: 'mars', close: quintet })).toBe('mars');
    expect(focusOf({ ...none, focus: 'earth', close: quintet, centre: 'sgra' })).toBe('centre');
    expect(focusOf({ ...none, focus: 'earth' })).toBe('earth');
    expect(focusOf({ ...none, focus: 'earth', galactic: 'local', ma: 66 })).toBe('galactic:local');
    expect(isPoint('galactic:local')).toBe(true);
    expect(nearest('galactic:local', false)).toBe(1e12);
    expect(craftFocus('S20580')).toBe('craft:s20580');
    expect(isCraft('craft:d01093')).toBe(true);
    expect(isCraft('mars')).toBe(false);
  });

  it('Given a body, Then its frame, readiness, radius and body are its own', () => {
    const all = frames();
    expect(all.frame('moon')).toBe(moon);
    expect(all.ready('saturn')).toBe(false);
    expect(all.radius('sun')).toBe(BODY_RADIUS.sun);
    expect(all.body('mars')).toBe('mars');
  });

  it('Given a craft not held, Then it is not ready, and stands in as Earth', () => {
    const all = frames();
    expect(all.ready('craft:d01093')).toBe(false);
    expect(all.frame('craft:d01093').position.length()).toBe(0);
    expect(all.radius('craft:d01093')).toBe(1);
    expect(all.body('craft:d01093')).toBe('earth');
  });

  it('Given a craft held, Then it is ready where it is, at its size; another craft is not', () => {
    const moved = vi.fn((move: () => void) => {
      move();
    });
    const all = frames(moved);
    all.hold(webb);
    expect(moved).toHaveBeenCalledOnce();
    expect(all.ready('craft:d01093')).toBe(true);
    expect(all.frame('craft:d01093')).toBe(webb);
    expect(all.radius('craft:d01093')).toBe(1.66e-6);
    expect(all.ready('craft:s20580')).toBe(false);
    all.hold(null);
    expect(all.ready('craft:d01093')).toBe(false);
  });

  it('Given a figure held, Then the camera orbits its middle in the Sun’s axes, in Earth radii', () => {
    const moved = vi.fn((move: () => void) => {
      move();
    });
    const all = frames(moved);
    expect(all.ready('figure')).toBe(false);
    expect(all.frame('figure').position.length()).toBe(0);
    const middle = new Vector3(1e10, 0, 0);
    all.holdPoint('figure', middle);
    expect(moved).toHaveBeenCalledOnce();
    expect(all.ready('figure')).toBe(true);
    expect(all.frame('figure').position).toBe(middle);
    expect(all.frame('figure').rotation).toEqual(new Quaternion());
    expect(all.radius('figure')).toBe(BODY_RADIUS.earth);
    expect(all.body('figure')).toBe('earth');
    expect(nearest('figure', false)).toBe(1e7);
    all.holdPoint('figure', null);
    expect(all.ready('figure')).toBe(false);
    // The black hole is held apart from the figure, and come nearer.
    all.holdPoint('centre', middle);
    expect(all.ready('centre')).toBe(true);
    expect(all.ready('figure')).toBe(false);
    expect(isPoint('centre')).toBe(true);
    expect(isPoint('earth')).toBe(false);
    expect(nearest('centre', false)).toBe(2.5e4);
  });

  it('Given a craft, Then the camera comes just clear of it; Earth with tiles, nearest of the bodies', () => {
    expect(nearest('craft:d01093', false)).toBe(1.3);
    // A body beyond the Galaxy: about 6,700 light-years, M32's width, its outline whole in view.
    expect(nearest('close', false)).toBe(1e13);
    // M87's black hole, pictured: in to some 1,500 AU, its ring of light filling the view.
    expect(nearest('heart', false)).toBe(3.5e7);
    expect(nearest('galactic:gaia-bh1', false)).toBe(1e12);
    // A cluster whose stars are drawn: to a third of a light-year from its middle, among them.
    expect(nearest('galactic:omega-centauri', false)).toBe(5e8);
    expect(passesMuch('galactic:omega-centauri')).toBe(true);
    expect(passesMuch('heart')).toBe(true);
    expect(passesMuch('galactic:gaia-bh1')).toBe(false);
    expect(closeFocus({ kind: 'galaxy', id: 'm87' })).toBe('heart');
    expect(closeFocus({ kind: 'galaxy', id: 'm51' })).toBe('close');
    expect(closeFocus({ kind: 'famous', id: 'm87' })).toBe('close');
    // A giant black hole modelled is gone in to as well.
    expect(closeFocus({ kind: 'famous', id: 'ton-618' })).toBe('heart');
    expect(isPoint('heart')).toBe(true);
    expect(nearest('earth', true)).toBeLessThan(nearest('earth', false));
  });

  it('Given the camera metres from a craft, Then the near plane comes in; far, it stays the scene’s', () => {
    const camera = new PerspectiveCamera(35, 1, 1e-4, 1e6);
    const project = vi.spyOn(camera, 'updateProjectionMatrix');
    nearPlane(camera, 3);
    expect(camera.near).toBe(1e-4);
    expect(project).not.toHaveBeenCalled();
    nearPlane(camera, 6e-6);
    expect(camera.near).toBeCloseTo(1.2e-7, 12);
    // A little closer or further changes nothing.
    nearPlane(camera, 7e-6);
    expect(project).toHaveBeenCalledOnce();
    nearPlane(camera, 0);
    expect(camera.near).toBeCloseTo(1.2e-7, 12);
  });
});
