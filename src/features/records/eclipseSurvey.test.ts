import { expect, it } from 'vitest';
import { testSky } from '../../tablets/testSky';
import { MAXIMA } from './herod';
import { survey, sites, rotations, circumstances, contacts } from './eclipseSurvey';

it('brackets all ten shadow contacts within two minutes of NASA peak ± half-duration', () => {
  for (const [i, event] of survey.filter((e) => e.id === 4813 || e.id === 4821).entries()) {
    expect(event.tt).toBe(MAXIMA[i]);
    const boundaries = contacts(testSky, event);
    expect(boundaries).toHaveLength(i === 0 ? 4 : 6);
    for (const c of boundaries) expect(Math.abs(c.difference)).toBeLessThan(2);
    expect(boundaries.map((c) => c.time)).toEqual(
      i === 0
        ? ['00:26', '01:56', '04:14', '05:43']
        : ['22:49', '23:45', '00:43', '02:22', '03:19', '04:16'],
    );
  }
});

it('checks all 21 events at three sites under four rotation assumptions', () => {
  expect(survey).toHaveLength(21);
  for (const place of Object.values(sites)) {
    for (const rotation of rotations) {
      const visible = [];
      for (const event of survey) {
        const result = circumstances(testSky, event, place, rotation);
        expect(result.peak.moment.jdTT).toBeCloseTo(event.tt, 7);
        if (result.window !== 'Below' && event.dark) visible.push(event.id);
        if (event.id === 4813 || event.id === 4821) {
          expect(result.window).toBe('Throughout');
          expect(result.peak.moon.altitude).toBeGreaterThan(event.id === 4813 ? 38 : 68);
          expect(result.peak.date).toBe(event.id === 4813 ? '13 Mar 4 BCE' : '10 Jan 1 BCE');
        }
        if (event.id === 4823) {
          expect(result.peak.moon.altitude).toBeLessThan(0);
          expect(result.window).toBe('Rises during');
        }
      }
      expect(visible).toEqual([4804, 4811, 4812, 4813, 4821, 4823]);
    }
  }
});
