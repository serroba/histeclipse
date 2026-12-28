import { describe, expect, it } from 'vitest';

import { SCALES, scaleAt } from '../astro/distanceScale';
import { HORIZON } from '../astro/expansion';
import { BODY_RADIUS } from '../globe/bodyRadius';
import {
  CAMERA_DISTANCE_RANGE,
  defaultViewState,
  nearestDistance,
  BODIES,
  type Body,
} from '../state/viewState';
import {
  bodyTrack,
  distanceAt,
  distanceMeaning,
  distanceText,
  railPosition,
  railScale,
  snappedDistance,
  stopsFor,
} from './railScale';
import { railView } from './railView';

/** The rail for `body` on a device that takes on Earth's tiles. */
const rail = (body: Body): ReturnType<typeof railScale> =>
  railScale(body, nearestDistance(body, true));
const earth = rail('earth');

describe('the zoom rail', () => {
  it('runs from the nearest the camera goes to the farthest, by the logarithm in three stretches', () => {
    expect(railPosition(CAMERA_DISTANCE_RANGE.min, earth)).toBe(0);
    expect(railPosition(CAMERA_DISTANCE_RANGE.max, earth)).toBe(1);
    // The joins at the Solar System's edge and our Galaxy, with each midpoint
    // the geometric mean of the distances either side.
    expect(railPosition(earth.solar, earth)).toBeCloseTo(0.5);
    expect(railPosition(earth.galaxy, earth)).toBeCloseTo(0.58);
    expect(railPosition(Math.sqrt(earth.near * earth.solar), earth)).toBeCloseTo(0.25);
    expect(railPosition(Math.sqrt(earth.solar * earth.galaxy), earth)).toBeCloseTo(0.54);
    expect(railPosition(Math.sqrt(earth.galaxy * earth.far), earth)).toBeCloseTo(0.79);
    // Beyond the ends, it stays at the ends.
    expect(railPosition(0.5, earth)).toBe(0);
    expect(railPosition(3e20, earth)).toBe(1);
  });

  it('finds the distance at a place on the rail, the other way round', () => {
    for (const distance of [
      2, 60, 1000, 100_000, 1e9, 1e13, 3.6e14, 1.6e16, 3.3e17, 3.3e19, 1e20,
    ]) {
      expect(distanceAt(railPosition(distance, earth), earth) / distance).toBeCloseTo(1, 9);
    }
    expect(distanceAt(1, earth)).toBe(CAMERA_DISTANCE_RANGE.max);
    expect(distanceAt(-1, earth)).toBeCloseTo(CAMERA_DISTANCE_RANGE.min);
  });

  it('reaches as far round each body as the camera does, in that body’s radii', () => {
    // The scene caps the camera at 2.6 × 10²⁰ Earth radii, whatever the body.
    const sun = rail('sun');
    expect((sun.far * sun.radiusKm) / (earth.far * earth.radiusKm)).toBeCloseTo(1, 12);
    // A body smaller than Earth reaches as many of its own radii.
    expect(rail('moon').far).toBe(CAMERA_DISTANCE_RANGE.max);
  });

  it('comes down to about 50 km over Earth, and as near as before to the other bodies', () => {
    expect(earth.near).toBe(1.008);
    expect((earth.near - 1) * earth.radiusKm).toBeCloseTo(51, 0);
    for (const body of ['moon', 'sun', 'mars', 'jupiter', 'titan'] as const) {
      expect(rail(body).near).toBe(1.05);
    }
  });

  it('comes no nearer Earth than 1.05 radii, about 320 km, on graphics without its tiles', () => {
    const untiled = railScale('earth', nearestDistance('earth', false));
    expect(untiled.near).toBe(1.05);
    expect(railPosition(1.05, untiled)).toBe(0);
    expect(distanceAt(0, untiled)).toBeCloseTo(1.05);
    expect(nearestDistance('moon', false)).toBe(1.05);
  });

  it('gives each body the stops within reach, its own first', () => {
    const labels = (body: Body): string[] => stopsFor(rail(body)).map((stop) => stop.label);
    const far = [
      'Planets',
      'Saturn',
      'Kuiper belt',
      'Nearby stars',
      'Milky Way',
      'Local Group',
      'Virgo',
      'Cosmic web',
    ];
    expect(labels('earth')).toEqual(['Earth', 'Moon', ...far, 'Observable universe']);
    expect(labels('sun')).toEqual(['Sun', ...far, 'Observable universe']);
    // Smaller than Earth, these bodies stop short of the horizon view.
    expect(labels('moon')).toEqual(['Moon', 'With Earth', ...far]);
    expect(labels('mars')).toEqual(['Mars', ...far]);
    for (const body of ['earth', 'sun', 'moon', 'jupiter'] as const) {
      const distances = stopsFor(rail(body)).map((stop) => stop.distance);
      expect([...distances].sort((a, b) => a - b)).toEqual(distances);
    }
  });

  it('says how far, from the body in focus, in kilometres nearby and AU far out', () => {
    expect(distanceText(3, earth)).toBe('19,000 km from Earth');
    expect(distanceText(150, earth)).toBe('960,000 km from Earth');
    expect(distanceText(60_000, earth)).toBe('2.6 AU from Earth');
    expect(distanceText(300_000, earth)).toBe('13 AU from Earth');
    // The Kuiper belt's stop; past 10,000 AU, light-years: the Milky Way's stop, and the farthest.
    expect(distanceText(3_750_000, earth)).toBe('160 AU from Earth');
    expect(distanceText(10_000_000, earth)).toBe('426 AU from Earth');
    expect(distanceText(5e9, earth)).toBe('3.4 light-years from Earth');
    expect(distanceText(3.6e14, earth)).toBe('240,000 light-years from Earth');
    expect(distanceText(1.6e16, earth)).toBe('11 million light-years from Earth');
    expect(distanceText(3.3e17, earth)).toBe('220 million light-years from Earth');
    expect(distanceText(3.6e19, earth)).toBe('Camera 24 billion light-years from Earth');
  });

  it('distinguishes the camera distance from the diameter of the observable universe today', () => {
    const diameter = `Diameter ${(2 * HORIZON).toFixed(1)} billion light-years`;
    for (const scale of [earth, rail('sun')]) {
      const far = stopsFor(scale).at(-1);
      expect(far?.distance).toBe(scale.far);
      expect(distanceText(scale.far * (1 - Number.EPSILON), scale)).toBe(diameter);
    }
    expect(distanceMeaning(diameter)).toContain(`${HORIZON.toFixed(1)} billion light-years`);
    expect(distanceMeaning(distanceText(3.3e19, earth))).toContain('virtual camera');
    expect(distanceText(rail('moon').far, rail('moon'))).toContain('from the Moon');
  });

  it('explains the readout’s units on a tap: AU and light-years, not kilometres', () => {
    expect(distanceMeaning('426 AU from Earth')).toMatch(/^AU, an astronomical unit/);
    expect(distanceMeaning('3.4 light-years from Earth')).toMatch(/^A light-year/);
    expect(distanceMeaning('19,000 km from Earth')).toBeNull();
    expect(distanceText(3, rail('sun'))).toBe('2,100,000 km from the Sun');
    expect(distanceText(3, rail('mars'))).toBe('10,000 km from Mars');
  });

  it('settles on a stop when the slider comes near it, and goes between them otherwise', () => {
    for (const stop of stopsFor(earth)) {
      const at = railPosition(stop.distance, earth);
      expect(snappedDistance(Math.round(at * 1000) / 1000, bodyTrack(earth))).toBe(stop.distance);
    }
    expect(snappedDistance(0.25, bodyTrack(earth))).toBeCloseTo(distanceAt(0.25, earth));
    expect(snappedDistance(0.86, bodyTrack(earth))).toBe(distanceAt(0.86, earth));
  });
});

describe('the rail for the view', () => {
  const base = defaultViewState(new Date(Date.UTC(2024, 3, 8)));
  it('shows on the globe looked at freely, in the years, from the body in focus', () => {
    const free = { ...base, view: 'free' as const, focus: 'moon' as const };
    expect(railView(free, true)).toEqual({
      body: 'moon',
      distance: base.camera.distance,
      near: 1.05,
    });
    expect(railView({ ...free, mode: 'sky' }, true)).toBeNull();
    expect(railView({ ...free, view: 'moon-from-earth' }, true)).toBeNull();
    expect(railView({ ...free, ma: 66 }, true)).toBeNull();
    // On a craft its stops say nothing of a few metres (#796).
    expect(railView({ ...free, on: { kind: 'craft', id: 'd01093' } }, true)).toMatchObject({
      away: true,
    });
  });

  it('comes down as near over Earth as the device lets the camera', () => {
    const earth = { ...base, view: 'free' as const, focus: 'earth' as const };
    expect(railView(earth, true)?.near).toBe(1.008);
    expect(railView(earth, false)?.near).toBe(1.05);
  });
});

describe('the rail’s stops and the view’s scales (#1914)', () => {
  it('puts each of Earth’s stops well inside one scale', () => {
    const scales = stopsFor(earth).map((stop) => [stop.label, scaleAt(stop.distance, 1)]);
    expect(scales).toEqual([
      ['Earth', 'surface'],
      ['Moon', 'local'],
      ['Planets', 'solar'],
      ['Saturn', 'solar'],
      ['Kuiper belt', 'solar'],
      ['Nearby stars', 'galaxy'],
      ['Milky Way', 'galaxy'],
      ['Local Group', 'galaxy'],
      ['Virgo', 'galaxy'],
      ['Cosmic web', 'galaxy'],
      ['Observable universe', 'galaxy'],
    ]);
    // Away from a boundary: the scale before does not change a stop's.
    for (const stop of stopsFor(earth)) {
      for (const before of SCALES) {
        expect(scaleAt(stop.distance, 1, before), stop.label).toBe(scaleAt(stop.distance, 1));
      }
    }
  });

  it('starts every body’s rail close up and only goes outward', () => {
    for (const body of BODIES) {
      const radius = BODY_RADIUS[body];
      const order = stopsFor(rail(body)).map((stop) =>
        SCALES.indexOf(scaleAt(stop.distance, radius)),
      );
      expect(order[0], body).toBe(0);
      expect(order, body).toEqual([...order].sort((a, b) => a - b));
    }
  });
});

it('uses the full rail for an arm and names the reference point instead of Earth', () => {
  const scale = railScale('earth', 1.05, 'Local arm');
  expect(stopsFor(scale).map((stop) => stop.label)).toEqual(
    stopsFor(railScale('earth', 1.05)).map((stop) => stop.label),
  );
  expect(distanceText(1e13, scale)).toMatch(/light-years from Local arm/);
  expect(distanceAt(railPosition(1e14, scale), scale) / 1e14).toBeCloseTo(1, 9);
});
