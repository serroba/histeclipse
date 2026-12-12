import { describe, expect, it } from 'vitest';

import { lastedSeconds, MELT, snowballScale, SPREAD } from './snowballClock';

const YEAR = 365.25 * 86_400;
const MYR = 1e6 * YEAR;
const lasted = lastedSeconds(717.5, 658.5);
const scale = snowballScale(lasted);

describe('the snowball clock', () => {
  it('counts the Sturtian’s 59 million years from its dates', () => {
    expect(lasted / MYR).toBeCloseTo(59, 6);
  });

  it('runs from 100,000 years before the ice spread to 10 million after the melt', () => {
    expect(scale.end).toBe(12.5);
    expect(scale.secondsAt(0) / YEAR).toBeCloseTo(-100_000, 3);
    expect(scale.secondsAt(scale.end) / MYR).toBeCloseTo(69, 3);
    expect(scale.secondsAt(-1)).toBe(scale.secondsAt(0));
    expect(scale.positionAt(lasted + 20 * MYR)).toBe(scale.end);
  });

  it('gives the spreading and the melt, thousands of years, as much slider as the freeze', () => {
    const spreading = scale.positionAt(SPREAD) - scale.positionAt(0);
    const melting = scale.positionAt(lasted + MELT) - scale.positionAt(lasted);
    const freezing = scale.positionAt(lasted - 10_000 * YEAR) - scale.positionAt(SPREAD);
    expect(spreading).toBe(2);
    expect(melting).toBe(2);
    expect(freezing).toBe(3);
  });

  it('maps slider and time both ways, steady and by tenfolds alike', () => {
    for (const position of [0, 0.5, 1, 2.2, 4.7, 6.5, 8.9, 10, 11.3, 12.5]) {
      expect(scale.positionAt(scale.secondsAt(position))).toBeCloseTo(position, 6);
    }
  });

  it('says where the clock is in words', () => {
    expect(scale.text(-50_000 * YEAR)).toBe('50 thousand years before the ice spread');
    expect(scale.text(100 * YEAR)).toBe('The ice begins to spread');
    expect(scale.text(3 * MYR)).toBe('3 million years after the ice spread');
    expect(scale.text(lasted + 100 * YEAR)).toBe('The ice begins to melt');
    expect(scale.text(lasted + 2000 * YEAR)).toBe('2 thousand years after the melt began');
  });

  it('plays at the pace chosen, and says its steps are not alike', () => {
    expect(scale.advance('slow', 1, 0)).toBeCloseTo(0.2);
    expect(scale.advance('fast', 1, 0)).toBeCloseTo(1.8);
    expect(scale.hint).toContain('not alike');
    expect(scale.marks.map(([, label]) => label)).toEqual(['Ice spreads', 'Melt', '10 Myr on']);
  });
});
