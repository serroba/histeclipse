import { describe, expect, it } from 'vitest';
import { CMB_AGE, TODAY } from '../../../astro/expansion';
import { left, lightAt, OLDEST_LIGHT, type LightSource } from './lightAt';
import { leaving, listed, momentWords, scaleWords, whenLeft } from './lightWords';

const jades: LightSource = {
  id: 'jades-gs-z14-0',
  name: 'JADES-GS-z14-0',
  ageGyr: 0.29,
  comovingGly: 33.745,
};
const quasar: LightSource = { id: '3c-273', name: '3C 273', ageGyr: 11.744, comovingGly: 2.197 };

describe('a ray of light on its way to us', () => {
  it('goes from its source to here, losing ground to space at first', () => {
    // Astropy's Planck 2018 model gives these (`docs/cosmic-expansion.md`).
    const first = lightAt(jades, 0.29, 'true');
    expect(first.light).toBeCloseTo(2.2, 1);
    expect(first.source).toBeCloseTo(2.2, 1);
    expect(first.losing).toBe(true);

    const halfway = lightAt(jades, 7, 'true');
    expect(halfway.source).toBeCloseTo(19.2, 1);
    expect(halfway.light).toBeCloseTo(5.1, 1);
    expect(halfway.horizon).toBeCloseTo(21.2, 1);
    expect(halfway.oldest).toBeCloseTo(25.8, 1);
    expect(halfway.losing).toBe(false);

    const today = lightAt(jades, TODAY, 'true');
    expect(today.light).toBe(0);
    expect(today.source).toBeCloseTo(33.7, 1);
    expect(today.horizon).toBeCloseTo(46.2, 1);
    expect(today.oldest).toBeCloseTo(45.3, 1);
    expect(today.losing).toBe(false);
  });

  it('keeps each place where it is today on today’s spacing, while the light crosses it', () => {
    const at = lightAt(jades, 7, 'today');
    expect(at.source).toBe(33.745);
    expect(at.oldest).toBe(OLDEST_LIGHT.comovingGly);
    expect(at.light).toBeCloseTo(8.9, 1);
    expect(at.light).toBe(at.among);
    expect(at.horizon).toBeCloseTo(21.2 / (19.2 / 33.745), 0);
  });

  it('has no light before it leaves, allowing for an age the address rounds down', () => {
    const before = lightAt(quasar, 7, 'true');
    expect(before.light).toBeNull();
    expect(before.among).toBeNull();
    expect(before.losing).toBe(false);
    expect(left(OLDEST_LIGHT, 0.0003717)).toBe(true);
    expect(left(OLDEST_LIGHT, 0.00037)).toBe(false);
    expect(lightAt(OLDEST_LIGHT, CMB_AGE, 'true').light).toBeCloseTo(0.042, 2);
  });
});

describe('what is told of it', () => {
  const said = (source: LightSource, age: number, spacing: 'true' | 'today' = 'true', lit = true) =>
    momentWords(source, lightAt(source, age, spacing), spacing, lit);

  it.each([
    [jades, 0.29, 'true', /sets out 290 million years after .* only 2\.2 billion light-years from/],
    [jades, 1.5, 'true', /gets farther away: space stretches faster/],
    [jades, 7, 'true', /gains on the stretching of space/],
    [jades, 7, 'today', /held at today’s spacing/],
    [jades, TODAY, 'true', /gets here today, after 13\.5 billion years .* 33\.7 billion/],
    [quasar, 7, 'true', /has not left yet/],
    [OLDEST_LIGHT, CMB_AGE, 'true', /only 4\d million light-years from here/],
    [OLDEST_LIGHT, 0.05, 'true', /all lay within .* Today’s spacing tells them apart/],
  ] as const)('tells of %o at %f Gyr, %s spacing', (source, age, spacing, words) => {
    expect(said(source, age, spacing)).toMatch(words);
  });

  it('names the galaxies lit up only where the surveys reach and they are lit', () => {
    const galaxies = 'The galaxies lit up are as far off';
    expect(said(jades, 7)).toContain(galaxies);
    expect(said(jades, 7, 'true', false)).not.toContain(galaxies);
    expect(said(jades, 1.5)).not.toContain(galaxies);
    expect(said(jades, 13.75)).not.toContain(galaxies);
  });

  it('lists distances, and says what they are from', () => {
    expect([null, 0, 0.042, 0.8, 19.24].map(listed)).toEqual([
      'not left yet',
      'here',
      '0.042',
      '0.8',
      '19.2',
    ]);
    expect(scaleWords(TODAY, 'today')).toContain('today');
    expect(scaleWords(7, 'today')).toContain('today’s spacing');
    expect(scaleWords(7, 'true')).toContain('From here then');
  });

  it('knows when the clock is at the moment it left', () => {
    expect(whenLeft(null)).toBe('When it left');
    expect(whenLeft(jades)).toBe('When it left: 290 million years');
    expect(leaving(jades, 0.29)).toBe(true);
    expect(leaving(jades, 0.3)).toBe(false);
    expect(leaving(jades, 0.2)).toBe(false);
  });
});
