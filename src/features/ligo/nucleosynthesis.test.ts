import { describe, expect, it } from 'vitest';
import { CAPTURES, PATHS, nucleusAt, reactionText, tracking } from './nucleosynthesis';

describe('three examples in the debris', () => {
  it('adds mass at each capture while preserving the element', () => {
    CAPTURES.forEach((ms, i) => {
      expect(nucleusAt(ms - 1).mass).toBe(75 + i);
      expect(nucleusAt(ms)).toEqual({
        name: 'Nickel',
        mass: 76 + i,
        neutrons: 48 + i,
        protons: 28,
      });
    });
  });
  it('exchanges a neutron for a proton without changing the mass number', () => {
    const DECAY = PATHS[0].decay;
    expect(nucleusAt(DECAY)).toEqual({ name: 'Copper', mass: 78, neutrons: 49, protons: 29 });
    expect(nucleusAt(DECAY - 1)).toEqual({ name: 'Nickel', mass: 78, neutrons: 50, protons: 28 });
    expect(reactionText(DECAY - 1)).toContain('unstable');
    expect(reactionText(DECAY)).toContain('beta decay');
  });

  it.each([
    [1, 'Rubidium', 'Strontium', 88, 38, 50],
    [2, 'Platinum', 'Gold', 197, 79, 118],
  ] as const)(
    'changes focus before the decay of %s (%s)',
    (index, from, to, mass, protons, neutrons) => {
      const { start, decay } = PATHS[index];
      expect(tracking(start - 1000)).toBe(index - 0.5);
      expect(tracking(start)).toBe(index);
      expect(nucleusAt(start)).toEqual({
        name: from,
        mass,
        protons: protons - 1,
        neutrons: neutrons + 1,
      });
      expect(nucleusAt(decay)).toEqual({ name: to, mass, protons, neutrons });
      expect(nucleusAt(decay - 1)).toEqual(nucleusAt(start));
    },
  );

  it('separates evidence of strontium from a prediction of gold', () => {
    expect(reactionText(14_000)).toContain('rubidium');
    expect(reactionText(16_000)).toContain('found this element');
    expect(reactionText(20_000)).toContain('platinum');
    expect(reactionText(23_000)).toContain('predict gold');
    expect(reactionText(28_000)).toContain('powers the kilonova');
  });
});
