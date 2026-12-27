import { describe, expect, it } from 'vitest';

import { absoluteMagnitude, type NearbyStars } from '../../data/nearbyStars';
import { starColor } from '../../sky/starColor';
import {
  crowding,
  deepColour,
  lightBlend,
  lightSize,
  modelBlend,
  roominess,
  starLight,
} from './starLight';

/** How far a colour is from grey: its largest channel less its smallest. */
const chroma = (colour: readonly number[]) => Math.max(...colour) - Math.min(...colour);

describe('a star’s colour from its B−V index', () => {
  it('is blue for a hot star, near white for one like the Sun, and red for a cool one', () => {
    // Spica-like, the Sun (B−V 0.65) and a red dwarf like Barnard's star.
    const [hot, sun, cool] = [deepColour(-0.23), deepColour(0.65), deepColour(1.57)];
    expect(hot[2]).toBe(1);
    expect(hot[0]).toBeLessThan(0.6);
    expect(Math.min(...sun)).toBeGreaterThan(0.75);
    expect(cool[0]).toBe(1);
    expect(cool[2]).toBeLessThan(0.4);
    expect(cool[1]).toBeLessThan(0.6);
  });

  it('is deeper than the pale colour the sky from Earth keeps, hue for hue', () => {
    for (const bv of [-0.2, 0, 1, 1.5]) {
      expect(chroma(deepColour(bv))).toBeGreaterThan(1.5 * chroma(starColor(bv)));
    }
    // Sirius (B−V 0.01) and Arcturus (1.24) can be told apart at a glance.
    const [sirius, arcturus] = [deepColour(0.01), deepColour(1.24)];
    expect(sirius[2] - sirius[0]).toBeGreaterThan(0.3);
    expect(arcturus[0] - arcturus[2]).toBeGreaterThan(0.5);
  });

  it('is white where the index was not measured, and stays in range past the ends', () => {
    expect(deepColour(null)).toEqual([1, 1, 1]);
    expect(deepColour(-3)).toEqual(deepColour(-0.4));
    expect(deepColour(9)).toEqual(deepColour(2));
    for (const channel of [...deepColour(-0.4), ...deepColour(2)]) {
      expect(channel).toBeGreaterThanOrEqual(0);
      expect(channel).toBeLessThanOrEqual(1);
    }
  });
});

describe('a star’s size from the light it gives off', () => {
  it('grows by half a pixel for each magnitude more light, from the Sun’s 3 px', () => {
    expect(lightSize(4.83)).toBeCloseTo(3);
    // Sirius, 1.42: some 23 times the Sun's light.
    expect(lightSize(1.42)).toBeCloseTo(4.705);
    expect(lightSize(3.83) - lightSize(4.83)).toBeCloseTo(0.5);
  });

  it('never shrinks to nothing nor grows to a disc that hides its neighbours', () => {
    expect(lightSize(15)).toBe(1.8);
    expect(lightSize(-9)).toBe(9);
  });

  it('is the same wherever the star is: from its magnitude at 10 parsecs alone', () => {
    // The same star seen from 10 and from 100 parsecs: 5 magnitudes fainter, the same light.
    const near = absoluteMagnitude(2, 100);
    const far = absoluteMagnitude(7, 10);
    expect(far).toBeCloseTo(near);
    expect(lightSize(far)).toBeCloseTo(lightSize(near));
  });
});

describe('the blend with distance', () => {
  it('leaves the sky as seen from here among the planets', () => {
    expect(lightBlend(0)).toBe(0);
    expect(lightBlend(1)).toBe(0);
  });

  it('passes smoothly to the stars’ own light by ten light-years, with no jump', () => {
    expect(lightBlend(10)).toBe(1);
    expect(lightBlend(20)).toBe(1);
    expect(lightBlend(1000)).toBe(1);
    let last = 0;
    for (let ly = 1; ly <= 10; ly += 0.25) {
      const now = lightBlend(ly);
      expect(now).toBeGreaterThanOrEqual(last);
      expect(now - last).toBeLessThan(0.1);
      last = now;
    }
  });

  it('gives way again where the Galaxy is seen whole, to the mark of them all (#2340)', () => {
    expect(lightBlend(1800)).toBe(1);
    expect(lightBlend(4600)).toBe(1);
    expect(lightBlend(10_000)).toBeLessThan(1);
    expect(lightBlend(10_000)).toBeGreaterThan(0);
    expect(lightBlend(12_000)).toBe(0);
    expect(lightBlend(250_000)).toBe(0);
    // What the stars lose the mark gains: together they are always whole.
    for (const ly of [4600, 7000, 10_000, 12_000])
      expect(lightBlend(ly) + modelBlend(ly)).toBeCloseTo(1, 12);
  });

  it('draws the few nearest stars larger, and thousands as dust', () => {
    expect(roominess(0)).toBe(1);
    expect(roominess(15)).toBe(1);
    expect(roominess(20)).toBeGreaterThan(0.8);
    expect(roominess(150)).toBe(0);
    expect(crowding(0)).toBe(0);
    expect(crowding(100)).toBe(0);
    expect(crowding(1000)).toBeGreaterThan(0.8);
    expect(crowding(1500)).toBe(1);
    expect(crowding(1e6)).toBe(1);
  });
});

describe('the stars’ light, for the shader', () => {
  it('gives each star of the file its colour and its size, in order', () => {
    const rows: NearbyStars['stars'] = [
      // Sirius, and a star whose colour was not measured.
      [101.287, -16.716, 379.21, -1.44, 0.01],
      [10, 10, 100, 9, null],
    ];
    const { deep, light } = starLight(rows);
    expect(deep).toHaveLength(6);
    expect([...deep.slice(0, 3)]).toEqual([...new Float32Array(deepColour(0.01))]);
    expect([...deep.slice(3)]).toEqual([1, 1, 1]);
    expect(light[0]).toBeCloseTo(lightSize(absoluteMagnitude(-1.44, 379.21)));
    expect(light[1]).toBeCloseTo(lightSize(9));
  });
});
