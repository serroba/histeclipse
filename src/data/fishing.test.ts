import * as v from 'valibot';
import { describe, expect, it } from 'vitest';

import file from '../../public/data/fishing.json' with { type: 'json' };
import { within } from '../util/packedRings';
import { FishingSchema, landedPerKm, landedText, loadFishing } from './fishing';

const fishing = await loadFishing('/', () => Promise.resolve(Response.json(file)));

describe('the fish landed from each part of the sea (#2081)', () => {
  it('Given FAO’s record, Then the world’s catch peaks in 1996, as its yearbook says', () => {
    expect([fishing.first, fishing.last, fishing.areas.length]).toEqual([1950, 2024, 19]);
    const most = Math.max(...fishing.sea);
    expect([most, 1950 + fishing.sea.indexOf(most)]).toEqual([86.4, 1996]);
    // FAO's own round figures for 2024: 80 million tonnes from the sea, 12.3 from inland waters.
    expect([fishing.sea.at(-1), fishing.inland.at(-1)]).toEqual([79.6, 12.3]);
  });

  it('Given what farms raise (#2349), Then it draws level with all the wild catch in 2021', () => {
    const over = fishing.farmed.map((raised, at) => raised > (fishing.wild[at] ?? 0));
    expect(over.indexOf(true)).toBe(2021 - fishing.first);
    expect(over.slice(2021 - fishing.first)).not.toContain(false);
    expect([fishing.farmed[0], fishing.wild[0]]).toEqual([0.6, 18.7]);
    expect([fishing.farmed.at(-1), fishing.wild.at(-1)]).toEqual([102.7, 91.9]);
  });

  it('Given the areas, Then they cover the sea once: its places are each in one, land in none', () => {
    const at = (latitude: number, longitude: number) =>
      fishing.areas.flatMap(({ name, rings }) =>
        within(rings, { latitude, longitude }) ? [name] : [],
      );
    expect(at(40, 150)).toEqual(['Northwest Pacific']);
    expect(at(0, 179.9)).toEqual(['Western Central Pacific']);
    expect(at(-40, -179.9)).toEqual(['Southwest Pacific']);
    expect(at(43, 34)).toEqual(['Mediterranean and Black Sea']);
    expect(at(85, 0)).toEqual(['Northeast Atlantic']);
    expect(at(80, 150)).toEqual(['Arctic Sea']);
    expect(at(-10, -82)).toEqual(['Southeast Pacific']);
    expect([at(48, 10), at(23, 10), at(-80, 90)]).toEqual([[], [], []]);
    const sea = fishing.areas.reduce((sum, area) => sum + area.sea, 0);
    expect(sea / 1e6).toBeCloseTo(363, 0);
  });

  it('Given an area and a year, Then its catch by the square kilometre of sea', () => {
    const area = fishing.areas.find(({ name }) => name === 'Northwest Pacific');
    if (area === undefined) throw new Error('no such area');
    expect(landedPerKm(fishing, area, 2024)).toBeCloseTo(868, 0);
    expect(landedPerKm(fishing, area, 2030)).toBe(0);
  });

  it('Given a year, Then the world’s catch and how many times the first year’s', () => {
    expect(landedText(fishing, 2024)).toBe('79.6 million tonnes, 4.7 times 1950’s');
    expect(landedText(fishing, 2026)).toBe(landedText(fishing, 2024));
    expect(landedText(fishing, 1950)).toBe('16.8 million tonnes');
    expect(landedText(fishing, 1900)).toBe('16.8 million tonnes');
  });

  it('Given a catch short of a year, or an outline off the Earth, Then the file is refused', () => {
    const [first, ...rest] = file.areas;
    const [name, sea, landed] = first as [string, number, number[]];
    const wrong = (row: unknown) => ({ ...file, areas: [row, ...rest] });
    const ring = [[0, 0, 100, 0, 0, 100]];
    expect(v.is(FishingSchema, wrong([name, sea, landed, ring]))).toBe(true);
    expect(v.is(FishingSchema, wrong([name, sea, landed.slice(1), ring]))).toBe(false);
    expect(v.is(FishingSchema, { ...file, farmed: file.farmed.slice(1) })).toBe(false);
    expect(v.is(FishingSchema, wrong([name, sea, landed, [[0, 0, 99999, 0, 0, 1]]]))).toBe(false);
  });
});
