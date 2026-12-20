import { describe, expect, it } from 'vitest';
import { CMB_AGE, TODAY, HORIZON, ageAtScale, expansionAt, comovingDistance } from './expansion';
import table from './expansion-v1.json' with { type: 'json' };

/**
 * Independent reference, Astropy 7.2.0, astropy.cosmology.Planck18 (P).
 * Get the age at each redshift using P.age(z).value and the distance using
 * P.comoving_distance(z).to_value('lyr') / 1e9. Horizon via scipy.integrate:
 * P.hubble_distance.to_value('lyr') / 1e9 * quad(lambda a: P.inv_efunc(1/a-1)/a**2, 0, 1)[0].
 * The reference models massive neutrinos. Our table uses an effective radiation
 * term, so these tolerances measure agreement between models, not uncertainty.
 */
const reference = [
  [1089.8, 0.000372315441, 45.2847981],
  [14.1793, 0.290420324, 33.7480443],
  [10.603, 0.435069502, 31.839871],
  [7.0842, 0.748721157, 28.8348305],
  [2.3259, 2.816570678, 18.7656806],
  [1, 5.8513433, 11.0750784],
  [0.158, 11.74508615, 2.197028],
] as const;
const referenceHorizon = 46.20059569;

describe('cosmic expansion', () => {
  it.each(reference)('agrees with Planck18 at z = %d', (z, age, distance) => {
    const model = expansionAt(age);
    expect(Math.abs(model.scale * (1 + z) - 1)).toBeLessThan(0.001);
    expect(Math.abs(model.comoving / distance - 1)).toBeLessThan(0.001);
    expect(Math.abs((model.horizon * (1 + z)) / (referenceHorizon - distance) - 1)).toBeLessThan(
      0.001,
    );
  });

  it('separates the last-scattering surface from the particle horizon', () => {
    expect(table.schemaVersion).toBe(1);
    expect(table.columns).toEqual(['ageGyr', 'scale', 'conformalGyr']);
    const first = expansionAt(CMB_AGE);
    expect(1 / first.scale - 1).toBeCloseTo(1089.8, 5);
    expect(Math.abs(CMB_AGE * 1e9 - 372315)).toBeLessThan(600);
    expect(first.comoving).toBeCloseTo(45.27, 2);
    expect(first.comoving).toBeLessThan(HORIZON);
    expect(Math.abs(HORIZON - referenceHorizon)).toBeLessThan(0.02);
    expect(Math.abs(TODAY - 13.7868853)).toBeLessThan(0.002);
    expect(expansionAt(TODAY)).toEqual({ scale: 1, horizon: HORIZON, light: 0, comoving: 0 });
  });

  it('grows the particle horizon while the arriving photon crosses successively nearer regions', () => {
    let previous = expansionAt(CMB_AGE);
    for (let i = 1; i <= 256; i++) {
      const current = expansionAt(CMB_AGE * (TODAY / CMB_AGE) ** (i / 256));
      expect(current.horizon).toBeGreaterThan(previous.horizon);
      expect(current.scale).toBeGreaterThan(previous.scale);
      expect(current.comoving).toBeLessThan(previous.comoving);
      expect(current.horizon + current.light).toBeCloseTo(current.scale * HORIZON, 10);
      previous = current;
    }
    // Proper distance initially grows despite the photon moving towards us locally.
    expect(expansionAt(4).light).toBeGreaterThan(expansionAt(0.29).light);
    expect(expansionAt(10).light).toBeLessThan(expansionAt(4).light);
  });

  it('bounds ages outside the available interval', () => {
    expect(expansionAt(0)).toEqual(expansionAt(CMB_AGE));
    expect(expansionAt(15)).toEqual(expansionAt(TODAY));
    expect(expansionAt(Number.NaN)).toEqual(expansionAt(TODAY));
  });
});

describe('comoving distance from a measured redshift', () => {
  it('agrees with the Planck18 reference within the DESI redshift band', () => {
    const [z, , distance] = reference[6];
    expect(Math.abs(comovingDistance(z) / distance - 1)).toBeLessThan(0.001);
    expect(comovingDistance(0)).toBe(0);
  });

  it('inverts the same scale-factor table throughout the survey', () => {
    let previous = 0;
    for (let age = 13.7; age >= 9; age -= 0.1) {
      const point = expansionAt(age);
      const distance = comovingDistance(1 / point.scale - 1);
      expect(distance).toBeCloseTo(point.comoving, 10);
      expect(distance).toBeGreaterThan(previous);
      previous = distance;
    }
  });

  it('includes the first sample at last scattering despite scale-factor rounding', () => {
    expect(comovingDistance(table.lastScatteringZ)).toBeCloseTo(expansionAt(CMB_AGE).comoving, 10);
  });

  it('rejects redshifts outside the table', () => {
    for (const z of [-0.01, 1200, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(() => comovingDistance(z)).toThrow(RangeError);
    }
  });
});

describe('ageAtScale (#1950)', () => {
  it('inverts the scale factor the table gives at an age', () => {
    for (const age of [0.001, 0.29, 3, 10])
      expect(ageAtScale(expansionAt(age).scale)).toBeCloseTo(age, 6);
  });

  it('keeps to the table at its ends', () => {
    expect(ageAtScale(2)).toBe(TODAY);
    expect(ageAtScale(1e-6)).toBe(CMB_AGE);
    expect(() => ageAtScale(0)).toThrow(RangeError);
  });
});
