import { type Texture, Vector3 } from 'three';
import type * as Three from 'three';
import { describe, expect, it, vi } from 'vitest';
import data from 'astronomia/data/elpMppDe';
import { Moon } from 'astronomia/elp';
import { IDENTITY, type Matrix3, type Vector3 as Vec3 } from '../astro/matrix';
import { createMoonEphemeris } from '../astro/moon';
import { julianDayNumber } from '../time/julianDay';
import { projectionUniforms } from '../test/fakes';
import { SkyMoon } from './skyMoon';

/** Where on the map (degrees) faces us: longitude 0 at the mesh's +Z, north at its +Y. */
function facingUs(made: SkyMoon, toUs?: Vector3): { lon: number; lat: number } {
  const direction = toUs ?? made.mesh.position.clone().negate().normalize();
  const [x, y, z] = direction.applyQuaternion(made.mesh.quaternion.clone().invert()).toArray();
  return { lon: (Math.atan2(x, z) * 180) / Math.PI, lat: (Math.asin(y) * 180) / Math.PI };
}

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
    const { lon, lat } = facingUs(made);
    expect(lon).toBeCloseTo(-1.206, 1);
    expect(lat).toBeCloseTo(4.194, 1);
  });

  it('shows the same side low down, where refraction lifts the disc (#1481)', () => {
    const jdTT = julianDayNumber(2_448_724.5);
    const at = createMoonEphemeris(data, Moon).position(jdTT);
    // A horizon whose east, north and up put the Moon a quarter of a degree up, where the air
    // lifts it about half a degree.
    const d = new Vector3(...at).normalize();
    const east = new Vector3().crossVectors(d, new Vector3(0, 0, 1)).normalize();
    const b = new Vector3().crossVectors(east, d);
    const lift = 0.25 * (Math.PI / 180);
    const north = d.clone().multiplyScalar(Math.cos(lift)).addScaledVector(b, -Math.sin(lift));
    const up = d.clone().multiplyScalar(Math.sin(lift)).addScaledVector(b, Math.cos(lift));
    const tilt: Matrix3 = [east.toArray(), north.toArray(), up.toArray()];
    const { made } = moon();
    made.place({ ...moment, jdTT, horizon: tilt, moonJ2000: at, moonHere: at });
    // Now the true direction and the drawn one part by refraction: from the drawn disc, as seen.
    const { lon, lat } = facingUs(made, made.mesh.position.clone().negate().normalize());
    expect(lon).toBeCloseTo(-1.206, 1);
    expect(lat).toBeCloseTo(4.194, 1);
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
