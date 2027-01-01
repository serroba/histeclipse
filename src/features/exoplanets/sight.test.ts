import { describe, expect, it } from 'vitest';

import { SUN_RADIUS_KM } from '../../astro/stellarSize';
import { hostSolution } from '../../data/planetarySystems';
import { axis, systems, type Focus, type System } from './catalogue';
import { sightOf, type Sight } from './sight';

const AU_KM = 149_597_870.7;
const WIDE = 1.6;
const PHONE = 0.8;

function named(name: string): System {
  const system = systems.find((each) => each.name === name);
  if (system === undefined) throw new Error(name);
  return system;
}
const planetOf = (system: System, name: string): Focus =>
  system.planets.find((planet) => planet.name === name) ?? null;
const see = (system: System, focus: Focus = null, linear = false, aspect = WIDE) =>
  sightOf({ system, focus, linear, outside: 'Nearby stars' }, aspect);
const labels = (sight: Sight) => sight.view.scale.stops.map(({ label }) => label);
/** How far off the camera really is at a stop, in AU. */
function auAt(sight: Sight, label: string): number {
  const stop = sight.view.scale.stops.find((each) => each.label === label);
  if (stop === undefined) throw new Error(label);
  return sight.view.kilometres(stop.distance) / AU_KM;
}

describe('how far off a planetary system is seen from', () => {
  const near = named('HD 10180');

  it('names the star, its planets and the way out, nearest first', () => {
    expect(labels(see(near))).toEqual(['HD 10180', 'c', 'd', 'e', 'f', 'g', 'h', 'Nearby stars']);
    expect(labels(see(near, 'star'))).toEqual(['HD 10180', 'Its planets']);
    expect(labels(see(near, planetOf(near, 'HD 10180 c')))).toEqual(['HD 10180 c', 'Its system']);
  });

  it('says the true distance of an orbit that fills the view, drawn closer together or to scale', () => {
    // Given planet g, 1.427 AU from its star; a circle fills the view from 3.65 of its radii
    for (const linear of [false, true]) {
      expect(auAt(see(near, null, linear), 'g')).toBeCloseTo(1.427 * 3.65, linear ? 1 : 0);
      expect(auAt(see(near, null, linear), 'c')).toBeCloseTo(0.06412 * 3.65, 6);
    }
    // To scale, twice as far on the screen is twice as far
    const { kilometres } = see(near, null, true).view;
    expect(kilometres(2) / kilometres(1)).toBeCloseTo(2, 9);
    expect(see(near).note).toContain('closer together');
    expect(see(near, null, true).note).toContain('to scale');
  });

  it('takes a lone planet’s orbit as drawn to scale, as it is', () => {
    const alone = systems.find(({ planets: [planet, more] }) => {
      return planet !== undefined && more === undefined && axis(planet) !== null;
    });
    if (alone === undefined) throw new Error('no lone planet');
    const { note, view } = see(alone);
    expect(note).toContain('to scale');
    expect(view.kilometres(2) / view.kilometres(1)).toBeCloseTo(2, 9);
  });

  it('stands farther back in a narrow window, and says so', () => {
    expect(auAt(see(near, null, false, PHONE), 'c')).toBeCloseTo((0.06412 * 3.65) / PHONE, 6);
  });

  it('measures a planet or a star by its own size', () => {
    const cancri = named('55 Cnc');
    const e = see(cancri, planetOf(cancri, '55 Cnc e'));
    // 0.1673 of Jupiter's radius: some 24,000 km across, nearly twice the Earth
    expect(e.view.kilometres(1)).toBeCloseTo(0.1672763 * 71_492, 3);
    expect(e.note).toContain('about 23,900 km across');
    expect(e.unknown).toBeUndefined();
    expect(see(near, 'star').view.kilometres(1)).toBeCloseTo(1.109 * SUN_RADIUS_KM, 0);
    // The same width as its panel gives
    expect(see(near, 'star').note).toContain('about 1,540,000 km across');
  });

  it('gives no distance where the catalogue has no size to work it out from', () => {
    expect(see(near, planetOf(near, 'HD 10180 c')).unknown).toBe('Size unknown');
    const pic = systems.find(({ planets }) => planets.some((planet) => axis(planet) === null));
    if (pic === undefined) throw new Error('every orbit known');
    expect(see(pic).unknown).toBe('Distance unknown');
    expect(see(pic).note).toContain('only an illustration');
  });

  it('keeps every stop of every system in order and in reach, and the camera out of the star', () => {
    for (const system of systems) {
      const radius = hostSolution(system).stellarRadius;
      for (const linear of [false, true]) {
        for (const aspect of [WIDE, PHONE / 2]) {
          const sight = see(system, null, linear, aspect);
          const { stops } = sight.view.scale;
          let last = sight.nearest;
          for (const { distance } of stops) {
            expect(distance, system.name).toBeGreaterThanOrEqual(last);
            last = distance;
          }
          expect(last).toBe(sight.limit);
          expect(sight.reach).toBeLessThan(sight.limit);
          if (radius !== undefined && sight.unknown === undefined) {
            const km = sight.view.kilometres(sight.nearest);
            expect(km, system.name).toBeGreaterThan(radius * SUN_RADIUS_KM);
          }
        }
      }
    }
  });
});

it('keeps the camera on a visited system out to its Sun and back, with the same inner distances', () => {
  const system = named('HD 10180');
  const subject = { system, focus: null, linear: false, outside: 'Sky' };
  const visit = sightOf(subject, PHONE),
    map = see(system, null, false, PHONE);
  expect(labels(visit).at(-1)).toBe('Nearby stars');
  expect(visit.lightYears?.(visit.reach)).toBe(0);
  expect(visit.view.kilometres(visit.reach)).toBe(map.view.kilometres(map.reach));
  expect(visit.lightYears?.(visit.limit)).toBeGreaterThan(
    (3.65 * 3261.563777) / system.parallax / PHONE,
  );
  expect(visit.view.scale.position(visit.limit)).toBe(1);
  expect(sightOf({ ...subject, focus: 'star' }, PHONE).lightYears).toBeUndefined();
  expect(map.lightYears).toBeUndefined();
  const solo = sightOf(
    { ...subject, system: { ...system, planets: [] }, focus: 'star', outside: 'Constellation' },
    PHONE,
  );
  expect(solo.unknown).toBe('Size unknown');
  expect(solo.view.kilometres(solo.reach)).toBe(0);
  expect(solo.view.kilometres(solo.limit)).toBeGreaterThan(solo.view.kilometres(solo.limit / 2));
  // Its light and colour give most stars a rough width, and so a distance.
  const sized = sightOf(
    {
      ...subject,
      system: { ...system, planets: [], modelRadius: 2.6 },
      focus: 'star',
      outside: 'Nearby stars',
    },
    PHONE,
  );
  expect(sized.unknown).toBeUndefined();
  expect(sized.view.kilometres(1)).toBeCloseTo(2.6 * 695_700, 0);
  expect(sized.note).toContain('3,600,000 km across. That width is a rough estimate');
});
