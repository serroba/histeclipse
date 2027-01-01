import { expect, it } from 'vitest';
import { CENTRAL_BLACK_HOLES, shadowMicroarcsec } from './centralBlackHoles';

it('sums how wide each mass’s shadow would look, as the Event Horizon Telescope does', () => {
  // Paper I, section 2: 6.2 billion Suns at 16.9 Mpc give 3.8 of its θg across √27 twice.
  expect(shadowMicroarcsec({ billion: 6.5, mpc: 16.8 })).toBeCloseTo(39.7, 1);
  expect(shadowMicroarcsec({ billion: 3.5, mpc: 17.9 })).toBeCloseTo(20.1, 1);
  // Twice the mass, twice the shadow; twice as far, half.
  expect(shadowMicroarcsec({ billion: 13, mpc: 33.6 })).toBeCloseTo(39.7, 1);
});

it('keeps each mass’s number with the words it is given in', () => {
  const values = CENTRAL_BLACK_HOLES['m87']?.mass.values ?? [];
  expect(values.length).toBeGreaterThan(0);
  for (const { value, billion } of values)
    expect(value).toContain(Number.isInteger(billion) ? billion.toFixed(1) : String(billion));
  expect(values.map(({ billion }) => billion)).toEqual(
    values.map(({ billion }) => billion).toSorted((a, b) => b - a),
  );
});
