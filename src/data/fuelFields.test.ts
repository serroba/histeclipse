import * as v from 'valibot';
import { describe, expect, it } from 'vitest';

import file from '../../public/data/extraction/fuel-fields.json';
import { FuelFieldsSchema } from './fuelFields';

const fields = v.parse(FuelFieldsSchema, file);
const energyOf = (places: (typeof fields)['places']) =>
  places.reduce((sum, [, , , , , energy]) => sum + (energy ?? 0), 0);

describe('today’s oil and gas fields and coal mines (#2077)', () => {
  it('lists the largest first, none closing before it opened or opening after the last year', () => {
    const energies = fields.places.map(([, , , , , energy]) => energy ?? 0);
    expect(energies).toEqual([...energies].sort((a, b) => b - a));
    for (const [, , , opened, closed] of fields.places) {
      if (opened !== null) expect(opened).toBeLessThanOrEqual(fields.last);
      if (closed !== null) expect(closed).toBeGreaterThanOrEqual(opened ?? Infinity);
    }
    expect(Math.min(...fields.places.map(([, , , opened]) => opened ?? Infinity))).toBe(
      fields.first,
    );
  });

  it('says how much of the energy has an opening year, and which countries’ has not', () => {
    const wells = fields.places.filter(([, , kind]) => kind !== 0);
    const dated = wells.filter(([, , , opened]) => opened !== null);
    expect(energyOf(dated) / energyOf(wells)).toBeCloseTo(fields.dated.fields, 2);
    expect(fields.undated.map(({ code }) => code).slice(0, 2)).toEqual(['USA', 'CAN']);
    // As the sources card and the why say.
    expect(1 - dated.length / wells.length).toBeCloseTo(0.65, 2);
    expect(1 - fields.dated.fields).toBeCloseTo(0.34, 2);
    expect(fields.undated[0]).toMatchObject({ fields: 1873, undated: 1831 });
  });

  it('comes near the world’s energy dug up, as the US EIA has it', () => {
    const given = (kind: number) =>
      energyOf(fields.places.filter((place) => place[2] === kind && place[4] === null)) / 1000;
    expect(given(0)).toBeCloseTo(163, -1);
    expect(given(1) + given(2)).toBeCloseTo(348, -1);
  });

  it('names places that are on the list', () => {
    const names = new Map(fields.named.map(([i, name]) => [name, fields.places[i]]));
    expect(names.get('Ghawar')?.slice(2, 4)).toEqual([1, 1951]);
    expect(names.get('South Pars')?.slice(2, 4)).toEqual([2, 2002]);
    expect(names.size).toBe(fields.named.length);
  });
});
