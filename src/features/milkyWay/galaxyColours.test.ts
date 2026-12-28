import { describe, expect, it } from 'vitest';

import { MIXES, starColourIn } from './galaxyColours';

/** The blue light over the green of a B−V, against the Sun's. */
const blueness = (bv: number) => 10 ** (-0.4 * (bv - 0.65));

describe('the colours of the model’s stars', () => {
  it('add up to each disc’s own colour, as measured', () => {
    const whole = ({ main, giants }: (typeof MIXES)[keyof typeof MIXES]) =>
      0.65 - 2.5 * Math.log10(main.share * blueness(main.bv) + giants.share * blueness(giants.bv));
    // Their source's table 5 gives 0.53 and 0.89 for the light of the whole column.
    expect(whole(MIXES.thin)).toBeCloseTo(0.53, 1);
    expect(whole(MIXES.thick)).toBeCloseTo(0.89, 1);
    expect(MIXES.thin.main.bv).toBeLessThan(MIXES.thin.giants.bv);
  });

  it('give the discs blue-white and orange stars, by each one’s share of the light', () => {
    const [red, , blue] = starColourIn('thin', 0.1);
    expect(blue / red).toBeGreaterThan(1);
    const giant = starColourIn('thin', 0.9);
    expect(giant[2] / giant[0]).toBeLessThan(0.6);
    // The bulge and the bar take the thick disc's.
    expect(starColourIn('bulge', 0.3)).toEqual(starColourIn('thick', 0.3));
    expect(starColourIn('bar', 0.7)).toEqual(starColourIn('thick', 0.7));
  });

  it('make every young star blue, the hottest most', () => {
    const ratio = (random: number) => {
      const [red, , blue] = starColourIn('young', random);
      return blue / red;
    };
    expect(ratio(1)).toBeGreaterThan(1.2);
    expect(ratio(0)).toBeGreaterThan(ratio(1));
  });
});
