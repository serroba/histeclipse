import * as v from 'valibot';
import { describe, it, expect } from 'vitest';
import {
  type Point,
  coalRange,
  decade,
  globalSupply,
  national,
  peak,
  seconds,
  woodEquivalent,
} from '../../compare/model';
import data from '../../public/data/energy-metabolism.json';
import supply from '../../public/data/world-energy.json';
import population from '../../public/data/world-energy-population.json';
import { EnergyMetabolismSchema } from './energyMetabolism';
import { WorldEnergySchema, WorldPopulationSchema } from './worldEnergy';
import { elementAt } from '../util/arrays';

const file = v.parse(EnergyMetabolismSchema, data);
describe('compare within the same account', () => {
  it('uses matching years and residents, keeping the biomass benchmark out of annual supply', () => {
    const points = globalSupply(
      v.parse(WorldEnergySchema, supply),
      v.parse(WorldPopulationSchema, population).worldPopulation,
    );
    expect(points[0]?.year).toBe(1965);
    expect(points.at(-1)?.power).toBeCloseTo(19040, -1);
    expect(points.at(-1)?.person).toBeCloseTo(2317, 0);
    expect(seconds(1900)).toBe(31536000);
    expect(seconds(2000)).toBe(31622400);
    expect(national(file, 'DNK').at(-1)?.person).toBeCloseTo(2731, 0);
  });
  it('distinguishes absence from zero and rejects discontinuous decades and peaks', () => {
    const values: Point[] = national(file, 'DNK')
      .slice(0, 11)
      .map((r) => ({ ...r, power: 10 }));
    expect(peak(values, 'power')).toEqual({ year: 1990, count: 11 });
    elementAt(values, 10).power = 0;
    expect(decade(values, 2000, 'power')).toBe(-100);
    elementAt(values, 0).power = 0;
    expect(decade(values, 2000, 'power')).toBeNull();
    elementAt(values, 0).power = 10;
    elementAt(values, 5).power = null;
    expect(decade(values, 2000, 'power')).toBeNull();
    expect(peak(values, 'power')).toBeNull();
    expect(peak(values, 'person')).not.toBeNull();
    expect(peak(national(file, 'FRA'), 'power')).toBeNull();
    expect(decade(national(file, 'FRA'), 2015, 'power')).toBeNull();
    expect(national(file, 'SSD').find((p) => p.year === 2011)?.power).toBeNull();
  });
  it('keeps historical fuel factors and paired populations explicit', () => {
    expect(coalRange(1.91, 1850).map(Math.round)).toEqual([1662, 1908]);
    expect(woodEquivalent(3, 82).watts).toBeCloseTo(659.72);
    expect(woodEquivalent(3, 82).gw).toBeCloseTo(54.1);
  });
});
