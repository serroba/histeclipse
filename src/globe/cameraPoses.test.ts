import { PerspectiveCamera, Quaternion, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { aimCamera, attachedLivePose, poseOf, releasedTo, type CameraWorld } from './cameraPoses';
import { earthrisePose } from './spaceFrame';

describe('the camera’s poses', () => {
  it('aims a camera as a pose says, its way up too, and reads the pose back', () => {
    const camera = new PerspectiveCamera();
    const target = new Vector3();
    const pose = { eye: [1, 2, 3], target: [0, 0, 0], fovDegrees: 7, up: [0, 0, 1] } as const;
    aimCamera(camera, target, {
      ...pose,
      eye: [...pose.eye],
      target: [...pose.target],
      up: [0, 0, 1],
    });
    expect(camera.position.toArray()).toEqual([1, 2, 3]);
    expect(camera.up.toArray()).toEqual([0, 0, 1]);
    expect(poseOf(camera, target, 7)).toEqual({
      eye: [1, 2, 3],
      target: [0, 0, 0],
      fovDegrees: 7,
      up: [0, 0, 1],
    });
    // A pose without a way up stands the camera with the scene's pole up.
    aimCamera(camera, target, { eye: [0, 0, 5], target: [0, 0, 0], fovDegrees: 40 });
    expect(camera.up.toArray()).toEqual([0, 1, 0]);
  });

  it('flies a grab at Earthrise, or at the Moon from Earth, to orbit the Moon; else Earth', () => {
    expect(releasedTo('earthrise')).toBe('moon');
    expect(releasedTo('moon-from-earth')).toBe('moon');
    expect(releasedTo('earth-from-moon')).toBe('earth');
  });

  it('stands at Earthrise over the Moon as the bodies place it, its pole turned with it', () => {
    const turned = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), 0.1);
    const world = {
      frame: () => ({ position: new Vector3(0, 0, -60), rotation: turned }),
      place: () => null,
    } as unknown as CameraWorld;
    const pole = new Vector3(0, 1, 0).applyQuaternion(turned);
    expect(attachedLivePose(world, 'earthrise', 'earth')).toEqual(
      earthrisePose([0, 0, -60], [pole.x, pole.y, pole.z]),
    );
  });
});
