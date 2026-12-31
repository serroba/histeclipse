import { expect, it } from 'vitest';
import { stellarPhase } from './lifetime';

it('expands both stars, sheds the smaller star’s envelope gently and flashes only during collapse', () => {
  for (const path of ['sun', 'massive'] as const) {
    const at = (t: number) => stellarPhase(path, t);
    expect(at(0).radius).toBe(0);
    expect(at(1).radius).toBeGreaterThan(at(4).radius);
    expect(at(2).radius).toBeGreaterThan(at(1).radius);
    expect(at(2).loss).toBe(0);
    expect(at(4)).toMatchObject({ loss: 1, flash: 0 });
    expect(at(3).flash).toBe(path === 'sun' ? 0 : 1);
  }
  expect(stellarPhase('sun', 2.78).loss).toBeGreaterThan(0);
  expect(stellarPhase('massive', 2.78).loss).toBe(0);
  expect(stellarPhase('massive', 4).radius).toBeLessThan(stellarPhase('sun', 4).radius);
});
