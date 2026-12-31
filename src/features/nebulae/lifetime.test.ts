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

it('shows the same giant, then a weaker blast and a delayed collapse after fallback', () => {
  for (const t of [0, 1, 2, 2.8]) {
    expect(stellarPhase('fallback', t)).toEqual(stellarPhase('massive', t));
  }
  const blast = stellarPhase('fallback', 3);
  expect(blast.flash).toBeGreaterThan(0);
  expect(blast.flash).toBeLessThan(stellarPhase('massive', 3).flash);
  const young = stellarPhase('fallback', 3.4);
  expect(young.hole).toBe(0);
  expect(young.radius).toBeGreaterThan(0);
  const transition = stellarPhase('fallback', 3.7);
  expect(transition.radius).toBeLessThan(young.radius);
  expect(transition.hole).toBeGreaterThan(0);
  expect(stellarPhase('fallback', 4)).toMatchObject({ hole: 1, radius: 0, flash: 0 });
  expect(stellarPhase('massive', 4).hole).toBe(0);
});

it('fades without a supernova flash and forms a black hole before the fallback example', () => {
  for (const t of [0, 0.72, 1, 2, 2.8]) {
    expect(stellarPhase('direct', t)).toEqual(stellarPhase('fallback', t));
  }
  let previous = stellarPhase('direct', 2.8);
  for (let i = 281; i <= 400; i++) {
    const now = stellarPhase('direct', i / 100);
    expect(now.flash).toBe(0);
    expect(now.radius).toBeLessThanOrEqual(previous.radius);
    expect(now.hole).toBeGreaterThanOrEqual(previous.hole);
    previous = now;
  }
  expect(stellarPhase('direct', 3.3)).toMatchObject({ hole: 1, radius: 0 });
  expect(stellarPhase('fallback', 3.3).hole).toBe(0);
});
