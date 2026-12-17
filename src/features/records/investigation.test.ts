import { expect, it } from 'vitest';
import { testSky } from '../../tablets/testSky';
import { investigation } from './investigation';
import { civilDateText, reasonText } from './verdictText';

it('distinguishes the 2 May and 30 June sunsets from a shift of one lunation', () => {
  const options = { anchors: true, eighth: false, filter: 'all' };
  const records = investigation(588, 1, options).check(testSky);
  expect(records).toHaveLength(10);
  expect(records.some((v) => v.observation.kind === 'leap')).toBe(false);
  const dates = records.map((v) => (v.date === null ? '' : civilDateText(v.date)));
  expect(dates[0]).toBe('10 May 588 BCE');
  expect(dates.filter((date) => date === '30 Jun 588 BCE')).toHaveLength(4);
  expect(records[0]?.computed).toBeCloseTo(-0.45, 1);
  const shifted = investigation(588, 1, { ...options, anchors: false, filter: 'moon' }).check(
    testSky,
  );
  expect(shifted[0]?.date).toBe((records[0]?.date ?? 0) + 1);
});

it('substitutes night 8 without adding a seventh lunar position or changing the baseline', () => {
  for (const eighth of [true, false]) {
    const records = investigation(568, 0, { anchors: false, eighth, filter: 'moon' }).check(
      testSky,
    );
    expect(records).toHaveLength(6);
    expect(records.filter((v) => v.fits)).toHaveLength(eighth ? 6 : 5);
    const first = records[0];
    if (!first) throw new Error('Missing line 3');
    expect(reasonText(first)).toContain(eighth ? 'Δ -0.17' : 'Direction disagrees');
    expect(first.observation.days[0]).toBe(eighth ? 8 : 9);
  }
});
