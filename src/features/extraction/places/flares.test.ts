import { describe, expect, it } from 'vitest';

import {
  flareBrief,
  flareLight,
  flareNote,
  flareSaid,
  flareYear,
  mostBurned,
  topFlarers,
} from './flares';
import { testFlares } from './testFlares';

const flares = testFlares();

describe('the fires at oil and gas fields (#2077)', () => {
  it('lights each as the square root of its gas, and none in a year too cloudy to tell', () => {
    const most = mostBurned(flares);
    expect(most).toBe(4000);
    expect([...flareLight(flares, 2012, most)]).toEqual([1, 0]);
    expect([...flareLight(flares, 2025, most)]).toEqual([1, 0.5]);
  });

  it('names the countries that burned off the most, with their share', () => {
    expect(topFlarers(flares, 2012)).toEqual([{ name: 'Iraq', at: [33, 43], share: 1 }]);
    expect(topFlarers(flares, 2025).map(({ name, share }) => [name, share])).toEqual([
      ['Iraq', 0.8],
      ['Kuwait', 0.2],
    ]);
  });

  it('says so before the satellites’ record starts, and lights nothing', () => {
    expect(flareYear(flares, 2011)).toBeNull();
    expect(flareNote(flares, 1990)).toBe('The fires are seen from space, and measured since 2012.');
    expect(flareSaid(flares, 1990)).toBe(flareNote(flares, 1990));
    expect(flareBrief(flares, 1990)?.short).toBe('fires from 2012');
  });

  it('says how much was burned in a year of the record, and by whom', () => {
    expect(flareBrief(flares, 2024)).toBeNull();
    expect(flareNote(flares, 2024)).toBe(
      'Lights: gas that oil and gas fields burned off in 2024, not used: 4 billion m³.',
    );
    expect(flareSaid(flares, 2025)).toBe(
      'The lights show where oil and gas fields burn off gas they do not use: 5 billion cubic metres in 2025. Most of it: Iraq 80%, Kuwait 20%.',
    );
  });

  it('holds the last year’s fires after it, and says they are held', () => {
    expect(flareYear(flares, 2060)).toBe(2025);
    expect(flareNote(flares, 2060)).toContain('in 2025');
    expect(flareBrief(flares, 2060)?.short).toBe('fires as in 2025');
  });
});
