import data from 'astronomia/data/elpMppDe';
import { Moon } from 'astronomia/elp';
import { blendPose } from './cameraFlight';
import { describe, expect, it } from 'vitest';

import { apply, rotationZ, transpose, type Vector3 } from '../astro/matrix';
import { createMoonEphemeris } from '../astro/moon';
import { moonToJ2000 } from '../astro/moonOrientation';
import { julianDayNumber } from '../time/julianDay';
import { geoToVector } from './geo';
import {
  clearOf,
  hiddenBehind,
  apparentRadiusPixels,
  attachedPose,
  EARTH_MOON_FRAME,
  earthFromPose,
  EARTH_RADIUS_KM,
  EARTHRISE_HEIGHT_KM,
  earthrisePose,
  fromScene,
  mergeMarkers,
  mergeSeen,
  MOON_RADIUS_EARTH_RADII,
  sceneFromKm,
  sceneRotation,
  standingPose,
  sunPastEarth,
  STANDING_FOV_DEGREES,
  type CameraPose,
  toScene,
} from './spaceFrame';

describe('scene axes', () => {
  it('map the pole to +Y and 90° east to −Z, like the globe', () => {
    // Earth-fixed (x, y, z): the North Pole and 90° E.
    for (const [equatorial, place] of [
      [[0, 0, 1], { latitude: 90, longitude: 0 }],
      [[0, 1, 0], { latitude: 0, longitude: 90 }],
    ] as const) {
      const expected = geoToVector(place);
      toScene(equatorial).forEach((value, axis) => {
        expect(value).toBeCloseTo(expected[axis] ?? Number.NaN, 12);
      });
    }
  });

  it('round-trip', () => {
    expect(fromScene(toScene([1, 2, 3]))).toEqual([1, 2, 3]);
  });

  it('carry rotations into scene axes consistently', () => {
    const rotation = rotationZ(0.7);
    const v: Vector3 = [0.3, -0.5, 0.8];
    const viaEquatorial = toScene(apply(rotation, v));
    const viaScene = apply(sceneRotation(rotation), toScene(v));
    viaScene.forEach((value, axis) => {
      expect(value).toBeCloseTo(viaEquatorial[axis] ?? Number.NaN, 12);
    });
  });

  it('convert kilometres to Earth radii', () => {
    expect(sceneFromKm([6378.137, 0, 0])).toEqual([1, 0, -0]);
  });
});

describe('apparentRadiusPixels', () => {
  const view = { verticalFovDegrees: 40, viewportHeight: 900 };

  it('fills about half the height for a body seen from 1/tan(20°) radii away', () => {
    const distance = 1 / Math.tan((20 * Math.PI) / 180);
    expect(apparentRadiusPixels({ ...view, radius: 1, distance })).toBeCloseTo(450, 9);
  });

  it('is far below a pixel for Earth seen from beyond the Sun', () => {
    expect(apparentRadiusPixels({ ...view, radius: 1, distance: 50_000 })).toBeLessThan(0.03);
  });
});

describe('mergeMarkers', () => {
  it('keeps markers that are apart', () => {
    const labels = mergeMarkers(
      [
        { name: 'Earth', x: 0, y: 0 },
        { name: 'Moon', x: 100, y: 0 },
      ],
      40,
    );
    expect([...labels]).toEqual([
      ['Earth', 'Earth'],
      ['Moon', 'Moon'],
    ]);
  });

  it('names a group by the Sun alone from among the stars, the others still on their own', () => {
    const labels = mergeMarkers(
      [
        { name: 'Sun', x: 0, y: 0 },
        { name: 'Earth', x: 1, y: 0 },
        { name: 'Moon', x: 1, y: 1 },
        { name: 'Voyager', x: 200, y: 0 },
      ],
      40,
      'Sun',
    );
    expect([...labels]).toEqual([
      ['Earth', null],
      ['Moon', null],
      ['Sun', 'Sun'],
      ['Voyager', 'Voyager'],
    ]);
  });

  it('folds close markers into the first one', () => {
    const labels = mergeMarkers(
      [
        { name: 'Earth', x: 0, y: 0 },
        { name: 'Moon', x: 10, y: 5 },
        { name: 'Sun', x: -3, y: 20 },
      ],
      40,
    );
    expect(labels.get('Earth')).toBe('Earth, Moon and Sun');
    expect(labels.get('Moon')).toBeNull();
    expect(labels.get('Sun')).toBeNull();
  });

  it('names a pair with "and"', () => {
    const labels = mergeMarkers(
      [
        { name: 'Moon', x: 0, y: 0 },
        { name: 'Sun', x: 1, y: 1 },
      ],
      40,
    );
    expect(labels.get('Moon')).toBe('Moon and Sun');
  });

  it('is empty without markers', () => {
    expect(mergeMarkers([], 40).size).toBe(0);
    // From far above the Sun, six at one spot: three named, the rest counted (#980).
    const six = ['Earth', 'Moon', 'Sun', 'Mercury', 'Venus', 'Mars'].map((name) => ({
      name,
      x: 100,
      y: 100,
    }));
    expect(mergeMarkers(six, 40).get('Earth')).toBe('Earth, Moon, Sun and 3 more');
    expect(mergeMarkers(six.slice(0, 4), 40).get('Earth')).toBe('Earth, Moon, Sun and Mercury');
  });
});

describe('earthFromPose', () => {
  it('stands on the side of Mars facing Earth, looking at Earth', () => {
    // Mars 1 AU out along +x, 0.53 Earth radii across.
    const au = 23_455;
    const pose = earthFromPose([au, 0, 0], 0.53);
    expect(pose.target).toEqual([0, 0, 0]);
    expect(pose.eye[0]).toBeCloseTo(au - 0.53 * 1.05, 6);
    expect(pose.eye[1]).toBe(0);
  });

  it('frames Earth and the Moon’s orbit together, like a telescope', () => {
    const au = 23_455;
    const pose = earthFromPose([0, au * 4, 0], 11.2);
    // The frame's radius fills 40% of the narrower side.
    const half = (pose.fovDegrees * 0.4 * Math.PI) / 360;
    expect(Math.sin(half) * (au * 4 - 11.2 * 1.05)).toBeCloseTo(EARTH_MOON_FRAME, 3);
    expect(pose.fovDegrees).toBeLessThan(0.25);
  });

  it('never asks for more than the whole sky, even close by', () => {
    const pose = earthFromPose([0, 0, 60], 0.27);
    expect(Number.isFinite(pose.fovDegrees)).toBe(true);
  });
});

describe('attachedPose', () => {
  const moon: Vector3 = [0, 0, 60];

  it('stands on Earth facing the Moon, framing it', () => {
    const pose = attachedPose('moon-from-earth', moon);
    expect(pose.eye).toEqual([0, 0, 1.05]);
    expect(pose.target).toEqual(moon);
    // The Moon spans about 0.53° from 59 Earth radii, so 40% of the view is about 1.3°.
    expect(pose.fovDegrees).toBeCloseTo(1.32, 2);
  });

  it('stands on the line of sight from a place that sees the Moon', () => {
    // A place 60° from the point under the Moon, which is 60 Earth radii up +z.
    const observer: Vector3 = [Math.sin(Math.PI / 3), 0, Math.cos(Math.PI / 3)];
    const pose = attachedPose('moon-from-earth', moon, observer);
    expect(Math.hypot(...pose.eye)).toBeCloseTo(1.05, 12);
    // The same direction to the Moon as from the place itself.
    const direction = (from: Vector3) => {
      const d = moon.map((value, index) => value - (from[index] ?? 0));
      const length = Math.hypot(...d);
      return d.map((value) => value / length);
    };
    const fromEye = direction(pose.eye);
    direction(observer).forEach((value, index) => {
      expect(fromEye[index]).toBeCloseTo(value, 12);
    });
  });

  it('stands under the Moon when it is below the place’s horizon', () => {
    const pose = attachedPose('moon-from-earth', moon, [0, 0, -1]);
    expect(pose.eye).toEqual([0, 0, 1.05]);
  });

  it('stands on the Moon facing Earth, framing it', () => {
    const pose = attachedPose('earth-from-moon', moon);
    expect(pose.eye[2]).toBeCloseTo(60 - 1.05 * MOON_RADIUS_EARTH_RADII, 12);
    expect(pose.target).toEqual([0, 0, 0]);
    // Earth spans 1.92° from the Moon, 3.6 times the Moon’s 0.53° seen from Earth.
    expect(pose.fovDegrees).toBeCloseTo(4.8, 2);
  });
});

describe('blendPose', () => {
  const from = { eye: [4, 0, 0] as Vector3, target: [0, 0, 0] as Vector3, fovDegrees: 40 };
  const to = { eye: [0, 0, 64] as Vector3, target: [0, 0, 60] as Vector3, fovDegrees: 2.5 };

  it('starts and ends at the poses', () => {
    expect(blendPose(from, to, 0)).toEqual(from);
    const end = blendPose(from, to, 1);
    end.eye.forEach((value, axis) => {
      expect(value).toBeCloseTo(to.eye[axis] ?? Number.NaN, 9);
    });
    expect(end.fovDegrees).toBeCloseTo(2.5, 9);
  });

  it('halfway, is at the geometric mean distance and lens, a quarter turn halved', () => {
    const mid = blendPose(from, to, 0.5);
    expect(Math.hypot(...mid.eye)).toBeCloseTo(16, 9);
    expect(mid.fovDegrees).toBeCloseTo(10, 9);
    expect(Math.atan2(mid.eye[2], mid.eye[0])).toBeCloseTo(Math.PI / 4, 9);
    expect(mid.target).toEqual([0, 0, 30]);
  });

  it('copes with eyes in the same direction', () => {
    const near = { ...from, eye: [2, 0, 0] as Vector3 };
    expect(blendPose(near, from, 0.5).eye[0]).toBeCloseTo(Math.SQRT2 * 2, 9);
  });
});

describe('bodies hidden behind others', () => {
  it('are those whose centre a nearer disc covers', () => {
    const hidden = hiddenBehind(
      [
        { name: 'Jupiter', x: 100, y: 100, distance: 50, radius: 200 },
        { name: 'Saturn', x: 150, y: 120, distance: 400_000, radius: 0.5 },
        { name: 'Sun', x: 900, y: 100, distance: 300_000, radius: 4 },
        { name: 'Mars', x: 110, y: 100, distance: 10, radius: 0.1 },
        // Behind the Sun's dot, but the dot is too small to hide anything.
        { name: 'Venus', x: 901, y: 101, distance: 400_000, radius: 0.2 },
      ],
      10,
    );
    expect([...hidden]).toEqual(['Saturn']);
  });
});

describe('boxes kept clear on screen', () => {
  const box = { x: 10, y: 10, w: 20, h: 10 };
  it('is clear of nothing placed, and of boxes beside, above or below', () => {
    expect(clearOf(box, [])).toBe(true);
    expect(clearOf(box, [{ x: 31, y: 10, w: 5, h: 5 }])).toBe(true);
    expect(clearOf(box, [{ x: 0, y: 0, w: 9, h: 40 }])).toBe(true);
    expect(clearOf(box, [{ x: 10, y: 21, w: 20, h: 5 }])).toBe(true);
    expect(clearOf(box, [{ x: 10, y: 0, w: 20, h: 9 }])).toBe(true);
  });
  it('is not clear of a box it overlaps, or one it touches', () => {
    expect(clearOf(box, [{ x: 25, y: 15, w: 20, h: 10 }])).toBe(false);
    expect(clearOf(box, [{ x: 30, y: 10, w: 5, h: 5 }])).toBe(false);
  });
});

describe('earthrisePose (#1464)', () => {
  const moon: Vector3 = [0, 0, -60];
  const pole: Vector3 = [0, 1, 0];
  const pose = earthrisePose(moon, pole);
  const minus = (a: Vector3, b: Vector3): Vector3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const dot = (a: Vector3, b: Vector3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const unit = (a: Vector3): Vector3 => {
    const length = Math.hypot(...a);
    return [a[0] / length, a[1] / length, a[2] / length];
  };
  const up = pose.up ?? [0, 0, 0];
  const standing = MOON_RADIUS_EARTH_RADII + EARTHRISE_HEIGHT_KM / EARTH_RADIUS_KM;

  it('stands 110 km over the Moon, its way up straight up from the ground there', () => {
    const fromMoon = minus(pose.eye, moon);
    expect(Math.hypot(...fromMoon)).toBeCloseTo(standing, 12);
    unit(fromMoon).forEach((value, index) => {
      expect(up[index]).toBeCloseTo(value, 12);
    });
  });

  it('stands east of the point under Earth, past the edge of the near side', () => {
    const toEarth = unit(minus([0, 0, 0], moon));
    // East at the point under Earth is the pole across it: +X here.
    const round = Math.acos(dot(unit(minus(pose.eye, moon)), toEarth));
    expect(pose.eye[0]).toBeGreaterThan(0);
    expect(round * (180 / Math.PI)).toBeCloseTo(107.9, 0);
  });

  it('has Earth over the horizon, its lower edge clear of it by half its width', () => {
    const toEarth = unit(minus([0, 0, 0], pose.eye));
    const elevation = Math.asin(dot(toEarth, up));
    const dip = Math.acos(MOON_RADIUS_EARTH_RADII / standing);
    const earthRadius = Math.asin(1 / Math.hypot(...pose.eye));
    const aboveHorizon = elevation + dip;
    expect(aboveHorizon).toBeCloseTo(2 * earthRadius, 9);
    expect(aboveHorizon - earthRadius).toBeGreaterThan(0);
  });

  it('frames Earth and the horizon a third of the view each, a narrow lens', () => {
    const earthRadius = Math.asin(1 / Math.hypot(...pose.eye));
    expect(pose.fovDegrees).toBeCloseTo((6 * earthRadius * 180) / Math.PI, 9);
    expect(pose.fovDegrees).toBeGreaterThan(5);
    expect(pose.fovDegrees).toBeLessThan(6.5);
    // It looks a little below Earth: halfway to the horizon.
    const look = unit(minus(pose.target, pose.eye));
    const toEarth = unit(minus([0, 0, 0], pose.eye));
    expect(Math.acos(dot(look, toEarth))).toBeCloseTo(earthRadius, 9);
    expect(dot(look, up)).toBeLessThan(dot(toEarth, up));
  });

  it('turns its way up smoothly when blended with a pose that has none', () => {
    const plain = { eye: [0, 0, 3] as Vector3, target: [0, 0, 0] as Vector3, fovDegrees: 40 };
    expect(blendPose(plain, pose, 0).up).toEqual([0, 1, 0]);
    blendPose(plain, pose, 1).up?.forEach((value, index) => {
      expect(value).toBeCloseTo(up[index] ?? Number.NaN, 12);
    });
    expect(blendPose(plain, plain, 0.5).up).toBeUndefined();
  });
});

describe('Earthrise as the Moon nods (#1465)', () => {
  it('stands where the Apollo 8 note says, at the photograph’s moment', () => {
    const jdTT = julianDayNumber(2_440_215.5 + (16 + 39 / 60 + 40 / 3600) / 24 + 39 / 86_400);
    const km = createMoonEphemeris(data, Moon).position(jdTT);
    const moon = km.map((value) => value / EARTH_RADIUS_KM) as unknown as Vector3;
    const turn = moonToJ2000(jdTT);
    if (turn === null) throw new Error('out of reach');
    const { eye } = earthrisePose(moon, apply(turn, [0, 0, 1]));
    const [x, y, z] = apply(transpose(turn), [
      eye[0] - moon[0],
      eye[1] - moon[1],
      eye[2] - moon[2],
    ]);
    const degrees = (radians: number): number => (radians * 180) / Math.PI;
    expect(degrees(Math.atan2(y, x))).toBeCloseTo(115.6, 1);
    expect(degrees(Math.atan2(z, Math.hypot(x, y)))).toBeCloseTo(-0.4, 1);
  });
});

describe('standingPose (#1465)', () => {
  const moon: Vector3 = [0, 0, -60];
  const minus = (a: Vector3, b: Vector3): Vector3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const unit = (a: Vector3): Vector3 => {
    const length = Math.hypot(...a);
    return [a[0] / length, a[1] / length, a[2] / length];
  };
  const dot = (a: Vector3, b: Vector3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const degrees = (radians: number): number => (radians * 180) / Math.PI;
  /** The way up at a place `from` degrees round from the point under Earth, toward +X. */
  const upAt = (from: number): Vector3 => {
    const angle = (from * Math.PI) / 180;
    return [Math.sin(angle), 0, Math.cos(angle)];
  };
  /** How high a direction stands over the level at a pose, degrees. */
  const height = (pose: CameraPose, direction: Vector3): number =>
    degrees(Math.asin(dot(unit(direction), pose.up ?? [0, 0, 0])));

  it('stands at the eyes, its way up the ground’s, looking Earth’s way', () => {
    const up = upAt(88);
    const pose = standingPose(moon, up, MOON_RADIUS_EARTH_RADII);
    expect(Math.hypot(...minus(pose.eye, moon))).toBeCloseTo(MOON_RADIUS_EARTH_RADII, 12);
    expect(pose.up).toEqual(up);
    // Looking the way Earth is: the place, Earth and the look all lie in the plane y = 0.
    const look = unit(minus(pose.target, pose.eye));
    expect(look[1]).toBeCloseTo(0, 12);
    expect(dot(look, unit(minus([0, 0, 0], pose.eye)))).toBeGreaterThan(0.99);
  });

  it('frames Earth just up with the horizon low, at the narrowest lens', () => {
    const pose = standingPose(moon, upAt(88), MOON_RADIUS_EARTH_RADII);
    const toEarth = minus([0, 0, 0], pose.eye);
    // 2° round from the edge, less the quarter degree the Moon's radius lowers Earth by.
    expect(height(pose, toEarth)).toBeCloseTo(1.74, 2);
    expect(pose.fovDegrees).toBe(STANDING_FOV_DEGREES);
    // The horizon a third of the way up the view, Earth within it.
    expect(height(pose, minus(pose.target, pose.eye))).toBeCloseTo(STANDING_FOV_DEGREES / 6, 6);
  });

  it('widens the lens as Earth climbs, keeping both it and the horizon in view', () => {
    const pose = standingPose(moon, upAt(70), MOON_RADIUS_EARTH_RADII);
    const toEarth = minus([0, 0, 0], pose.eye);
    const earth = height(pose, toEarth);
    expect(earth).toBeCloseTo(20, 0);
    expect(pose.fovDegrees).toBeGreaterThan(earth + 1);
    const look = height(pose, minus(pose.target, pose.eye));
    expect(look - pose.fovDegrees / 2).toBeLessThan(0);
    expect(earth + 1 - look).toBeLessThan(pose.fovDegrees / 2);
  });

  it('with Earth set, keeps its way and the horizon a third of the way up', () => {
    const pose = standingPose(moon, upAt(95), MOON_RADIUS_EARTH_RADII);
    expect(height(pose, minus([0, 0, 0], pose.eye))).toBeLessThan(-4);
    expect(pose.fovDegrees).toBe(STANDING_FOV_DEGREES);
    expect(height(pose, minus(pose.target, pose.eye))).toBeCloseTo(STANDING_FOV_DEGREES / 6, 6);
  });
});

describe('sunPastEarth (#1466)', () => {
  const sun: Vector3 = [23_500, 0, 0];
  it('sees the whole Sun from the day side, none from the Moon deep in Earth’s shadow', () => {
    expect(sunPastEarth([60, 0, 0], sun)).toBe(1);
    expect(sunPastEarth([-60, 0, 0], sun)).toBe(0);
  });

  it('sees part of it from the penumbra, the Sun half behind Earth’s edge', () => {
    // From 60 Earth radii, Earth's edge is 0.95° off the line; the Sun's radius 0.27°.
    const edge = 60 * Math.tan(Math.asin(1 / 60));
    const part = sunPastEarth([-60, edge * (1 + 1 / 60), 0], sun);
    expect(part).toBeGreaterThan(0.3);
    expect(part).toBeLessThan(0.7);
  });
});

it('glides logarithmically around a distant destination in both directions', () => {
  const far = { eye: [0, 3e14, 0] as Vector3, target: [0, 0, 0] as Vector3, fovDegrees: 40 };
  const close = { eye: [4e13, 1e8, 0] as Vector3, target: [4e13, 0, 0] as Vector3, fovDegrees: 40 };
  const halfway = blendPose(far, close, 0.5);
  const [x, y, z] = halfway.eye;
  expect(Math.hypot(x - 4e13, y, z) / Math.sqrt(Math.hypot(4e13, 3e14) * 1e8)).toBeCloseTo(1, 9);
  expect(blendPose(close, far, 0.5).eye[0] / x).toBeCloseTo(1, 9);
});

describe('mergeSeen (#2335)', () => {
  const markers = [
    { name: 'Earth', x: 100, y: 100 },
    { name: 'Moon', x: 101, y: 100 },
    { name: 'Sun', x: 102, y: 100 },
    { name: 'Mars', x: 400, y: 100 },
  ];

  it('lists what shares a point from inside the Solar System, less what is behind', () => {
    const labels = mergeSeen(markers, new Set(['Moon']), 40, 1e5);
    expect(labels.get('Earth')).toBe('Earth and Sun');
    expect(labels.has('Moon')).toBe(false);
    expect(labels.get('Mars')).toBe('Mars');
  });

  it('names the point the Sun from among the stars', () => {
    const labels = mergeSeen(markers, new Set(), 40, 2e9);
    expect(labels.get('Sun')).toBe('Sun');
    expect(labels.get('Earth')).toBeNull();
  });
});
