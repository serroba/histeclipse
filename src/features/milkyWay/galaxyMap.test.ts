import { describe, expect, it } from 'vitest';

import { ARMS, R0_KPC } from '../../astro/milkyWay';
import { armText, galaxyMap, MAP_SIZE, onMap, sunText } from './galaxyMap';

describe('the Milky Way as the panel draws it', () => {
  it('puts the centre in the middle and the Sun straight below it', () => {
    const map = galaxyMap();
    expect(map.centre).toEqual([MAP_SIZE / 2, MAP_SIZE / 2]);
    expect(map.sun[0]).toBeCloseTo(MAP_SIZE / 2);
    expect(map.sun[1]).toBeGreaterThan(MAP_SIZE / 2);
    expect(map.sun[1] - MAP_SIZE / 2).toBeCloseTo((R0_KPC * MAP_SIZE) / 2 / 14);
  });

  it('turns the Galaxy half round, still seen from its north pole: the way it turns is to the left of the Sun', () => {
    // +x in the Galaxy's frame is the way it turns at the Sun (longitude 90°).
    const ahead = onMap([1, R0_KPC]);
    expect(ahead[0]).toBeLessThan(MAP_SIZE / 2);
  });

  it('draws every arm, solid where measured and dashed only where it is carried on', () => {
    const map = galaxyMap();
    expect(map.arms.map(({ id }) => id)).toEqual(ARMS.map(({ id }) => id));
    for (const arm of map.arms) {
      expect(arm.measured, arm.id).toMatch(/^M[\d.-]+ [\d.-]+( L[\d.-]+ [\d.-]+)+$/);
      expect(arm.band.endsWith(' Z'), arm.id).toBe(true);
      const carried = ARMS.find(({ id }) => id === arm.id)?.tangency !== undefined;
      expect(arm.extended !== null, arm.id).toBe(carried);
    }
  });

  it('keeps everything in the box', () => {
    const map = galaxyMap();
    const numbers = map.arms
      .flatMap((arm) => [arm.band, arm.measured, arm.extended ?? ''])
      .join(' ')
      .match(/-?\d+(\.\d+)?/g)
      ?.map(Number);
    for (const n of numbers ?? []) {
      expect(n).toBeGreaterThanOrEqual(0);
      expect(n).toBeLessThanOrEqual(MAP_SIZE);
    }
    expect(map.rings.map(({ text }) => text)).toEqual(['20,000 light-years', '40,000 light-years']);
  });

  it('says where the Sun is in light-years, and how long it takes to go round', () => {
    expect(sunText()).toBe(
      'The Sun: 26,600 light-years from the centre, 18 ± 19 above the midplane, going round at 247 km/s: once in about 203 million years.',
    );
  });

  it('says of an arm picked how far its shape is measured', () => {
    expect(armText({ name: 'Local arm', extended: null })).toBe(
      'Local arm: traced by the parallaxes of young stars.',
    );
    expect(armText({ name: 'Norma arm', extended: 'M0 0' })).toMatch(/carried on \(dashed\)/);
  });
});
