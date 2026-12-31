import { readFileSync } from 'node:fs';
import * as v from 'valibot';
import { expect, it } from 'vitest';
import { EnergyMetabolismSchema } from './energyMetabolism';
import { GreatAccelerationSchema } from './greatAcceleration';
import { WorldElectricitySchema } from './worldElectricity';
import { WorldEnergySchema, WorldPopulationSchema } from './worldEnergy';

const read = (file: string): unknown =>
  JSON.parse(readFileSync('public/data/' + file + '.json', 'utf8'));
const supply = v.parse(WorldEnergySchema, read('world-energy'));
const people = v.parse(WorldPopulationSchema, read('world-energy-population'));
const delivered = v.parse(EnergyMetabolismSchema, read('energy-metabolism'));

it('matches all 35 overlapping population years while preserving separate accounting boundaries', () => {
  const start = delivered.first - people.first;
  expect(delivered.worldPopulation).toHaveLength(35);
  expect(people.worldPopulation.slice(start, delivered.last - people.first + 1)).toEqual(
    delivered.worldPopulation,
  );
  expect(supply.supply[2024 - supply.first]).toBeCloseTo(592.179 / 0.0036, 0);
  expect(delivered.covered.count.at(-1)).toBe(186);
  expect(delivered.covered.tj.at(-1)).toBeCloseTo(243713714.324, 3);
  expect(supply).not.toHaveProperty('losses');
  expect(supply).not.toHaveProperty('countries');
});

it('keeps the published total separate and rejects extra inputs, changed units and misaligned years', () => {
  const valid = (change: object) => v.is(WorldEnergySchema, { ...supply, ...change });
  expect(valid({ first: 1800 })).toBe(false);
  expect(valid({ units: 'EJ' })).toBe(false);
  expect(valid({ supply: supply.supply.slice(1) })).toBe(false);
  expect(valid({ supply: supply.supply.map(() => 0) })).toBe(false);
  for (const extra of ['Electricity', 'Traditional biomass']) {
    expect(valid({ fuels: { ...supply.fuels, [extra]: supply.supply } })).toBe(false);
  }
  expect(
    v.is(WorldPopulationSchema, {
      ...people,
      worldPopulation: people.worldPopulation.map(() => 0),
    }),
  ).toBe(false);
  const residuals = supply.supply.map((total, i) =>
    Math.abs(Object.values(supply.fuels).reduce((sum, row) => sum + (row[i] ?? 0), 0) - total),
  );
  expect(Math.max(...residuals)).toBeCloseTo(126.3872, 4);
});

it('requires the published generator periods and a separate gross series', () => {
  const generation = v.parse(WorldElectricitySchema, read('world-electricity'));
  const early = generation.reconstructed;
  expect(early.output).toHaveLength(60);
  expect(early.output.at(-1)).toBeCloseTo(2095.3735, 3);
  expect(generation.gross.output).toHaveLength(41);
  expect(generation.gross.output.at(-1)).toBeCloseTo(32201.906, 2);
  expect(
    v.is(WorldElectricitySchema, { ...generation, reconstructed: { ...early, last: 1984 } }),
  ).toBe(false);
  expect(
    v.is(WorldElectricitySchema, { ...generation, gross: { ...generation.gross, output: [] } }),
  ).toBe(false);
  expect(v.is(WorldElectricitySchema, { ...generation, units: 'EJ' })).toBe(false);
});

it('uses the original 1800 HYDE population and urban estimates in the sensitivity example', () => {
  const { curves } = v.parse(GreatAccelerationSchema, read('great-acceleration'));
  const point = (id: string) => {
    const curve = curves.find((c) => c.id === id);
    if (!curve) throw new Error(id);
    return curve.values[1800 - curve.first];
  };
  expect(point('population')).toBe(960.3);
  expect(point('urban')).toBe(80.22);
});

const accountRows = (name: string) =>
  readFileSync('public/downloads/accounts/' + name + '.csv', 'utf8')
    .trimEnd()
    .split('\n')
    .slice(1)
    .map((row) => row.split(','));
it('checks both partitions independently against published primary supply without scaling shares', () => {
  const rows = accountRows('primary');
  expect(rows).toHaveLength(11);
  const sum = (values: number[]) => values.reduce((n, v) => n + v, 0);
  for (const [i, row] of rows.entries()) {
    const [year, world, regionGap, areaGap, grouped, ...amounts] = row.map(Number);
    expect(year).toBe(2015 + i);
    expect(world).toBeCloseTo(Number(supply.supply[2015 + i - supply.first]) * 0.0036, 8);
    expect(amounts).toHaveLength(79 + 7 + 12);
    expect(amounts.every((n) => n > 0 && n < Number(world))).toBe(true);
    expect(grouped).toBeCloseTo(sum(amounts.slice(86)), 7);
    expect(regionGap).toBeCloseTo(Number(world) - sum(amounts.slice(79, 86)), 8);
    expect(areaGap).toBeCloseTo(Number(world) - sum(amounts.slice(0, 79)) - Number(grouped), 8);
    expect(Math.abs(Number(regionGap))).toBeLessThan(0.0001);
    expect(Math.abs(Number(areaGap))).toBeLessThan(12 * 0.005);
  }
});
it('preserves the signed difference and partial international transport coverage', () => {
  const rows = accountRows('reconciliation');
  expect(rows).toHaveLength(35);
  for (const [i, row] of rows.entries()) {
    const [
      year,
      areas,
      complete,
      ,
      final,
      domestic,
      world,
      gap,
      marine,
      ships,
      air,
      planes,
      adjusted,
    ] = row.map(Number);
    const totals = Object.values(delivered.countries)
      .map((c) => c.tj[i])
      .filter((n) => typeof n === 'number');
    expect(year).toBe(1990 + i);
    expect(areas).toBe(totals.length);
    expect(final).toBeCloseTo(totals.reduce((a, b) => a + b, 0) / 1e6, 7);
    expect(world).toBeCloseTo(Number(supply.supply[1990 + i - supply.first]) * 0.0036, 8);
    expect(gap).toBeCloseTo(Number(world) - Number(domestic), 8);
    expect(adjusted).toBeCloseTo(Number(gap) - Number(marine) - Number(air), 8);
    for (const count of [complete, ships, planes])
      expect(Number(count)).toBeLessThanOrEqual(totals.length);
  }
});
it('counts Timor-Leste exactly once either side of the 2002 reporting change', () => {
  const rows = accountRows('borders');
  const { IDN, TLS } = delivered.countries;
  if (!IDN || !TLS) throw new Error('Missing area');
  expect(rows).toHaveLength(35);
  for (const [i, row] of rows.entries()) {
    const [year, idn, tls, popA, popB, residents, energy, gw, watts, flag] = row;
    const y = 1990 + i;
    expect(Number(year)).toBe(y);
    expect([idn, tls, popA, popB]).toEqual(
      [IDN.tj[i], TLS.tj[i], IDN.population[i], TLS.population[i]].map((v) => String(v ?? '')),
    );
    expect(tls === '').toBe(y < 2002);
    expect(popB === '').toBe(y < 2002);
    expect(Number(residents)).toBe(y < 2002 ? Number(popA) : Number(popA) + Number(popB));
    expect(Number(energy)).toBeCloseTo(y < 2002 ? Number(idn) : Number(idn) + Number(tls), 3);
    expect(Number(gw)).toBeCloseTo(
      (Number(energy) * 1e6) / (Date.UTC(y + 1, 0, 1) - Date.UTC(y, 0, 1)),
      6,
    );
    expect(Number(watts)).toBeCloseTo((Number(gw) * 1e9) / Number(residents), 3);
    expect(flag).toBe(IDN.estimates.includes(y) ? 'IDN' : TLS.estimates.includes(y) ? 'TLS' : '');
  }
});
