import * as v from 'valibot';
import { describe, expect, it } from 'vitest';

import served from '../../public/data/caves.json';
import {
  ageText,
  cavesAt,
  CavesSchema,
  cavesText,
  datesText,
  loadCaves,
  speleothemText,
  type Speleothem,
} from './caves';

const caves = v.parse(CavesSchema, served);

function speleothem(extra: Partial<Speleothem> = {}): Speleothem {
  return {
    id: 1,
    name: 'SB-1',
    kind: 'stalagmite',
    youngest: 20_000,
    oldest: 64_000,
    dates: {},
    ...extra,
  };
}

describe('the caves and their dated speleothems (#1493)', () => {
  it('Given the served file, Then it holds to its contract: some 360 caves, every span the right way round', () => {
    expect(caves.caves.length).toBeGreaterThan(300);
    for (const cave of caves.caves)
      for (const each of cave.speleothems) expect(each.youngest).toBeLessThanOrEqual(each.oldest);
    expect(caves.sources).toEqual(['sisal']);
  });

  it('loads through its schema', async () => {
    const fetchJson = () => Promise.resolve(new Response(JSON.stringify(served)));
    await expect(loadCaves('/data/caves.json', fetchJson)).resolves.toEqual(caves);
  });

  it('Given 64,000 years ago, Then the caves with a speleothem growing then, and only those', () => {
    const marks = cavesAt(caves, 64_000);
    expect(marks.length).toBeGreaterThan(5);
    for (const mark of marks) {
      expect(mark.growing.length).toBeGreaterThan(0);
      for (const each of mark.growing) {
        expect(each.youngest).toBeLessThanOrEqual(64_000);
        expect(each.oldest).toBeGreaterThanOrEqual(64_000);
      }
      expect(mark.point).toEqual({ latitude: mark.cave.latitude, longitude: mark.cave.longitude });
    }
    expect(cavesAt(caves, 5_000_000)).toEqual([]);
  });

  it('says ages before 1950 to a sensible precision, and after it as a year', () => {
    expect(ageText(64_049)).toBe('64,000 years ago');
    expect(ageText(1_234)).toBe('1,230 years ago');
    expect(ageText(-50)).toBe('2000 CE');
    expect(speleothemText(speleothem())).toBe('stalagmite, 64,000 to 20,000 years ago');
    expect(speleothemText(speleothem({ youngest: -50, oldest: 1_234 }))).toBe(
      'stalagmite, 1,230 years ago to 2000 CE',
    );
  });

  it('says how many dates each clock gave', () => {
    expect(datesText(speleothem({ dates: { 'u-th': 12, radiocarbon: 2 } }))).toBe(
      '12 uranium–thorium, 2 radiocarbon dates',
    );
    expect(datesText(speleothem({ dates: { radiocarbon: 3 } }))).toBe('3 radiocarbon dates');
    expect(datesText(speleothem())).toBe('no dates the database names');
  });

  it('says what it marks at the moment, or that none grew then', () => {
    expect(cavesText(cavesAt(caves, 5_000_000), 360)).toBe(
      'Caves: none of the 360 caves has a speleothem growing now.',
    );
    expect(cavesText(cavesAt(caves, 64_000), 360)).toMatch(
      /^Caves: \d+ of 360 with a speleothem growing now \(\d+ in all\), each dated in the rock it grew, mostly by uranium–thorium\.$/,
    );
  });
});
