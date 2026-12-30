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
