import { describe, expect, it } from 'vitest';

import { nebulae } from './catalogue';
import { distance } from './focus';
import { FARTHEST, lightYearsPerUnit, NEAREST, nebulaScale } from './ruler';

const units = Object.fromEntries(nebulae.map((item) => [item.id, lightYearsPerUnit(item)]));

describe('how far off a nebula is', () => {
  it('has each model at its true size', () => {
    // The tallest Pillar, about 0.8 of a unit: four or five light-years.
    expect((units['pillars'] ?? 0) * 0.8).toBeCloseTo(4.6, 1);
    // Gum 31's bubble, 0.66 of a unit in radius: inside the hydrogen shell 65 light-years across.
    expect((units['carina'] ?? 0) * 0.66 * 2).toBeCloseTo(35, 0);
    expect(units['lagoon']).toBeCloseTo(1.84, 2);
    // The jet reaches from −0.92 to 0.97 of a unit: half a light-year.
    expect((units['hh47'] ?? 0) * 1.89).toBeCloseTo(0.49, 2);
  });

  it('names a close look and the whole, in order and within reach', () => {
    for (const { id } of nebulae) {
      const { stops, position } = nebulaScale(id);
      expect(stops.map((stop) => stop.distance)).toEqual([1, distance]);
      expect(position(NEAREST)).toBe(0);
      expect(position(FARTHEST)).toBe(1);
    }
  });
});
