import { describe, expect, it } from 'vitest';

import { SPREAD } from '../../deepTime/snowballClock';
import { glaciationOf } from './glaciations';
import { iceReach, lasted, lingersOf, phasesOf, RETREAT } from './phases';

describe('the snowballs’ clocks', () => {
  it('give each phase in order, every one with its sources', () => {
    for (const id of ['sturtian', 'marinoan'] as const) {
      const phases = phasesOf(id);
      const times = phases.map((each) => each.from);
      expect(times).toEqual([...times].sort((a, b) => a - b));
      for (const each of phases) expect(each.sources.length).toBeGreaterThan(0);
    }
    expect(phasesOf('sturtian').map((each) => each.id)).toEqual([
      'franklin',
      'runaway',
      'freeze',
      'long',
      'threshold',
      'dust',
      'melt',
      'mixing',
      'caps',
      'evidence',
      'after',
      'algae',
      'again',
    ]);
    expect(phasesOf('marinoan').map((each) => each.id)).toEqual([
      'start',
      'runaway',
      'freeze',
      'long',
      'threshold',
      'dust',
      'melt',
      'sea',
      'mixing',
      'caps',
      'evidence',
      'after',
      'oxygen',
      'never',
    ]);
  });

  it('linger at the runaway, the melt and the mixing', () => {
    const length = lasted(glaciationOf('marinoan'));
    expect(lingersOf('marinoan')).toEqual([0, length, length + 5000 * 365.25 * 86_400]);
  });

  it('draw the ice spreading, holding, then melting back', () => {
    const length = lasted(glaciationOf('sturtian'));
    expect(iceReach(length, -1)).toBe(0);
    expect(iceReach(length, SPREAD / 2)).toBeCloseTo(0.5);
    expect(iceReach(length, length / 2)).toBe(1);
    expect(iceReach(length, length + RETREAT / 4)).toBeCloseTo(0.75);
    expect(iceReach(length, length + 2 * RETREAT)).toBe(0);
  });
});
