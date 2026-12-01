import { type Texture, Vector3 } from 'three';
import type * as Three from 'three';
import { describe, expect, it, vi } from 'vitest';
import data from 'astronomia/data/elpMppDe';
import { Moon } from 'astronomia/elp';
import { IDENTITY, type Vector3 as Vec3 } from '../astro/matrix';
import { createMoonEphemeris } from '../astro/moon';
import { julianDayNumber } from '../time/julianDay';
import { projectionUniforms } from '../test/fakes';
import { toScene } from './skyFrame';
import { SkyMoon } from './skyMoon';

const loaded: (() => void)[] = [];
vi.mock('three', async (actual) => {
  const three = await actual<typeof Three>();
  return {
    ...three,
    // No images in tests: the map arrives when the test says so.
    TextureLoader: class {
      load(_url: string, onLoad: () => void): Texture {
        loaded.push(onLoad);
        return new three.Texture();
      }
    },
  };
});

function moon() {
  const dataset: DOMStringMap = {};
  const invalidate = vi.fn();
  const made = new SkyMoon({
    projection: projectionUniforms(),
    sunDirection: { value: new Vector3(0, -1, 0) },
    textureUrl: 'moon.jpg',
    dataset,
    invalidate,
  });
  return { made, dataset, invalidate };
}

const SUN: [number, number, number] = [149_600_000, 0, 0];
const moment = {
  jdTT: julianDayNumber(2_451_545),
  horizon: IDENTITY,
  sunJ2000: SUN,
  sunHere: SUN,
  sunHigh: -30,
  motion: [0, 0, 0] as [number, number, number],
};

describe('SkyMoon', () => {
  it('is hidden until placed, and asks for a drawing when its map arrives', () => {
    const { made, invalidate } = moon();
    expect(made.mesh.visible).toBe(false);
    loaded.at(-1)?.();
    expect(invalidate).toHaveBeenCalled();
  });

  it('stands overhead at its size, lit from the side, and says so', () => {
    const { made, dataset } = moon();
    const overhead: [number, number, number] = [0, 0, 384_400];
    made.place({ ...moment, moonJ2000: overhead, moonHere: overhead });
    expect(made.mesh.visible).toBe(true);
    expect(made.mesh.position.y).toBeCloseTo(70);
    expect(made.angularRadius).toBeCloseTo(0.259, 2);
    expect(Number(dataset['moonAltitude'])).toBeCloseTo(90, 1);
    expect(Number(dataset['moonPhase'])).toBeCloseTo(0.5, 2);
    expect(dataset['moonSunlight']).toBeDefined();
  });

  it('hides below the horizon, and with no Moon to place', () => {
    const { made } = moon();
    const below: [number, number, number] = [0, 0, -384_400];
    made.place({ ...moment, moonJ2000: below, moonHere: below });
    expect(made.mesh.visible).toBe(false);
    made.mesh.visible = true;
    made.place({ ...moment, moonJ2000: null, moonHere: null });
    expect(made.mesh.visible).toBe(false);
  });

  it('turns the Moon as it is, nodding: Meeus’s libration for 1992 April 12 (#1481)', () => {
    const jdTT = julianDayNumber(2_448_724.5);
    const at = createMoonEphemeris(data, Moon).position(jdTT);
    const { made } = moon();
    // Seen from Earth's centre, in J2000 (an identity horizon), as Meeus's example 53.a is.
    made.place({ ...moment, jdTT, moonJ2000: at, moonHere: at });
    // The point of the map facing us, from the mesh's axes: longitude 0 at +Z, north at +Y. From
    // the Moon's true direction: refraction lifts the disc but does not show another side.
    const toUs = new Vector3(...toScene(at)).negate().normalize();
    const [x, y, z] = toUs.applyQuaternion(made.mesh.quaternion.clone().invert()).toArray();
    const degrees = 180 / Math.PI;
    expect(Math.atan2(x, z) * degrees).toBeCloseTo(-1.206, 1);
    expect(Math.asin(y) * degrees).toBeCloseTo(4.194, 1);
  });

  it('faces us, north up, beyond ten thousand years', () => {
    const { made } = moon();
    const ahead: Vec3 = [0, 0, 384_400];
    made.place({
      ...moment,
      jdTT: julianDayNumber(2_451_545 + 101 * 36_525),
      moonJ2000: ahead,
      moonHere: ahead,
    });
    const toUs = made.mesh.position.clone().negate().normalize();
    const [x, , z] = toUs.applyQuaternion(made.mesh.quaternion.clone().invert()).toArray();
    expect(x).toBeCloseTo(0, 6);
    expect(z).toBeCloseTo(1, 6);
  });
});
