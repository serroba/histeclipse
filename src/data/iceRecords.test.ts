import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { iceRecords, loadIceRecords, type IceFiles } from './iceRecords';

const read = (url: string): unknown =>
  JSON.parse(readFileSync(new URL(`../../public${url}`, import.meta.url), 'utf8'));
const fetchJson = (url: string): Promise<Response> =>
  Promise.resolve(new Response(JSON.stringify(read(url))));

const records = await loadIceRecords('/', fetchJson);
const rowsOf = (id: string) =>
  records.charts.flatMap(({ lines }) => lines).find((line) => line.id === id)?.rows ?? [];
const valueOf = (id: string, year: number) => rowsOf(id).find(([at]) => at === year)?.[1];

describe('the records of ice and snow (#529)', () => {
  it('Given the served files, Then four charts, each with its lines', () => {
    expect(records.charts.map(({ id, lines }) => [id, lines.map((line) => line.id)])).toEqual([
      ['land', ['greenland', 'antarctica', 'glaciers']],
      ['sea', ['arctic-march', 'arctic-september', 'antarctic-february', 'antarctic-september']],
      ['snow', ['snow-year', 'snow-june']],
      ['ground', ['permafrost']],
    ]);
  });

  it('Given the ice on land, Then each is counted from the end of 1999, and its rates are the files’', () => {
    expect(['greenland', 'antarctica', 'glaciers'].map((id) => valueOf(id, 1999))).toEqual([
      0, 0, 0,
    ]);
    expect(valueOf('greenland', 2023)).toBeCloseTo(-6196.1 + 853.8);
    expect(valueOf('antarctica', 2023)).toBeCloseTo(-4779.5 + 1165.8);
    expect(valueOf('glaciers', 2023)).toBeCloseTo(-6542.49);
    expect(records.rates.map(({ years }) => years.at(-1)?.[0])).toEqual([2023, 2023, 2023]);
    expect(records.rates[0]?.years.at(-1)).toEqual([2023, -175.1, 73.9]);
  });

  it('Given a year with a month missing, Then the snow’s mean is a gap; given the permafrost’s new method, a break', () => {
    expect(valueOf('snow-year', 1968)).toBeNull();
    expect(valueOf('snow-year', 2025)).toBe(23.72);
    expect(valueOf('snow-june', 2026)).toBe(6.23);
    const ground = rowsOf('permafrost');
    const seam = ground.findIndex(([, value]) => value === null);
    expect([ground[seam - 1]?.[0], ground[seam + 1]?.[0]]).toEqual([2002, 2003]);
  });

  it('Given an ice sheet missing from its file, Then it is refused', () => {
    const imbie = { regions: [] } as unknown as IceFiles['imbie'];
    expect(() => iceRecords({ imbie } as unknown as IceFiles)).toThrow('greenland');
  });
});
