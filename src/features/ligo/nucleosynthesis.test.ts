import { describe, expect, it } from 'vitest';
import { CAPTURES, DECAY, nucleusAt, reactionText } from './nucleosynthesis';

describe('one possible path through the r-process', () => {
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
    expect(nucleusAt(DECAY)).toEqual({ name: 'Copper', mass: 78, neutrons: 49, protons: 29 });
    expect(nucleusAt(DECAY - 1)).toEqual({ name: 'Nickel', mass: 78, neutrons: 50, protons: 28 });
    expect(reactionText(DECAY - 1)).toContain('unstable');
    expect(reactionText(DECAY)).toContain('beta decay');
    expect(reactionText(14_000)).toContain('gold');
  });
});
