import { describe, expect, it } from 'vitest';

import burned from '../../../public/data/extraction/fossil-co2.json';
import older from '../../../public/data/extraction/fuel-dug-before-1980.json';
import recent from '../../../public/data/extraction/fuel-dug.json';
import {
  coalGlint,
  dugBrief,
  dugGlow,
  dugNote,
  dugSaid,
  dugYear,
  mostDug,
  topDiggers,
  type Dug,
} from './dug';
import { FUEL_TINT, type Extraction } from './model';
import { listedWords, mostFirst, producerWords } from './producers';

const dug = { older, recent } as unknown as Dug;
const most = mostDug(dug);
const words = (year: number) => topDiggers(dug, year).map(producerWords);

/** A country's light in a year, by its code. */
function light(code: string, year: number) {
  const { countries } = year < 1980 ? dug.older : dug.recent;
  const glow = dugGlow(dug, year, most)[countries.findIndex((each) => each.code === code)];
  if (glow === undefined) throw new Error(`no ${code}`);
  return glow;
}

describe('who digs the fuel up (#2077)', () => {
  it('names those that dug the most, with their share of the world’s that year', () => {
    expect(words(1900).slice(0, 3)).toEqual(['USA 35%', 'United Kingdom 28%', 'Germany 11%']);
    expect(words(2025).slice(0, 3)).toEqual(['China 22%', 'USA 15%', 'Russia 11%']);
    expect(words(1950)).toHaveLength(8);
  });

  it('calls the older table’s one list for the empire and the union by both names', () => {
    expect(words(1900)).toContain('Russia/USSR 4%');
    expect(words(1979).join()).toContain('Russia/USSR');
    expect(words(1985).join()).not.toContain('Russia/USSR');
  });

  it('lights each country by its energy against the most any dug, in its main fuel’s colour', () => {
    const china = light('CHN', 2025);
    expect(china.size).toBeGreaterThan(0.34);
    expect(china.tint).toEqual(FUEL_TINT.coal);
    expect(light('CHN', 1900).size).toBeLessThan(light('GBR', 1900).size);
    // Britain dug less in 2025 than in 1900.
    expect(light('GBR', 2025).size).toBeLessThan(light('GBR', 1900).size);
    const [r, g, b] = light('SAU', 2000).tint;
    expect(g / r).toBeCloseTo(FUEL_TINT.oil[1]);
    expect(b / r).toBeCloseTo(FUEL_TINT.oil[2]);
    // No figure, no light: Venezuela before its first year, and in a gap of its list.
    expect(light('VEN', 1900).size).toBe(0);
    expect(light('VEN', 1910).size).toBe(0);
  });

  it('steps little where the two sources meet', () => {
    for (const code of ['USA', 'SUN', 'SAU', 'CHN'])
      expect(light(code, 1980).size / light(code, 1979).size, code).toBeCloseTo(1, 0);
  });

  it('has no lights before its record, and holds its last year’s after it', () => {
    expect(dugYear(dug, 1899)).toBeNull();
    expect(dugYear(dug, 1900)).toBe(1900);
    expect(dugYear(dug, 2100)).toBe(2025);
    expect(dugBrief(dug, 1850)?.short).toBe('lights from 1900');
    expect(dugBrief(dug, 1950)).toBeNull();
    expect(dugBrief(dug, 2050)?.short).toBe('lights as in 2025');
    expect(dugNote(dug, 1850)).toBe('The record of who dug fuel up starts in 1900.');
    expect(dugSaid(dug, 1850)).toBe(dugNote(dug, 1850));
    expect(dugNote(dug, 2050)).toContain('in 2025');
  });

  it('says them in words', () => {
    expect(dugSaid(dug, 1900)).toBe(
      'The lights show who digs fuel up. Most of the energy in 1900: USA 35%, United Kingdom 28%, Germany 11%, France 5%, Russia/USSR 4%.',
    );
  });

  it('glints the coal mines alone', () => {
    const { mines } = burned as unknown as Extraction;
    const coal = mines.filter(({ what }) => what === 'Coal');
    const glints = coalGlint(burned as unknown as Extraction, 2025);
    expect(glints).toHaveLength(coal.length);
    expect(glints.every(({ size }) => size > 0)).toBe(true);
  });
});

describe('producers named (#2075, #2077)', () => {
  const country = (code: string, made: number) => ({ code, name: code, at: [0, 0] as const, made });

  it('leaves out those that made none, and all where the world made none', () => {
    const some = [country('AAA', 1), country('BBB', 0), country('ARE', 3)];
    expect(listedWords(mostFirst(some, 4))).toBe('UAE 75%, AAA 25%');
    expect(mostFirst(some, 0)).toEqual([]);
    expect(producerWords({ name: 'Tiny', at: [0, 0], share: 0.001 })).toBe('Tiny under 1%');
  });
});
